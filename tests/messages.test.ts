import { expect, test } from "vitest";
import en from "@messages/en.json";
import hi from "@messages/hi.json";
import mr from "@messages/mr.json";
import pa from "@messages/pa.json";
import ta from "@messages/ta.json";

const flat = (o: object, prefix = ""): [string, string][] =>
  Object.entries(o).flatMap(([k, v]) => (typeof v === "string" ? [[prefix + k, v] as [string, string]] : flat(v, `${prefix}${k}.`)));
const variables = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join();
const scripts = { hi: /[\u0900-\u097f]/, mr: /[\u0900-\u097f]/, ta: /[\u0b80-\u0bff]/, pa: /[\u0a00-\u0a7f]/ };

test.each(Object.entries({ hi, mr, ta, pa }))("%s is complete and in its own script", (locale, messages) => {
  const english = flat(en), translated = new Map(flat(messages));
  expect([...translated.keys()].sort()).toEqual(english.map(([k]) => k).sort());
  for (const [key, text] of english) {
    expect(variables(translated.get(key)!), key).toBe(variables(text));
    expect(translated.get(key)!.replace(/\{\w+\}/g, ""), key).toMatch(scripts[locale as keyof typeof scripts]);
  }
});
