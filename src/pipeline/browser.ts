/**
 * Shared Puppeteer lifecycle.
 *
 * Designed for BOTH runtimes from the same code:
 *  - CLI: acquire -> work -> release -> shutdown in one short-lived process.
 *  - Web backend: a long-lived singleton with a warm page pool; shutdown only
 *    when the server stops, so requests never pay the launch cost.
 *
 * Callers just acquire()/release() and never need to know which runtime they're
 * in. That's what makes the "both CLI + web" target free of rework.
 */

import puppeteer, { Browser, Page } from "puppeteer";

export interface BrowserServiceOptions {
  /** Max pages kept warm in the pool (web backend benefit). */
  maxPoolSize?: number;
  /** Per-navigation / per-render timeout in ms. */
  timeoutMs?: number;
}

export class BrowserService {
  private browser: Browser | null = null;
  private launching: Promise<Browser> | null = null;
  private idle: Page[] = [];
  private readonly maxPoolSize: number;
  readonly timeoutMs: number;

  constructor(opts: BrowserServiceOptions = {}) {
    this.maxPoolSize = opts.maxPoolSize ?? 2;
    this.timeoutMs = opts.timeoutMs ?? 30_000;
  }

  private async ensureBrowser(): Promise<Browser> {
    if (this.browser) return this.browser;
    if (this.launching) return this.launching;
    this.launching = puppeteer
      .launch({
        headless: true,
        args: ["--no-sandbox", "--disable-setuid-sandbox"],
      })
      .then((b) => {
        this.browser = b;
        this.launching = null;
        return b;
      });
    return this.launching;
  }

  /** Check out a page (warm if available, otherwise freshly created). */
  async acquire(): Promise<Page> {
    const pooled = this.idle.pop();
    if (pooled && !pooled.isClosed()) return pooled;
    const browser = await this.ensureBrowser();
    const page = await browser.newPage();
    page.setDefaultNavigationTimeout(this.timeoutMs);
    page.setDefaultTimeout(this.timeoutMs);
    return page;
  }

  /** Return a page to the pool, or close it if the pool is full. */
  async release(page: Page): Promise<void> {
    if (page.isClosed()) return;
    if (this.idle.length < this.maxPoolSize) {
      try {
        // Reset state so the next consumer starts clean.
        await page.goto("about:blank");
        this.idle.push(page);
        return;
      } catch {
        // fall through to close
      }
    }
    await page.close().catch(() => undefined);
  }

  /** Tear everything down. CLI calls this before exit. */
  async shutdown(): Promise<void> {
    this.idle = [];
    if (this.browser) {
      await this.browser.close().catch(() => undefined);
      this.browser = null;
    }
  }
}

/** Process-wide singleton for the web backend (and convenient for the CLI). */
let shared: BrowserService | null = null;
export function getBrowserService(): BrowserService {
  if (!shared) shared = new BrowserService();
  return shared;
}
