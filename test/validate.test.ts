import test from "node:test";
import assert from "node:assert/strict";

import { validateParams } from "../src/templates/validate";
import { templateA } from "../src/templates/template-a";
import { GradientValue, OneOfValue } from "../src/templates/types";

const schema = templateA.schema;

test("fills defaults for missing params", () => {
  const { ok, value } = validateParams(schema, {});
  assert.equal(ok, true);
  assert.equal(value.showTitle, true);
  assert.equal(value.accent, "#22d3ee");
  const bg = value.background as OneOfValue;
  assert.equal(bg.variant, "gradient");
  assert.equal((bg.values as Record<string, unknown>).angle, 135);
});

test("rejects an invalid color and falls back to default", () => {
  const { ok, value, errors } = validateParams(schema, {
    accent: "not-a-color",
  });
  assert.equal(ok, false);
  assert.equal(value.accent, "#22d3ee");
  assert.ok(errors.some((e) => e.includes("accent")));
});

test("clamps numbers to the field range", () => {
  const { value } = validateParams(schema, {
    background: { variant: "gradient", values: { angle: 999 } },
  });
  const bg = value.background as OneOfValue;
  assert.equal((bg.values as Record<string, unknown>).angle, 360);
});

test("selects the solid variant and validates its nested fields", () => {
  const { value } = validateParams(schema, {
    background: { variant: "solid", values: { color: "#abcdef" } },
  });
  const bg = value.background as OneOfValue;
  assert.equal(bg.variant, "solid");
  assert.equal((bg.values as Record<string, unknown>).color, "#abcdef");
});

test("rejects an unknown oneof variant", () => {
  const { ok, value, errors } = validateParams(schema, {
    background: { variant: "plaid", values: {} } as unknown as OneOfValue,
  });
  assert.equal(ok, false);
  assert.equal((value.background as OneOfValue).variant, "gradient");
  assert.ok(errors.some((e) => e.includes("plaid")));
});

test("truncates text past maxLength", () => {
  const long = "x".repeat(200);
  const { value } = validateParams(schema, { title: long });
  assert.equal((value.title as string).length, 80);
});

test("gradient fallback keeps defaults for invalid stops", () => {
  const { ok, value } = validateParams(schema, {
    background: {
      variant: "gradient",
      values: { from: "###", to: "#000000", angle: 45 },
    },
  });
  assert.equal(ok, false);
  const g = (value.background as OneOfValue).values as unknown as GradientValue;
  assert.equal(g.from, "#4f46e5"); // default kept
  assert.equal(g.to, "#000000"); // valid kept
  assert.equal(g.angle, 45);
});
