/**
 * Template registry. Add a template here to expose it to the CLI, the API,
 * and the Web UI — no other wiring required.
 */

import { Template } from "./types";
import { templateA } from "./template-a";

export const templates: Template[] = [templateA];

const byId = new Map<string, Template>(templates.map((t) => [t.id, t]));

export function getTemplate(id: string): Template | undefined {
  return byId.get(id);
}

export const DEFAULT_TEMPLATE_ID = templateA.id;
