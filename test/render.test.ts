import test from "node:test";
import assert from "node:assert/strict";

import { templateA } from "../src/templates/template-a";
import { validateParams } from "../src/templates/validate";
import { Params, TemplateContext } from "../src/templates/types";

function ctx(params: Params, extra: Partial<TemplateContext> = {}): TemplateContext {
  const { value } = validateParams(templateA.schema, params);
  return {
    meta: {
      url: "https://www.example.com/",
      title: "Example Title",
      siteName: "Example",
    },
    assets: {
      screenshots: {
        desktop: "data:image/png;base64,DESKTOP",
        mobile: "data:image/png;base64,MOBILE",
      },
    },
    config: templateA.config,
    params: value,
    output: templateA.outputs.twitter,
    ...extra,
  };
}

test("renders a self-contained HTML document with the title", () => {
  const html = templateA.render(ctx({}));
  assert.match(html, /<!doctype html>/i);
  assert.match(html, /Example Title/);
  assert.match(html, /data:image\/png;base64,DESKTOP/);
});

test("gradient background produces a linear-gradient", () => {
  const html = templateA.render(
    ctx({
      background: {
        variant: "gradient",
        values: { from: "#111111", to: "#222222", angle: 90 },
      },
    })
  );
  assert.match(html, /linear-gradient\(90deg, #111111, #222222\)/);
});

test("solid background produces a flat color", () => {
  const html = templateA.render(
    ctx({ background: { variant: "solid", values: { color: "#abcdef" } } })
  );
  assert.match(html, /background: #abcdef/);
  assert.doesNotMatch(html, /linear-gradient/);
});

test("hiding the mobile screenshot omits the mobile panel element", () => {
  const shown = templateA.render(ctx({ showMobile: true }));
  const hidden = templateA.render(ctx({ showMobile: false }));
  // Check the rendered element, not the (always-present) CSS rule.
  assert.match(shown, /class="panel panel--mobile"/);
  assert.doesNotMatch(hidden, /class="panel panel--mobile"/);
});

test("hiding the title omits the title element", () => {
  const html = templateA.render(ctx({ showTitle: false }));
  assert.doesNotMatch(html, /class="title"/);
});

test("escapes HTML in the title to prevent injection", () => {
  const html = templateA.render(
    ctx({ title: '<script>alert(1)</script>' })
  );
  assert.doesNotMatch(html, /<script>alert/);
  assert.match(html, /&lt;script&gt;/);
});

test("uses the og output size when rendering the og variant", () => {
  const html = templateA.render(
    ctx({}, { output: templateA.outputs.og })
  );
  assert.match(html, /--w: 1200px/);
  assert.match(html, /--h: 630px/);
});
