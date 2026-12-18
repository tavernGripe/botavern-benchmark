// Independent baseline. Its only inputs are the public task facts.
export function solve({tasks}) {
  return Object.fromEntries(tasks.map(({id,family,facts:f})=>{
    if (family==="trace") {
      let value = f.target;
      for (const table of [f.deliveries,f.receipts,f.orders])
        value = table.find(row=>row[0]===value)[1];
      return [id,value];
    }
    if (family==="order") {
      const edges = f.map(([a,r,b])=>r==="before"?[a,b]:[b,a]);
      const remaining = new Set(edges.flat()), queue=[];
      while(remaining.size) {
        const next = [...remaining].filter(x=>!edges.some(([a,b])=>b===x && remaining.has(a)));
        if(next.length!==1) throw Error("Ambiguous queue");
        queue.push(next[0]);
        remaining.delete(next[0]);
      }
      return [id,queue.join(" ")];
    }
    if (family!=="menu") throw Error("Unknown family");
    let best=null;
    for(let mask=1;mask<2**f.menu.length;mask++) {
      const group=f.menu.filter((_,i)=>mask & (1<<i));
      if(group.length!==3) continue;
      const price=group.reduce((a,x)=>a+x.cost,0);
      if(price>f.budget) continue;
      const points=group.reduce((a,x)=>a+x.points,0);
      const name=group.map(x=>x.drink).sort().join(" ");
      if(!best || points>best.points || (points===best.points && (price<best.price ||
        (price===best.price && name<best.name)))) best={name,points,price};
    }
    return [id,best.name];
  }));
}
