import { json, env, makeSession, cookieHeader, eventFromRequest } from "./_shared.mjs";
const handler = async (request) => {
  if(request.httpMethod!=="POST") return json({error:"Method not allowed"},405,{Allow:"POST"});
  let body={}; try { body=JSON.parse(request.body||"{}"); } catch { return json({error:"Invalid request"},400); }
  const pass=env("DASH_PASS");
  if(!pass) return json({error:"DASH_PASS is not configured"},500);
  if(typeof body.password!=="string" || body.password.length>200 || body.password!==pass)
    return json({error:"Incorrect dashboard password"},401);
  try { return json({ok:true},200,{"set-cookie":cookieHeader(makeSession())}); }
  catch { return json({error:"SESSION_SECRET is not configured"},500); }
};


export default async (request) => handler(await eventFromRequest(request));
