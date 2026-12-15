import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const source = readFileSync(new URL("../public/assets/ga4-clarity.js", import.meta.url), "utf8");

function run(url = "https://trackbaseline.com/", nav = {}, storage = {}, storageThrows = false) {
  const scripts = [];
  const win = {
    location: new URL(url),
    localStorage: {
      getItem: (k) => {
        if (storageThrows) throw new Error("denied");
        return k in storage ? storage[k] : null;
      },
    },
    addEventListener() {},
  };
  const doc = { createElement: () => ({}), head: { appendChild: (s) => scripts.push(s) } };
  vm.runInNewContext(source, { window: win, document: doc, navigator: { ...nav }, URL });
  return { win, scripts };
}

test("GA4/Clarity fails closed on non-prod, private paths, DNT, GPC, webdriver, opt-out, and storage errors", () => {
  for (const args of [
    ["https://localhost/"],
    ["http://trackbaseline.com/"],
    ["https://preview.example.com/"],
    ["https://trackbaseline.com/dashboard"],
    ["https://trackbaseline.com/admin"],
    ["https://trackbaseline.com/auth/login"],
    ["https://trackbaseline.com/api/data"],
    ["https://trackbaseline.com/", { globalPrivacyControl: true }],
    ["https://trackbaseline.com/", { doNotTrack: "1" }],
    ["https://trackbaseline.com/", { webdriver: true }],
    ["https://trackbaseline.com/", {}, { "asc-analytics-off": "1" }],
    ["https://trackbaseline.com/", {}, { datafast_ignore: "true" }],
    ["https://trackbaseline.com/", {}, {}, true],
  ]) {
    const res = run(...args);
    assert.equal(res.scripts.length, 0, JSON.stringify(args));
    assert.equal(res.win.dataLayer, undefined);
    assert.equal(res.win.clarity, undefined);
  }
});

test("GA4/Clarity loads both tags on allowed public pages", () => {
  const res = run("https://www.trackbaseline.com/docs/mcp");
  assert.equal(res.scripts.length, 2);
  assert.equal(res.scripts[0].src, "https://www.googletagmanager.com/gtag/js?id=G-4NNBY5G4EE");
  assert.equal(res.scripts[1].src, "https://www.clarity.ms/tag/zte03axmb7");
});
