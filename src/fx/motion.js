const query = window.matchMedia("(prefers-reduced-motion: reduce)");

/** Vrai si le visiteur a demandé à son système de limiter les animations. */
export function prefersReducedMotion() {
  return query.matches;
}
