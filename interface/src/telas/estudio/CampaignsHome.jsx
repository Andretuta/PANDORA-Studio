import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import {
  BookOpen,
  CheckCircle2,
  Grid,
  Layers,
  LayoutGrid,
  Play,
  Plus,
  Search,
  ShieldAlert,
  SlidersHorizontal,
  Table2,
  Trash2,
  Video,
  Wrench,
  X,
} from "lucide-react";
import { PRODUCTION_LEVELS, REFERENCE_AUTOPSY } from "../../studio/engine.js";
import {
  autoFixVariation,
  bulkApplyProof,
  bulkAutoFix,
  deleteVariation,
  fetchAdsState,
  generateAndromeda,
  navigateTransition,
} from "./studioApi.js";

const CLIP_GRADIENT = {
  P: "linear-gradient(165deg, #271a14 0%, #0e0c0d 100%)",
  M: "linear-gradient(165deg, #1b2434 0%, #0b0f15 100%)",
  B: "linear-gradient(165deg, #261b26 0%, #0d0d12 100%)",
  R: "linear-gradient(165deg, #162621 0%, #0a1010 100%)",
  H: "linear-gradient(165deg, #2c1e16 0%, #0d0d12 100%)",
  X: "linear-gradient(165deg, #20232b 0%, #0c0e12 100%)",
};

function captionDisplayColor(typo) {
  if (typo?.tiktokBox) return "#111111";
  if (!typo?.color || typo.color.toLowerCase() === "#111111" || typo.color.toLowerCase() === "#000000") {
    return "#ffffff";
  }
  return typo.color;
}

const STATUS_LABEL = {
  pronto: "Pronto 9:16 + 4:5",
  renderizando: "Renderizando",
  bloqueado: "Bloqueado no Lint",
  rascunho: "Rascunho",
};

export default function AdStudioHome({ ir }) {
  const [state, setState] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [viewMode, setViewMode] = useState("grade");
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("todos");
  const [topicInput, setTopicInput] = useState("Peças e Acessórios de Moto");
  const [selectedProofId, setSelectedProofId] = useState("proof-whats-motos");
  const [maskPhones, setMaskPhones] = useState(true);
  const [renderFeed, setRenderFeed] = useState("");
  const [rendering, setRendering] = useState(false);
  const [busy, setBusy] = useState(false);

  const contactDialogRef = useRef(null);
  const refDialogRef = useRef(null);
  const proofDialogRef = useRef(null);

  const loadState = () => {
    setLoadError("");
    return fetchAdsState()
      .then(data => {
        setState(data);
        setTopicInput(data.campaign?.nicho || "Peças e Acessórios de Moto");
        if (data.proofRecordings?.[0]?.id) setSelectedProofId(data.proofRecordings[0].id);
      })
      .catch(err => setLoadError(err?.message || "Falha ao conectar ao servidor local."));
  };

  useEffect(() => {
    let alive = true;
    fetchAdsState()
      .then(data => {
        if (!alive) return;
        setState(data);
        setTopicInput(data.campaign?.nicho || "Peças e Acessórios de Moto");
        if (data.proofRecordings?.[0]?.id) setSelectedProofId(data.proofRecordings[0].id);
      })
      .catch(err => {
        if (alive) setLoadError(err?.message || "Falha ao conectar ao servidor local.");
      });
    return () => { alive = false; };
  }, []);

  const variations = state?.variations || [];
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return variations.filter(v => {
      if (filterStatus !== "todos" && v.status !== filterStatus) return false;
      if (!q) return true;
      return (
        v.code.toLowerCase().includes(q) ||
        v.nome.toLowerCase().includes(q) ||
        v.template.toLowerCase().includes(q) ||
        v.awareness.toLowerCase().includes(q) ||
        (v.hookPhrase1 || "").toLowerCase().includes(q)
      );
    });
  }, [variations, search, filterStatus]);

  const metrics = useMemo(() => {
    const total = variations.length;
    const ready = variations.filter(v => v.status === "pronto").length;
    const blocked = variations.filter(v => !v.qa?.canExport).length;
    const passing = total - blocked;
    return { total, ready, blocked, passing };
  }, [variations]);

  const handleGenerateAndromeda = async () => {
    setBusy(true);
    try {
      const res = await generateAndromeda(topicInput);
      if (res.state) setState(res.state);
      setRenderFeed(`5 novos ângulos Andromeda criados para "${topicInput}".`);
    } finally {
      setBusy(false);
    }
  };

  const handleBulkAutoFix = async () => {
    setBusy(true);
    try {
      const res = await bulkAutoFix();
      if (res.state) setState(res.state);
      setRenderFeed("Todos os bloqueios de Lint, Policy, OCR e Safe Zone foram corrigidos.");
    } finally {
      setBusy(false);
    }
  };

  const handleApplyBulkProof = async () => {
    setBusy(true);
    try {
      const res = await bulkApplyProof(selectedProofId, maskPhones);
      if (res.state) setState(res.state);
      proofDialogRef.current?.close();
      setRenderFeed("Gravação de prova aplicada em massa com fatias A/B/C e tempos variados.");
    } finally {
      setBusy(false);
    }
  };

  const handleRenderQueue = () => {
    if (rendering) return;
    setRendering(true);
    setRenderFeed("Conectando à fila SSE de renderização...");
    const es = new EventSource("/api/studio/render-stream");

    es.addEventListener("progress", e => {
      const d = JSON.parse(e.data);
      setRenderFeed(`${d.code} · ${d.stage} (${d.pct}%)`);
      setState(prev =>
        prev
          ? {
              ...prev,
              variations: prev.variations.map(v =>
                v.id === d.id ? { ...v, status: d.status, renderProgress: d.pct } : v
              ),
            }
          : prev
      );
    });

    es.addEventListener("skipped", e => {
      const d = JSON.parse(e.data);
      setRenderFeed(`${d.code} pulado: ${d.reason}`);
    });

    es.addEventListener("done", e => {
      const d = JSON.parse(e.data);
      if (d.state) setState(d.state);
      setRenderFeed(
        d.rendered > 0
          ? `Lote concluído: ${d.rendered} criativo(s) exportados em 9:16 + 4:5 + poster.jpg + copy-meta.json.`
          : "Nenhum criativo liberado na fila (corrija os bloqueios de Gate antes de exportar)."
      );
      setRendering(false);
      es.close();
    });

    es.onerror = () => {
      setRendering(false);
      es.close();
    };
  };

  if (loadError) {
    return (
      <div className="st-page">
        <div className="st-panel-box" role="alert" style={{ alignItems: "flex-start" }}>
          <strong>Erro ao carregar campanhas</strong>
          <p style={{ fontSize: 13, color: "var(--st-muted)" }}>{loadError}</p>
          <button type="button" className="st-btn st-btn-primary" onClick={loadState}>
            Tentar novamente
          </button>
        </div>
      </div>
    );
  }

  if (!state) {
    return (
      <div className="st-page">
        <div className="st-panel-box">Carregando bancada de campanhas...</div>
      </div>
    );
  }

  return (
    <div className="st-page">
      {/* Cabeçalho da Bancada */}
      <header className="st-header">
        <div className="st-header-copy">
          <div className="st-breadcrumb">
            <span>AdStudio Local</span>
            <span>/</span>
            <span>Campanhas em Lote</span>
          </div>
          <h1 className="st-title">{state.campaign.nome}</h1>
          <p className="st-subtitle">
            {state.campaign.objetivo} · Formatos 9:16 (1080×1920) + 4:5 (1080×1350) · Master -14.0 LUFS
          </p>
        </div>

        <div className="st-actions">
          <button
            type="button"
            className="st-btn"
            onClick={() => refDialogRef.current?.showModal()}
          >
            <BookOpen className="ico-p" />
            Referências &amp; 5 Níveis
          </button>
          <button
            type="button"
            className="st-btn"
            onClick={() => contactDialogRef.current?.showModal()}
          >
            <Grid className="ico-p" />
            Folha de Contato QC
          </button>
          <button
            type="button"
            className="st-btn st-btn-primary"
            onClick={handleRenderQueue}
            disabled={rendering}
          >
            <Play className="ico-p" />
            {rendering ? "Renderizando Lote..." : "Rodar Fila (SSE)"}
          </button>
        </div>
      </header>

      {/* Faixa de Métricas Reais (zero placares inventados) */}
      <section className="st-kpi-strip" aria-label="Resumo da campanha">
        <div className="st-kpi-cell">
          <span className="st-kpi-label">Criativos no Lote</span>
          <span className="st-kpi-value" data-testid="kpi-total">{metrics.total}</span>
          <span className="st-kpi-note">Variações Andromeda</span>
        </div>
        <div className="st-kpi-cell">
          <span className="st-kpi-label">Aprovados nos 4 Gates</span>
          <span className="st-kpi-value" style={{ color: "var(--st-pass)" }}>{metrics.passing}</span>
          <span className="st-kpi-note">Anti-Slop · Policy · OCR · QA</span>
        </div>
        <div className="st-kpi-cell">
          <span className="st-kpi-label">Bloqueados no Lint</span>
          <span className="st-kpi-value" style={{ color: metrics.blocked ? "var(--st-block)" : "var(--st-text)" }}>
            {metrics.blocked}
          </span>
          <span className="st-kpi-note">Impedidos de subir em Ads</span>
        </div>
        <div className="st-kpi-cell">
          <span className="st-kpi-label">Prontos (9:16 + 4:5)</span>
          <span className="st-kpi-value" data-testid="kpi-ready">{metrics.ready}</span>
          <span className="st-kpi-note">Pacote MP4 + poster + copy</span>
        </div>
      </section>

      {/* Aviso real do Detector de Clones Andromeda */}
      {state.andromedaWarnings?.length > 0 && (
        <div className="st-alert st-alert-warn" role="alert">
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <strong style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
              <ShieldAlert className="ico-p" />
              Detector Andromeda: {state.andromedaWarnings.length} par(es) muito parecidos no lote
            </strong>
            {state.andromedaWarnings.slice(0, 3).map((w, idx) => (
              <span key={idx} style={{ fontSize: 12 }}>{w.message}</span>
            ))}
          </div>
        </div>
      )}

      {/* Feed de Progresso SSE / Ações */}
      {renderFeed && (
        <div className="st-alert" role="status" data-testid="render-status-banner">
          <span className="st-mono" style={{ fontSize: 12 }}>{renderFeed}</span>
          <button type="button" className="st-btn st-btn-sm st-btn-ghost" onClick={() => setRenderFeed("")}>
            Fechar
          </button>
        </div>
      )}

      {/* Barra de Ferramentas em Massa + Gerador Andromeda */}
      <div className="st-toolbar">
        <div className="st-toolbar-group">
          <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
            <Search className="ico-p" style={{ position: "absolute", left: 9, color: "var(--st-subtle)", pointerEvents: "none" }} />
            <input
              type="search"
              className="st-input"
              style={{ paddingLeft: 30, width: 220 }}
              placeholder="Buscar AD, gancho, formato..."
              aria-label="Filtrar variações"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>

          <div className="st-segmented" role="group" aria-label="Filtrar por estado">
            {[
              { id: "todos", label: "Todos" },
              { id: "pronto", label: "Prontos" },
              { id: "rascunho", label: "Rascunho" },
              { id: "bloqueado", label: "Bloqueados" },
            ].map(f => (
              <button
                key={f.id}
                type="button"
                aria-pressed={filterStatus === f.id}
                onClick={() => setFilterStatus(f.id)}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="st-segmented" role="group" aria-label="Modo de visualização">
            <button
              type="button"
              aria-pressed={viewMode === "grade"}
              onClick={() => setViewMode("grade")}
              style={{ display: "inline-flex", alignItems: "center", gap: 5 }}
            >
              <LayoutGrid className="ico-p" />
              Grade 9:16
            </button>
            <button
              type="button"
              aria-pressed={viewMode === "tabela"}
              onClick={() => setViewMode("tabela")}
              style={{ display: "inline-flex", alignItems: "center", gap: 5 }}
            >
              <Table2 className="ico-p" />
              Tabela
            </button>
          </div>
        </div>

        <div className="st-toolbar-group">
          <input
            type="text"
            className="st-input"
            style={{ width: 200 }}
            aria-label="Tema para gerar lote Andromeda"
            value={topicInput}
            onChange={e => setTopicInput(e.target.value)}
            placeholder="Tema da campanha..."
          />
          <button
            type="button"
            className="st-btn st-btn-sm"
            onClick={handleGenerateAndromeda}
            disabled={busy}
          >
            <Plus className="ico-p" />
            Gerar 5 Ângulos Andromeda
          </button>
          <button
            type="button"
            className="st-btn st-btn-sm"
            onClick={() => proofDialogRef.current?.showModal()}
          >
            <Video className="ico-p" />
            Aplicar Prova em Massa
          </button>
          {metrics.blocked > 0 && (
            <button
              type="button"
              className="st-btn st-btn-sm"
              onClick={handleBulkAutoFix}
              disabled={busy}
            >
              <Wrench className="ico-p" />
              Auto-Corrigir ({metrics.blocked})
            </button>
          )}
        </div>
      </div>

      {/* Grade Visual 9:16 (Storyboard) ou Tabela de Lote */}
      {viewMode === "grade" ? (
        filtered.length === 0 ? (
          <div className="st-panel-box" style={{ textAlign: "center", padding: "36px 16px", color: "var(--st-muted)" }}>
            Nenhuma variação encontrada neste filtro.
          </div>
        ) : (
          <section className="st-storyboard-grid" aria-label="Grade visual de criativos 9:16">
            {filtered.map((v, idx) => {
              const gateStatus = v.qa?.status || "PASS";
              const statusClass =
                v.status === "pronto"
                  ? "st-status-pass"
                  : v.status === "bloqueado"
                    ? "st-status-block"
                    : v.status === "renderizando"
                      ? "st-status-warn"
                      : "st-status-neutral";
              const clipKey = (v.clipId || "M")[0];
              const frameBg = CLIP_GRADIENT[clipKey] || CLIP_GRADIENT.M;

              return (
                <motion.article
                  key={v.id}
                  className="st-story-card"
                  data-testid={`variation-card-${v.code}`}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.22, delay: Math.min(idx * 0.035, 0.25), ease: [0.22, 1, 0.36, 1] }}
                >
                  <div className="st-story-stage">
                    <div className="st-mini-frame" style={{ background: frameBg }}>
                      <div className="st-mono" style={{ display: "flex", justifyContent: "space-between", fontSize: 9, color: "rgba(255,255,255,0.75)" }}>
                        <span style={{ color: "var(--st-accent)", fontWeight: 700 }}>{v.code}</span>
                        <span>N{v.nivel} · {v.cutSec}s</span>
                      </div>
                      <div
                        className="st-mini-caption"
                        data-tiktok-box={v.typography?.tiktokBox ? "true" : "false"}
                        style={{
                          fontFamily: `"${v.typography?.fontFamily || "Baloo 2"}", sans-serif`,
                          color: captionDisplayColor(v.typography),
                        }}
                      >
                        {v.hookPhrase1}
                      </div>
                      <div className="st-mini-cta" data-pill={v.ctaStyle === "link_pill" ? "true" : "false"}>
                        {v.ctaStyle === "link_pill" ? v.ctaText : v.barraTexto}
                      </div>
                    </div>
                  </div>

                  <div className="st-story-body">
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
                      <div style={{ minWidth: 0 }}>
                        <div className="st-row-title" style={{ fontSize: 13 }}>{v.nome}</div>
                        <div className="st-row-meta">
                          {v.awareness} · {v.framework} · {v.clipId}
                        </div>
                      </div>
                      <span
                        data-gate-status={gateStatus}
                        className={`st-status st-status-${gateStatus.toLowerCase()}`}
                        style={{ fontSize: 11 }}
                      >
                        <span className="st-dot" />
                        {gateStatus === "PASS" ? "4/4" : `BLOCK (${v.qa?.blockedCount})`}
                      </span>
                    </div>

                    <div className="st-mono" style={{ fontSize: 11, color: "var(--st-subtle)", display: "flex", justifyContent: "space-between", gap: 6 }}>
                      <span>{v.typography?.fontFamily}</span>
                      <span>{v.destination === "meta_ads" ? "Meta Ads" : "Orgânico"}</span>
                    </div>

                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6 }}>
                      <span className={`st-status ${statusClass}`} style={{ fontSize: 11 }}>
                        <span className="st-dot" />
                        {STATUS_LABEL[v.status] || v.status}
                      </span>
                      {v.qa?.issues?.[0] && (
                        <span className="st-mono" style={{ fontSize: 10, color: "var(--st-block)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: 115 }}>
                          {v.qa.issues[0].code}
                        </span>
                      )}
                    </div>

                    {(v.renderProgress > 0 || v.status === "renderizando") && (
                      <div className="st-progress-track">
                        <div
                          className="st-progress-fill"
                          style={{ width: `${v.renderProgress || 0}%` }}
                          data-done={v.renderProgress >= 100 ? "true" : "false"}
                        />
                      </div>
                    )}
                  </div>

                  <div className="st-story-foot">
                    <div style={{ display: "flex", gap: 6, alignItems: "center", flex: 1, minWidth: 0 }}>
                      {!v.qa?.canExport && (
                        <button
                          type="button"
                          className="st-btn st-btn-sm st-btn-primary"
                          style={{ flex: 1 }}
                          aria-label={`Corrigir bloqueios de ${v.code}`}
                          onClick={async () => {
                            const res = await autoFixVariation(v.id);
                            if (res.state) setState(res.state);
                          }}
                        >
                          <Wrench className="ico-p" />
                          Corrigir
                        </button>
                      )}
                      <button
                        type="button"
                        className="st-btn st-btn-sm"
                        style={{ flex: 1 }}
                        aria-label={`Abrir ${v.code} no Editor`}
                        onClick={() => navigateTransition(ir, `/ads/editor/${v.id}`)}
                      >
                        <SlidersHorizontal className="ico-p" />
                        Editor
                      </button>
                    </div>
                    <button
                      type="button"
                      className="st-btn st-btn-sm st-btn-ghost"
                      aria-label={`Excluir ${v.code}`}
                      onClick={async () => {
                        const res = await deleteVariation(v.id);
                        if (res.state) setState(res.state);
                      }}
                    >
                      <Trash2 className="ico-p" />
                    </button>
                  </div>
                </motion.article>
              );
            })}
          </section>
        )
      ) : (
      <div className="st-table-wrap">
        <table className="st-table">
          <thead>
            <tr>
              <th style={{ width: 88 }}>Código</th>
              <th>Criativo &amp; Gancho (Frame 0)</th>
              <th style={{ width: 190 }}>Nível · Formato</th>
              <th style={{ width: 135 }}>Ângulo</th>
              <th style={{ width: 145 }}>4 Gates QA</th>
              <th style={{ width: 155 }}>Status / Saída</th>
              <th style={{ width: 185, textAlign: "right" }}>Ações</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ textAlign: "center", padding: "32px 16px" }}>
                  Nenhuma variação encontrada neste filtro.
                </td>
              </tr>
            ) : (
              filtered.map(v => {
                const gateStatus = v.qa?.status || "PASS";
                const statusClass =
                  v.status === "pronto"
                    ? "st-status-pass"
                    : v.status === "bloqueado"
                      ? "st-status-block"
                      : v.status === "renderizando"
                        ? "st-status-warn"
                        : "st-status-neutral";

                return (
                  <tr key={v.id} data-testid={`variation-row-${v.code}`}>
                    <td>
                      <span className="st-row-code">{v.code}</span>
                      <span className="st-row-meta">
                        {v.destination === "meta_ads" ? "Meta Ads" : "Orgânico"}
                      </span>
                    </td>
                    <td>
                      <span className="st-row-title">{v.nome}</span>
                      <span className="st-row-meta">
                        &ldquo;{v.hookPhrase1}&rdquo; · {v.typography?.fontFamily} · {v.clipId}
                      </span>
                    </td>
                    <td>
                      <span style={{ color: "var(--st-text)", fontWeight: 500 }}>Nível {v.nivel}</span>
                      <span className="st-row-meta">{v.template}</span>
                    </td>
                    <td>
                      <span style={{ color: "var(--st-text)" }}>{v.awareness}</span>
                      <span className="st-row-meta">{v.framework}</span>
                    </td>
                    <td data-gate-status={gateStatus}>
                      <span className={`st-status st-status-${gateStatus.toLowerCase()}`}>
                        <span className="st-dot" />
                        {gateStatus === "PASS" ? "4/4 PASS" : `BLOCK (${v.qa?.blockedCount})`}
                      </span>
                      {v.qa?.issues?.[0] && (
                        <span className="st-row-meta" style={{ color: "var(--st-block)", maxWidth: 165, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                          {v.qa.issues[0].code}
                        </span>
                      )}
                    </td>
                    <td>
                      <span className={`st-status ${statusClass}`}>
                        <span className="st-dot" />
                        {STATUS_LABEL[v.status] || v.status}
                      </span>
                      {(v.renderProgress > 0 || v.status === "renderizando") && (
                        <div className="st-progress-track">
                          <div
                            className="st-progress-fill"
                            style={{ width: `${v.renderProgress || 0}%` }}
                            data-done={v.renderProgress >= 100 ? "true" : "false"}
                          />
                        </div>
                      )}
                    </td>
                    <td style={{ textAlign: "right" }}>
                      <div style={{ display: "inline-flex", gap: 6, alignItems: "center" }}>
                        {!v.qa?.canExport && (
                          <button
                            type="button"
                            className="st-btn st-btn-sm"
                            aria-label={`Corrigir bloqueios de ${v.code}`}
                            onClick={async () => {
                              const res = await autoFixVariation(v.id);
                              if (res.state) setState(res.state);
                            }}
                          >
                            <Wrench className="ico-p" />
                            Corrigir
                          </button>
                        )}
                        <button
                          type="button"
                          className="st-btn st-btn-sm"
                          onClick={() => navigateTransition(ir, `/ads/editor/${v.id}`)}
                        >
                          <SlidersHorizontal className="ico-p" />
                          Editor
                        </button>
                        <button
                          type="button"
                          className="st-btn st-btn-sm st-btn-ghost"
                          aria-label={`Excluir ${v.code}`}
                          onClick={async () => {
                            const res = await deleteVariation(v.id);
                            if (res.state) setState(res.state);
                          }}
                        >
                          <Trash2 className="ico-p" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
      )}

      {/* DIALOG 1 · Folha de Contato Comparativa (QC) */}
      <dialog ref={contactDialogRef} className="st-dialog" aria-labelledby="dlg-contact-title">
        <div className="st-dialog-head">
          <div>
            <h2 id="dlg-contact-title" className="st-dialog-title">Folha de Contato Comparativa (QC)</h2>
            <p className="st-subtitle">Inspeção lado a lado de Frame 0, Safe Zone 4:5, tipografia e áudio antes de subir na Meta/TikTok Ads.</p>
          </div>
          <button type="button" className="st-btn st-btn-sm" onClick={() => contactDialogRef.current?.close()} aria-label="Fechar folha de contato">
            <X className="ico-p" />
            Fechar
          </button>
        </div>
        <div className="st-dialog-body">
          <div className="st-contact-grid">
            {variations.map(v => (
              <div className="st-contact-card" key={v.id}>
                <div className="st-contact-thumb" style={{ background: CLIP_GRADIENT[(v.clipId || "M")[0]] || CLIP_GRADIENT.M }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10 }} className="st-mono">
                    <span style={{ color: "var(--st-accent)" }}>{v.code}</span>
                    <span>N{v.nivel} · {v.cutSec}s</span>
                  </div>
                  <div
                    className="st-mini-caption"
                    data-tiktok-box={v.typography?.tiktokBox ? "true" : "false"}
                    style={{
                      fontFamily: `"${v.typography?.fontFamily || "Baloo 2"}", sans-serif`,
                      fontSize: 12,
                      color: captionDisplayColor(v.typography),
                    }}
                  >
                    {v.hookPhrase1}
                  </div>
                  <div className="st-mini-cta" data-pill={v.ctaStyle === "link_pill" ? "true" : "false"}>
                    {v.ctaStyle === "link_pill" ? v.ctaText : v.barraTexto}
                  </div>
                </div>
                <div style={{ padding: 10, display: "flex", flexDirection: "column", gap: 4, fontSize: 11 }}>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span style={{ fontWeight: 600, color: "var(--st-text)" }}>{v.awareness} · {v.framework}</span>
                    <span className={`st-status st-status-${(v.qa?.status || "PASS").toLowerCase()}`} style={{ fontSize: 11 }}>
                      <span className="st-dot" />
                      {v.qa?.status}
                    </span>
                  </div>
                  <span className="st-mono" style={{ color: "var(--st-subtle)" }}>
                    {v.audio?.masterLufs?.toFixed(1)} LUFS · TP {v.audio?.truePeakDbfs?.toFixed(1)} dB
                  </span>
                  <span style={{ color: "var(--st-muted)" }}>
                    {v.outputs ? "9:16 + 4:5 + poster + copy.json" : "Pendente de render"}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="st-dialog-foot">
          <button type="button" className="st-btn" onClick={() => contactDialogRef.current?.close()}>
            Concluir inspeção
          </button>
        </div>
      </dialog>

      {/* DIALOG 2 · Anatomia das 4 Referências & Matriz dos 5 Níveis */}
      <dialog ref={refDialogRef} className="st-dialog" aria-labelledby="dlg-ref-title">
        <div className="st-dialog-head">
          <div>
            <h2 id="dlg-ref-title" className="st-dialog-title">Anatomia de Referências &amp; Matriz dos 5 Níveis</h2>
            <p className="st-subtitle">Padrões reais que convertem em anúncios verticais no Brasil — do Nível 5 (Higgsfield) ao Nível 1 (0 Fricção).</p>
          </div>
          <button type="button" className="st-btn st-btn-sm" onClick={() => refDialogRef.current?.close()} aria-label="Fechar referências">
            <X className="ico-p" />
            Fechar
          </button>
        </div>
        <div className="st-dialog-body">
          <section style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <h3 style={{ fontSize: 13, fontWeight: 700, display: "inline-flex", alignItems: "center", gap: 6 }}>
              <Layers className="ico-p" />
              Matriz de Decisão · 5 Níveis de Produção
            </h3>
            <div className="st-table-wrap">
              <table className="st-table" style={{ minWidth: 620 }}>
                <thead>
                  <tr>
                    <th style={{ width: 76 }}>Nível</th>
                    <th style={{ width: 170 }}>Categoria</th>
                    <th>Motores</th>
                    <th>Quando usar</th>
                  </tr>
                </thead>
                <tbody>
                  {PRODUCTION_LEVELS.map(lvl => (
                    <tr key={lvl.nivel}>
                      <td className="st-row-code">Nível {lvl.nivel}</td>
                      <td style={{ color: "var(--st-text)", fontWeight: 600 }}>{lvl.nome}</td>
                      <td style={{ fontSize: 12 }}>{lvl.motores}</td>
                      <td style={{ fontSize: 12 }}>{lvl.quandoUsar}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <h3 style={{ fontSize: 13, fontWeight: 700, display: "inline-flex", alignItems: "center", gap: 6 }}>
              <CheckCircle2 className="ico-p" />
              Autópsia dos 4 Vídeos de Referência Validados
            </h3>
            <div className="st-grid-2">
              {REFERENCE_AUTOPSY.map(refItem => (
                <div className="st-panel-box" key={refItem.id} style={{ padding: 12, gap: 6 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                    <strong style={{ fontSize: 13 }}>{refItem.nome}</strong>
                    <span className="st-mono" style={{ fontSize: 11, color: "var(--st-accent)" }}>{refItem.formato}</span>
                  </div>
                  <p style={{ fontSize: 12, color: "var(--st-muted)" }}>{refItem.padrao}</p>
                  <p style={{ fontSize: 12, color: "var(--st-text)" }}>Regra: {refItem.regraChave}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      </dialog>

      {/* DIALOG 3 · Aplicar Gravação de Prova em Massa */}
      <dialog ref={proofDialogRef} className="st-dialog" style={{ width: "min(520px, calc(100vw - 32px))" }} aria-labelledby="dlg-proof-title">
        <div className="st-dialog-head">
          <h2 id="dlg-proof-title" className="st-dialog-title">Aplicar Gravação de Prova em Massa</h2>
          <button type="button" className="st-btn st-btn-sm" onClick={() => proofDialogRef.current?.close()} aria-label="Fechar modal de prova">
            <X className="ico-p" />
          </button>
        </div>
        <div className="st-dialog-body">
          <label className="st-field">
            <span className="st-field-label">Gravação de tela do grupo WhatsApp (100% edge-to-edge)</span>
            <select
              className="st-select"
              value={selectedProofId}
              onChange={e => setSelectedProofId(e.target.value)}
            >
              {state.proofRecordings.map(p => (
                <option key={p.id} value={p.id}>
                  {p.nome} · {p.cobrirTelefones ? "OCR Ativo" : "Sem OCR"}
                </option>
              ))}
            </select>
          </label>
          <label style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 13 }}>
            <input type="checkbox" checked={maskPhones} onChange={e => setMaskPhones(e.target.checked)} />
            Ativar RapidOCR (cobrir_telefones) em todos os criativos
          </label>
          <p style={{ fontSize: 12, color: "var(--st-muted)" }}>
            Distribui automaticamente fatias A/B/C e pontos iniciais distintos (grupoInicioSec) para evitar repetição visual no lote Andromeda.
          </p>
        </div>
        <div className="st-dialog-foot">
          <button type="button" className="st-btn" onClick={() => proofDialogRef.current?.close()}>Cancelar</button>
          <button type="button" className="st-btn st-btn-primary" onClick={handleApplyBulkProof} disabled={busy}>
            Aplicar em {variations.length} criativos
          </button>
        </div>
      </dialog>
    </div>
  );
}
