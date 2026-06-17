/**
 * Site capture: URL -> screenshot buffers at the requested viewports.
 * Refactor of the original screenshots.ts — now returns buffers (no disk
 * writes), reuses the shared browser, and cleans up on every path.
 */

import { Page } from "puppeteer";
import { BrowserService } from "./browser";

export interface Viewport {
  width: number;
  height: number;
}

export interface CaptureResult {
  desktop?: Buffer;
  mobile?: Buffer;
}

export const DESKTOP_VIEWPORT: Viewport = { width: 1440, height: 900 };
export const MOBILE_VIEWPORT: Viewport = { width: 390, height: 844 };

/**
 * Capture desktop + mobile screenshots for a URL. Reuses a Page so the caller
 * can also scrape metadata from the same loaded document (see metadata.ts).
 */
export async function captureWithPage(
  page: Page,
  url: string
): Promise<CaptureResult> {
  await page.goto(url, { waitUntil: "networkidle2" });

  await page.setViewport(DESKTOP_VIEWPORT);
  const desktop = (await page.screenshot({
    type: "png",
    fullPage: false,
  })) as Buffer;

  await page.setViewport(MOBILE_VIEWPORT);
  const mobile = (await page.screenshot({
    type: "png",
    fullPage: false,
  })) as Buffer;

  return { desktop, mobile };
}

/** Convenience wrapper that manages the page lifecycle itself. */
export async function capture(
  browser: BrowserService,
  url: string
): Promise<CaptureResult> {
  const page = await browser.acquire();
  try {
    return await captureWithPage(page, url);
  } finally {
    await browser.release(page);
  }
}
