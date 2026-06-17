/**
 * Template A — "Split Showcase" user-editable controls.
 *
 * Note there are deliberately NO position/coordinate fields: the layout is
 * fixed, slots are toggled or restyled but never moved. That guarantees
 * consistent, high-quality output and keeps the UI from becoming a design tool.
 */

import { TemplateSchema } from "../types";

export const schema: TemplateSchema = {
  fields: [
    {
      key: "background",
      label: "Background",
      type: "oneof",
      default: "gradient",
      variants: {
        solid: [
          { key: "color", label: "Color", type: "color", default: "#0f172a" },
        ],
        gradient: [
          {
            key: "from",
            label: "From",
            type: "color",
            default: "#4f46e5",
          },
          { key: "to", label: "To", type: "color", default: "#ec4899" },
          {
            key: "angle",
            label: "Angle",
            type: "number",
            min: 0,
            max: 360,
            step: 1,
            unit: "deg",
            default: 135,
          },
        ],
      },
    },
    {
      key: "title",
      label: "Title",
      type: "text",
      maxLength: 80,
      bindMeta: "title",
    },
    {
      key: "accent",
      label: "Accent",
      type: "color",
      default: "#22d3ee",
    },
    {
      key: "showTitle",
      label: "Show title",
      type: "boolean",
      default: true,
    },
    {
      key: "showSiteName",
      label: "Show site name",
      type: "boolean",
      default: true,
    },
    {
      key: "showMobile",
      label: "Show mobile screenshot",
      type: "boolean",
      default: true,
    },
    {
      key: "logo",
      label: "Logo image",
      type: "asset",
      accept: "image/*",
      optional: true,
    },
  ],
};
