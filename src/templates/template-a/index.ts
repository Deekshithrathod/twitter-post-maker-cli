import { Template } from "../types";
import { config } from "./config";
import { schema } from "./schema";
import { render } from "./render";

export const templateA: Template = {
  id: "template-a",
  name: "Split Showcase",
  description:
    "A bold split layout: title and site name on the left, a large desktop screenshot with an inset mobile screenshot on the right. Solid or gradient background.",
  outputs: { twitter: [1600, 900], og: [1200, 630] },
  config,
  schema,
  render,
};
