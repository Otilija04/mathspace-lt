import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Layout, PageHeader, seo } from "@/components/site/Layout";
import { groupDefaults, groupOffers, site } from "@/config/site";
import { groupRequest } from "@/lib/group-client";
import { scheduleLabel, type Group } from "@/lib/group-types";

export const Route=createFileRoute("/registracija")({
 head:()=>seo("Registracija į matematikos pamokas internetu","Individualios pamokos ir PUPP bei VBE pasiruošimas 3–5 mokinių grupėse."),
 component:Page,
});
const field="mt-1 w-full rounded-lg border border-input bg-card p-3";
function Page(){
 const [groups,setGroups]=useState<Group[]>([]),[loading,setLoading]=useState(true),[error,setError]=useState(""),[enabled,setEnabled]=useState(false);
 const [selected,setSelected]=useState<Group|null>(null),[busy,setBusy]=useState(false),[result,setResult]=useState(""),[scrollRequest,setScrollRequest]=useState(0);
 const formRef=useRef<HTMLFormElement>(null);
 const formHeadingRef=useRef<HTMLHeadingElement>(null);
 useEffect(()=>{
  if(!selected||scrollRequest===0)return;
  const form=formRef.current;
  if(!form)return;
  const header=document.querySelector<HTMLElement>("header");
  const headerHeight=header?.getBoundingClientRect().height??0;
  const top=form.getBoundingClientRect().top+window.scrollY-headerHeight-16;
  formHeadingRef.current?.focus({preventScroll:true});
  window.scrollTo({top:Math.max(0,top),behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});
 },[selected,scrollRequest]);
 const selectGroup=(group:Group)=>{setSelected(group);setResult("");setScrollRequest(request=>request+1);};
 const refresh=async()=>{try{const data=await groupRequest<{groups:Group[];registrationOpen:boolean}>("groups");setGroups(data.groups);setEnabled(data.registrationOpen);setError("");}catch(e){setError((e as Error).message);setEnabled(false);}finally{setLoading(false);}};
 useEffect(()=>{void refresh();const timer=setInterval(()=>void refresh(),20000);return()=>clearInterval(timer);},[]);
 async function submit(e:FormEvent<HTMLFormElement>){
  e.preventDefault();if(!selected||busy)return;
  const f=new FormData(e.currentTarget);setBusy(true);setResult("");
  try{
   const r=await groupRequest<{state:string}>("register",{group_id:selected.id,student:f.get("student"),email:f.get("email"),phone:f.get("phone"),guardian:f.get("guardian")==="yes",privacy:f.get("privacy")==="on",website:f.get("website")||""});
   setResult(r.state==="waiting"?"Užklausa į laukiančiųjų sąrašą gauta. Susisieksiu, jei atsiras vieta.":r.state==="received"?"Jūsų registracija jau gauta.":"Vieta rezervuota. Susisieksiu dėl galutinio patvirtinimo; grupė vyksta surinkus bent 3 mokinius.");
   setSelected(null);await refresh();
  }catch(e){setResult((e as Error).message);await refresh();}finally{setBusy(false);}
 }
 return <Layout>
  <PageHeader eyebrow="Registracija" title="Pasirinkite pamokas" intro="Individualios pamokos arba pasiruošimas egzaminams mažose 3–5 mokinių grupėse."/>
  <section className="mx-auto max-w-6xl px-5 pt-10 pb-16">
   <h2 className="text-3xl text-primary">Grupinės matematikos pamokos</h2>
   <p className="mt-3 text-muted-foreground">14 € mokiniui už pamoką (jei konkrečiai grupei nenurodyta kita kaina). Registruojamasi į visą grupę, mokama už pamokas atskirai. Grupė vyksta surinkus bent 3 patvirtintus mokinius.</p>
   <div role="status" className="mt-4 text-sm text-muted-foreground">{loading?"Tikrinamos laisvos vietos…":error || (!enabled?"Registracija dar neatidaryta.": "")}</div>
   <div className="mt-6 grid gap-5 md:grid-cols-3">
    {groupOffers.map(offer=><article id={offer.id} key={offer.id} className="scroll-mt-24 rounded-2xl border border-border bg-card p-6">
     <p className="eyebrow">{offer.grade}</p><h3 className="mt-2 text-2xl text-primary">{offer.title}</h3>
     <p className="mt-3 text-sm text-muted-foreground">{offer.description}</p>
     {groups.filter(g=>g.kind===offer.id).map(g=><div key={g.id} className="mt-5 border-t border-border pt-5">
      <p className="font-semibold">{scheduleLabel(g)}</p><p className="mt-1 text-sm">{g.first_date} – {g.last_date}</p>
      <p className="mt-2 text-2xl text-primary">{g.price} € <span className="text-sm">/ pamoka</span></p>
      <p className="mt-2 text-sm">{g.confirmed!>=groupDefaults.min?"Grupė suformuota":"Grupė formuojama"} · {g.remaining===0?"Vietų nėra":`Liko ${g.remaining} iš 5 vietų`}</p>
      <button disabled={!enabled||busy} onClick={()=>selectGroup(g)} className="mt-3 w-full rounded-full bg-primary px-4 py-3 font-semibold text-primary-foreground disabled:opacity-50">{g.remaining===0?"Į laukiančiųjų sąrašą":"Registruotis"}</button>
     </div>)}
     {!groups.some(g=>g.kind===offer.id)&&<div className="mt-5"><p className="font-serif text-2xl text-primary">14 € / pamoka</p><p className="mt-2 text-sm text-muted-foreground">{loading||error?"Vietų informacija nepasiekiama.":"Grupės laikas dar nepaskelbtas."}</p><Link to="/kontaktai" className="mt-3 inline-block underline text-primary">Teirautis dėl grupės</Link></div>}
    </article>)}
   </div>
   {selected&&<form key={selected.id} ref={formRef} onSubmit={submit} className="mt-8 mx-auto max-w-2xl rounded-2xl border border-border bg-card p-6 space-y-4">
    <h3 ref={formHeadingRef} tabIndex={-1} className="text-2xl text-primary">{selected.remaining===0?"Laukiančiųjų sąrašas":"Registracija į grupę"}</h3>
    <p>{groupOffers.find(o=>o.id===selected.kind)?.grade} · {scheduleLabel(selected)}</p>
    <label className="block font-medium">Mokinio vardas<input name="student" required maxLength={100} className={field}/></label>
    <label className="block font-medium">Kontaktinis el. paštas (nepilnamečiui – tėvų / globėjo)<input name="email" type="email" required maxLength={254} className={field}/></label>
    <label className="block font-medium">Telefonas (nebūtina)<input name="phone" type="tel" maxLength={40} className={field}/></label>
    <label className="block font-medium">Kas registruoja mokinį?<select name="guardian" required className={field}><option value="">Pasirinkite</option><option value="yes">Tėvas, mama ar globėjas</option><option value="no">Pats pilnametis mokinys</option></select></label>
    <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true"/>
    <p className="text-sm text-muted-foreground">Registracijai administruoti naudojame tik pateiktus kontaktus ir grupės informaciją. Dėl duomenų ištaisymo ar ištrynimo rašykite {site.email}. Nepilnamečius registruoja tėvas ar globėjas.</p>
    <label className="flex items-start gap-2 text-sm"><input name="privacy" type="checkbox" required className="mt-1"/> Susipažinau su registracijos informacija ir pateikiu duomenis registracijai administruoti.</label>
    <div className="flex gap-3"><button type="submit" disabled={busy} className="rounded-full bg-primary px-5 py-3 font-semibold text-primary-foreground disabled:opacity-50">{busy?"Siunčiama…":"Pateikti registraciją"}</button><button type="button" onClick={()=>setSelected(null)} className="underline">Atšaukti</button></div>
   </form>}
   {result&&<p role="status" className="mt-5 rounded-xl bg-secondary p-4">{result}</p>}
  </section>
  <section className="mx-auto max-w-5xl px-5 pb-16">
   <h2 className="text-3xl text-primary">Individualios pamokos</h2>
   <p className="mt-3 text-muted-foreground">Pasirinkite laiką kalendoriuje arba pateikite individualią užklausą.</p>
   <Link to="/kontaktai" className="mt-5 inline-block rounded-full bg-primary px-6 py-3 text-primary-foreground font-semibold">Siųsti užklausą</Link>
   {site.calendlyUrl&&<iframe title="Individualių pamokų kalendorius" src={site.calendlyUrl} className="mt-6 h-[760px] w-full rounded-3xl border border-border bg-card" loading="lazy"/>}
  </section>
 </Layout>;
}
