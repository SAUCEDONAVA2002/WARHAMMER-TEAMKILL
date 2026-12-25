import { fact } from "./build";

export const FAR = fact("far", 'El objetivo está a más de 6"');
export const NEAR = fact("near", 'El objetivo está a 6" o menos');
export const CHARGED = fact("charged", "Cargó en esta activación");
export const STILL = fact("still", "En esta activación no cargó, retrocedió ni se reposicionó");
export const MOVED = fact("moved", "En esta activación se movió o usó Volar");
export const STORM = fact("storm", "Tu agente está por completo en tu TORMENTA");
export const SHADOW = fact("shadow", "Está en sombra");
export const SERMON = fact("sermon", "Le beneficia el Sermón");
export const INSPIRED = fact("inspired", "Está INSPIRANDO");
export const POISONED = fact("poisoned", "El objetivo ya tenía tu ficha de Veneno al empezar la acción");
export const TUNNEL = fact("tunnel", "Túnel", { dug: "Excavó en esta activación", inside: "Está en tu túnel" });
export const SPEED = fact("speed", "Velocidad", { "4": "4+", "7": "7+" });
export const TANK = fact("tank", "Tanque de Sangre", { half: "Medio", full: "Lleno" });
export const MATRIX = fact("matrix", "Está dentro de tu matriz");
export const CONTESTS = fact("contests", 'Está a 3" o menos del marcador elegido con el ardid');
