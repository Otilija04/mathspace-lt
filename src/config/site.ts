
export const site = {
  name: "MathSpace LT",
  email: "info@mathspace.lt",
  phone: "+370 672 13122",
  facebookUrl: "https://www.facebook.com/search/top?q=MathSpace%20LT",
  facebookLabel: "MathSpace LT",
  /** Patvirtintos kainos eurais: individualioms pamokoms – valandos intervalas. */
  prices: {
    mokykla: { min: 25, max: 32 },
    algebra: { min: 32, max: 35 },
    analize: { min: 32, max: 35 },
    statistika: { min: 32, max: 35 },
    darbai: { min: 30, max: 35 },
  },
  /**
   * Calendly (ar kitos registracijos sistemos) nuoroda, pvz. "https://calendly.com/jusu-vardas/pamoka".
   * Tuščia = registracijos puslapyje rodomas aiškiai pažymėtas pavyzdys ir užklausos forma.
   */
  calendlyUrl: "https://calendly.com/mathspacelt/30min",
 photoUrl: "/portretas.jpg",
  formEndpoint: "",
};

export function formatPrice(price: { min: number; max: number }) {
  return `${price.min}–${price.max} €/val.`;
}

export const groupOffers = [
  { id: "pupp", title: "PUPP pasiruošimas", grade: "10 klasė", description: "Žinių spragų šalinimas, pagrindinių temų kartojimas ir PUPP tipo užduotys." },
  { id: "vbe11", title: "VBE pasiruošimas", grade: "11 klasė", description: "Sistemingas matematikos temų kartojimas ir egzamino tipo užduotys." },
  { id: "vbe12", title: "VBE pasiruošimas", grade: "12 klasė", description: "Egzamino uždavinių sprendimas, sudėtingų temų kartojimas ir pasiruošimo strategija." },
] as const;
export const groupDefaults = { price: 14, min: 3, max: 5 } as const;
