import { useEffect, useMemo, useState } from "react";
import { validateParams } from "@shared/validate";
import { getTemplate } from "@shared/registry";
import type { ParamValue, Params } from "@shared/types";
import {
  captureSite,
  fetchTemplates,
  generate,
  type CapturedSite,
  type GenerateResult,
  type TemplateSummary,
} from "./api";
import { ControlPanel } from "./components/ControlPanel";
import { Preview } from "./components/Preview";

export default function App() {
  const [templates, setTemplates] = useState<TemplateSummary[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");

  const [urlInput, setUrlInput] = useState("https://www.wikipedia.org/");
  const [capturedUrl, setCapturedUrl] = useState<string>("");
  const [site, setSite] = useState<CapturedSite | null>(null);
  const [capturing, setCapturing] = useState(false);

  // Raw params straight from the controls, keyed per template.
  const [rawParams, setRawParams] = useState<Params>({});

  const [generating, setGenerating] = useState(false);
  const [result, setResult] = useState<GenerateResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Load template catalog once.
  useEffect(() => {
    fetchTemplates()
      .then((t) => {
        setTemplates(t);
        if (t.length) setSelectedId(t[0].id);
      })
      .catch((e) => setError(e.message));
  }, []);

  // Reset params to the selected template's defaults whenever it changes.
  useEffect(() => {
    if (!selectedId) return;
    const tpl = getTemplate(selectedId);
    if (!tpl) return;
    setRawParams(validateParams(tpl.schema, {}).value);
    setResult(null);
  }, [selectedId]);

  // Resolve (defaults-fill + clamp) before preview/generate, exactly as the
  // server will — one validator, no drift.
  const resolvedParams = useMemo(() => {
    const tpl = getTemplate(selectedId);
    if (!tpl) return {} as Params;
    return validateParams(tpl.schema, rawParams).value;
  }, [selectedId, rawParams]);

  const selected = templates.find((t) => t.id === selectedId);

  const onCapture = async () => {
    setCapturing(true);
    setError(null);
    setResult(null);
    try {
      const s = await captureSite(urlInput);
      setSite(s);
      setCapturedUrl(urlInput);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setCapturing(false);
    }
  };

  const onParamChange = (key: string, value: ParamValue) =>
    setRawParams((prev) => ({ ...prev, [key]: value }));

  const onGenerate = async () => {
    if (!site) return;
    setGenerating(true);
    setError(null);
    try {
      const r = await generate(capturedUrl, selectedId, resolvedParams, null);
      setResult(r);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="app">
      <header>
        <h1>Twitter Post Maker</h1>
        <p>Generate Twitter &amp; Open Graph preview images from any URL.</p>
      </header>

      <section className="url-bar">
        <input
          type="url"
          value={urlInput}
          placeholder="https://example.com"
          onChange={(e) => setUrlInput(e.target.value)}
        />
        <button onClick={onCapture} disabled={capturing}>
          {capturing ? "Capturing…" : "Load site"}
        </button>
      </section>

      {error && <div className="error">{error}</div>}

      <div className="layout">
        <aside className="sidebar">
          <h2>Template</h2>
          <div className="gallery">
            {templates.map((t) => (
              <button
                key={t.id}
                className={t.id === selectedId ? "tile active" : "tile"}
                onClick={() => setSelectedId(t.id)}
                title={t.description}
              >
                {t.name}
              </button>
            ))}
          </div>

          {selected && (
            <>
              <h2>Customize</h2>
              <ControlPanel
                fields={selected.schema.fields}
                values={resolvedParams}
                onChange={onParamChange}
              />
            </>
          )}
        </aside>

        <main className="stage">
          <Preview templateId={selectedId} site={site} params={resolvedParams} />

          <div className="actions">
            <button onClick={onGenerate} disabled={!site || generating}>
              {generating ? "Generating…" : "Generate full-res"}
            </button>
          </div>

          {result && (
            <div className="results">
              <Download label="Twitter (1600×900)" name="twitter_post.png" uri={result.twitter} />
              <Download label="Open Graph (1200×630)" name="og.png" uri={result.og} />
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

function Download({
  label,
  name,
  uri,
}: {
  label: string;
  name: string;
  uri: string;
}) {
  return (
    <figure className="download">
      <img src={uri} alt={label} />
      <figcaption>
        <span>{label}</span>
        <a href={uri} download={name}>
          Download
        </a>
      </figcaption>
    </figure>
  );
}
