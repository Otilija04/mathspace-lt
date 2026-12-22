import { z } from "zod";
import * as db from "./group-db.server";

const signup = z.object({
 group_id:z.string().uuid(), student:z.string().trim().min(1).max(100),
 email:z.string().trim().email().max(254), phone:z.string().trim().max(40).default(""),
 guardian:z.boolean(), privacy:z.literal(true), website:z.string().max(0).optional()
});
const groupInput=z.object({
 id:z.string().uuid().optional(), kind:z.enum(["pupp","vbe11","vbe12"]),
 first_date:z.string().date(),last_date:z.string().date(),
 starts:z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),ends:z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
 price:z.number().int().min(1).max(200),open:z.boolean()
});
const config=()=>({ready:!!process.env["DATABASE_URL"] && !!process.env["MS_ADMIN_EMAIL"] && (process.env["MS_ADMIN_PASSWORD"]?.length||0)>=20,privacyReady:process.env["MS_PRIVACY_READY"]==="true"});
const json=(data:unknown,status=200,extra:Record<string,string>={})=>new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff",...extra}});
function cookie(req:Request) { return req.headers.get("cookie")?.split(";").map(s=>s.trim()).find(s=>s.startsWith("ms_session="))?.slice(11); }
const fail=(message:string,status=400)=>json({error:message},status);
export async function groupApi(req:Request):Promise<Response|null> {
 const path=new URL(req.url).pathname;
 if(!path.startsWith("/api/mathspace/")) return null;
 const c=config();
 if(!c.ready) return fail("Grupių sistema dar ruošiama. Kreipkitės el. paštu.",503);
 if(req.method!=="GET" && req.method!=="POST") return fail("Netinkamas metodas.",405);
 if(req.method==="POST") {
  const requestOrigin=new URL(req.url).origin;
  const allowed=[process.env["MS_SITE_ORIGIN"] || requestOrigin];
  if(!allowed.includes(req.headers.get("origin")||"")) return fail("Užklausa atmesta.",403);
  if(!req.headers.get("content-type")?.startsWith("application/json")) return fail("Netinkama užklausa.");
  if(Number(req.headers.get("content-length")||0)>8192) return fail("Užklausa per didelė.",413);
 }
 try {
  if(req.method==="GET" && path==="/api/mathspace/groups") return json({groups:await db.availability(),registrationOpen:c.privacyReady});
  if(req.method==="POST" && path==="/api/mathspace/register") {
   if(!c.privacyReady) return fail("Registracija dar neatidaryta.",503);
   const v=signup.parse(await readBody(req));
   const state=await db.register(v);
   if(state==="closed") return fail("Ši grupė nebepriima registracijų.",409);
   if(state==="busy") return fail("Per daug užklausų. Bandykite vėliau.",429);
   return json({state});
  }
  if(req.method==="POST" && path==="/api/mathspace/login") {
   const v=z.object({email:z.string().email().max(254),password:z.string().min(1).max(256)}).parse(await readBody(req));
   const result=await db.login(v.email,v.password);
   if(result.state==="busy")return fail("Per daug bandymų. Bandykite po 15 minučių.",429);
   if(result.state!=="ok")return fail("Neteisingi prisijungimo duomenys.",401);
   return json({ok:true},200,{"Set-Cookie":`ms_session=${result.token}; Path=/api/mathspace; HttpOnly; Secure; SameSite=Strict; Max-Age=3600`});
  }
  if(req.method==="POST" && path==="/api/mathspace/logout") {
   await db.logout(cookie(req));
   return json({ok:true},200,{"Set-Cookie":"ms_session=; Path=/api/mathspace; Secure; HttpOnly; SameSite=Strict; Max-Age=0"});
  }
  if(!await db.validSession(cookie(req))) return fail("Prisijunkite kaip administratorė.",401);
  if(path==="/api/mathspace/admin-data" && req.method==="GET") {
   return json(await db.adminData());
  }
  if(path==="/api/mathspace/save-group" && req.method==="POST") {
   const v=groupInput.parse(await readBody(req));
   const result=await db.saveGroup(v);
   if(result!=="ok") return fail(result==="overlap"?"Grupės laikas persidengia su kita grupe.":result==="has_students"?"Grupės tvarkaraščio keisti negalima, kol ji turi registracijų.":"Patikrinkite grupės duomenis.",409);
   return json({ok:true});
  }
  if(path==="/api/mathspace/change-registration" && req.method==="POST") {
   const v=z.object({id:z.string().uuid(),target:z.enum(["pending","confirmed","cancelled"])}).parse(await readBody(req));
   const result=await db.changeRegistration(v.id,v.target);
   if(result!=="ok") return fail(result==="full"?"Grupė jau pilna.":"Registracijos būsenos pakeisti negalima.",409);
   return json({ok:true});
  }
  if(path==="/api/mathspace/delete-registration" && req.method==="POST") {
   const v=z.object({id:z.string().uuid()}).parse(await readBody(req));
   const result=await db.deleteCancelled(v.id);
   if(result!=="ok") return fail("Pirmiausia atšaukite registraciją.",409);
   return json({ok:true});
  }
  return fail("Nerasta.",404);
 } catch(e) { if(e instanceof z.ZodError || e instanceof SyntaxError) return fail("Patikrinkite įvestus duomenis."); return fail("Nepavyko atlikti veiksmo. Bandykite vėliau.",503); }
}
async function readBody(req:Request) {
 const text=await req.text(); if(text.length>8192) throw new SyntaxError("too long");
 return JSON.parse(text);
}
