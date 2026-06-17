/**
 * Template A — "Split Showcase" render function.
 *
 * Pure & isomorphic: takes a TemplateContext, returns a self-contained HTML
 * document. The very same output is screenshotted by Puppeteer for export and
 * dropped into an <iframe srcdoc> for the live browser preview, so what the
 * user tweaks is exactly what they download.
 */

import {
  GradientValue,
  MetaBinding,
  OneOfValue,
  Params,
  TemplateContext,
} from "../types";
import { config as defaultConfig, SplitShowcaseConfig } from "./config";
import { schema } from "./schema";
import { cssVars, escapeHtml, gradientCss, resolveText } from "../render-utils";

function backgroundCss(bg: OneOfValue | undefined): string {
  if (!bg) return "#0f172a";
  if (bg.variant === "solid") {
    const color = bg.values.color;
    return typeof color === "string" ? color : "#0f172a";
  }
  // gradient variant: values map directly onto a GradientValue
  const g: GradientValue = {
    from: (bg.values.from as string) ?? "#4f46e5",
    to: (bg.values.to as string) ?? "#ec4899",
    angle: (bg.values.angle as number) ?? 135,
  };
  return gradientCss(g);
}

function titleBinding(): MetaBinding | undefined {
  const f = schema.fields.find((x) => x.key === "title");
  return f?.bindMeta;
}

export function render(ctx: TemplateContext): string {
  const cfg = ctx.config as SplitShowcaseConfig;
  // Fall back to authored defaults for any token the context omits.
  const c: SplitShowcaseConfig = { ...defaultConfig, ...cfg };
  const params: Params = ctx.params;
  const [w, h] = ctx.output;

  const showTitle = params.showTitle !== false;
  const showSiteName = params.showSiteName !== false;
  const showMobile = params.showMobile !== false;

  const bg = backgroundCss(params.background as OneOfValue | undefined);
  const accent =
    typeof params.accent === "string" ? params.accent : "#22d3ee";

  const title = resolveText(
    params,
    ctx.meta,
    "title",
    titleBinding(),
    ctx.meta.title
  );
  const siteName = ctx.meta.siteName || hostnameOf(ctx.meta.url);

  const desktopShot = ctx.assets.screenshots.desktop;
  const mobileShot = ctx.assets.screenshots.mobile;
  // Logo can arrive via the schema's asset field (params) or a CLI flag (assets).
  const logo =
    ctx.assets.logo ??
    (typeof params.logo === "string" ? params.logo : undefined);

  // Scale design tokens defined on the 1600x900 canvas to the actual output.
  const scale = w / 1600;
  const vars = cssVars({
    "--w": `${w}px`,
    "--h": `${h}px`,
    "--accent": accent,
    "--title-size": `${Math.round(c.titleSize * scale)}px`,
    "--title-color": c.titleColor,
    "--sitename-color": c.siteNameColor,
    "--gap": `${Math.round(c.panelGap * scale)}px`,
    "--radius": `${Math.round(c.panelRadius * scale)}px`,
    "--pad": `${Math.round(c.padding * scale)}px`,
    "--font": c.fontFamily,
  });

  const desktopPanel = desktopShot
    ? `<div class="panel panel--desktop">
         <img src="${desktopShot}" alt="desktop screenshot" />
       </div>`
    : "";

  const mobilePanel =
    showMobile && mobileShot
      ? `<div class="panel panel--mobile">
           <img src="${mobileShot}" alt="mobile screenshot" />
         </div>`
      : "";

  const logoEl = logo
    ? `<img class="logo" src="${logo}" alt="logo" />`
    : "";

  const titleEl = showTitle
    ? `<h1 class="title">${escapeHtml(title)}</h1>`
    : "";

  const siteEl = showSiteName
    ? `<div class="sitename">
         <span class="dot"></span>${escapeHtml(siteName)}
       </div>`
    : "";

  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  html, body { width: var(--w); height: var(--h); }
  .stage {
    width: var(--w);
    height: var(--h);
    background: ${bg};
    font-family: var(--font);
    color: var(--title-color);
    padding: var(--pad);
    display: flex;
    align-items: center;
    gap: calc(var(--gap) * 1.5);
    overflow: hidden;
  }
  .copy { flex: 0 0 38%; display: flex; flex-direction: column; gap: 24px; }
  .logo { height: calc(var(--title-size) * 0.9); width: auto; object-fit: contain; }
  .title {
    font-size: var(--title-size);
    line-height: 1.08;
    font-weight: 800;
    letter-spacing: -0.02em;
  }
  .title::after {
    content: "";
    display: block;
    width: calc(var(--title-size) * 1.6);
    height: 6px;
    margin-top: 20px;
    border-radius: 6px;
    background: var(--accent);
  }
  .sitename {
    display: flex; align-items: center; gap: 12px;
    font-size: calc(var(--title-size) * 0.34);
    color: var(--sitename-color);
    font-weight: 600;
  }
  .dot {
    width: 12px; height: 12px; border-radius: 50%;
    background: var(--accent);
  }
  .panels { flex: 1; position: relative; height: 100%; }
  .panel {
    position: absolute;
    border-radius: var(--radius);
    overflow: hidden;
    box-shadow: 0 30px 80px rgba(0,0,0,0.45);
    background: #fff;
  }
  .panel img { display: block; width: 100%; height: 100%; object-fit: cover; object-position: top; }
  .panel--desktop {
    top: 50%;
    left: 0;
    transform: translateY(-50%);
    width: 78%;
    aspect-ratio: 16 / 10;
    border: 4px solid rgba(255,255,255,0.12);
  }
  .panel--mobile {
    bottom: 6%;
    right: 0;
    width: 22%;
    aspect-ratio: 9 / 16;
    border: 4px solid rgba(255,255,255,0.18);
  }
</style>
</head>
<body>
  <div class="stage" style="${vars}">
    <div class="copy">
      ${logoEl}
      ${titleEl}
      ${siteEl}
    </div>
    <div class="panels">
      ${desktopPanel}
      ${mobilePanel}
    </div>
  </div>
</body>
</html>`;
}

function hostnameOf(url: string): string {
  // Lightweight, dependency-free hostname extraction (URL may be absent in
  // some isomorphic contexts, so guard).
  const m = /^https?:\/\/([^/]+)/i.exec(url);
  return m ? m[1].replace(/^www\./, "") : url;
}
