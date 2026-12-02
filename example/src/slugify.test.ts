import { describe, expect, it } from "vitest";
import { slugify } from "./slugify";

describe("slugify", () => {
  it("joins words with hyphens", () => {
    expect(slugify("Hello World")).toBe("hello-world");
  });
  it("strips accents", () => {
    expect(slugify("Café Déjà Vu")).toBe("cafe-deja-vu");
  });
  it("collapses symbols and trims edges", () => {
    expect(slugify("  --Ship it!! (v2)--  ")).toBe("ship-it-v2");
  });
  it("returns an empty string for symbols only", () => {
    expect(slugify("!!!")).toBe("");
  });
});
