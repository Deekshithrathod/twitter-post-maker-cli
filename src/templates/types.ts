/**
 * Shared, framework-free template contract.
 *
 * Everything in this file (and the rest of `src/templates`) must stay
 * ISOMORPHIC: no Node APIs (`fs`, `path`, `Buffer`) and no DOM APIs. These
 * modules are imported by the Node pipeline (Puppeteer export), the HTTP API
 * (validation) and the React SPA (instant client-side preview). One source of
 * truth keeps the live preview pixel-identical to the final export.
 */

export type Size = [width: number, height: number];

/* ------------------------------------------------------------------ *
 * Schema — drives the UI controls, validation, and render defaults.
 * ------------------------------------------------------------------ */

export type FieldType =
  | "color"
  | "gradient"
  | "oneof"
  | "boolean"
  | "select"
  | "number"
  | "text"
  | "asset";

/** Which scraped OG metadata value a field can prefill from. */
export type MetaBinding = "title" | "description" | "siteName";

interface FieldBase {
  key: string;
  label: string;
  type: FieldType;
  optional?: boolean;
  bindMeta?: MetaBinding;
}

export interface ColorField extends FieldBase {
  type: "color";
  default: string;
}

export interface GradientField extends FieldBase {
  type: "gradient";
  default: GradientValue;
}

export interface BooleanField extends FieldBase {
  type: "boolean";
  default: boolean;
}

export interface SelectField extends FieldBase {
  type: "select";
  options: { value: string; label: string }[];
  default: string;
}

export interface NumberField extends FieldBase {
  type: "number";
  min: number;
  max: number;
  step?: number;
  unit?: string;
  default: number;
}

export interface TextField extends FieldBase {
  type: "text";
  maxLength?: number;
  default?: string;
}

export interface AssetField extends FieldBase {
  type: "asset";
  /** mime hint for the file picker, e.g. "image/*" */
  accept?: string;
}

/** A discriminated union control: one active variant, each with its own fields. */
export interface OneOfField extends FieldBase {
  type: "oneof";
  variants: Record<string, Field[]>;
  default: string;
}

export type Field =
  | ColorField
  | GradientField
  | BooleanField
  | SelectField
  | NumberField
  | TextField
  | AssetField
  | OneOfField;

export interface TemplateSchema {
  fields: Field[];
}

/* ------------------------------------------------------------------ *
 * Parameter values produced/consumed by the controls.
 * ------------------------------------------------------------------ */

export interface GradientValue {
  from: string;
  to: string;
  angle: number;
}

export interface OneOfValue {
  variant: string;
  values: Record<string, ParamValue>;
}

export type ParamValue =
  | string
  | number
  | boolean
  | GradientValue
  | OneOfValue
  | null;

export type Params = Record<string, ParamValue>;

/* ------------------------------------------------------------------ *
 * Render context — the only input a template's render function gets.
 * ------------------------------------------------------------------ */

export interface ScrapedMeta {
  title: string;
  description?: string;
  siteName?: string;
  url: string;
}

/**
 * Assets are passed as `data:` URIs (not Buffers) so render functions stay
 * isomorphic — the same string works whether it ends up in a Puppeteer page
 * or an `<iframe srcdoc>` in the browser.
 */
export interface RenderAssets {
  screenshots: { mobile?: string; desktop?: string };
  favicon?: string;
  logo?: string;
}

export interface TemplateContext {
  meta: ScrapedMeta;
  assets: RenderAssets;
  /** Author-controlled design tokens (from the template's config). */
  config: TemplateConfig;
  /** Validated, defaults-filled user overrides. */
  params: Params;
  /** The size being rendered this pass (twitter or og). */
  output: Size;
}

/** Author-controlled design tokens. Loosely typed on purpose: each template
 *  defines its own shape. */
export type TemplateConfig = Record<string, unknown>;

/* ------------------------------------------------------------------ *
 * Template definition.
 * ------------------------------------------------------------------ */

export interface Template {
  id: string;
  name: string;
  description: string;
  outputs: { twitter: Size; og: Size };
  config: TemplateConfig;
  schema: TemplateSchema;
  /** Pure, isomorphic. Returns a full self-contained HTML document. */
  render: (ctx: TemplateContext) => string;
}
