import assert from "node:assert/strict";
import { test } from "node:test";
import { CORE_ACTIONS, QUICK_RULES_SECTIONS, WEAPON_RULE_GLOSSARY } from "./glossary";

const rule = (key: string) => WEAPON_RULE_GLOSSARY[key]?.officialRule ?? "";
const section = (id: string) => JSON.stringify(QUICK_RULES_SECTIONS.find((s) => s.id === id));

test("Área alcanza a visibles desde el blanco principal y hereda su cobertura; Ráfaga elige blancos válidos", () => {
  assert.match(rule("Área"), /visible para él/);
  assert.match(rule("Área"), /aunque tenga orden de Ocultarse/);
  assert.match(rule("Área"), /si el blanco principal lo estaba/);
  assert.match(rule("Ráfaga"), /blancos válidos/);
  assert.match(rule("Ráfaga"), /no estén en la zona de control de tus agentes/);
  assert.doesNotMatch(rule("Ráfaga"), /ignorando/);
  assert.match(rule("Alcance"), /a los de Área no/);
});

test("Pesada impide moverse antes y después; Devastadora no gasta el crítico", () => {
  assert.match(rule("Pesada"), /ni moverse después/);
  assert.match(rule("Pesada"), /contraacción/);
  assert.match(rule("Devastadora"), /no se descarta/);
  assert.doesNotMatch(JSON.stringify(WEAPON_RULE_GLOSSARY.Devastadora), /mortales/);
});

test("herido es menos de la mitad, sin contar la mitad exacta", () => {
  assert.match(section("wounded"), /menos de la mitad de sus heridas/);
  assert.doesNotMatch(section("wounded"), /mitad o menos/);
});

test("cobertura, oscurecido y contraacción traen los límites oficiales", () => {
  assert.match(section("cover-obscured"), /A 2\\" o menos del atacante nunca/);
  assert.match(section("cover-obscured"), /el defensor elige una/);
  assert.match(section("counteract"), /no puede ser Guardia/);
  assert.ok(CORE_ACTIONS.find((a) => a.id === "shoot")?.restrictions.some((r) => r.includes("otro de tus agentes")));
});
