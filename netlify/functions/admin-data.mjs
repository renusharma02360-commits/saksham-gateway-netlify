import { json, store, isAdmin, eventFromRequest } from "./_shared.mjs";
const handler = async (request) => {
  if(request.httpMethod!=="GET") return json({error:"Method not allowed"},405);
  try { if(!isAdmin(request)) return json({error:"Unauthorized"},401); }
  catch { return json({error:"Server session secret is not configured"},500); }
  const db=store(), items=await db.list({prefix:"payment:"});
  const rows=[];
  for(const item of items.blobs) {
    const p=await db.get(item.key,{type:"json"});
    if(p) rows.push(p);
  }
  rows.sort((a,b)=>(b.created_at||"").localeCompare(a.created_at||""));
  const today=new Date().toISOString().slice(0,10);
  const yesterday=new Date(Date.now()-86400000).toISOString().slice(0,10);
  const sum=(day)=>rows.filter(x=>x.date===day&&x.status==="SUCCESS").reduce((n,x)=>n+Number(x.amount||0),0);
  return json({rows,today:sum(today),yesterday:sum(yesterday),success:rows.filter(x=>x.status==="SUCCESS").length,pending:rows.filter(x=>x.status==="PENDING").length,failed:rows.filter(x=>x.status==="FAILED").length});
};


export default async (request) => handler(await eventFromRequest(request));
