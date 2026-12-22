import { describe, expect, it } from "vitest";
import { groupDefaults, site } from "@/config/site";
import { pricedServices } from "@/components/site/data";

describe("Confirmed service prices", () => {
  it.each([
    ["mokykla", 25, 32],
    ["algebra", 32, 35],
    ["analize", 32, 35],
    ["statistika", 32, 35],
    ["darbai", 30, 35],
  ] as const)("uses the approved hourly interval for %s", (key, min, max) => {
    expect(site.prices[key]).toEqual({ min, max });
    expect(pricedServices.find((service) => service.key === key)?.price).toBe(`${min}–${max} €/val.`);
  });

  it("sets the group lesson price and capacity", () => {
    expect(groupDefaults).toEqual({ price: 14, min: 3, max: 5 });
    expect(pricedServices).toHaveLength(5);
  });
});
