const test = require("node:test");
const assert = require("node:assert/strict");
const { euroToCents, calculate } = require("./calculator.js");

test("bedragen met komma of punt worden exact in centen gelezen", () => {
  assert.equal(euroToCents("50,25"), 5025);
  assert.equal(euroToCents("0.5"), 50);
  assert.equal(euroToCents("100"), 10000);
});

test("ongeldige bedragen worden geweigerd", () => {
  for (const value of ["", "-1", "12,345", "NaN", "1.000,00"]) {
    assert.throws(() => euroToCents(value));
  }
});

test("arbeid, materiaal en btw worden berekend", () => {
  assert.deepEqual(calculate({ hours: 2, minutes: 30, rateCents: 5000, materialsCents: 10000, vatPercent: 21 }), {
    laborCents: 12500, materialsCents: 10000, subtotalCents: 22500, taxCents: 4725, totalCents: 27225
  });
});

test("afronding gebeurt op centen", () => {
  assert.equal(calculate({ hours: 0, minutes: 1, rateCents: 100, materialsCents: 0, vatPercent: 0 }).laborCents, 2);
});

test("ongeldige invoer wordt geweigerd", () => {
  const valid = { hours: 1, minutes: 0, rateCents: 5000, materialsCents: 0, vatPercent: 0 };
  for (const change of [{ minutes: 60 }, { hours: -1 }, { rateCents: NaN }, { vatPercent: 101 }, { hours: 1.5 }]) {
    assert.throws(() => calculate({ ...valid, ...change }));
  }
});
