import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { TOKENS } from "../data/tokens";
import type { CombatRollState, DiceDieResult, OperativeState, PlayerRecord, RoomRecord } from "../types/game";
import { combatTokens, soakFor } from "./combatTokens";

const operative = (id: string, playerId: string, change: Partial<OperativeState> = {}): OperativeState => ({
  id, roomId: "r", playerId, templateId: id, customName: id, role: "", maxWounds: 10, damage: 0, baseApl: 2, aplModifier: 0, apSpent: 0,
  orderState: "engage", activated: false, reacted: false, medicSavedThisRound: false, portraitUrl: "", sortOrder: 0, updatedAt: "", ...change,
});

const die = (id: string, kind: "crit" | "normal" | "fail", change: Partial<DiceDieResult> = {}): DiceDieResult => ({
  id, value: kind === "crit" ? 6 : kind === "normal" ? 4 : 1, isSuccess: kind !== "fail", isCrit: kind === "crit", cancelledBy: null, ...change,
});

const shot = (change: Partial<CombatRollState>): CombatRollState => ({
  id: "c", roomId: "r", mode: "shoot", attackerPlayerId: "me", defenderPlayerId: "foe", attackerOperativeId: "a", defenderOperativeId: "d",
  weaponName: "Arma", weaponRules: [], seed: "s", hitThreshold: 4, critThreshold: 6, saveThreshold: 4, dmgNormal: 3, dmgCrit: 4, piercing: 0,
  inCover: false, obscured: false, attackDice: [die("atk-0", "normal")], defenseDice: [], hotRoll: null, resolvedDamage: 3,
  hasCriticalBanner: null, status: "defense_ready", createdAt: "", ...change,
});

interface Sides {
  me?: string;
  foe?: string;
  a?: Partial<OperativeState>;
  d?: Partial<OperativeState>;
  gear?: string[];
}

const held = (id: string, playerId = "me", count = 1): Pick<OperativeState, "tokens"> => ({
  tokens: [{ id, playerId, count, round: 1, ready: true }],
});

/** Lo que gana cada uno: "d pm-poison", o "d -pm-poison" si la pierde. Con "?" lo que la app no puede saber. */
function gained(combat: CombatRollState, { me = "plague-marines", foe = "death-korps", a, d, gear = [] }: Sides = {}): string[] {
  const { changes, unsure } = combatTokens(combat, {
    players: [{ id: "me", factionId: me }, { id: "foe", factionId: foe }] as PlayerRecord[],
    operatives: [operative("a", "me", a), operative("d", combat.defenderPlayerId, d)],
    room: { round: 1, activeOperativeId: null } as RoomRecord,
    loadouts: { confirmed: [], revealed: { me: { choices: {}, equipment: gear } } },
  });
  const text = ({ carrier, def, by }: (typeof changes)[number]) =>
    `${carrier.id} ${by < 0 ? "-" : ""}${def.id}${Math.abs(by) > 1 ? ` x${Math.abs(by)}` : ""}`;
  return [...changes.map(text), ...unsure.map((change) => `?${text(change)}`)];
}

describe("Veneno de los Marines de Plaga", () => {
  const poison = { weaponRules: ["Veneno*"] };

  test("lo gana quien sufre daño y sigue en pie", () => {
    assert.deepEqual(gained(shot(poison)), ["d pm-poison"]);
    assert.deepEqual(gained(shot({ ...poison, resolvedDamage: 0 })), []);
    assert.deepEqual(gained(shot({ ...poison, resolvedDamage: 10 })), []);
    assert.deepEqual(gained(shot({ weaponRules: ["Tóxica*"] })), []);
  });

  test("un Marine de Plaga alcanzado por su propia Área no lo gana", () => {
    assert.deepEqual(gained(shot({ ...poison, defenderPlayerId: "me" })), []);
  });

  test("al replicar también lo pone, sobre quien atacó", () => {
    const fight = shot({
      mode: "fight",
      resolvedDamage: 0,
      attackDice: [die("atk-0", "fail", { setup: { reply: { name: "Cuchillo", dmgNormal: 3, dmgCrit: 4, rules: ["Veneno*"] } } })],
      defenseDice: [die("def-0", "normal")],
      meleePairs: [{ actor: "defender", action: "strike", dieId: "def-0", damageDealt: 3 }],
    });
    assert.deepEqual(gained(fight, { me: "death-korps", foe: "plague-marines" }), ["a pm-poison"]);
  });

  test("con dados de verdad basta el daño anotado", () => {
    const physical = { attackDice: [die("setup", "fail", { setup: { physical: { attacks: 4, replyAttacks: 0 } } })] };
    assert.deepEqual(gained(shot({ ...poison, ...physical })), ["d pm-poison"]);
    assert.deepEqual(gained(shot({ weaponRules: ["Aturdidor"], ...physical })), ["?d stunned"]);
  });
});

describe("Aturdidor", () => {
  test("lo pone un crítico retenido, aunque lo paren", () => {
    const stun = { weaponRules: ["Aturdidor"], resolvedDamage: 0 };
    assert.deepEqual(gained(shot({ ...stun, attackDice: [die("atk-0", "crit", { cancelledBy: "def-0" })] })), ["d stunned"]);
    assert.deepEqual(gained(shot({ ...stun, attackDice: [die("atk-0", "normal")] })), []);
    assert.deepEqual(gained(shot({ ...stun, attackDice: [die("atk-0", "crit", { cancelledBy: "obscured" })] })), []);
  });
});

test("espera a la siguiente activación si quien la recibe ya se activó o está atacando", () => {
  const change = (d: Partial<OperativeState>) =>
    combatTokens(shot({ weaponRules: ["Aturdidor"], attackDice: [die("atk-0", "crit")] }), {
      players: [{ id: "me", factionId: "kommandos" }, { id: "foe", factionId: "death-korps" }] as PlayerRecord[],
      operatives: [operative("a", "me"), operative("d", "foe", d)],
      room: { round: 1, activeOperativeId: null } as RoomRecord,
    }).changes[0];
  assert.deepEqual([change({}).ready, change({ activated: true }).ready], [true, false]);
});

test("toda ficha que se gana sola dice con qué", () => {
  for (const { id, gain } of TOKENS) {
    if (gain && ["damage", "crit", "retained", "alive"].includes(gain.on)) assert.ok(gain.rule || gain.weapon || gain.acting, id);
    if (gain?.on === "ward") assert.ok(gain.ward, id);
  }
});

const used = (id: string): Partial<DiceDieResult> => ({
  powers: [id],
  setup: { effects: { attacker: { powers: [{ id, name: id, text: "", cost: 0, action: { kind: "gain", rules: [] } }] } } },
});
const fray = (change: Partial<CombatRollState>): CombatRollState =>
  shot({ mode: "fight", defenseDice: [die("def-0", "normal")], meleePairs: [{ actor: "attacker", action: "strike", dieId: "atk-0", damageDealt: 3 }], ...change });

describe("fichas que gana quien abate", () => {
  const kill = { resolvedDamage: 10 };

  test("Inspiradora, solo si quien cae tenía 6 heridas o más", () => {
    const sisters = { me: "celestian-insidiants" };
    assert.deepEqual(gained(shot(kill), sisters), ["a ci-inspiring"]);
    assert.deepEqual(gained(shot(kill), { ...sisters, d: { maxWounds: 5 } }), []);
    assert.deepEqual(gained(shot({}), sisters), []);
    assert.deepEqual(gained(shot({ ...kill, defenderPlayerId: "me" }), sisters), []);
  });

  test("Ultimátum cumplido, solo si llevaba el tuyo aceptado", () => {
    const duel = { me: "celestian-insidiants", a: { templateId: "celestian-insidiants-mortisanctus", ...held("ci-inspiring") } };
    assert.deepEqual(gained(fray(kill), { ...duel, d: held("ci-ultimatum") }), ["a ci-ultimatum-won"]);
    assert.deepEqual(gained(fray(kill), duel), []);
  });

  test("Tanque de Sangre sube solo en combate; a distancia se pregunta, y lleno no sube más", () => {
    const gore = { me: "goremongers" };
    assert.deepEqual(gained(fray(kill), gore), ["a gm-tank"]);
    assert.deepEqual(gained(shot(kill), gore), ["?a gm-tank"]);
    assert.deepEqual(gained(fray(kill), { ...gore, a: held("gm-tank", "me", 2) }), []);
  });

  test("Trofeo macabro se pregunta, y solo con ese equipo", () => {
    assert.deepEqual(gained(shot(kill), { me: "nemesis-claw", gear: ["nc-grisly-trophy"] }), ["?a nc-trophy"]);
    assert.deepEqual(gained(shot(kill), { me: "nemesis-claw" }), []);
  });
});

describe("Fuego Cruzado", () => {
  const cult = { me: "brood-brothers" };

  test("la gana el objetivo que sigue en pie, y se acumula", () => {
    assert.deepEqual(gained(shot({ resolvedDamage: 0 }), cult), ["d bb-crossfire"]);
    assert.deepEqual(gained(shot({}), { ...cult, d: held("bb-crossfire", "me", 3) }), ["d bb-crossfire"]);
    assert.deepEqual(gained(shot({ resolvedDamage: 10 }), cult), []);
  });

  test("se gasta una por cada dado repetido con ella", () => {
    const again = { rerollPower: "bb-crossfire", rerolledFrom: 1 };
    const dice = [die("atk-0", "normal", { ...used("bb-crossfire"), ...again }), die("atk-1", "fail", again), die("atk-2", "normal")];
    assert.deepEqual(gained(shot({ attackDice: dice }), { ...cult, d: held("bb-crossfire", "me", 3) }), ["d bb-crossfire", "d -bb-crossfire x2"]);
  });
});

describe("Cabreo", () => {
  const nob = { templateId: "nobz-mob-boss-nob" };
  const grot = { templateId: "nobz-mob-bomb-grot" };

  test("lo gana quien participa en la tirada, menos los Grots", () => {
    assert.deepEqual(gained(shot({}), { foe: "nobz-mob", me: "death-korps", d: nob }), ["d nm-riled"]);
    assert.deepEqual(gained(shot({}), { me: "nobz-mob", a: nob }), ["a nm-riled"]);
    assert.deepEqual(gained(shot({}), { me: "nobz-mob", a: grot }), []);
  });

  test("se gasta al sumar 1D3 a un golpe, y no se recupera en esa tirada", () => {
    const spent = fray({ attackDice: [die("atk-0", "normal", used("nm-riled"))] });
    assert.deepEqual(gained(spent, { me: "nobz-mob", a: { ...nob, ...held("nm-riled") } }), ["a -nm-riled"]);
  });

  test("ignora daño normal, nunca el crítico, y solo si ya la llevaba", () => {
    const riled = operative("d", "foe", held("nm-riled", "foe"));
    const mixed = shot({ attackDice: [die("atk-0", "normal"), die("atk-1", "crit"), die("atk-2", "normal")], resolvedDamage: 10 });
    const soak = soakFor(mixed, "defender", riled);
    assert.deepEqual([soak?.damage, soak?.most], [10, 6]);
    assert.equal(soakFor(shot({ attackDice: [die("atk-0", "crit")] }), "defender", riled), null);
    assert.equal(soakFor(mixed, "defender", operative("d", "foe")), null);
    assert.equal(soakFor(mixed, "defender", operative("d", "foe", { tokens: [{ id: "nm-riled", playerId: "foe", count: 1, round: 1, ready: true, combatId: "c" }] })), null);
    const blows = [3, 5].map((damageDealt, i) => ({ actor: "attacker" as const, action: "strike" as const, dieId: `atk-${i}`, damageDealt }));
    assert.equal(soakFor(fray({ attackDice: [die("atk-0", "normal"), die("atk-1", "normal")], meleePairs: blows, resolvedDamage: 8 }), "defender", riled)?.most, 5);
  });
});

describe("fichas que gastan un arma o una defensa", () => {
  test("Empapado se quita al usar Llamas contra él; un crítico que hace daño lo prende", () => {
    const fire = { weaponRules: ["Llamas*"] };
    assert.deepEqual(gained(shot(fire), { me: "sanctifiers", d: held("san-doused") }), ["d -san-doused"]);
    assert.deepEqual(gained(shot({ ...fire, attackDice: [die("atk-0", "crit")] }), { me: "sanctifiers", d: held("san-doused") }), ["d san-blaze", "d -san-doused"]);
    assert.deepEqual(gained(shot({}), { me: "sanctifiers", d: held("san-doused") }), []);
  });

  test("Saco dorsal se gasta con la descarga venenosa; con Área se pregunta al acabar", () => {
    const sac = { me: "raveners", a: { templateId: "venomspitter", ...held("rav-dorsal-sac") } };
    assert.deepEqual(gained(shot({ weaponName: "Descarga venenosa" }), sac), ["a -rav-dorsal-sac"]);
    assert.deepEqual(gained(shot({ weaponName: "Descarga venenosa", weaponRules: ['Torrente 1"'] }), sac), ["?a -rav-dorsal-sac"]);
    assert.deepEqual(gained(shot({ weaponName: "Garras" }), sac), []);
  });

  test("Oubliex se apaga al frenar un golpe", () => {
    const night = { foe: "mandrakes", me: "death-korps", d: { templateId: "mandrakes-nightfiend" } };
    const warded = (by: number) => shot({ attackDice: [die("atk-0", "normal", { wards: [{ name: "Oubliex", by }] })] });
    assert.deepEqual(gained(warded(2), night), ["d mk-oubliex-off"]);
    assert.deepEqual(gained(warded(0), night), []);
  });

  test("Sangrado solo con las pistolas del Incitador", () => {
    const gore = { me: "goremongers", a: { templateId: "goremonger-inciter" } };
    assert.deepEqual(gained(shot({ weaponName: "Pistolas automáticas gemelas" }), gore), ["d gm-bleeding"]);
    assert.deepEqual(gained(shot({ weaponName: "Pistolas automáticas gemelas" }), { me: "goremongers" }), []);
  });
});

describe("fichas de los equipos desclasificados", () => {
  test("Frenesí: la gana quien iba a caer, y dura hasta que acabe su activación", () => {
    const herd = { foe: "fellgor-ravagers", me: "death-korps" };
    assert.deepEqual(gained(shot({ resolvedDamage: 10 }), herd), ["d fr-frenzy"]);
    assert.deepEqual(gained(shot({ resolvedDamage: 9 }), herd), []);
    const change = (d: Partial<OperativeState>) =>
      combatTokens(shot({ resolvedDamage: 10 }), {
        players: [{ id: "me", factionId: "death-korps" }, { id: "foe", factionId: "fellgor-ravagers" }] as PlayerRecord[],
        operatives: [operative("a", "me"), operative("d", "foe", d)],
        room: { round: 1, activeOperativeId: "d" } as RoomRecord,
      }).changes[0].ready;
    assert.deepEqual([change({}), change({ activated: true })], [true, false]);
  });

  test("Frenesí: la pierde con un crítico o con dos dados; un golpe solo en combate se pregunta", () => {
    const mad = { foe: "fellgor-ravagers", me: "death-korps", d: { damage: 9, ...held("fr-frenzy", "foe") } };
    const hits = (...kinds: ("crit" | "normal")[]) => ({ attackDice: kinds.map((kind, i) => die(`atk-${i}`, kind)) });
    assert.deepEqual(gained(shot(hits("crit")), mad), ["d -fr-frenzy"]);
    assert.deepEqual(gained(shot(hits("normal", "normal")), mad), ["d -fr-frenzy"]);
    assert.deepEqual(gained(shot(hits("normal")), mad), []);
    assert.deepEqual(gained(fray(hits("normal")), mad), ["?d -fr-frenzy"]);
  });

  test("Dolor: una por herir, una por abatir y dos si tenía 12 heridas; repetir gasta una sola", () => {
    const archon = { me: "hand-of-the-archon" };
    assert.deepEqual(gained(shot({ resolvedDamage: 6 }), archon), ["a hota-pain"]);
    assert.deepEqual(gained(shot({ resolvedDamage: 6 }), { ...archon, d: { damage: 6 } }), ["a hota-pain"]);
    assert.deepEqual(gained(shot({ resolvedDamage: 1 }), { ...archon, d: { damage: 6 } }), []);
    assert.deepEqual(gained(shot({ resolvedDamage: 3 }), archon), []);
    assert.deepEqual(gained(shot({ resolvedDamage: 12 }), { ...archon, d: { maxWounds: 12 } }), ["a hota-pain x2"]);
    const again = { rerollPower: "hota-pain", rerolledFrom: 1 };
    const dice = [die("atk-0", "normal", { ...used("hota-pain"), ...again }), die("atk-1", "fail", again)];
    assert.deepEqual(gained(shot({ attackDice: dice, resolvedDamage: 0 }), { ...archon, a: held("hota-pain", "me", 3) }), ["a -hota-pain"]);
  });

  test("Rencor: sobre quien abate a uno de los tuyos, también si lo hace replicando", () => {
    assert.deepEqual(gained(shot({ resolvedDamage: 10 }), { me: "death-korps", foe: "hearthkyn-salvagers" }), ["a hs-grudge"]);
    assert.deepEqual(gained(shot({}), { me: "death-korps", foe: "hearthkyn-salvagers" }), []);
  });

  test("Escudo protector se gasta al frenar un dado", () => {
    const warded = shot({ attackDice: [die("atk-0", "normal", { wards: [{ name: "Escudo protector", by: 3 }] })], resolvedDamage: 0 });
    assert.deepEqual(gained(warded, { me: "death-korps", foe: "corsair-voidscarred", d: held("cv-warding-shield", "foe") }), ["d -cv-warding-shield"]);
  });

  test("Crueldad humillante con cualquier daño; Quemamentes con un crítico que hace daño", () => {
    assert.deepEqual(gained(shot({ weaponRules: ["Crueldad humillante*"] }), { me: "void-dancer-troupe" }), ["d vd-cruelty"]);
    assert.deepEqual(gained(shot({ weaponRules: ["Quemamentes*"] }), { me: "warpcoven" }), []);
    assert.deepEqual(gained(shot({ weaponRules: ["Quemamentes*"], attackDice: [die("atk-0", "crit")] }), { me: "warpcoven" }), ["d wc-mindburn"]);
  });

  test("la Llamarada de las Novicias depende de un ardid: se pregunta", () => {
    const flamer = { weaponName: "Lanzallamas del Ministorum", attackDice: [die("atk-0", "crit")] };
    assert.deepEqual(gained(shot(flamer), { me: "novitiates" }), ["?d nov-blaze"]);
  });
});
