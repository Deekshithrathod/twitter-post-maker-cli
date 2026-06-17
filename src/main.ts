#!/usr/bin/env node
/**
 * CLI entry. Same core journey as before — URL in, twitter_post.png + og.png
 * out — now with template selection and validated per-template params.
 *
 *   tp-cli gen -u https://example.com -T template-a -o ./out \
 *     --params '{"showMobile":false,"accent":"#22d3ee"}'
 */

import { promises as fs } from "fs";
import path from "path";
import { Command } from "commander";

import { BrowserService } from "./pipeline/browser";
import { bufferToDataUri } from "./pipeline/datauri";
import { generateImages } from "./render";
import {
  DEFAULT_TEMPLATE_ID,
  getTemplate,
  templates,
} from "./templates/registry";
import { Params } from "./templates/types";

const program = new Command();

program
  .name("tp-cli")
  .description("Create Twitter/OG preview images from a URL")
  .version("1.0.0");

program
  .command("templates")
  .description("list available templates")
  .action(() => {
    for (const t of templates) {
      console.log(`${t.id.padEnd(14)} ${t.name} — ${t.description}`);
    }
  });

program
  .command("gen")
  .description("generate preview images")
  .requiredOption("-u, --url <URL>", "URL of the website to feature")
  .option(
    "-T, --template <id>",
    "template id (see `tp-cli templates`)",
    DEFAULT_TEMPLATE_ID
  )
  .option("-o, --out-dir <path>", "output directory", "output")
  .option(
    "-p, --params <json>",
    "JSON object of template params",
    "{}"
  )
  .option("-l, --logo <path>", "path to a logo image to embed")
  .action(async (opts) => {
    const template = getTemplate(opts.template);
    if (!template) {
      console.error(
        `Unknown template "${opts.template}". Run \`tp-cli templates\`.`
      );
      process.exitCode = 1;
      return;
    }

    let params: Params;
    try {
      params = JSON.parse(opts.params);
    } catch {
      console.error("--params must be valid JSON");
      process.exitCode = 1;
      return;
    }

    let logo: string | undefined;
    if (opts.logo) {
      const buf = await fs.readFile(opts.logo);
      logo = bufferToDataUri(buf, mimeFromPath(opts.logo));
    }

    const browser = new BrowserService();
    try {
      console.log(`Capturing ${opts.url} …`);
      const { meta, twitter, og } = await generateImages(browser, {
        url: opts.url,
        templateId: template.id,
        params,
        logo,
      });

      const outDir = path.resolve(opts.outDir);
      await fs.mkdir(outDir, { recursive: true });
      const twitterPath = path.join(outDir, "twitter_post.png");
      const ogPath = path.join(outDir, "og.png");
      await fs.writeFile(twitterPath, twitter);
      await fs.writeFile(ogPath, og);

      console.log(`Title: ${meta.title}`);
      console.log(`✓ ${twitterPath}`);
      console.log(`✓ ${ogPath}`);
    } catch (err) {
      console.error(
        `Generation failed: ${err instanceof Error ? err.message : err}`
      );
      process.exitCode = 1;
    } finally {
      await browser.shutdown();
    }
  });

program.parseAsync(process.argv);

function mimeFromPath(p: string): string {
  const ext = path.extname(p).toLowerCase();
  if (ext === ".jpg" || ext === ".jpeg") return "image/jpeg";
  if (ext === ".svg") return "image/svg+xml";
  if (ext === ".webp") return "image/webp";
  return "image/png";
}
