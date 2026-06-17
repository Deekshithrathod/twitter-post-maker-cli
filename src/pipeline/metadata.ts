/**
 * OG / Twitter metadata scraping. Runs against an already-loaded page so it
 * shares the single navigation with capture.ts.
 */

import { Page } from "puppeteer";
import { ScrapedMeta } from "../templates/types";

export async function scrapeMetaFromPage(
  page: Page,
  url: string
): Promise<ScrapedMeta> {
  const scraped = await page.evaluate(() => {
    const pick = (selectors: string[]): string | undefined => {
      for (const sel of selectors) {
        const el = document.querySelector(sel);
        const content =
          el?.getAttribute("content") ?? el?.textContent ?? undefined;
        if (content && content.trim()) return content.trim();
      }
      return undefined;
    };

    return {
      title: pick([
        'meta[property="og:title"]',
        'meta[name="twitter:title"]',
        "title",
      ]),
      description: pick([
        'meta[property="og:description"]',
        'meta[name="twitter:description"]',
        'meta[name="description"]',
      ]),
      siteName: pick(['meta[property="og:site_name"]']),
    };
  });

  return {
    url,
    title: scraped.title || hostnameOf(url),
    description: scraped.description,
    siteName: scraped.siteName || hostnameOf(url),
  };
}

function hostnameOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}
