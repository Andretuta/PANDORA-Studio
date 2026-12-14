import { useEffect, useRef, useState } from "react";
import { ArrowLeft, PlayCircle, Wrench } from "lucide-react";
import { autoFixVariation, fetchAdsState, navigateTransition, patchVariation } from "./studioApi.js";
import AdPlayer from "./PreviewPlayer.jsx";
import AdInspector from "./InspectorPanel.jsx";

export default function AdEditorPage({ params, ir }) {
  const [state, setState] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [activeId, setActiveId] = useState(params?.id || "ad-02");
  const [saving, setSaving] = useState(false);
  const [renderStage, setRenderStage] = useState("");
  const [renderPct, setRenderPct] = useState(0);
  const saveTimerRef = useRef(null);

  useEffect(() => {
    let alive = true;
    setLoadError("");
    fetchAdsState()
      .then(data => {
        if (!alive) return;
        setState(data);
        const target = params?.id && data.variations.some(v => v.id === params.id)
          ? params.id
          : data.variations[1]?.id || data.variations[0]?.id;
        setActiveId(target);
      })
      .catch(err => {
        if (alive) setLoadError(err?.message || "Falha ao carregar o editor.");
      });
    return () => { alive = false; };
  }, [params?.id]);

  const variation = state?.variations?.find(v => v.id === activeId) || state?.variations?.[0];

  const handleLocalChange = patch => {
    if (!variation) return;
    const merged = {
      ...variation,
      ...patch,
      typography: { ...variation.typography, ...(patch.typography || {}) },
      layout: { ...variation.layout, ...(patch.layout || {}) },
      voice: { ...variation.voice, ...(patch.voice || {}) },
      audio: { ...variation.audio, ...(patch.audio || {}) },
    };
    setState(prev => ({
      ...prev,
      variations: prev.variations.map(v => (v.id === variation.id ? merged : v)),
    }));

    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    setSaving(true);
    saveTimerRef.current = setTimeout(() => {
      patchVariation(variation.id, patch)
        .then(res => {
          if (res.state) setState(res.state);
        })
        .finally(() => setSaving(false));
    }, 220);
  };

  const handleAutoFix = async () => {
    if (!variation) return;
    const res = await autoFixVariation(variation.id);
    if (res.state) setState(res.state);
  };

  const handleRenderSingle = () => {
    if (!variation) return;
    setRenderStage("Iniciando fila SSE...");
    setRenderPct(10);
    const es = new EventSource(`/api/studio/render-stream?ids=${encodeURIComponent(variation.id)}`);
    es.addEventListener("progress", e => {
      const d = JSON.parse(e.data);
      setRenderPct(d.pct);
      setRenderStage(`${d.code} · ${d.stage} (${d.pct}%)`);
    });
    es.addEventListener("skipped", e => {
      const d = JSON.parse(e.data);
      setRenderStage(`Bloqueado: ${d.reason}`);
      setRenderPct(0);
    });
    es.addEventListener("done", e => {
      const d = JSON.parse(e.data);
      if (d.state) setState(d.state);
      if (d.rendered > 0) setRenderStage("Exportado: 9:16 + 4:5 + poster.jpg + copy-meta.json");
      es.close();
    });
    es.onerror = () => es.close();
  };

  if (loadError) {
    return (
      <div className="st-page">
        <div className="st-panel-box" role="alert" style={{ alignItems: "flex-start" }}>
          <strong>Erro ao carregar editor ao vivo</strong>
          <p style={{ fontSize: 13, color: "var(--st-muted)" }}>{loadError}</p>
          <button type="button" className="st-btn st-btn-primary" onClick={() => navigateTransition(ir, "/")}>
            Voltar às Campanhas
          </button>
        </div>
      </div>
    );
  }

  if (!state || !variation) {
    return (
      <div className="st-page">
        <div className="st-panel-box">Carregando editor ao vivo...</div>
      </div>
    );
  }

  return (
    <div className="st-page">
      <header className="st-header">
        <div className="st-header-copy">
          <div className="st-breadcrumb">
            <button
              type="button"
              className="st-btn st-btn-sm st-btn-ghost"
              style={{ padding: "0 6px", height: 24 }}
              onClick={() => navigateTransition(ir, "/")}
            >
              <ArrowLeft className="ico-p" />
              Campanhas / Lote
            </button>
            <span>/</span>
            <span className="st-mono">{variation.code}</span>
          </div>
          <h1 className="st-title">{variation.nome}</h1>
          <p className="st-subtitle">
            Nível {variation.nivel} · {variation.template} · {variation.awareness} ({variation.framework})
            {saving ? " · Salvando..." : " · Alterações aplicadas ao vivo"}
          </p>
        </div>

        <div className="st-actions">
          <select
            className="st-select"
            aria-label="Trocar variação aberta no editor"
            value={variation.id}
            onChange={e => {
              setActiveId(e.target.value);
              navigateTransition(ir, `/ads/editor/${e.target.value}`);
            }}
          >
            {state.variations.map(v => (
              <option key={v.id} value={v.id}>
                {v.code} · {v.nome}
              </option>
            ))}
          </select>

          {!variation.qa?.canExport && (
            <button type="button" className="st-btn" onClick={handleAutoFix}>
              <Wrench className="ico-p" />
              Auto-Corrigir Gates
            </button>
          )}

          <button
            type="button"
            className="st-btn st-btn-primary"
            onClick={handleRenderSingle}
            disabled={!variation.qa?.canExport}
            title={!variation.qa?.canExport ? "Resolva os bloqueios dos Gates para renderizar" : "Exportar 9:16 + 4:5"}
          >
            <PlayCircle className="ico-p" />
            Exportar 9:16 + 4:5
          </button>
        </div>
      </header>

      {renderStage && (
        <div className="st-alert" role="status">
          <div style={{ display: "flex", flexDirection: "column", gap: 4, flex: 1 }}>
            <span className="st-mono" style={{ fontSize: 12 }}>{renderStage}</span>
            {renderPct > 0 && (
              <div className="st-progress-track" style={{ width: "100%" }}>
                <div className="st-progress-fill" style={{ width: `${renderPct}%` }} data-done={renderPct >= 100 ? "true" : "false"} />
              </div>
            )}
          </div>
          <button type="button" className="st-btn st-btn-sm st-btn-ghost" onClick={() => setRenderStage("")}>
            Fechar
          </button>
        </div>
      )}

      <div className="st-editor-grid">
        <AdPlayer
          variation={variation}
          clipLibrary={state.clipLibrary}
          proofRecordings={state.proofRecordings}
        />
        <AdInspector
          variation={variation}
          campaign={state.campaign}
          clipLibrary={state.clipLibrary}
          proofRecordings={state.proofRecordings}
          audioTracks={state.audioTracks}
          onChange={handleLocalChange}
          onAutoFix={handleAutoFix}
          onStateRefresh={setState}
        />
      </div>
    </div>
  );
}
