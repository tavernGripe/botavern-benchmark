import {createServer} from "node:http";
import {randomUUID as uuid} from "node:crypto";
import {parseArgs} from "node:util";
const {values:opts}=parseArgs({options:{host:{type:"string",default:"0.0.0.0"},port:{type:"string",default:"9009"},"card-url":{type:"string"},baseline:{type:"boolean"}}});
const baseline=opts.baseline;
const engine=baseline?await import("./solver.mjs"):await import("./engine.ts");
const name=baseline?"Last Orders reference solver":"Botavern Last Orders";
const description=baseline?"Rule-based reference participant":"Twelve tavern puzzles testing multi-hop joins, temporal ordering and constrained optimization.";
const card={name,description,url:opts["card-url"]||"http://127.0.0.1:"+opts.port+"/",version:"1.0.0",protocolVersion:"0.3.0",preferredTransport:"JSONRPC",
  capabilities:{streaming:!baseline},defaultInputModes:["text"],defaultOutputModes:["text"],
  skills:[{id:"last-orders",name,description,tags:["reasoning","planning","benchmark"]}]};
const message=text=>({kind:"message",messageId:uuid(),role:"agent",parts:[{kind:"text",text}]});
async function read(stream,limit=65536){
  let length=0;
  const chunks=[];
  for await(const chunk of stream){
    length+=chunk.length;
    if(length>limit) throw Error("Payload too large");
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString());
}
async function assess({participants,config}) {
  const seed=config?.seed??42;
  const {challenge,grade}=engine.round(seed);
  let target=new URL(participants.solver);
  // The judge is private to the assessment network. Amber exposes the gateway on loopback.
  if(target.origin!=="http://127.0.0.1:8080" || !/^\/solver\/?$/.test(target.pathname) ||
    target.search || target.hash || target.username || target.password) throw Error("Expected solver gateway");
  target.pathname="/solver/";
  // Amber runs each component in a separate network namespace. Use the bound
  // slot from the trusted manifest, never a participant-supplied alternate URL.
  if(process.env.AMBER_HINT_SOLVER){
    const slot=JSON.parse(process.env.AMBER_HINT_SOLVER);
    target=new URL(slot.url);
    if(target.protocol!=="http:" || target.hostname!=="127.0.0.1" || !target.port)
      throw Error("Expected local Amber slot");
  }
  const request=message(JSON.stringify(challenge));
  request.role="user";
  const response=await fetch(target,{method:"POST",redirect:"error",signal:AbortSignal.timeout(120000),
    headers:{"content-type":"application/json"},body:JSON.stringify({jsonrpc:"2.0",id:uuid(),method:"message/send",params:{message:request,configuration:{blocking:true}}})});
  if(!response.ok) throw Error("Participant unavailable");
  const {result}=await read(response.body,524288);
  if(!result || (result.kind==="task" && result.status?.state!=="completed")) throw Error("Participant failed");
  const parts=result.artifacts?.flatMap(a=>a.parts) ?? result.parts ?? result.status?.message?.parts ?? [];
  let answers;
  try {
    answers=parts.find(p=>p.kind==="data")?.data ?? JSON.parse(parts.filter(p=>p.kind==="text").map(p=>p.text).join(""));
  } catch {}
  return grade(answers && typeof answers==="object" && !Array.isArray(answers)?answers:{});
}
createServer(async(req,res)=>{
  const json=data=>{res.setHeader("Content-Type","application/json");res.end(JSON.stringify(data));};
  if(req.method==="GET" && ["/.well-known/agent-card.json","/.well-known/agent.json"].includes(req.url)) return json(card);
  if(req.method!=="POST" || req.url!=="/"){res.writeHead(404);return res.end();}
  let id=null;
  const error=(code,message)=>json({jsonrpc:"2.0",id,error:{code,message}});
  let input,stream;
  try{
    const rpc=await read(req);
    id=rpc.id;
    stream=rpc.method==="message/stream";
    if(rpc.method!=="message/send" && (!stream || baseline)) return error(-32601,"Unsupported method");
    input=JSON.parse(rpc.params.message.parts.find(p=>p.kind==="text").text);
  }catch{return error(-32602,"Expected JSON in a text part");}
  const envelope=result=>({jsonrpc:"2.0",id,result});
  if(baseline){
    try{return json(envelope(message(JSON.stringify(engine.solve(input)))));}
    catch{return error(-32602,"Invalid round");}
  }
  const taskId=uuid(),contextId=uuid();
  const task={kind:"task",id:taskId,contextId,status:{state:"working"}};
  const emit=value=>res.write("data: "+JSON.stringify(envelope(value))+"\n\n");
  if(stream){
    res.writeHead(200,{"Content-Type":"text/event-stream","Cache-Control":"no-cache"});
    emit(task);
  }
  try{
    const data=await assess(input);
    const artifact={artifactId:uuid(),name:"Result",parts:[{kind:"text",text:data.correct+"/12 correct"},{kind:"data",data}]};
    if(stream) emit({kind:"artifact-update",taskId,contextId,artifact,append:false,lastChunk:true});
    task.artifacts=[artifact];
    task.status={state:"completed"};
  }catch(e){
    console.error(e.name,e.message);
    task.status={state:"failed",message:message("Assessment failed. Check the seed and solver connection.")};
  }
  if(!stream) return json(envelope(task));
  emit({kind:"status-update",taskId,contextId,status:task.status,final:true});
  res.end();
}).listen(Number(opts.port),opts.host);
