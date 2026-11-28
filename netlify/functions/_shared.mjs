import { getStore } from "@netlify/blobs";
import crypto from "node:crypto";

export const json = (data, status=200, extra={}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type":"application/json; charset=utf-8", "cache-control":"no-store", ...extra }
  });

export const eventFromRequest = async (request) => {
  const url = new URL(request.url);
  return {
    httpMethod: request.method,
    queryStringParameters: Object.fromEntries(url.searchParams),
    body: await request.text(),
    headers: Object.fromEntries(request.headers.entries())
  };
};
export const store = () => getStore({ name:"saksham-gateway-payments", consistency:"strong" });
export const env = (key) => (process.env[key] || "").trim();
export const safeText = (v, max=120) => String(v ?? "").trim().slice(0,max);
export const validOrder = (v) => /^[A-Za-z0-9_-]{1,100}$/.test(v);

export function sign(value) {
  const secret=env("SESSION_SECRET");
  if(!secret) throw new Error("SESSION_SECRET is not configured");
  return crypto.createHmac("sha256",secret).update(value).digest("hex");
}
export function makeSession() {
  const exp=String(Date.now()+8*60*60*1000);
  const payload=Buffer.from(exp).toString("base64url");
  return `${payload}.${sign(payload)}`;
}
export function isAdmin(event) {
  const cookie=event.headers?.cookie || event.headers?.Cookie || "";
  const token=cookie.split(";").map(x=>x.trim()).find(x=>x.startsWith("sg_admin="))?.slice(9);
  if(!token) return false;
  const [payload,mac]=token.split(".");
  if(!payload || !mac || !/^\d+$/.test(Buffer.from(payload,"base64url").toString())) return false;
  const expected=sign(payload);
  try {
    return crypto.timingSafeEqual(Buffer.from(mac),Buffer.from(expected)) &&
      Number(Buffer.from(payload,"base64url").toString()) > Date.now();
  } catch { return false; }
}
export const cookieHeader = (token) => `sg_admin=${token}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=28800`;
