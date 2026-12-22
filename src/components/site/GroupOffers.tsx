import { Link } from "@tanstack/react-router";
import { groupDefaults, groupOffers } from "@/config/site";

export function GroupOffers() {
  return <section className="mx-auto max-w-6xl px-5 py-16" aria-labelledby="grupes">
    <h2 id="grupes" className="text-4xl text-primary">Pasiruošimas egzaminams mažose grupėse</h2>
    <p className="mt-4 max-w-2xl text-muted-foreground">Mokykitės internetu 3–5 mokinių grupėje. Nuoseklus pasiruošimas, praktinės užduotys ir individualus dėmesys kiekvienam.</p>
    <div className="mt-8 grid gap-5 md:grid-cols-3">
      {groupOffers.map(offer => <article key={offer.id} className="flex flex-col rounded-2xl border border-border bg-card p-7">
        <p className="eyebrow">{offer.grade}</p>
        <h3 className="mt-2 text-2xl text-primary">{offer.title}</h3>
        <p className="mt-3 text-muted-foreground">{offer.description}</p>
        <p className="mt-auto pt-6 font-serif text-3xl font-semibold text-primary">{groupDefaults.price} € <span className="font-sans text-sm font-normal">/ mokiniui už pamoką</span></p>
        <p className="mt-2 text-sm text-muted-foreground">3–5 mokiniai · internetu</p>
        <Link to="/registracija" hash={offer.id} className="mt-5 rounded-full bg-primary px-5 py-3 text-center font-semibold text-primary-foreground hover:opacity-90">Registracija</Link>
      </article>)}
    </div>
  </section>;
}
