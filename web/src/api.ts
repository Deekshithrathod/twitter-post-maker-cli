import type {
  Params,
  ScrapedMeta,
  Size,
  TemplateSchema,
  TemplateConfig,
} from "@shared/types";

export interface TemplateSummary {
  id: string;
  name: string;
  description: string;
  outputs: { twitter: Size; og: Size };
  schema: TemplateSchema;
  config: TemplateConfig;
}

export interface CapturedSite {
  meta: ScrapedMeta;
  screenshots: { desktop?: string; mobile?: string };
}

export interface GenerateResult {
  meta: ScrapedMeta;
  twitter: string; // data URI
  og: string; // data URI
}

async function post<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || "Request failed");
  }
  return res.json() as Promise<T>;
}

export async function fetchTemplates(): Promise<TemplateSummary[]> {
  const res = await fetch("/api/templates");
  if (!res.ok) throw new Error("Failed to load templates");
  return res.json();
}

export function captureSite(url: string): Promise<CapturedSite> {
  return post<CapturedSite>("/api/capture", { url });
}

export function generate(
  url: string,
  templateId: string,
  params: Params,
  logo: string | null
): Promise<GenerateResult> {
  return post<GenerateResult>("/api/generate", {
    url,
    templateId,
    params,
    logo,
  });
}
