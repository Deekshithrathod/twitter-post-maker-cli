/**
 * HTML -> PNG buffer at an exact output size.
 *
 * Renders at 2x (deviceScaleFactor) for retina sharpness, then downscales to
 * the exact target dimensions with sharp. This is where sharp now earns its
 * keep — narrowed to crisp resizing rather than hand-rolled compositing.
 */

import sharp from "sharp";
import { Size } from "../templates/types";
import { BrowserService } from "./browser";

const SCALE = 2;

export async function rasterize(
  browser: BrowserService,
  html: string,
  [width, height]: Size
): Promise<Buffer> {
  const page = await browser.acquire();
  try {
    await page.setViewport({ width, height, deviceScaleFactor: SCALE });
    await page.setContent(html, { waitUntil: "networkidle0" });

    const raw = (await page.screenshot({
      type: "png",
      clip: { x: 0, y: 0, width, height },
    })) as Buffer;

    // The 2x screenshot is width*SCALE x height*SCALE; resize to exact target.
    return await sharp(raw)
      .resize({ width, height, fit: "fill" })
      .png()
      .toBuffer();
  } finally {
    await browser.release(page);
  }
}
