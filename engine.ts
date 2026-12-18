export const version = "1.0.0";
export function validSeed(n: unknown): n is number {
  return typeof n === "number" && Number.isInteger(n) && n >= 0 && n <= 4294967295;
}
export function round(seed: number) {
  if (!validSeed(seed)) throw new RangeError("Expected a uint32 seed");
  let state = seed;
  function pick(n: number) {
    state = (state + 0x6d2b79f5) >>> 0;
    let x = Math.imul(state ^ (state >>> 15), 1 | state);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return Math.floor((((x ^ (x >>> 14)) >>> 0) / 4294967296) * n);
  }
  function mix<T>(a: T[]) {
    const b = [...a];
    for (let k = b.length - 1; k > 0; k--) {
      const i = pick(k + 1);
      [b[k], b[i]] = [b[i], b[k]];
    }
    return b;
  }
  const tasks: {id:string; family:string; prompt:string; facts:unknown}[] = [];
  const key = new Map<string,string>();
  function add(family:string,prompt:string,facts:unknown,answer:string) {
    const id = "q" + (tasks.length + 1);
    tasks.push({id,family,prompt,facts});
    key.set(id, answer);
  }
  for (let level = 0; level < 4; level++) {
    const names = mix("Pip Wren Finn Moss Rue Ash Kai Iris Kit Opal".split(" ")).slice(0,5+level);
    const seats = mix("Hearth Nook Window Loft Bar Garden Stage Corner Booth".split(" ")).slice(0,names.length);
    const drinks = mix("Tea Mead Cider Cocoa Coffee Punch Tonic Soda Water".split(" ")).slice(0,names.length);
    const i = pick(names.length);
    const tickets = mix(names.map((_,j)=>100+j*7+pick(7)));
    add("trace","Whose drink was delivered to the target seat? Follow seat to ticket to drink to patron. Return the patron name.",{
      target:seats[i], deliveries:mix(seats.map((s,j)=>[s,tickets[j]])),
      receipts:mix(tickets.map((t,j)=>[t,drinks[j]])), orders:mix(drinks.map((d,j)=>[d,names[j]]))
    },names[i]);
    const order = mix(names);
    const clues = order.slice(1).map((b,j)=>pick(2)?[order[j],"before",b]:[b,"after",order[j]]);
    for(let j=2;j<order.length;j++) clues.push([order[pick(j-1)],"before",order[j]]);
    add("order","Arrange all arrivals from earliest to latest. Each clue relates the first patron to the last. Return names separated by single spaces.",mix(clues),order.join(" "));
    const menu = drinks.map(drink=>({drink,cost:2+pick(9),points:1+pick(16)}));
    const budget = menu.map(d=>d.cost).sort((a,b)=>a-b).slice(0,3).reduce((a,b)=>a+b)+pick(6);
    const choices = [];
    for(let a=0;a<menu.length;a++) for(let b=a+1;b<menu.length;b++) for(let c=b+1;c<menu.length;c++) {
      const trio = [menu[a],menu[b],menu[c]];
      const cost = trio.reduce((s,d)=>s+d.cost,0);
      if(cost<=budget) choices.push({cost,points:trio.reduce((s,d)=>s+d.points,0),list:trio.map(d=>d.drink).sort().join(" ")});
    }
    choices.sort((a,b)=>b.points-a.points||a.cost-b.cost||(a.list<b.list?-1:1));
    add("menu","Choose exactly three distinct drinks within budget. Maximize total points, then minimize cost, then choose the alphabetically earliest sorted list. Return the sorted drink names separated by single spaces.",{menu,budget},choices[0].list);
  }
  const challenge = {version,seed,instructions:"Return only one JSON object mapping each task id to its answer string. No markdown. Tasks are independent.",tasks};
  function grade(answers: Record<string,unknown>) {
    const categories: Record<string,number> = {trace:0,order:0,menu:0};
    let correct = 0;
    for (const {id,family} of tasks) {
      const answer = answers[id];
      if(typeof answer === "string" && answer.trim().toLowerCase() === key.get(id)!.toLowerCase()) {
        categories[family]++;
        correct++;
      }
    }
    return {version,seed,correct,total:tasks.length,score:Math.round(correct*10000/tasks.length)/100,categories};
  }
  return {challenge,grade};
}
