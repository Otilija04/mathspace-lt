import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { Layout, PageHeader } from "@/components/site/Layout";
import { groupDefaults, groupOffers } from "@/config/site";
import { groupRequest } from "@/lib/group-client";
import { scheduleLabel, type Group, type Registration } from "@/lib/group-types";

export const Route=createFileRoute("/admin")({head:()=>({meta:[{title:"Administravimas | MathSpace LT"},{name:"robots",content:"noindex,nofollow"}]}),component:Admin});
const field="mt-1 w-full rounded-lg border border-input bg-card p-3";
const btn="rounded-full bg-primary px-4 py-2 font-semibold text-primary-foreground disabled:opacity-50";
const states={pending:"Rezervuota",confirmed:"Patvirtinta",waiting:"Laukia",cancelled:"Atšaukta"};
function Admin(){
 const [signed,setSigned]=useState(false),[groups,setGroups]=useState<Group[]>([]),[registrations,setRegistrations]=useState<Registration[]>([]),[message,setMessage]=useState(""),[busy,setBusy]=useState(false),[edit,setEdit]=useState<Group|null>(null),[version,setVersion]=useState(0);
 async function load(){const data=await groupRequest<{groups:Group[];registrations:Registration[]}>("admin-data");setGroups(data.groups);setRegistrations(data.registrations);setSigned(true);}
 useEffect(()=>{void load().catch(()=>{});},[]);
 async function run(action:()=>Promise<void>){if(busy)return;setBusy(true);setMessage("");try{await action();}catch(e){setMessage((e as Error).message);}finally{setBusy(false);}}
 function login(e:FormEvent<HTMLFormElement>){e.preventDefault();const f=new FormData(e.currentTarget);void run(async()=>{await groupRequest("login",{email:f.get("email"),password:f.get("password")});await load();});}
 function save(e:FormEvent<HTMLFormElement>){e.preventDefault();const f=new FormData(e.currentTarget);void run(async()=>{await groupRequest("save-group",{id:edit?.id,kind:f.get("kind"),first_date:f.get("first_date"),last_date:f.get("last_date"),starts:f.get("starts"),ends:f.get("ends"),price:Number(f.get("price")),open:f.get("open")==="on"});await load();setEdit(null);setVersion(v=>v+1);setMessage("Grupė išsaugota.");});}
 function transition(r:Registration,target:"pending"|"confirmed"|"cancelled"){void run(async()=>{await groupRequest("change-registration",{id:r.id,target});await load();setMessage("Registracija atnaujinta.");});}
 return <Layout><PageHeader eyebrow="MathSpace LT" title="Administravimas" intro="Grupių tvarkaraščiai, registracijos ir laukiančiųjų sąrašas."/>
 <section className="mx-auto max-w-6xl px-5 py-10">
 {!signed?<form onSubmit={login} className="mx-auto max-w-md space-y-4 rounded-2xl border border-border bg-card p-6">
  <h2 className="text-2xl text-primary">Prisijungti</h2>
  <label className="block">El. paštas<input required name="email" type="email" autoComplete="username" className={field}/></label>
  <label className="block">Slaptažodis<input required name="password" type="password" autoComplete="current-password" className={field}/></label>
  <button className={btn} disabled={busy}>Prisijungti</button>
 </form>:<>
 <div className="flex flex-wrap justify-between gap-3 items-center mb-6"><h2 className="text-3xl text-primary">Grupės · {groups.length}</h2><button className="underline" onClick={()=>void run(async()=>{await groupRequest("logout",{});setSigned(false);setGroups([]);setRegistrations([]);})}>Atsijungti</button></div>
 <form key={edit?.id||version} onSubmit={save} className="rounded-2xl border border-border bg-card p-6">
  <h3 className="text-xl text-primary">{edit?"Redaguoti grupę":"Sukurti grupę"}</h3>
  <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
  <label>Programa<select className={field} name="kind" defaultValue={edit?.kind||"pupp"}>{groupOffers.map(o=><option key={o.id} value={o.id}>{o.grade} · {o.title}</option>)}</select></label>
  <label>Pirma pamokos data<input required name="first_date" type="date" defaultValue={edit?.first_date} className={field}/></label>
  <label>Paskutinė pamokos data<input required name="last_date" type="date" defaultValue={edit?.last_date} className={field}/></label>
  <label>Pradžia (LT laikas)<input required name="starts" type="time" defaultValue={edit?.starts.slice(0,5)} className={field}/></label>
  <label>Pabaiga (LT laikas)<input required name="ends" type="time" defaultValue={edit?.ends.slice(0,5)} className={field}/></label>
  <label>Kaina mokiniui (€)<input required name="price" type="number" min={1} max={200} step={1} defaultValue={edit?.price||groupDefaults.price} className={field}/></label>
  </div>
  <p className="mt-3 text-sm text-muted-foreground">Pamoka kartojasi kas savaitę pirmos datos savaitės dieną iki paskutinės datos. Individualius laikus patikrinkite savo kalendoriuje.</p>
  <label className="flex gap-2 items-center mt-4"><input type="checkbox" name="open" defaultChecked={edit?.open??true}/> Skelbti grupę ir priimti registracijas</label>
  <div className="mt-4 flex gap-3"><button className={btn} disabled={busy}>Išsaugoti</button>{edit&&<button type="button" className="underline" onClick={()=>{setEdit(null);setVersion(v=>v+1);}}>Atšaukti redagavimą</button>}</div>
 </form>
 <div className="mt-8 space-y-6">{groups.map(g=>{const rows=registrations.filter(r=>r.group_id===g.id);const occupied=rows.filter(r=>r.state==="pending"||r.state==="confirmed").length;const confirmed=rows.filter(r=>r.state==="confirmed").length;return <article key={g.id} className="rounded-2xl border border-border bg-card p-5">
  <div className="flex flex-wrap justify-between gap-3"><div><h3 className="text-xl text-primary">{groupOffers.find(o=>o.id===g.kind)?.grade} · {groupOffers.find(o=>o.id===g.kind)?.title}</h3><p className="mt-2 text-sm">{scheduleLabel(g)} · {g.price} €</p><p className="text-sm">{occupied}/5 vietų · {confirmed} patvirtinti · {g.open?(confirmed>=3?"Suformuota":"Formuojama"):"Uždaryta"}</p></div><button className="underline" onClick={()=>{setEdit(g);window.scrollTo({top:0,behavior:"smooth"});}}>Redaguoti</button></div>
  <div className="mt-4 space-y-3">{rows.map(r=><div key={r.id} className="border-t border-border pt-3 flex flex-wrap gap-3 justify-between items-center"><div className="min-w-0 break-all"><p className="font-semibold">{r.student} · {states[r.state]}</p><p className="text-sm">{r.email} {r.phone} · {r.price} €</p></div><div className="flex gap-2 flex-wrap">{r.state==="pending"&&<button disabled={busy} className={btn} onClick={()=>transition(r,"confirmed")}>Patvirtinti</button>}{r.state==="waiting"&&<button disabled={busy||occupied>=5} className={btn} onClick={()=>transition(r,"pending")}>Rezervuoti vietą</button>}{r.state==="cancelled"&&<button disabled={busy} className="underline text-destructive" onClick={()=>{if(window.confirm("Negrįžtamai pašalinti šios atšauktos registracijos kontaktus?"))void run(async()=>{await groupRequest("delete-registration",{id:r.id});await load();});}}>Ištrinti duomenis</button>}{r.state!=="cancelled"&&<button disabled={busy} className="underline text-destructive" onClick={()=>{if(window.confirm("Atšaukti registraciją ir atlaisvinti vietą?"))transition(r,"cancelled");}}>Atšaukti</button>}</div></div>)}</div>
 </article>;})}{!groups.length&&<p className="text-muted-foreground">Grupių dar nėra. Sukurkite pirmąją.</p>}</div>
 </>}
 {message&&<p role="status" className="mt-5 rounded-xl bg-secondary p-4">{message}</p>}
 </section></Layout>;
}
