/**
 * Instant client-side preview. Renders the SAME isomorphic template function
 * the server uses into an <iframe srcdoc>, scaled to fit. No server round-trip
 * per tweak — capture happens once, every param change re-renders locally.
 */
import { useMemo } from "react";
import { getTemplate } from "@shared/registry";
import type { Params } from "@shared/types";
import type { CapturedSite } from "../api";

const PREVIEW_WIDTH = 640;

interface Props {
  templateId: string;
  site: CapturedSite | null;
  params: Params;
}

export function Preview({ templateId, site, params }: Props) {
  const template = getTemplate(templateId);

  const html = useMemo(() => {
    if (!template || !site) return "";
    return template.render({
      meta: site.meta,
      assets: { screenshots: site.screenshots },
      config: template.config,
      params,
      output: template.outputs.twitter,
    });
  }, [template, site, params]);

  if (!template) return null;

  const [w, h] = template.outputs.twitter;
  const scale = PREVIEW_WIDTH / w;

  if (!site) {
    return (
      <div className="preview preview--empty" style={{ width: PREVIEW_WIDTH }}>
        Load a URL to see the preview
      </div>
    );
  }

  return (
    <div
      className="preview"
      style={{ width: PREVIEW_WIDTH, height: h * scale }}
    >
      <iframe
        title="preview"
        srcDoc={html}
        width={w}
        height={h}
        style={{
          border: "none",
          transform: `scale(${scale})`,
          transformOrigin: "top left",
        }}
      />
    </div>
  );
}
