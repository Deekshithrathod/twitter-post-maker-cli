/**
 * HTTP API for the Web UI. Thin layer over the same pipeline the CLI uses.
 *
 *   GET  /api/templates      -> [{ id, name, description, outputs, schema, config }]
 *   POST /api/capture        -> { meta, screenshots }   (data URIs; cached by URL)
 *   POST /api/generate       -> { twitter, og } as data URIs
 *
 * Capture is the slow part (real browser screenshot), so it's cached and reused
 * by /generate. The browser is a warm singleton for the server's lifetime.
 */

import express, { Request, Response } from "express";
import { getBrowserService } from "./pipeline/browser";
import { bufferToDataUri } from "./pipeline/datauri";
import {
  CapturedSite,
  captureSite,
  generateImages,
} from "./render";
import { getTemplate, templates } from "./templates/registry";

const PORT = Number(process.env.PORT ?? 3001);
const CAPTURE_TTL_MS = 5 * 60 * 1000;

interface CacheEntry {
  site: CapturedSite;
  at: number;
}
const captureCache = new Map<string, CacheEntry>();

function getCached(url: string): CapturedSite | undefined {
  const hit = captureCache.get(url);
  if (!hit) return undefined;
  if (Date.now() - hit.at > CAPTURE_TTL_MS) {
    captureCache.delete(url);
    return undefined;
  }
  return hit.site;
}

function isHttpUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  try {
    const u = new URL(value);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

export function createApp() {
  const app = express();
  app.use(express.json({ limit: "10mb" }));

  app.get("/api/templates", (_req: Request, res: Response) => {
    res.json(
      templates.map((t) => ({
        id: t.id,
        name: t.name,
        description: t.description,
        outputs: t.outputs,
        schema: t.schema,
        config: t.config,
      }))
    );
  });

  app.post("/api/capture", async (req: Request, res: Response) => {
    const { url } = req.body ?? {};
    if (!isHttpUrl(url)) {
      return res.status(400).json({ error: "Valid http(s) url required" });
    }
    try {
      const site =
        getCached(url) ?? (await captureSite(getBrowserService(), url));
      captureCache.set(url, { site, at: Date.now() });
      res.json(site);
    } catch (err) {
      res.status(502).json({ error: messageOf(err) });
    }
  });

  app.post("/api/generate", async (req: Request, res: Response) => {
    const { url, templateId, params, logo } = req.body ?? {};
    if (!isHttpUrl(url)) {
      return res.status(400).json({ error: "Valid http(s) url required" });
    }
    if (!getTemplate(templateId)) {
      return res.status(400).json({ error: `Unknown template: ${templateId}` });
    }
    try {
      const { twitter, og, meta } = await generateImages(
        getBrowserService(),
        { url, templateId, params, logo },
        getCached(url)
      );
      res.json({
        meta,
        twitter: bufferToDataUri(twitter),
        og: bufferToDataUri(og),
      });
    } catch (err) {
      res.status(500).json({ error: messageOf(err) });
    }
  });

  return app;
}

function messageOf(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

// Start the server unless imported for testing.
if (require.main === module) {
  const app = createApp();
  const server = app.listen(PORT, () => {
    console.log(`API listening on http://localhost:${PORT}`);
  });
  const shutdown = async () => {
    server.close();
    await getBrowserService().shutdown();
    process.exit(0);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}
