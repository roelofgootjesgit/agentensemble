(function (root) {
  "use strict";

  function euroToCents(value) {
    const input = String(value).trim();
    if (!/^\d{1,6}([.,]\d{1,2})?$/.test(input)) {
      throw new Error("Vul een bedrag in met maximaal twee decimalen.");
    }
    const [whole, fraction = ""] = input.replace(",", ".").split(".");
    return Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  }

  function calculate({ hours, minutes, rateCents, materialsCents, vatPercent }) {
    for (const [name, value] of Object.entries({ hours, minutes, rateCents, materialsCents, vatPercent })) {
      if (!Number.isSafeInteger(value) || value < 0) throw new Error("Ongeldige invoer: " + name);
    }
    if (hours > 10000 || minutes > 59 || rateCents > 99999999 || materialsCents > 99999999 || vatPercent > 100) {
      throw new Error("Een waarde valt buiten het toegestane bereik.");
    }
    const totalMinutes = hours * 60 + minutes;
    const laborCents = Math.round(totalMinutes * rateCents / 60);
    const subtotalCents = laborCents + materialsCents;
    const taxCents = Math.round(subtotalCents * vatPercent / 100);
    return { laborCents, materialsCents, subtotalCents, taxCents, totalCents: subtotalCents + taxCents };
  }

  const api = { euroToCents, calculate };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.WerkbonCalculator = api;
})(globalThis);
