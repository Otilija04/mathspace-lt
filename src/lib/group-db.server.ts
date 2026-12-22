import mysql, {type Pool, type PoolConnection, type RowDataPacket} from "mysql2/promise";
import {randomUUID, randomBytes, createHash, timingSafeEqual, createHmac} from "node:crypto";
import type {Group} from "./group-types";
let pool:Pool|undefined;
function getPool(){
 const url=process.env["DATABASE_URL"];
 if(!url) throw new Error("Missing database configuration");
 return pool ??= mysql.createPool({uri:url,dateStrings:true,timezone:"Z",connectionLimit:5,multipleStatements:false});
}
type DB=Pool|PoolConnection;
async function rows<T>(db:DB,sql:string,params:(string|number|boolean|null)[]=[]):Promise<T[]> {
 const [result]=await db.execute<RowDataPacket[]>(sql,params);return result as T[];
}
async function exec(db:DB,sql:string,params:(string|number|boolean|null)[]=[]){await db.execute(sql,params);}
async function locked<T>(fn:(db:PoolConnection)=>Promise<T>):Promise<T>{
 const db=await getPool().getConnection();
 try{await db.beginTransaction(); const lock=await rows(db,"SELECT id FROM ms_mutex WHERE id=1 FOR UPDATE");if(lock.length!==1)throw new Error("Missing schema");const value=await fn(db);await db.commit();return value;}
 catch(e){await db.rollback();throw e;}finally{db.release();}
}
const groupCols="id,kind,first_date,last_date,starts,ends,price,open";
function normalize(g:Group):Group{return {...g,open:Boolean(g.open),price:Number(g.price)};}
const today=()=>new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Vilnius",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
const day=(date:string)=>Date.parse(date+"T00:00:00Z")/86400000;
export function scheduleConflict(a:Pick<Group,"first_date"|"last_date"|"starts"|"ends">,b:Pick<Group,"first_date"|"last_date"|"starts"|"ends">){
 if(a.starts.slice(0,5)>=b.ends.slice(0,5)||b.starts.slice(0,5)>=a.ends.slice(0,5))return false;
 const a0=day(a.first_date),b0=day(b.first_date);
 if((a0-b0)%7!==0)return false;
 return Math.max(a0,b0)<=Math.min(day(a.last_date),day(b.last_date));
}
async function count(db:DB,sql:string,params:(string|number|boolean|null)[]){return Number((await rows<{n:number}>(db,sql,params))[0]?.n||0);}
const occupied=(db:DB,id:string)=>count(db,"SELECT COUNT(*) n FROM ms_registrations WHERE group_id=? AND state IN ('pending','confirmed')",[id]);
export async function availability(){
 const groups=await rows<Group>(getPool(),`SELECT ${groupCols},
 GREATEST(0,5-(SELECT COUNT(*) FROM ms_registrations r WHERE r.group_id=g.id AND r.state IN ('pending','confirmed'))) remaining,
 (SELECT COUNT(*) FROM ms_registrations r WHERE r.group_id=g.id AND r.state='confirmed') confirmed
 FROM ms_groups g WHERE open=1 AND last_date>=? ORDER BY first_date,starts`,[today()]);
 return groups.map(g=>({...normalize(g),remaining:Number(g.remaining),confirmed:Number(g.confirmed)}));
}
export async function register(v:{group_id:string;student:string;email:string;phone:string;guardian:boolean}){
 return locked(async db=>{
  const [g]=await rows<Group>(db,"SELECT "+groupCols+" FROM ms_groups WHERE id=? FOR UPDATE",[v.group_id]);
  if(!g||!g.open||g.last_date<today())return "closed";
  const email=v.email.toLowerCase();
  if(await count(db,"SELECT COUNT(*) n FROM ms_registrations WHERE group_id=? AND student=? AND email=? AND state<>'cancelled'",[g.id,v.student,email]))return "received";
  if(await count(db,"SELECT COUNT(*) n FROM ms_registrations WHERE group_id=? AND created_at>CURRENT_TIMESTAMP-INTERVAL 1 MINUTE",[g.id])>=12)return "busy";
  if(await count(db,"SELECT COUNT(*) n FROM ms_registrations WHERE group_id=? AND email=? AND created_at>CURRENT_TIMESTAMP-INTERVAL 1 DAY",[g.id,email])>=5)return "busy";
  const state=await occupied(db,g.id)>=5?"waiting":"pending";
  await exec(db,"INSERT INTO ms_registrations(id,group_id,student,email,phone,guardian,price,state) VALUES(?,?,?,?,?,?,?,?)",[randomUUID(),g.id,v.student,email,v.phone,v.guardian,g.price,state]);
  return state;
 });
}
export async function adminData(){
 const [groups,registrations]=await Promise.all([rows<Group>(getPool(),"SELECT "+groupCols+" FROM ms_groups ORDER BY first_date DESC"),rows<Record<string,unknown>>(getPool(),"SELECT id,group_id,student,email,phone,guardian,price,state,created_at FROM ms_registrations ORDER BY created_at,id")]);
 return {groups:groups.map(normalize),registrations:registrations.map(r=>({...r,guardian:Boolean(r["guardian"])}))};
}
export async function saveGroup(v:Omit<Group,"id">&{id?:string|undefined}){
 if(day(v.last_date)<day(v.first_date)||day(v.last_date)-day(v.first_date)>366||v.ends<=v.starts)return "invalid";
 return locked(async db=>{
  if(v.id){
   const [old]=await rows<Group>(db,"SELECT "+groupCols+" FROM ms_groups WHERE id=? FOR UPDATE",[v.id]);
   if(!old)return "missing";
   if((old.kind!==v.kind||old.first_date!==v.first_date||old.last_date!==v.last_date||old.starts.slice(0,5)!==v.starts||old.ends.slice(0,5)!==v.ends)&&await count(db,"SELECT COUNT(*) n FROM ms_registrations WHERE group_id=? AND state<>'cancelled'",[v.id]))return "has_students";
  }
  if(v.open){
   const groups=await rows<Group>(db,"SELECT "+groupCols+" FROM ms_groups g WHERE open=1 OR EXISTS(SELECT 1 FROM ms_registrations r WHERE r.group_id=g.id AND r.state IN ('pending','confirmed'))");
   if(groups.some(g=>g.id!==v.id&&scheduleConflict(g,v)))return "overlap";
  }
  const p=[v.kind,v.first_date,v.last_date,v.starts,v.ends,v.price,v.open];
  if(v.id)await exec(db,"UPDATE ms_groups SET kind=?,first_date=?,last_date=?,starts=?,ends=?,price=?,open=? WHERE id=?",[...p,v.id]);
  else await exec(db,"INSERT INTO ms_groups(kind,first_date,last_date,starts,ends,price,open,id) VALUES(?,?,?,?,?,?,?,?)",[...p,randomUUID()]);
  return "ok";
 });
}
export async function changeRegistration(id:string,target:string){
 return locked(async db=>{
  const [r]=await rows<{group_id:string;state:string}>(db,"SELECT group_id,state FROM ms_registrations WHERE id=? FOR UPDATE",[id]);
  if(!r)return "missing";
  if(r.state===target)return "ok";
  if(target!=="cancelled"){
   const [g]=await rows<Group>(db,"SELECT "+groupCols+" FROM ms_groups WHERE id=?",[r.group_id]);
   if(!g?.open||g.last_date<today())return "closed";
   if(!((target==="confirmed"&&r.state==="pending")||(target==="pending"&&r.state==="waiting")))return "invalid";
   if(target==="pending"&&await occupied(db,r.group_id)>=5)return "full";
  }
  await exec(db,"UPDATE ms_registrations SET state=? WHERE id=?",[target,id]);return "ok";
 });
}
export async function deleteCancelled(id:string){return locked(async db=>{
 if(!await count(db,"SELECT COUNT(*) n FROM ms_registrations WHERE id=? AND state='cancelled'",[id]))return "invalid";
 await exec(db,"DELETE FROM ms_registrations WHERE id=? AND state='cancelled'",[id]);return "ok";
});}
export function passwordMatches(provided:string,expected:string){return timingSafeEqual(createHash("sha256").update(provided).digest(),createHash("sha256").update(expected).digest());}
function tokenHash(token:string){return createHmac("sha256",process.env["MS_ADMIN_PASSWORD"]||"").update(token).digest("hex");}
export async function login(email:string,password:string){
 return locked(async db=>{
  const [rate]=await rows<{attempts:number;expired:number}>(db,"SELECT attempts,window_start<UTC_TIMESTAMP()-INTERVAL 15 MINUTE expired FROM ms_login_rate WHERE id=1 FOR UPDATE");
  if(!rate)throw new Error("Missing schema");
  if(rate.expired)await exec(db,"UPDATE ms_login_rate SET attempts=0,window_start=UTC_TIMESTAMP() WHERE id=1");
  if(!rate.expired&&rate.attempts>=10)return {state:"busy" as const};
  const valid=passwordMatches(password,process.env["MS_ADMIN_PASSWORD"]||"")&&email.toLowerCase()===process.env["MS_ADMIN_EMAIL"]?.toLowerCase();
  if(!valid){await exec(db,"UPDATE ms_login_rate SET attempts=attempts+1 WHERE id=1");return {state:"invalid" as const};}
  const token=randomBytes(32).toString("hex");
  await exec(db,"DELETE FROM ms_admin_sessions WHERE expires_at<=UTC_TIMESTAMP()");
  await exec(db,"INSERT INTO ms_admin_sessions(token_hash,expires_at) VALUES(?,UTC_TIMESTAMP()+INTERVAL 1 HOUR)",[tokenHash(token)]);
  await exec(db,"UPDATE ms_login_rate SET attempts=0,window_start=UTC_TIMESTAMP() WHERE id=1");
  return {state:"ok" as const,token};
 });
}
export async function validSession(token:string|undefined){
 if(!token||!/^[a-f0-9]{64}$/.test(token))return false;
 return Boolean(await count(getPool(),"SELECT COUNT(*) n FROM ms_admin_sessions WHERE token_hash=? AND expires_at>UTC_TIMESTAMP()",[tokenHash(token)]));
}
export async function logout(token:string|undefined){if(token&&/^[a-f0-9]{64}$/.test(token))await exec(getPool(),"DELETE FROM ms_admin_sessions WHERE token_hash=?",[tokenHash(token)]);}
