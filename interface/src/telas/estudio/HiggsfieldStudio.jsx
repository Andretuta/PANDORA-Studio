import { useEffect, useMemo, useRef, useState } from "react";
import { CheckCircle2, Coins, Film, Link2, ShieldAlert, Sparkles, Wand2, X } from "lucide-react";
import { buildSeedancePrompt } from "../../studio/engine.js";
import { fetchAdsState, generateHiggsfieldClip, toggleHiggsfieldConnect } from "./studioApi.js";

const MODES = [
  {
    id: "A",
    titulo: "Modo A · Hook Pattern Interrupt (3–5s)",
    custo: 18,
    resumo: "Gera apenas 3 a 5 segundos de abertura hiper-realista (impossível de filmar) e corta seco para sua prova real no WhatsApp.",
  },
  {
    id: "B",
    titulo: "Modo B · Cena Completa / Mascote Consistente",
    custo: 32,
    resumo: "Usa Higgsfield Soul + Seedance 2.5 / Kling / Veo mantendo consistência de personagem e produto.",
  },
  {
    id: "C",
    titulo: "Modo C · Pós-Edição MCP (Upscale / Reframe 9:16)",
    custo: 12,
    resumo: "Reenquadra gravações horizontais para 9:16, faz upscale de nitidez ou remove fundo antes do corte.",
  },
];

export default function HiggsfieldStudio() {
  const [state, setState] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [mode, setMode] = useState("A");
  const [model, setModel] = useState("Seedance 2.5");
  const [durationSec, setDurationSec] = useState(4);
  const [targetVariationId, setTargetVariationId] = useState("ad-05");
  const [fields, setFields] = useState({
    sujeito: "Motociclista brasileiro parando numa oficina de bairro",
    acao: "segurando um capacete esportivo novo e mostrando a nota fiscal com surpresa",
    camera: "câmera na mão estilo celular, lente 24mm, leve tremor natural",
    iluminacao: "luz natural de fim de tarde entrando pela porta da garagem",
    movimento: "push-in rápido nos primeiros 2 segundos sem corte",
    proporcao: "9:16",
  });
  const [statusMsg, setStatusMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const confirmDialogRef = useRef(null);

  useEffect(() => {
    let alive = true;
    fetchAdsState()
      .then(data => {
        if (!alive) return;
        setState(data);
        if (data.variations?.[4]?.id) setTargetVariationId(data.variations[4].id);
      })
      .catch(err => {
        if (alive) setLoadError(err?.message || "Falha ao carregar Higgsfield MCP.");
      });
    return () => { alive = false; };
  }, []);

  const promptText = useMemo(() => buildSeedancePrompt(fields), [fields]);
  const activeMode = MODES.find(m => m.id === mode) || MODES[0];

  const handleToggleConnect = async () => {
    if (!state) return;
    const res = await toggleHiggsfieldConnect(!state.higgsfield.connected);
    setState(prev => ({ ...prev, higgsfield: res.higgsfield }));
  };

  const handleConfirmGenerate = async () => {
    setBusy(true);
    try {
      const res = await generateHiggsfieldClip({
        mode,
        model,
        durationSec,
        prompt: promptText,
        targetVariationId,
      });
      if (res.state) setState(res.state);
      confirmDialogRef.current?.close();
      setStatusMsg(
        `Clipe ${res.clip.id} gerado via Higgsfield MCP (-${res.take.creditsCost} créditos). Tag self_ai_disclosure ativada automaticamente.`
      );
    } catch (err) {
      setStatusMsg(err.message);
      confirmDialogRef.current?.close();
    } finally {
      setBusy(false);
    }
  };

  if (loadError) {
    return (
      <div className="st-page">
        <div className="st-panel-box" role="alert">
          <strong>Erro ao carregar Higgsfield MCP:</strong> {loadError}
        </div>
      </div>
    );
  }

  if (!state) {
    return (
      <div className="st-page">
        <div className="st-panel-box">Carregando área Higgsfield MCP...</div>
      </div>
    );
  }

  const hf = state.higgsfield;

  return (
    <div className="st-page">
      <header className="st-header">
        <div className="st-header-copy">
          <div className="st-breadcrumb">
            <span>AdStudio Local</span>
            <span>/</span>
            <span>Nível 5 · Higgsfield MCP</span>
          </div>
          <h1 className="st-title">Higgsfield MCP · Cinema IA &amp; Pattern Interrupt</h1>
          <p className="st-subtitle">
            Conexão oficial MCP para Seedance 2.5, Soul, Kling e Veo. Todo clipe gerado entra na pasta H com self_ai_disclosure obrigatório.
          </p>
        </div>

        <div className="st-actions">
          <div className="st-btn" style={{ cursor: "default" }} data-testid="hf-credits-display">
            <Coins className="ico-p" style={{ color: "var(--st-accent)" }} />
            <span className="st-mono">{hf.credits} créditos</span>
          </div>
          <button
            type="button"
            className={`st-btn ${hf.connected ? "" : "st-btn-primary"}`}
            onClick={handleToggleConnect}
          >
            <Link2 className="ico-p" />
            {hf.connected ? "OAuth Conectado (Desconectar)" : "Conectar OAuth Higgsfield"}
          </button>
        </div>
      </header>

      {statusMsg && (
        <div className="st-alert" role="status" data-testid="hf-status-banner">
          <span>{statusMsg}</span>
          <button type="button" className="st-btn st-btn-sm st-btn-ghost" onClick={() => setStatusMsg("")}>
            Fechar
          </button>
        </div>
      )}

      {/* Seleção dos 3 Modos MCP */}
      <section className="st-grid-3" aria-label="Modos de geração Higgsfield MCP">
        {MODES.map(m => (
          <button
            key={m.id}
            type="button"
            className="st-clip-item"
            style={{ padding: 14 }}
            data-selected={mode === m.id ? "true" : "false"}
            onClick={() => setMode(m.id)}
          >
            <div style={{ display: "flex", justifyContent: "space-between", width: "100%", alignItems: "flex-start", gap: 10 }}>
              <span style={{ fontWeight: 700, color: "var(--st-text)", fontSize: 13, lineHeight: 1.35 }}>{m.titulo}</span>
              <span className="st-mono" style={{ fontSize: 11, color: "var(--st-accent)", whiteSpace: "nowrap", flexShrink: 0, paddingTop: 2 }}>
                -{m.custo} cr
              </span>
            </div>
            <p style={{ fontSize: 12, color: "var(--st-muted)", lineHeight: 1.45 }}>{m.resumo}</p>
          </button>
        ))}
      </section>

      {/* Construtor Guiado Seedance 2.5 */}
      <section className="st-panel-box" aria-label="Construtor guiado de prompt Seedance 2.5">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
          <div>
            <h2 style={{ fontSize: 15, fontWeight: 700 }}>Construtor Guiado de Prompt (Seedance 2.5 / Soul)</h2>
            <p style={{ fontSize: 12, color: "var(--st-muted)" }}>
              Estruture sujeito, ação, lente e luz natural para evitar estética artificial de comercial sintético.
            </p>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <select className="st-select" aria-label="Modelo Higgsfield" value={model} onChange={e => setModel(e.target.value)}>
              <option value="Seedance 2.5">Seedance 2.5 (Realismo Feed)</option>
              <option value="Higgsfield Soul">Higgsfield Soul (Mascote/Pessoa)</option>
              <option value="Kling 2.1">Kling 2.1 (Ação rápida)</option>
              <option value="Veo 3">Veo 3 (Câmera cinematográfica)</option>
            </select>
            <select
              className="st-select"
              aria-label="Vincular à variação"
              value={targetVariationId}
              onChange={e => setTargetVariationId(e.target.value)}
            >
              {state.variations.map(v => (
                <option key={v.id} value={v.id}>Vincular a {v.code}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="st-grid-2">
          {[
            { key: "sujeito", label: "Sujeito" },
            { key: "acao", label: "Ação principal (primeiros 3s)" },
            { key: "camera", label: "Câmera e Lente" },
            { key: "iluminacao", label: "Iluminação" },
            { key: "movimento", label: "Movimento de câmera" },
          ].map(f => (
            <label className="st-field" key={f.key}>
              <span className="st-field-label">{f.label}</span>
              <input
                type="text"
                className="st-input"
                value={fields[f.key]}
                onChange={e => setFields(prev => ({ ...prev, [f.key]: e.target.value }))}
              />
            </label>
          ))}

          <label className="st-field">
            <div className="st-field-head">
              <span className="st-field-label">Duração do Hook (segundos)</span>
              <span className="st-field-counter">{durationSec}s · 9:16</span>
            </div>
            <input
              type="range"
              className="st-range"
              min={3}
              max={6}
              step={1}
              value={durationSec}
              onChange={e => setDurationSec(Number(e.target.value))}
            />
          </label>
        </div>

        <div className="st-field">
          <span className="st-field-label">Prompt consolidado para envio MCP</span>
          <textarea className="st-textarea" readOnly value={promptText} />
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
          <span style={{ fontSize: 12, color: "var(--st-muted)", display: "inline-flex", alignItems: "center", gap: 6 }}>
            <CheckCircle2 className="ico-p" style={{ color: "var(--st-pass)" }} />
            Saída entra automaticamente na pasta H e ativa self_ai_disclosure na variação selecionada.
          </span>

          <button
            type="button"
            className="st-btn st-btn-primary"
            disabled={!hf.connected || busy}
            onClick={() => confirmDialogRef.current?.showModal()}
          >
            <Wand2 className="ico-p" />
            Gerar clipe via MCP (-{activeMode.custo} créditos)
          </button>
        </div>
      </section>

      {/* Histórico de Takes Gerados (Pasta H) */}
      <section className="st-table-wrap" aria-label="Clipes gerados na pasta H">
        <table className="st-table" style={{ minWidth: 680 }}>
          <thead>
            <tr>
              <th style={{ width: 90 }}>Clipe (H)</th>
              <th style={{ width: 150 }}>Modelo / Modo</th>
              <th>Prompt enviado</th>
              <th style={{ width: 100 }}>Custo</th>
              <th style={{ width: 155 }}>Compliance</th>
            </tr>
          </thead>
          <tbody>
            {hf.takes.map(t => (
              <tr key={t.id}>
                <td className="st-row-code">{t.id}</td>
                <td>
                  <span style={{ color: "var(--st-text)", fontWeight: 600 }}>{t.model}</span>
                  <span className="st-row-meta">Modo {t.mode} · {t.durationSec}s</span>
                </td>
                <td style={{ fontSize: 12, maxWidth: 420 }}>{t.prompt}</td>
                <td className="st-mono">-{t.creditsCost} cr</td>
                <td>
                  <span className="st-status st-status-pass">
                    <span className="st-dot" />
                    self_ai_disclosure
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* Native <dialog> de Confirmação de Gasto de Créditos */}
      <dialog ref={confirmDialogRef} className="st-dialog" style={{ width: "min(500px, calc(100vw - 32px))" }} aria-labelledby="dlg-hf-confirm">
        <div className="st-dialog-head">
          <h2 id="dlg-hf-confirm" className="st-dialog-title">Confirmar gasto de créditos Higgsfield MCP</h2>
          <button type="button" className="st-btn st-btn-sm" onClick={() => confirmDialogRef.current?.close()} aria-label="Cancelar">
            <X className="ico-p" />
          </button>
        </div>
        <div className="st-dialog-body">
          <div className="st-alert st-alert-warn">
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12 }}>
              <ShieldAlert className="ico-p" />
              Esta chamada MCP consome <strong>{activeMode.custo} créditos</strong> da sua conta Higgsfield ({hf.account}).
            </span>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, fontSize: 12 }}>
            <div><span style={{ color: "var(--st-subtle)" }}>Saldo atual:</span> <strong className="st-mono">{hf.credits} cr</strong></div>
            <div><span style={{ color: "var(--st-subtle)" }}>Saldo após gerar:</span> <strong className="st-mono">{hf.credits - activeMode.custo} cr</strong></div>
            <div><span style={{ color: "var(--st-subtle)" }}>Modelo:</span> <strong>{model}</strong></div>
            <div><span style={{ color: "var(--st-subtle)" }}>Duração:</span> <strong className="st-mono">{durationSec}s (9:16)</strong></div>
          </div>
        </div>
        <div className="st-dialog-foot">
          <button type="button" className="st-btn" onClick={() => confirmDialogRef.current?.close()}>Cancelar</button>
          <button
            type="button"
            className="st-btn st-btn-primary"
            disabled={busy}
            onClick={handleConfirmGenerate}
          >
            <Sparkles className="ico-p" />
            Confirmar e gerar (-{activeMode.custo} cr)
          </button>
        </div>
      </dialog>
    </div>
  );
}
