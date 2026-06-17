/**
 * Small isomorphic helpers shared by template render functions.
 * No Node / DOM APIs allowed here.
 */

import { GradientValue, ScrapedMeta, Params, MetaBinding } from "./types";

/** Escape a string for safe interpolation into HTML text/attribute content. */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Build a CSS background value from a gradient param. */
export function gradientCss(g: GradientValue): string {
  return `linear-gradient(${g.angle}deg, ${g.from}, ${g.to})`;
}

/**
 * Resolve the effective value for a field, preferring a user param, then a
 * meta binding, then the supplied fallback. Used for text fields that can
 * prefill from scraped OG metadata.
 */
export function resolveText(
  params: Params,
  meta: ScrapedMeta,
  key: string,
  bindMeta: MetaBinding | undefined,
  fallback = ""
): string {
  const fromParam = params[key];
  if (typeof fromParam === "string" && fromParam.length > 0) return fromParam;
  if (bindMeta && typeof meta[bindMeta] === "string") {
    return meta[bindMeta] as string;
  }
  return fallback;
}

/** Serialize a record of CSS custom properties into a style string. */
export function cssVars(vars: Record<string, string | number>): string {
  return Object.entries(vars)
    .map(([k, v]) => `${k}: ${v};`)
    .join(" ");
}
