/**
 * Schema-driven validation. Isomorphic — the exact same code runs client-side
 * (before preview/generate) and server-side (before rendering), so the render
 * function can always trust its `params`.
 *
 * `validateParams` fills defaults for missing fields, coerces obvious types,
 * clamps numbers to range, and rejects anything illegal.
 */

import {
  Field,
  GradientValue,
  OneOfValue,
  ParamValue,
  Params,
  TemplateSchema,
} from "./types";

export interface ValidationResult {
  ok: boolean;
  value: Params;
  errors: string[];
}

const HEX_OR_RGBA =
  /^(#([0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})|rgba?\([^)]*\))$/;

function isColor(v: unknown): v is string {
  return typeof v === "string" && HEX_OR_RGBA.test(v.trim());
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

function validateField(
  field: Field,
  raw: ParamValue | undefined,
  errors: string[]
): ParamValue {
  const path = field.key;

  switch (field.type) {
    case "color": {
      if (raw === undefined) return field.default;
      if (!isColor(raw)) {
        errors.push(`${path}: "${String(raw)}" is not a valid color`);
        return field.default;
      }
      return raw;
    }

    case "boolean": {
      if (raw === undefined) return field.default;
      if (typeof raw !== "boolean") {
        errors.push(`${path}: expected boolean`);
        return field.default;
      }
      return raw;
    }

    case "number": {
      if (raw === undefined) return field.default;
      if (typeof raw !== "number" || Number.isNaN(raw)) {
        errors.push(`${path}: expected number`);
        return field.default;
      }
      return clamp(raw, field.min, field.max);
    }

    case "text": {
      if (raw === undefined) return field.default ?? "";
      if (typeof raw !== "string") {
        errors.push(`${path}: expected string`);
        return field.default ?? "";
      }
      if (field.maxLength && raw.length > field.maxLength) {
        return raw.slice(0, field.maxLength);
      }
      return raw;
    }

    case "select": {
      if (raw === undefined) return field.default;
      const allowed = field.options.map((o) => o.value);
      if (typeof raw !== "string" || !allowed.includes(raw)) {
        errors.push(`${path}: must be one of ${allowed.join(", ")}`);
        return field.default;
      }
      return raw;
    }

    case "asset": {
      // Assets arrive as data URIs (or null when not provided).
      if (raw === undefined || raw === null) return null;
      if (typeof raw !== "string" || !raw.startsWith("data:")) {
        errors.push(`${path}: expected a data URI`);
        return null;
      }
      return raw;
    }

    case "gradient": {
      const def = field.default;
      if (raw === undefined) return { ...def };
      const g = raw as Partial<GradientValue>;
      if (typeof g !== "object" || g === null) {
        errors.push(`${path}: expected gradient object`);
        return { ...def };
      }
      const value: GradientValue = {
        from: isColor(g.from) ? (g.from as string) : def.from,
        to: isColor(g.to) ? (g.to as string) : def.to,
        angle:
          typeof g.angle === "number"
            ? clamp(g.angle, 0, 360)
            : def.angle,
      };
      if (!isColor(g.from)) errors.push(`${path}.from: invalid color`);
      if (!isColor(g.to)) errors.push(`${path}.to: invalid color`);
      return value;
    }

    case "oneof": {
      const variants = Object.keys(field.variants);
      const incoming = raw as Partial<OneOfValue> | undefined;
      const variant =
        incoming && typeof incoming.variant === "string" &&
        variants.includes(incoming.variant)
          ? incoming.variant
          : field.default;

      if (
        incoming &&
        typeof incoming.variant === "string" &&
        !variants.includes(incoming.variant)
      ) {
        errors.push(
          `${path}: unknown variant "${incoming.variant}" (allowed: ${variants.join(", ")})`
        );
      }

      const nested = field.variants[variant];
      const values: Params = {};
      const incomingValues =
        (incoming && incoming.values) || ({} as Params);
      for (const sub of nested) {
        values[sub.key] = validateField(sub, incomingValues[sub.key], errors);
      }
      return { variant, values };
    }
  }
}

export function validateParams(
  schema: TemplateSchema,
  rawParams: Params = {}
): ValidationResult {
  const errors: string[] = [];
  const value: Params = {};

  for (const field of schema.fields) {
    value[field.key] = validateField(field, rawParams[field.key], errors);
  }

  return { ok: errors.length === 0, value, errors };
}
