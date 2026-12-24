import assert from "node:assert/strict";
import { test } from "node:test";
import { actionsOf } from "../lib/operativeActions";
import { FACTION_MAP } from "./factions";

interface Sheet {
  rules: string[];
  strategy: string[];
  firefight: string[];
  /** Habilidades de cada agente y su coste en PA; null si es pasiva. */
  operatives: Record<string, Record<string, number | null>>;
}

/** Nombres copiados de las fichas oficiales (rama docs/reglas-oficiales, docs/reglas/equipos). */
const SHEETS: Record<string, Sheet> = {
  "battleclade": {
    rules: ["Red Noosférica"],
    strategy: ["Deber de Recuperación", "Encantamiento del Alma de Hierro", "Posesión Noosférica", "Adquisición Prioritaria"],
    firefight: ["Acceso Remoto", "Súplica Autoférrica", "Exorcismo de Sistema", "Sustitución Servil"],
    operatives: {
      "bc-technoarcheologist": { "Buscador de Arcanos Divinos": null, "Omniescáner": 1 },
      "bc-underseer": { "Acumulador Datacoronal": 1, "Anulación de Red": 1 },
      "bc-autoproxy": { "Ojo Aquiliano": null, "Mirada del Omnissiah": 1 },
      "bc-breacher": { "Brecha": 1 },
      "bc-technomedic": { "Matriz de Mecanosutura": null, "Reparación Expeditiva": 1 },
      "bc-combat-servitor": {},
      "bc-gun-servitor": {},
    },
  },
  "blades-of-khaine": {
    rules: ["Técnicas de Aspecto", "La Aflicción (Banshee)", "Grito que Roba (Banshee)", "Alarido que Mata (Banshee)", "Lluvia de Lágrimas (Banshee)", "Acrobacia (Banshee)", "Vigilancia del Vengador", "Inquebrantable, Inamovible (Vengador)", "Huracán Cortante (Vengador)", "Muerte de Mil Filos (Vengador)", "Furia de la Llama Moribunda (Vengador)", "Golpear y Desvanecerse (Escorpión)", "Ojo del Escorpión", "Acecho Paciente, Golpe Súbito (Escorpión)", "Golpes Despiadados (Escorpión)", "Uno con la Penumbra (Escorpión)"],
    strategy: ["Prevenidos", "Danza de la Muerte", "Aplomo Implacable", "Venganza de Khaine"],
    firefight: ["Viento de Filos", "Lluvia de Estrellas", "Luz Menguante", "Desdén"],
    operatives: {
      "bok-dire-avenger-exarch": { "Exarca": null, "Tácticas Defensivas": null, "Escudo Destellante": null },
      "bok-dire-avenger-warrior": { "Tácticas Defensivas": null },
      "bok-banshee-exarch": { "Exarca": null, "Máscara Banshee": null },
      "bok-banshee-warrior": { "Máscara Banshee": null },
      "bok-scorpion-exarch": { "Exarca": null, "Mandiblásters": null },
      "bok-scorpion-warrior": { "Mandiblásters": null },
    },
  },
  "brood-brothers": {
    rules: ["Fuego Cruzado"],
    strategy: ["Omnipresentes", "Alzamiento", "Atrincherados", "Devoción al Culto"],
    firefight: ["Coordinación Despiadada", "Lealtad Incondicional", "Idolatría", "Insidiosos"],
    operatives: {
      "bb-commander": { "Coordinar": null },
      "bb-patriarch": { "Depredador Alfa": null, "Monstruo": null, "A las Sombras": 1, "Control Mental": 2 },
      "bb-primus": { "Puño del Patriarca": null, "Cerebro": null, "Conspirar": 1 },
      "bb-magus": { "Líder Espiritual": null, "Sobrecarga Telepática": 1, "Asalto Mental": 1 },
      "bb-gunner": {},
      "bb-sapper": { "Desafío Final": null, "Granadero": null, "Explosivos": 1 },
      "bb-sniper": { "Posición Oculta": null },
      "bb-knife-fighter": { "Asesino": null, "Contraataque": null },
      "brood-brothers-agitator": { "Devoto": null, "Emisor Psiren": null },
      "brood-brothers-iconward": { "Icono del Culto": null, "Devoción a la Mente de Progenie": null },
      "brood-brothers-medic": { "¡Médico!": null, "Botiquín": 1 },
      "brood-brothers-trooper": { "Activación en Grupo": null },
      "brood-brothers-veteran": { "Resistente": null, "Guardaespaldas": null },
      "brood-brothers-vox-operator": { "Señal": 1, "Interferir": 1 },
      "brood-brothers-psychic-familiar": { "Pequeño": null, "Activación en Grupo": null, "Escurridizo": null },
    },
  },
  "canoptek-circle": {
    rules: ["Matriz de nodos obelisco"],
    strategy: ["Hiperescudo", "Repulsión criptogravítica", "Amplificación transdinámica", "Drenaje de almas"],
    firefight: ["Destello de escudo", "Respuesta nodal", "Animar nodos obelisco", "Siervo sacrificial"],
    operatives: {
      "canoptek-geomancer": { "Control de nodos": null, "Perturbación geomántica": 1, "Control canóptico": 1, "Brecha molecular": 1 },
      "canoptek-tomb-crawler": { "Destierro dimensional": null, "Centinela armado": null, "Firme": null },
      "canoptek-accelerator": { "Sobrecarga": 1, "Sobrecarga craneal": 1 },
      "canoptek-reanimator": { "Reanimar": null, "Haz de nanoescarabajos": 1 },
      "canoptek-warrior": { "Defensa agresiva": null, "Constructo prescindible": null, "Correteo incesante": null },
    },
  },
  "celestian-insidiants": {
    rules: ["Inspiración", "Martirio", "Bendiciones", "Armas de las cazadoras de brujas", "Antipsíquico"],
    strategy: ["Sospechar y eliminar", "Sufrimiento y sacrificio", "Determinación iracunda", "Resiliencia sagrada"],
    firefight: ["Gloria a las mártires", "Persecución inquebrantable", "Fe y furia", "Odio ferviente"],
    operatives: {
      "celestian-superior": { "Ejemplo sagrado": null, "Mentora espiritual": 1 },
      "celestian-reliquarius": { "Portaestandarte del simulacro": null, "Devoción": null },
      "celestian-censor": { "Portaestandarte": null, "Campo nulo": null, "Ritual anulador": 1 },
      "celestian-abjuror": { "Escudo": null, "Defensora sagrada": null },
      "celestian-denuncia": { "Exorcista acusadora": null, "Proclama sus hazañas": 1 },
      "celestian-insidiants-cremator": { "Pira inspiradora": null, "Torrente 0": null },
      "celestian-insidiants-mortisanctus": { "Ultimátum fanático": null, "Guardia de filo": null },
      "celestian-insidiants-warrior": { "Golpes inspirados": null },
    },
  },
};

test("reglas de facción y ardides coinciden con la ficha oficial", () => {
  for (const [factionId, sheet] of Object.entries(SHEETS)) {
    const { factionRules, ploys } = FACTION_MAP[factionId];
    assert.deepEqual(factionRules.map((rule) => rule.name), sheet.rules, `${factionId} reglas`);
    for (const kind of ["strategy", "firefight"] as const) {
      const names = ploys.filter((ploy) => ploy.kind === kind).map((ploy) => ploy.name);
      assert.deepEqual(names, sheet[kind], `${factionId} ${kind}`);
    }
    assert.equal(new Set(ploys.map((ploy) => ploy.id)).size, ploys.length, `${factionId} ids`);
  }
});

test("cada agente trae las habilidades de su ficha y sus acciones con su coste", () => {
  for (const [factionId, sheet] of Object.entries(SHEETS)) {
    const { operatives } = FACTION_MAP[factionId];
    assert.deepEqual(operatives.map((op) => op.id).sort(), Object.keys(sheet.operatives).sort(), factionId);
    for (const template of operatives) {
      const expected = sheet.operatives[template.id];
      const where = `${factionId}/${template.id}`;
      assert.deepEqual(template.rules.map((rule) => rule.name), Object.keys(expected), where);
      const actions = actionsOf(factionId, template);
      for (const [name, apCost] of Object.entries(expected)) {
        if (apCost === null) continue;
        const found = actions.filter((action) => action.name === name);
        assert.deepEqual(found.map((action) => action.apCost), [apCost], `${where} ${name}`);
      }
    }
  }
});
