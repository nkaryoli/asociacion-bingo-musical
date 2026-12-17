export const EMOCIONES = [
  { slug: "tristeza", nombre: "Tristeza", color: "#006effff" },
  { slug: "alegria", nombre: "Alegría", color: "#f0b810ff" },
  { slug: "rabia", nombre: "Rabia", color: "#dd1d17ff" },
  { slug: "calma", nombre: "Calma", color: "#00ffeaff" },
  { slug: "melancolia", nombre: "Melancolía", color: "#6500fcff" },
  { slug: "energia", nombre: "Energía", color: "#ff6a00ff" },
  { slug: "esperanza", nombre: "Esperanza", color: "#00b630ff" },
  { slug: "nostalgia", nombre: "Nostalgia", color: "#ad4a03ff" },
  { slug: "euforia", nombre: "Euforia", color: "#ff00a2ff" },
  { slug: "tension", nombre: "Tensión", color: "#bb5dfaff" },
  { slug: "ternura", nombre: "Ternura", color: "#fa8aadff" },
  { slug: "sorpresa", nombre: "Sorpresa", color: "#23adc5ff" },
];

export const TEMAS = [
  { slug: "videojuegos", nombre: "Videojuegos" },
  { slug: "cine", nombre: "Cine y series" },
  { slug: "anime", nombre: "Anime" },
  { slug: "pop", nombre: "Pop" },
  { slug: "electronica", nombre: "Electrónica" },
  { slug: "clasicos", nombre: "Clásicos" },
];

export const EMOCION_POR_SLUG = Object.fromEntries(
  EMOCIONES.map((e) => [e.slug, e]),
);