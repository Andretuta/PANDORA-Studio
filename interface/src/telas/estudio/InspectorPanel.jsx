import { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  Copy,
  Film,
  Lock,
  Mic,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Sparkles,
  Type,
  Upload,
  Volume2,
  Wrench,
} from "lucide-react";
import {
  allowedFontsForTemplate,
  buildMetaCopyAndUtm,
  countWords,
  evaluateAllGates,
  isNativeTemplate,
  SAFE_ZONE,
  TEMPLATES,
} from "../../studio/engine.js";
import { detectTrackDrop, toggleOcrMask, uploadClipMeta } from "./studioApi.js";

const TABS = [
  { id: "tipografia", label: "1. Tipografia", Icon: Type },
  { id: "estrutura", label: "2. Gancho & Safe Zone", Icon: Sliders },
  { id: "clipes", label: "3. Clipes & Prova", Icon: Film },
  { id: "audio", label: "4. Áudio & Voz", Icon: Volume2 },
  { id: "destino", label: "5. Destino & Compliance", Icon: ShieldCheck },
];

const CLIP_PREFIXES = ["Todos", "P", "M", "B", "R", "Y", "X", "H", "U"];
const ELEVEN_VOICES = [
  { id: "jonas", nome: "Jonas · Garagem Direto (BR)" },
  { id: "diego", nome: "Diego · Ofertas Rápido (BR)" },
  { id: "lucas", nome: "Lucas · Conversacional Feed (BR)" },
  { id: "ezreal", nome: "Ezreal · Ritmo Dinâmico (BR)" },
];

function AudioWaveform({ samples, dropSec }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const bars = samples && samples.length ? samples : Array.from({ length: 72 }, (_, i) => {
      const t = i / 72;
      const beforeDrop = t < (dropSec / 14);
      const base = beforeDrop ? 0.25 : 0.72;
      return Math.min(0.95, Math.max(0.12, base + Math.sin(i * 1.9) * 0.22 + Math.cos(i * 0.7) * 0.12));
    });

    const barW = w / bars.length;
    bars.forEach((amp, i) => {
      const barH = Math.max(4, amp * (h - 14));
      const x = i * barW;
      const y = (h - barH) / 2;
      const tSec = (i / bars.length) * 14;
      ctx.fillStyle = tSec >= dropSec ? "#e89c2e" : "#4b5563";
      ctx.fillRect(x + 1, y, Math.max(2, barW - 2), barH);
    });

    // Linha vertical marcando o drop
    const dropX = Math.min(w - 2, Math.max(2, (dropSec / 14) * w));
    ctx.strokeStyle = "#f8fafc";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(dropX, 0);
    ctx.lineTo(dropX, h);
    ctx.stroke();
  }, [samples, dropSec]);

  return <canvas ref={canvasRef} width={520} height={68} className="st-waveform" aria-label="Forma de onda do áudio e ponto de drop" />;
}

export default function AdInspector({
  variation,
  campaign,
  clipLibrary,
  proofRecordings,
  audioTracks,
  onChange,
  onAutoFix,
  onStateRefresh,
}) {
  const [tab, setTab] = useState("tipografia");
  const [prefixFilter, setPrefixFilter] = useState("Todos");
  const [copiedKey, setCopiedKey] = useState("");
  const [audioSamples, setAudioSamples] = useState(null);
  const [audioFileName, setAudioFileName] = useState("");
  const [statusMsg, setStatusMsg] = useState("");

  const qa = useMemo(
    () => evaluateAllGates(variation, clipLibrary, proofRecordings),
    [variation, clipLibrary, proofRecordings]
  );

  const allowedFonts = useMemo(
    () => allowedFontsForTemplate(variation.template),
    [variation.template]
  );
  const nativeLocked = isNativeTemplate(variation.template);
  const metaCopy = useMemo(() => buildMetaCopyAndUtm(variation, campaign), [variation, campaign]);

  const fieldErrors = useMemo(() => {
    const map = {};
    for (const issue of qa.issues) {
      if (issue.field) map[issue.field] = issue.message;
    }
    return map;
  }, [qa.issues]);

  const filteredClips = useMemo(
    () => clipLibrary.filter(c => prefixFilter === "Todos" || c.prefixo === prefixFilter),
    [clipLibrary, prefixFilter]
  );

  const activeProof = useMemo(
    () => proofRecordings.find(p => p.id === variation.proofId) || proofRecordings[0],
    [proofRecordings, variation.proofId]
  );

  const update = patch => onChange(patch);

  const handleCopy = async (key, text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(""), 1600);
    } catch {
      setStatusMsg("Não foi possível copiar automaticamente neste navegador.");
    }
  };

  const handleAudioFile = async e => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAudioFileName(file.name);
    try {
      const arrayBuf = await file.arrayBuffer();
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        const decoded = await ctx.decodeAudioData(arrayBuf.slice(0));
        const channel = decoded.getChannelData(0);
        const buckets = 72;
        const step = Math.max(1, Math.floor(channel.length / buckets));
        const peaks = [];
        for (let i = 0; i < buckets; i += 1) {
          let max = 0;
          for (let j = 0; j < step; j += 1) {
            const v = Math.abs(channel[i * step + j] || 0);
            if (v > max) max = v;
          }
          peaks.push(Math.max(0.1, Math.min(0.95, max)));
        }
        setAudioSamples(peaks);
        ctx.close().catch(() => {});
      }
      setStatusMsg(`Áudio "${file.name}" carregado na bancada local.`);
    } catch {
      setStatusMsg(`Arquivo "${file.name}" selecionado (forma de onda estimada).`);
    }
  };

  const handleClipUpload = async e => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const res = await uploadClipMeta({
        prefixo: "U",
        categoria: "Meus Vídeos",
        nome: file.name,
        duracaoSec: 7.5,
        autorizadoAds: true,
      });
      if (res.state) onStateRefresh(res.state);
      if (res.clip?.id) update({ clipId: res.clip.id });
      setStatusMsg(`Clipe "${file.name}" adicionado à pasta U e selecionado.`);
    } catch (err) {
      setStatusMsg(err.message);
    }
  };

  const handleDetectDrop = async () => {
    try {
      const res = await detectTrackDrop(variation.audio?.trackId);
      update({
        cutSec: res.dropSec,
        audio: { ...variation.audio, dropSec: res.dropSec },
      });
      setStatusMsg(`Drop detectado em ${res.dropSec}s (${res.bpm} BPM) e sincronizado com o corte.`);
    } catch (err) {
      setStatusMsg(err.message);
    }
  };

  const handleToggleOcr = async () => {
    if (!activeProof) return;
    try {
      const res = await toggleOcrMask(activeProof.id, !activeProof.cobrirTelefones);
      if (res.state) onStateRefresh(res.state);
      setStatusMsg(
        res.proof?.cobrirTelefones
          ? `RapidOCR mascarou ${res.proof.telefonesMascarados} telefones na gravação.`
          : "Mascaramento OCR desligado — Gate 3 bloqueará exportação até reativar."
      );
    } catch (err) {
      setStatusMsg(err.message);
    }
  };

  return (
    <div className="st-inspector">
      {/* Faixa dos 4 Gates Obrigatórios ao Vivo */}
      <div className="st-gates-bar" data-testid="gates-strip">
        {qa.gates.map(g => (
          <div className="st-gate-cell" key={g.gate} data-status={g.status}>
            <span className="st-gate-title">{g.title}</span>
            <span className={`st-status st-status-${g.status.toLowerCase()}`}>
              <span className="st-dot" />
              {g.status === "PASS" ? "PASS · Liberado" : `${g.status} · ${g.issues.length} alerta(s)`}
            </span>
          </div>
        ))}
      </div>

      {/* Lista de bloqueios ativos com ação direta de correção */}
      {qa.issues.length > 0 && (
        <div className="st-alert st-alert-block" role="alert" data-testid="gate-blocker-alert">
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <strong style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
              <ShieldAlert className="ico-p" />
              {qa.blockedCount} bloqueio(s) impedem exportar como &ldquo;Pronto para Subir&rdquo;
            </strong>
            <ul style={{ paddingLeft: 18, listStyle: "disc", fontSize: 12, color: "var(--st-text)" }}>
              {qa.issues.map((item, idx) => (
                <li key={`${item.code}-${idx}`}>{item.message}</li>
              ))}
            </ul>
          </div>
          <button
            type="button"
            className="st-btn st-btn-sm st-btn-primary"
            onClick={onAutoFix}
          >
            <Wrench className="ico-p" />
            Corrigir automaticamente
          </button>
        </div>
      )}

      {statusMsg && (
        <div className="st-alert" role="status">
          <span>{statusMsg}</span>
          <button type="button" className="st-btn st-btn-sm st-btn-ghost" onClick={() => setStatusMsg("")}>
            Fechar
          </button>
        </div>
      )}

      {/* Abas do Inspetor */}
      <div className="st-tabs" role="tablist" aria-label="Inspetor de propriedades do criativo">
        {TABS.map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            className="st-tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
          >
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
              <Icon className="ico-p" />
              {label}
            </span>
          </button>
        ))}
      </div>

      {/* ABA 1 · TIPOGRAFIA */}
      {tab === "tipografia" && (
        <section className="st-panel-box" aria-label="Configurações de tipografia">
          <div className="st-alert" style={{ padding: "8px 12px" }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12, color: "var(--st-muted)" }}>
              <Lock className="ico-p" />
              {nativeLocked
                ? "Modo-travado Nativo Feed BR ativo: apenas Baloo 2, Titan One, TikTok Sans e Arimo liberadas (anti-slop)."
                : "Modo Nível 3–5 ativo: todas as 15 fontes editoriais e de estúdio liberadas."}
            </span>
          </div>

          <div className="st-grid-2">
            <label className="st-field">
              <span className="st-field-label">Família tipográfica</span>
              <select
                className="st-select"
                value={variation.typography?.fontFamily || "Baloo 2"}
                onChange={e => update({ typography: { ...variation.typography, fontFamily: e.target.value } })}
              >
                {allowedFonts.map(f => (
                  <option key={f.id} value={f.id}>
                    {f.label} — {f.note}
                  </option>
                ))}
              </select>
            </label>

            <label className="st-field">
              <span className="st-field-label">Entrada da legenda</span>
              <select
                className="st-select"
                value={variation.typography?.animation || "pop_letter"}
                onChange={e => update({ typography: { ...variation.typography, animation: e.target.value } })}
              >
                <option value="pop_letter">Pop por letra (AdNarrado)</option>
                <option value="bounce_word">Quique por palavra (TikTok/Reels)</option>
                <option value="static_phrase">Estática por frase (CapCut Raiz)</option>
              </select>
            </label>
          </div>

          <div className="st-grid-2">
            <label className="st-field">
              <div className="st-field-head">
                <span className="st-field-label">Tamanho da fonte (1080p)</span>
                <span className="st-field-counter">{variation.typography?.fontSize ?? 56}px</span>
              </div>
              <input
                type="range"
                className="st-range"
                min={36}
                max={78}
                step={2}
                value={variation.typography?.fontSize ?? 56}
                onChange={e => update({ typography: { ...variation.typography, fontSize: Number(e.target.value) } })}
              />
            </label>

            <label className="st-field">
              <div className="st-field-head">
                <span className="st-field-label">Contorno preto (strokeWidth)</span>
                <span className="st-field-counter">{variation.typography?.strokeWidth ?? 9}px</span>
              </div>
              <input
                type="range"
                className="st-range"
                min={0}
                max={14}
                step={1}
                value={variation.typography?.strokeWidth ?? 9}
                onChange={e => update({ typography: { ...variation.typography, strokeWidth: Number(e.target.value) } })}
              />
            </label>
          </div>

          <div className="st-grid-3">
            <div className="st-field">
              <span className="st-field-label">Cor do texto</span>
              <div className="st-segmented">
                {[
                  { hex: "#FFFFFF", label: "Branco" },
                  { hex: "#FFE14D", label: "Amarelo" },
                  { hex: "#A6FF2E", label: "Limão" },
                ].map(c => (
                  <button
                    key={c.hex}
                    type="button"
                    aria-pressed={(variation.typography?.color || "#FFFFFF") === c.hex}
                    onClick={() => update({ typography: { ...variation.typography, color: c.hex } })}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="st-field">
              <span className="st-field-label">Preset de Glow</span>
              <div className="st-segmented">
                {[
                  { id: "none", label: "Off" },
                  { id: "cyan", label: "#35F2D8" },
                  { id: "lime", label: "#A6FF2E" },
                ].map(g => (
                  <button
                    key={g.id}
                    type="button"
                    aria-pressed={(variation.typography?.glow || "none") === g.id}
                    onClick={() => update({ typography: { ...variation.typography, glow: g.id } })}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="st-field">
              <span className="st-field-label">Caixa branca TikTok</span>
              <label style={{ display: "inline-flex", alignItems: "center", gap: 8, height: 32, fontSize: 13 }}>
                <input
                  type="checkbox"
                  checked={!!variation.typography?.tiktokBox}
                  onChange={e => update({ typography: { ...variation.typography, tiktokBox: e.target.checked } })}
                />
                box-decoration-break: clone
              </label>
            </div>
          </div>
        </section>
      )}

      {/* ABA 2 · ESTRUTURA, GANCHO & SAFE ZONE */}
      {tab === "estrutura" && (
        <section className="st-panel-box" aria-label="Estrutura, gancho e safe zone">
          <div className="st-grid-2">
            <label className="st-field">
              <span className="st-field-label">Template / Nível de produção</span>
              <select
                className="st-select"
                value={variation.template}
                onChange={e => {
                  const tpl = TEMPLATES.find(t => t.id === e.target.value);
                  const nextAllowed = allowedFontsForTemplate(e.target.value);
                  const currentFont = variation.typography?.fontFamily || "Baloo 2";
                  const nextFont = nextAllowed.some(f => f.id === currentFont) ? currentFont : "Baloo 2";
                  update({
                    template: e.target.value,
                    nivel: tpl?.nivel || variation.nivel,
                    typography: { ...variation.typography, fontFamily: nextFont },
                  });
                }}
              >
                {TEMPLATES.map(t => (
                  <option key={t.id} value={t.id}>
                    Nível {t.nivel} · {t.nome}
                  </option>
                ))}
              </select>
            </label>

            <div className="st-grid-2">
              <label className="st-field">
                <span className="st-field-label">Consciência</span>
                <select
                  className="st-select"
                  value={variation.awareness}
                  onChange={e => update({ awareness: e.target.value })}
                >
                  <option value="Frio">Frio</option>
                  <option value="Dor">Dor</option>
                  <option value="Prova Direta">Prova Direta</option>
                  <option value="Meme">Meme</option>
                  <option value="Remarketing">Remarketing</option>
                </select>
              </label>
              <label className="st-field">
                <span className="st-field-label">Framework</span>
                <select
                  className="st-select"
                  value={variation.framework}
                  onChange={e => update({ framework: e.target.value })}
                >
                  <option value="AIDA">AIDA</option>
                  <option value="PAS">PAS</option>
                  <option value="Prova">Prova</option>
                  <option value="Humor">Humor</option>
                  <option value="BAB">BAB</option>
                </select>
              </label>
            </div>
          </div>

          <div className="st-grid-2">
            {[
              { key: "hookPhrase1", label: "hookPhrase1 (0.0s — Frame 0)" },
              { key: "hookPhrase2", label: "hookPhrase2 (até o corte)" },
              { key: "midLabel1", label: "midLabel1 (prova parte 1)" },
              { key: "midLabel2", label: "midLabel2 (prova parte 2)" },
              { key: "barraTexto", label: "barraTexto (faixa principal)" },
              { key: "ctaText", label: "ctaText (chamada inferior)" },
            ].map(f => {
              const wc = countWords(variation[f.key]);
              const invalid = Boolean(fieldErrors[f.key]) || wc > 9;
              return (
                <label className="st-field" key={f.key}>
                  <div className="st-field-head">
                    <span className="st-field-label">{f.label}</span>
                    <span className="st-field-counter" data-over={wc > 9 ? "true" : "false"}>
                      {wc}/9 palavras
                    </span>
                  </div>
                  <input
                    type="text"
                    className="st-input"
                    data-invalid={invalid ? "true" : "false"}
                    value={variation[f.key] || ""}
                    onChange={e => update({ [f.key]: e.target.value })}
                  />
                </label>
              );
            })}
          </div>

          <div className="st-grid-2">
            <label className="st-field">
              <div className="st-field-head">
                <span className="st-field-label">Posição Y da legenda (Safe {SAFE_ZONE.safeYMin}..{SAFE_ZONE.safeYMax}px)</span>
                <span className="st-field-counter">{variation.layout?.topoLegendaY ?? 340}px</span>
              </div>
              <input
                type="range"
                className="st-range"
                min={140}
                max={1620}
                step={10}
                value={variation.layout?.topoLegendaY ?? 340}
                onChange={e => update({ layout: { ...variation.layout, topoLegendaY: Number(e.target.value) } })}
              />
            </label>

            <label className="st-field">
              <div className="st-field-head">
                <span className="st-field-label">Posição Y da BarraBranca (Safe {SAFE_ZONE.safeYMin}..{SAFE_ZONE.safeYMax}px)</span>
                <span className="st-field-counter">{variation.layout?.barraTopY ?? 1380}px</span>
              </div>
              <input
                type="range"
                className="st-range"
                min={900}
                max={1720}
                step={10}
                value={variation.layout?.barraTopY ?? 1380}
                onChange={e => update({ layout: { ...variation.layout, barraTopY: Number(e.target.value) } })}
              />
            </label>
          </div>

          <label style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 13, color: "var(--st-muted)" }}>
            <input
              type="checkbox"
              checked={!!variation.layout?.fadeFromBlack}
              onChange={e => update({ layout: { ...variation.layout, fadeFromBlack: e.target.checked } })}
            />
            Simular fade preto no Frame 0 (aciona bloqueio do Gate 4 de QA Técnico)
          </label>
        </section>
      )}

      {/* ABA 3 · CLIPES, PROVA & TRANSIÇÃO */}
      {tab === "clipes" && (
        <section className="st-panel-box" aria-label="Clipes de abertura, prova e transição">
          <div className="st-toolbar" style={{ padding: "8px 10px" }}>
            <div className="st-toolbar-group" role="group" aria-label="Filtrar clipes por prefixo">
              {CLIP_PREFIXES.map(p => (
                <button
                  key={p}
                  type="button"
                  className={`st-btn st-btn-sm ${prefixFilter === p ? "st-btn-primary" : ""}`}
                  onClick={() => setPrefixFilter(p)}
                >
                  {p}
                </button>
              ))}
            </div>
            <label className="st-btn st-btn-sm" style={{ cursor: "pointer" }}>
              <Upload className="ico-p" />
              Enviar clipe (U)
              <input type="file" accept="video/*" hidden onChange={handleClipUpload} />
            </label>
          </div>

          <div className="st-clip-list">
            {filteredClips.map(c => (
              <button
                key={c.id}
                type="button"
                className="st-clip-item"
                data-selected={variation.clipId === c.id ? "true" : "false"}
                onClick={() =>
                  update({
                    clipId: c.id,
                    selfAiDisclosure: c.prefixo === "H" ? true : variation.selfAiDisclosure,
                  })
                }
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", width: "100%" }}>
                  <span className="st-row-code">{c.id} · {c.categoria}</span>
                  <span className="st-mono" style={{ fontSize: 11, color: "var(--st-subtle)" }}>{c.duracaoSec}s</span>
                </div>
                <span style={{ fontSize: 12, fontWeight: 600, color: "var(--st-text)" }}>{c.nome}</span>
                <span className={`st-status ${c.autorizadoAds ? "st-status-pass" : "st-status-block"}`} style={{ fontSize: 11 }}>
                  <span className="st-dot" />
                  {c.autorizadoAds ? "Liberado Ads" : "Requer autorização Ads"}
                </span>
              </button>
            ))}
          </div>

          <div className="st-grid-3">
            <label className="st-field">
              <div className="st-field-head">
                <span className="st-field-label">Início do clipe (hookStartFrom)</span>
                <span className="st-field-counter">{Number(variation.hookStartFrom ?? 0).toFixed(1)}s</span>
              </div>
              <input
                type="range"
                className="st-range"
                min={0}
                max={4}
                step={0.1}
                value={variation.hookStartFrom ?? 0}
                onChange={e => update({ hookStartFrom: Number(e.target.value) })}
              />
            </label>

            <label className="st-field">
              <div className="st-field-head">
                <span className="st-field-label">Corte para Prova (cutSec)</span>
                <span className="st-field-counter">{Number(variation.cutSec ?? 2.8).toFixed(1)}s</span>
              </div>
              <input
                type="range"
                className="st-range"
                min={1.4}
                max={5.5}
                step={0.1}
                value={variation.cutSec ?? 2.8}
                onChange={e => update({ cutSec: Number(e.target.value) })}
              />
            </label>

            <label className="st-field">
              <span className="st-field-label">Transição no corte</span>
              <select
                className="st-select"
                value={variation.transition || "zoom_blur"}
                onChange={e => update({ transition: e.target.value })}
              >
                <option value="zoom_blur">ZoomBlur radial (estilo CapCut)</option>
                <option value="corte_seco">Corte Seco direto na batida</option>
                <option value="empurrao_5f">Empurrão lateral (5 frames)</option>
              </select>
            </label>
          </div>

          <div className="st-grid-2">
            <label className="st-field">
              <span className="st-field-label">Gravação de Prova (WhatsApp 100% tela cheia)</span>
              <select
                className="st-select"
                value={variation.proofId || proofRecordings[0]?.id || ""}
                onChange={e => update({ proofId: e.target.value })}
              >
                {proofRecordings.map(p => (
                  <option key={p.id} value={p.id}>
                    {p.nome} {p.cobrirTelefones ? "(OCR OK)" : "(SEM OCR)"}
                  </option>
                ))}
              </select>
            </label>

            <div className="st-field">
              <span className="st-field-label">Privacidade RapidOCR (cobrir_telefones)</span>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <button type="button" className="st-btn st-btn-sm" onClick={handleToggleOcr}>
                  {activeProof?.cobrirTelefones ? "OCR Ativo (Desligar teste)" : "Mascarar telefones agora"}
                </button>
                <span className="st-mono" style={{ fontSize: 12, color: "var(--st-muted)" }}>
                  Fatia {String(variation.proofSlice || "a").toUpperCase()} · {Number(variation.groupStartFrom ?? 1.2).toFixed(1)}s
                </span>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ABA 4 · ÁUDIO, VOZ & MASTERIZAÇÃO */}
      {tab === "audio" && (
        <section className="st-panel-box" aria-label="Áudio, voz e masterização">
          <div className="st-field">
            <span className="st-field-label">Modo de Voz</span>
            <div className="st-segmented" style={{ flexWrap: "wrap" }}>
              {[
                { id: "minha_voz", label: "Minha Voz (Mic)" },
                { id: "elevenlabs", label: "ElevenLabs v4" },
                { id: "tts_local", label: "TTS Local / Edge" },
                { id: "sem_voz", label: "0 Fricção (Sem Voz)" },
              ].map(m => (
                <button
                  key={m.id}
                  type="button"
                  aria-pressed={variation.voice?.mode === m.id}
                  onClick={() =>
                    update({
                      voice: { ...variation.voice, mode: m.id },
                      selfAiDisclosure: m.id === "elevenlabs" ? true : variation.selfAiDisclosure,
                    })
                  }
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {variation.voice?.mode === "minha_voz" && (
            <div className="st-grid-2">
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <label style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 13 }}>
                  <input
                    type="checkbox"
                    checked={!!variation.voice?.deepFilterNet}
                    onChange={e => update({ voice: { ...variation.voice, deepFilterNet: e.target.checked } })}
                  />
                  DeepFilterNet 3 (limpeza de ruído de microfone caseiro)
                </label>
                <label style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 13 }}>
                  <input
                    type="checkbox"
                    checked={!!variation.voice?.ultimaTomada}
                    onChange={e => update({ voice: { ...variation.voice, ultimaTomada: e.target.checked } })}
                  />
                  Corte automático de erro (Última Tomada)
                </label>
                <label style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 13 }}>
                  <input
                    type="checkbox"
                    checked={!!variation.voice?.whisperAlign}
                    onChange={e => update({ voice: { ...variation.voice, whisperAlign: e.target.checked } })}
                  />
                  Alinhamento palavra a palavra (Whisper large-v3-turbo)
                </label>
              </div>
              <div className="st-field">
                <span className="st-field-label">Gravação local (.wav / .mp3)</span>
                <label className="st-btn st-btn-sm" style={{ width: "fit-content", cursor: "pointer" }}>
                  <Mic className="ico-p" />
                  Carregar locução do microfone
                  <input type="file" accept="audio/*" hidden onChange={handleAudioFile} />
                </label>
                <span style={{ fontSize: 12, color: "var(--st-subtle)" }}>
                  {audioFileName || "Nenhuma tomada enviada · usando perfil vocal padrão"}
                </span>
              </div>
            </div>
          )}

          {variation.voice?.mode === "elevenlabs" && (
            <div className="st-grid-3">
              <label className="st-field">
                <span className="st-field-label">Voz ElevenLabs v4</span>
                <select
                  className="st-select"
                  value={variation.voice?.voiceId || "jonas"}
                  onChange={e => update({ voice: { ...variation.voice, voiceId: e.target.value } })}
                >
                  {ELEVEN_VOICES.map(v => (
                    <option key={v.id} value={v.id}>{v.nome}</option>
                  ))}
                </select>
              </label>
              <label className="st-field">
                <div className="st-field-head">
                  <span className="st-field-label">Estabilidade</span>
                  <span className="st-field-counter">{Math.round((variation.voice?.stability ?? 0.5) * 100)}%</span>
                </div>
                <input
                  type="range"
                  className="st-range"
                  min={0.1}
                  max={0.95}
                  step={0.05}
                  value={variation.voice?.stability ?? 0.5}
                  onChange={e => update({ voice: { ...variation.voice, stability: Number(e.target.value) } })}
                />
              </label>
              <label className="st-field">
                <div className="st-field-head">
                  <span className="st-field-label">Estilo / Expressão</span>
                  <span className="st-field-counter">{Math.round((variation.voice?.style ?? 0.4) * 100)}%</span>
                </div>
                <input
                  type="range"
                  className="st-range"
                  min={0.05}
                  max={0.95}
                  step={0.05}
                  value={variation.voice?.style ?? 0.4}
                  onChange={e => update({ voice: { ...variation.voice, style: Number(e.target.value) } })}
                />
              </label>
            </div>
          )}

          <div className="st-grid-2">
            <label className="st-field">
              <span className="st-field-label">Trilha musical</span>
              <select
                className="st-select"
                value={variation.audio?.trackId || "shooting-stars"}
                onChange={e => update({ audio: { ...variation.audio, trackId: e.target.value } })}
              >
                {audioTracks.map(t => (
                  <option key={t.id} value={t.id}>
                    {t.nome} ({t.bpm} BPM · {t.origem})
                  </option>
                ))}
              </select>
            </label>

            <div className="st-field">
              <span className="st-field-label">Sincronia de Batida / Drop</span>
              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <button type="button" className="st-btn st-btn-sm" onClick={handleDetectDrop}>
                  <Sparkles className="ico-p" />
                  Detectar Drop
                </button>
                <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12 }}>
                  <input
                    type="checkbox"
                    checked={!!variation.audio?.musicOnlyOnDrop}
                    onChange={e => update({ audio: { ...variation.audio, musicOnlyOnDrop: e.target.checked } })}
                  />
                  Entrar música só no drop
                </label>
              </div>
            </div>
          </div>

          <AudioWaveform samples={audioSamples} dropSec={Number(variation.audio?.dropSec ?? variation.cutSec ?? 2.6)} />

          <div className="st-kpi-strip">
            <div className="st-kpi-cell">
              <span className="st-kpi-label">Master Alvo</span>
              <span className="st-kpi-value">{Number(variation.audio?.masterLufs ?? -14.0).toFixed(1)} LUFS</span>
            </div>
            <div className="st-kpi-cell">
              <span className="st-kpi-label">True Peak</span>
              <span className="st-kpi-value">{Number(variation.audio?.truePeakDbfs ?? -1.2).toFixed(1)} dBFS</span>
            </div>
            <div className="st-kpi-cell">
              <span className="st-kpi-label">Sidechain Ducking</span>
              <span className="st-kpi-value">{variation.audio?.duckingDb ?? -9} dB</span>
            </div>
            <div className="st-kpi-cell">
              <span className="st-kpi-label">Drop Sincronizado</span>
              <span className="st-kpi-value">{Number(variation.audio?.dropSec ?? 2.6).toFixed(1)}s</span>
            </div>
          </div>
        </section>
      )}

      {/* ABA 5 · DESTINO & COMPLIANCE */}
      {tab === "destino" && (
        <section className="st-panel-box" aria-label="Destino de veiculação e compliance Meta/TikTok">
          <div className="st-grid-2">
            <div className="st-field">
              <span className="st-field-label">Destino do Criativo</span>
              <div className="st-segmented">
                <button
                  type="button"
                  aria-pressed={variation.destination === "organico"}
                  onClick={() =>
                    update({
                      destination: "organico",
                      ctaStyle: "link_pill",
                      ctaText: "🔗 LINK NA BIO",
                    })
                  }
                >
                  Orgânico (Reels / TikTok)
                </button>
                <button
                  type="button"
                  aria-pressed={variation.destination === "meta_ads"}
                  onClick={() =>
                    update({
                      destination: "meta_ads",
                      ctaStyle: "barra_branca",
                      ctaText: "toca aqui embaixo 👇",
                    })
                  }
                >
                  Meta / TikTok Ads (Tráfego Pago)
                </button>
              </div>
              <span style={{ fontSize: 12, color: "var(--st-subtle)" }}>
                Em tráfego pago, converte pílula 🔗 LINK para BarraBranca nativa, gera 9:16 + 4:5 e ativa policy_lint estrito.
              </span>
            </div>

            <div className="st-field">
              <span className="st-field-label">Declaração de Mídia Sintética (Meta/TikTok)</span>
              <label style={{ display: "inline-flex", alignItems: "center", gap: 8, height: 34, fontSize: 13 }}>
                <input
                  type="checkbox"
                  checked={!!variation.selfAiDisclosure}
                  onChange={e => update({ selfAiDisclosure: e.target.checked })}
                />
                self_ai_disclosure ativo (obrigatório com Higgsfield ou ElevenLabs)
              </label>
            </div>
          </div>

          <div style={{ borderTop: "1px solid var(--st-border)", paddingTop: 14, display: "flex", flexDirection: "column", gap: 10 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: 13, fontWeight: 700 }}>Pacote Copy Meta Ads (5 campos prontos) + UTM</span>
              <span className="st-mono" style={{ fontSize: 11, color: "var(--st-subtle)" }}>copy-meta.json</span>
            </div>

            {[
              { key: "textoCurto", label: "1. Texto principal curto", value: metaCopy.textoCurto },
              { key: "textoLongo", label: "2. Texto principal longo", value: metaCopy.textoLongo },
              { key: "headline1", label: "3. Título (Headline 1)", value: metaCopy.headline1 },
              { key: "headline2", label: "4. Título alternativo (Headline 2)", value: metaCopy.headline2 },
              { key: "descricao", label: "5. Descrição do link", value: metaCopy.descricao },
              { key: "utmUrl", label: "URL com UTM automático", value: metaCopy.utmUrl },
            ].map(item => (
              <div
                key={item.key}
                style={{
                  display: "grid",
                  gridTemplateColumns: "minmax(0, 1fr) auto",
                  gap: 10,
                  alignItems: "start",
                  padding: "8px 10px",
                  borderRadius: 6,
                  border: "1px solid var(--st-border)",
                  background: "var(--st-bg)",
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div className="st-field-label" style={{ marginBottom: 2 }}>{item.label}</div>
                  <div
                    className={item.key === "utmUrl" ? "st-mono" : ""}
                    style={{ fontSize: 12, color: "var(--st-text)", whiteSpace: "pre-line", wordBreak: "break-word" }}
                  >
                    {item.value}
                  </div>
                </div>
                <button
                  type="button"
                  className="st-btn st-btn-sm"
                  onClick={() => handleCopy(item.key, item.value)}
                  aria-label={`Copiar ${item.label}`}
                >
                  {copiedKey === item.key ? <Check className="ico-p" /> : <Copy className="ico-p" />}
                  {copiedKey === item.key ? "Copiado" : "Copiar"}
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
