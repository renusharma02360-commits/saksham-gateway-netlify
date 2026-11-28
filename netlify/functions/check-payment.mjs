import { json, store, env, validOrder, safeText, eventFromRequest } from "./_shared.mjs";

const handler = async (request) => {
  if(request.httpMethod!=="GET") return json({status:"error",error:"Method not allowed"},405,{Allow:"GET"});
  const orderId=safeText(request.queryStringParameters?.order_id,100);
  if(!validOrder(orderId)) return json({status:"error",error:"Invalid order ID"},400);
  const db=store();
  const payment=await db.get("payment:"+orderId,{type:"json"});
  if(!payment) return json({status:"error",error:"Order not found"},404);
  const apiKey=env("PAY_API_KEY");
  if(!apiKey) return json({status:"error",error:"Server payment key is not configured"},500);
  const paths=["check.php","status.php","check_status.php","verify.php"];
  let verified=null;
  for(const path of paths) {
    try {
      const u=new URL("https://gateway.anujbots.in/"+path);
      u.searchParams.set("api_key",apiKey); u.searchParams.set("order_id",orderId);
      const r=await fetch(u,{headers:{"accept":"application/json"},signal:AbortSignal.timeout(8000)});
      if(!r.ok) continue;
      const j=await r.json();
      const candidate=j?.data?.status ?? j?.status;
      if(candidate!==undefined && candidate!==null) { verified=String(candidate).toUpperCase(); break; }
    } catch {}
  }
  if(verified) {
    if(["SUCCESS","PAID","COMPLETED"].includes(verified)) payment.status="SUCCESS";
    else if(["FAILED","FAIL"].includes(verified)) payment.status="FAILED";
    await db.setJSON("payment:"+orderId,payment);
  }
  return json({status:payment.status,order_id:orderId,amount:payment.amount});
};


export default async (request) => handler(await eventFromRequest(request));
