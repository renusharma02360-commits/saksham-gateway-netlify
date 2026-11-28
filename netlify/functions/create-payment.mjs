import { json, store, env, safeText, eventFromRequest } from "./_shared.mjs";

const handler = async (request) => {
  if(request.httpMethod !== "GET") return json({status:"error",error:"Method not allowed"},405,{Allow:"GET"});
  const apiKey=env("PAY_API_KEY");
  if(!apiKey) return json({status:"error",error:"Server payment key is not configured"},500);
  const q=request.queryStringParameters || {};
  const amount=Number(q.amount);
  if(!Number.isSafeInteger(amount) || amount<1 || amount>1000000)
    return json({status:"error",error:"Invalid amount"},400);
  const name=safeText(q.name,80), mobile=safeText(q.mobile,10), note=safeText(q.note,160);
  if(mobile && !/^[6-9]\d{9}$/.test(mobile))
    return json({status:"error",error:"Enter a valid 10-digit mobile number"},400);
  const method=["gateway","qr","upi"].includes(q.method) ? q.method : "gateway";
  const url=new URL("https://gateway.anujbots.in/autoqr.php");
  url.searchParams.set("api_key",apiKey);
  url.searchParams.set("amount",String(amount));
  url.searchParams.set("name",name);
  url.searchParams.set("mobile",mobile);
  url.searchParams.set("note",note);
  try {
    const response=await fetch(url,{headers:{"accept":"application/json","user-agent":"SakshamGateway/1.0"},signal:AbortSignal.timeout(18000)});
    const raw=await response.text();
    let payload; try { payload=JSON.parse(raw); } catch { return json({status:"error",error:"Payment provider returned an invalid response"},502); }
    if(!response.ok || !payload || !payload.data)
      return json({status:"error",error:safeText(payload?.message || "Payment provider could not create the order",180)},502);
    const d=payload.data;
    const orderId=safeText(d.order_id || d.pl,100);
    let paymentUrl=safeText(d.payment_url || d.pay_url || d.payment_link || d.link,1000);
    if(!paymentUrl && d.pl) paymentUrl="https://gateway.anujbots.in/?pl="+encodeURIComponent(String(d.pl));
    if(method==="qr" && d.qr_url) paymentUrl=safeText(d.qr_url,1000);
    if(method==="upi" && d.upi_link) paymentUrl=safeText(d.upi_link,1000);
    try {
      const parsed=new URL(paymentUrl);
      if(parsed.protocol!=="https:" || !["gateway.anujbots.in"].includes(parsed.hostname) && !d.payment_url && !d.pay_url && !d.payment_link && !d.link && !d.qr_url && !d.upi_link)
        throw new Error("Invalid payment URL");
    } catch { return json({status:"error",error:"Provider did not return a valid HTTPS payment URL"},502); }
    if(!orderId || !paymentUrl) return json({status:"error",error:"Provider response is missing order/payment details"},502);
    const now=new Date();
    await (await store()).setJSON("payment:"+orderId,{
      order_id:orderId,amount,name,mobile,note,status:"PENDING",
      date:now.toISOString().slice(0,10),time:now.toISOString().slice(11,19)+" UTC",
      created_at:now.toISOString()
    });
    return json({status:"success",data:{payment_url:paymentUrl,order_id:orderId,qr_url:d.qr_url || ""}});
  } catch(e) {
    return json({status:"error",error:e.name==="TimeoutError"?"Payment provider timed out. Try again.":"Could not connect to payment provider"},502);
  }
};


export default async (request) => handler(await eventFromRequest(request));
