/**
 * Inline SVG fallback data URIs for critical art slots.
 * Guarantees no broken image icons even if external assets fail to load.
 */

export function svgUri(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.trim())}`;
}

export const FALLBACKS: Record<string, string> = {
  'whale-standing': svgUri(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 480"><circle cx="160" cy="145" r="64" fill="#1E3A8A"/><circle cx="160" cy="150" r="44" fill="#FDE8DC"/><rect x="108" y="216" width="104" height="148" rx="14" fill="#0F172A"/></svg>`,
  ),
  'whale-chibi': svgUri(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><circle cx="64" cy="66" r="44" fill="#38BDF8" stroke="#0F172A" stroke-width="5"/><circle cx="64" cy="54" r="24" fill="#FDE8DC"/></svg>`,
  ),
  'whale-cutin': svgUri(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 320"><rect width="800" height="320" fill="#0B1226"/><circle cx="400" cy="160" r="108" fill="none" stroke="#38BDF8" stroke-width="4"/></svg>`,
  ),
  'boss-gpt': svgUri(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 220"><circle cx="110" cy="110" r="84" fill="#1E293B" stroke="#EAB308" stroke-width="5"/></svg>`,
  ),
};
