
import { createFileRoute } from "@tanstack/react-router";
import { CtaBand, Layout, PageHeader, seo } from "@/components/site/Layout";
import { Portrait } from "@/components/site/Portrait";

export const Route = createFileRoute("/apie")({
  head: () => seo(
    "Matematikos korepetitorė internetu – apie mane",
    "Vilniaus universiteto matematikos absolventė, fizikos mokytoja ir matematikos korepetitorė. Pedagoginė patirtis mokykloje, individualios ir interaktyvios pamokos 5–12 klasių mokiniams bei universitetų studentams."
  ),
  component: Page,
});

function Page() {
  return (
    <Layout>
      <PageHeader
        eyebrow="Apie mane"
        title="Matematika — mano kalba. Mokymas — mano darbas."
      />

      <section className="mx-auto grid max-w-6xl gap-12 px-5 py-16 md:grid-cols-[1fr_1.5fr] items-start">
        <Portrait />

        <div className="space-y-6 text-lg">
          <p>
            Esu įgijusi matematikos bakalauro laipsnį Vilniaus universiteto Matematikos ir informatikos fakultete, statistikos srityje. Turiu klinikinių duomenų statistinės analizės patirties, taip pat esu dirbusi tarptautinėje „Lidl“ įmonėje, kurioje analizavau duomenis ir dirbau produktų užsakymų planavimo srityje.
          </p>

          <p>
            Turiu pedagoginės patirties dirbant bendrojo ugdymo mokykloje fizikos mokytoja bei vedant individualias pamokas 5–12 klasių mokiniams ir universitetų studentams. Pamokose vertinu aiškumą, kantrybę ir struktūruotą mokymą. Akademines žinias derinu su šiuolaikiškais mokymo metodais, interaktyviomis užduotimis, žaidybiniais mokymosi elementais ir praktiniais pavyzdžiais.
          </p>

          <p>
            Siekiu, kad mokiniai ir studentai ne tik išmoktų spręsti uždavinius, bet ir suprastų jų sprendimo principus, ugdytų savarankišką mąstymą bei pasitikėjimą savo gebėjimais. Kiekvienam individualiai pritaikau mokymosi tempą, metodus ir užduotis pagal turimas žinias, poreikius bei tikslus.
          </p>
        </div>
      </section>

      <CtaBand />
    </Layout>
  );
}
