/**
 * Orchestrator: ties the pipeline (capture, metadata, render, rasterize) to the
 * isomorphic templates. Used by both the CLI and the HTTP API.
 *
 * Flow (steps 3-6 from the architecture):
 *   resolve template -> validate params -> build context -> render HTML ->
 *   rasterize to PNG, once per output size (twitter + og).
 */

import { BrowserService } from "./pipeline/browser";
import { captureWithPage } from "./pipeline/capture";
import { scrapeMetaFromPage } from "./pipeline/metadata";
import { rasterize } from "./pipeline/rasterize";
import { bufferToDataUri } from "./pipeline/datauri";
import { getTemplate } from "./templates/registry";
import { validateParams } from "./templates/validate";
import {
  Params,
  ScrapedMeta,
  TemplateContext,
} from "./templates/types";

export interface CapturedSite {
  meta: ScrapedMeta;
  screenshots: { desktop?: string; mobile?: string }; // data URIs
}

export interface GenerateInput {
  url: string;
  templateId: string;
  params?: Params;
  /** Optional user-supplied logo as a data URI. */
  logo?: string | null;
}

export interface GeneratedImages {
  meta: ScrapedMeta;
  twitter: Buffer;
  og: Buffer;
}

/**
 * Capture a site once (screenshots + metadata) and hand back data URIs. The
 * Web UI calls this first, then renders previews entirely client-side from the
 * returned assets — no further server round-trips until final export.
 */
export async function captureSite(
  browser: BrowserService,
  url: string
): Promise<CapturedSite> {
  const page = await browser.acquire();
  try {
    const shots = await captureWithPage(page, url);
    const meta = await scrapeMetaFromPage(page, url);
    return {
      meta,
      screenshots: {
        desktop: shots.desktop ? bufferToDataUri(shots.desktop) : undefined,
        mobile: shots.mobile ? bufferToDataUri(shots.mobile) : undefined,
      },
    };
  } finally {
    await browser.release(page);
  }
}

/**
 * Produce the final twitter + og PNGs. Pass `prefetched` to reuse an earlier
 * capture (the web flow) and skip re-screenshotting.
 */
export async function generateImages(
  browser: BrowserService,
  input: GenerateInput,
  prefetched?: CapturedSite
): Promise<GeneratedImages> {
  const template = getTemplate(input.templateId);
  if (!template) {
    throw new Error(`Unknown template: ${input.templateId}`);
  }

  const { ok, value: params, errors } = validateParams(
    template.schema,
    input.params ?? {}
  );
  if (!ok) {
    throw new Error(`Invalid params: ${errors.join("; ")}`);
  }

  const site = prefetched ?? (await captureSite(browser, input.url));

  const baseCtx: Omit<TemplateContext, "output"> = {
    meta: site.meta,
    assets: {
      screenshots: site.screenshots,
      logo: input.logo ?? undefined,
    },
    config: template.config,
    params,
  };

  const twitterHtml = template.render({
    ...baseCtx,
    output: template.outputs.twitter,
  });
  const ogHtml = template.render({
    ...baseCtx,
    output: template.outputs.og,
  });

  const [twitter, og] = await Promise.all([
    rasterize(browser, twitterHtml, template.outputs.twitter),
    rasterize(browser, ogHtml, template.outputs.og),
  ]);

  return { meta: site.meta, twitter, og };
}
