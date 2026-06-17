/**
 * Template A — "Split Showcase" author-controlled design tokens.
 *
 * These are the values that establish the visual direction (the "Canva" side
 * of the hybrid model). They set defaults and constants the render function
 * consumes; the user-editable subset lives in schema.ts.
 */

import { TemplateConfig } from "../types";

export interface SplitShowcaseConfig extends TemplateConfig {
  fontFamily: string;
  titleSize: number; // px on the 1600x900 canvas
  titleColor: string;
  siteNameColor: string;
  panelGap: number; // px between the two device panels
  panelRadius: number; // px corner radius on screenshots
  padding: number; // outer padding
}

export const config: SplitShowcaseConfig = {
  fontFamily:
    "-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif",
  titleSize: 64,
  titleColor: "#ffffff",
  siteNameColor: "rgba(255,255,255,0.7)",
  panelGap: 48,
  panelRadius: 16,
  padding: 80,
};
