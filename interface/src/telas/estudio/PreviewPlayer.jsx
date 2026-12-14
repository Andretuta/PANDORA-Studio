import { useEffect, useMemo, useRef, useState } from "react";
import { animate, stagger } from "animejs";
import { Pause, Play, RotateCcw, Scan, Sparkles } from "lucide-react";

const TOTAL_DURATION = 14.0;
const SCALE = 0.3; // 324x576 = 0.3x de 1080x1920

function formatTime(sec) {
  const s = Math.max(0, Number(sec) || 0);
  const mins = Math.floor(s / 60);
  const rem = (s % 60).toFixed(2).padStart(5, "0");
  return `${String(mins).padStart(2, "0")}:${rem}`;
}

function ProceduralClipCanvas({ clip, timeSec }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;
    const t = timeSec;

    // Fundo atmosférico dinâmico baseado no tipo de clipe
    const cena = clip?.cena || "garagem_moto";
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    if (cena === "higgsfield_capacete") {
      grad.addColorStop(0, "#1d2838");
      grad.addColorStop(0.55, "#111722");
      grad.addColorStop(1, "#090c11");
    } else if (cena === "reacao_nota") {
      grad.addColorStop(0, "#291e1a");
      grad.addColorStop(0.55, "#151110");
      grad.addColorStop(1, "#0b0909");
    } else {
      grad.addColorStop(0, "#19222e");
      grad.addColorStop(0.55, "#0f151e");
      grad.addColorStop(1, "#080b10");
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Feixe de luz cinematográfica em movimento (push-in / varredura)
    const sweepX = w * 0.5 + Math.sin(t * 1.4) * 78;
    const beam = ctx.createRadialGradient(sweepX, h * 0.34, 10, sweepX, h * 0.34, 210);
    beam.addColorStop(0, "rgba(232, 156, 46, 0.24)");
    beam.addColorStop(0.5, "rgba(56, 189, 248, 0.08)");
    beam.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = beam;
    ctx.fillRect(0, 0, w, h);

    // Grade de perspectiva de pista / garagem em movimento
    const horizonY = h * 0.66;
    ctx.strokeStyle = "rgba(148, 163, 184, 0.16)";
    ctx.lineWidth = 1;
    for (let i = -4; i <= 4; i += 1) {
      ctx.beginPath();
      ctx.moveTo(w * 0.5 + i * 24, horizonY);
      ctx.lineTo(w * 0.5 + i * 98, h);
      ctx.stroke();
    }
    for (let r = 0; r < 6; r += 1) {
      const prog = ((r / 6) + (t * 0.38)) % 1;
      const y = horizonY + Math.pow(prog, 1.8) * (h - horizonY);
      ctx.strokeStyle = `rgba(232, 156, 46, ${0.06 + prog * 0.16})`;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Silhueta estilizada central (moto / capacete / foco de ação) com leve câmera na mão
    const camX = Math.sin(t * 3.1) * 2.5;
    const camY = Math.cos(t * 2.4) * 2.2;
    const zoom = 1 + Math.min(0.09, t * 0.025);
    ctx.save();
    ctx.translate(w * 0.5 + camX, h * 0.56 + camY);
    ctx.scale(zoom, zoom);

    // Halo técnico do objeto principal
    ctx.strokeStyle = "rgba(232, 156, 46, 0.38)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, -14, 72, 0, Math.PI * 2);
    ctx.stroke();

    // Silhueta moto esportiva minimalista
    ctx.fillStyle = "#161f2d";
    ctx.strokeStyle = "#64748b";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-66, 36);
    ctx.lineTo(-26, -34);
    ctx.lineTo(36, -34);
    ctx.lineTo(74, 36);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Rodas com rotação animada
    [-46, 52].forEach(wx => {
      ctx.fillStyle = "#0a0e14";
      ctx.strokeStyle = "#94a3b8";
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(wx, 36, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Raios girando
      ctx.strokeStyle = "rgba(232, 156, 46, 0.55)";
      ctx.lineWidth = 1.5;
      for (let s = 0; s < 3; s += 1) {
        const ang = t * 6 + (s * Math.PI * 2) / 3;
        ctx.beginPath();
        ctx.moveTo(wx, 36);
        ctx.lineTo(wx + Math.cos(ang) * 18, 36 + Math.sin(ang) * 18);
        ctx.stroke();
      }
    });

    // Farol dianteiro aceso
    const headlight = ctx.createRadialGradient(64, -12, 2, 64, -12, 46);
    headlight.addColorStop(0, "rgba(255, 248, 220, 0.92)");
    headlight.addColorStop(0.35, "rgba(232, 156, 46, 0.35)");
    headlight.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = headlight;
    ctx.beginPath();
    ctx.arc(64, -12, 46, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    // Partículas de bokeh urbanas suaves
    for (let b = 0; b < 7; b += 1) {
      const bx = ((b * 59 + t * 28) % (w + 40)) - 20;
      const by = 115 + Math.sin(b * 2.1 + t) * 52;
      ctx.fillStyle = b % 2 === 0 ? "rgba(232, 156, 46, 0.16)" : "rgba(148, 163, 184, 0.12)";
      ctx.beginPath();
      ctx.arc(bx, by, 5 + (b % 3) * 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }, [clip, timeSec]);

  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <canvas ref={canvasRef} width={324} height={576} style={{ width: "100%", height: "100%", display: "block" }} />
      <div
        style={{
          position: "absolute",
          top: 10,
          left: 10,
          right: 10,
          display: "flex",
          justifyContent: "space-between",
          fontSize: 10,
          fontFamily: "var(--st-mono)",
          color: "rgba(255,255,255,0.7)",
          pointerEvents: "none",
        }}
      >
        <span>[{clip?.prefixo || "P"}] {clip?.id || "P-01"}</span>
        <span style={{ maxWidth: 190, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {clip?.nome || "Cena 9:16"}
        </span>
      </div>
    </div>
  );
}

function WhatsAppProofFeed({ proof, elapsedProofSec }) {
  const ofertas = proof?.ofertas || [];
  const scrollOffset = Math.min(220, Math.max(0, elapsedProofSec * 24));
  const masked = proof?.cobrirTelefones !== false;

  return (
    <div className="st-wa-proof">
      <div className="st-wa-header">
        <div>
          <div className="st-wa-title">Grupo Ofertas Moto BR</div>
          <div className="st-wa-sub">
            {masked ? "RapidOCR ativo · telefones ocultos" : "ATENÇÃO: telefones expostos"}
          </div>
        </div>
        <span className="st-mono" style={{ fontSize: 10, color: "#00a884" }}>AO VIVO</span>
      </div>
      <div className="st-wa-feed">
        <div className="st-wa-scroll" style={{ transform: `translateY(-${scrollOffset}px)` }}>
          {ofertas.map((item, idx) => (
            <div className="st-wa-msg" key={`${item.titulo}-${idx}`}>
              <div className="st-wa-sender">
                <span className="st-wa-mask" data-masked={masked ? "true" : "false"}>
                  {masked ? "+55 11 •••••-4920" : "+55 11 98412-4920"}
                </span>
                <span>{item.hora}</span>
              </div>
              <div style={{ fontWeight: 700, color: "#f1f5f9" }}>{item.titulo}</div>
              <div className="st-wa-price">
                <span className="st-wa-old">{item.precoDe}</span>
                <span className="st-wa-new">{item.precoPor}</span>
                <span className="st-wa-off">{item.desconto}</span>
              </div>
              <div style={{ fontSize: 10, color: "#8696a0", marginTop: 2 }}>{item.loja}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function AdPlayer({ variation, clipLibrary = [], proofRecordings = [] }) {
  const [playing, setPlaying] = useState(false);
  const [timeSec, setTimeSec] = useState(0);
  const [showSafeZone, setShowSafeZone] = useState(true);
  const [animNonce, setAnimNonce] = useState(0);
  const rafRef = useRef(null);
  const lastTsRef = useRef(0);
  const captionWrapRef = useRef(null);
  const tracksRef = useRef(null);

  useEffect(() => {
    if (!playing) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      return;
    }
    lastTsRef.current = performance.now();
    const tick = now => {
      const dt = (now - lastTsRef.current) / 1000;
      lastTsRef.current = now;
      setTimeSec(prev => {
        const next = prev + dt;
        return next >= TOTAL_DURATION ? 0 : next;
      });
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [playing]);

  const clip = useMemo(
    () => clipLibrary.find(c => c.id === variation.clipId) || clipLibrary[0],
    [clipLibrary, variation.clipId]
  );
  const proof = useMemo(
    () => proofRecordings.find(p => p.id === variation.proofId) || proofRecordings[0],
    [proofRecordings, variation.proofId]
  );

  const cutSec = Number(variation.cutSec ?? 2.8);
  const dropSec = Number(variation.audio?.dropSec ?? cutSec);
  const isTransitioning = Math.abs(timeSec - cutSec) < 0.22;
  const inProof = timeSec >= cutSec;
  const inCta = timeSec >= 9.6;

  const phaseLabel = !inProof
    ? "01 · Gancho (Hook)"
    : inCta
      ? "03 · CTA + Prova"
      : "02 · Prova WhatsApp Full-Screen";

  const fontFamily =
    variation.typography?.fontFamily === "TikTok Sans"
      ? '"Plus Jakarta Sans", "Arimo", sans-serif'
      : `"${variation.typography?.fontFamily || "Baloo 2"}", sans-serif`;

  const fontSizePx = Math.max(13, Math.round((Number(variation.typography?.fontSize ?? 56) || 56) * SCALE));
  const strokePx = Math.max(0, Math.round((Number(variation.typography?.strokeWidth ?? 9) || 0) * SCALE * 0.7));
  const glowPreset = variation.typography?.glow || "none";
  const glowShadow =
    glowPreset === "cyan"
      ? "0 0 12px rgba(53,242,216,0.75)"
      : glowPreset === "lime"
        ? "0 0 12px rgba(166,255,46,0.75)"
        : "0 2px 6px rgba(0,0,0,0.85)";

  const topCaptionY = Math.round((Number(variation.layout?.topoLegendaY ?? 340) || 340) * SCALE);
  const barraY = Math.round((Number(variation.layout?.barraTopY ?? 1380) || 1380) * SCALE);

  const activeCaption = !inProof
    ? timeSec < cutSec * 0.55
      ? variation.hookPhrase1
      : variation.hookPhrase2
    : timeSec < 6.5
      ? variation.midLabel1
      : variation.midLabel2;

  const animMode = variation.typography?.animation || "pop_letter";
  const captionWords = useMemo(() => String(activeCaption || "").split(/\s+/).filter(Boolean), [activeCaption]);

  // Anime.js v5 kinetic typography entrance on caption change or replay
  useEffect(() => {
    const root = captionWrapRef.current;
    if (!root) return;
    const targets = root.querySelectorAll(".st-caption-word");
    if (!targets.length) return;
    if (animMode === "static_phrase") {
      animate(targets, { opacity: [0.4, 1], translateY: [4, 0], duration: 180, ease: "outQuad" });
    } else if (animMode === "bounce_word") {
      animate(targets, {
        opacity: [0, 1],
        translateY: [12, 0],
        scale: [0.82, 1],
        delay: stagger(45),
        duration: 320,
        ease: "outBack(1.8)",
      });
    } else {
      animate(targets, {
        opacity: [0, 1],
        scale: [0.7, 1],
        delay: stagger(32),
        duration: 260,
        ease: "outExpo",
      });
    }
  }, [activeCaption, animMode, animNonce]);

  const isSplit = variation.template === "StyleC_TelaDivididaCrua";
  const isCommentReply = variation.template === "StyleB_RespostaComentario";
  const isMemeTop = variation.template === "StyleD_MemeLegendaBranca";

  const cutPct = Math.min(80, Math.max(10, (cutSec / TOTAL_DURATION) * 100));
  const playheadPct = Math.min(100, Math.max(0, (timeSec / TOTAL_DURATION) * 100));

  const scrubTimeline = e => {
    const box = tracksRef.current?.getBoundingClientRect();
    if (!box) return;
    const laneLeft = box.left + 36;
    const laneWidth = Math.max(1, box.width - 42);
    const ratio = Math.min(1, Math.max(0, (e.clientX - laneLeft) / laneWidth));
    setTimeSec(Number((ratio * TOTAL_DURATION).toFixed(2)));
  };

  return (
    <div className="st-stage-panel">
      <div className="st-monitor-head">
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span className="st-row-code">{variation.code}</span>
          <span className="st-mono" style={{ fontSize: 11, color: "var(--st-subtle)" }}>
            1080×1920 · 30fps
          </span>
        </div>
        <div style={{ display: "flex", gap: 6 }}>
          <button
            type="button"
            className="st-btn st-btn-sm"
            onClick={() => setAnimNonce(n => n + 1)}
            title="Reexecutar animação cinética da legenda (Anime.js)"
          >
            <Sparkles className="ico-p" />
            Animar
          </button>
          <button
            type="button"
            className="st-btn st-btn-sm"
            aria-pressed={showSafeZone}
            onClick={() => setShowSafeZone(s => !s)}
          >
            <Scan className="ico-p" />
            {showSafeZone ? "4:5 Safe: ON" : "4:5 Safe: OFF"}
          </button>
        </div>
      </div>

      {/* Palco do Monitor Vertical 9:16 */}
      <div className="st-monitor-well">
        <div className="st-phone-viewport" data-testid="st-live-player" data-phase={phaseLabel}>
          <div
            className="st-layer-scene"
            data-transition={isTransitioning ? variation.transition || "zoom_blur" : "none"}
          >
            {variation.layout?.fadeFromBlack && timeSec < 0.35 ? (
              <div style={{ position: "absolute", inset: 0, background: "#000000" }} />
            ) : isSplit ? (
              <>
                <div className="st-split-top">
                  <ProceduralClipCanvas clip={clip} timeSec={timeSec} />
                </div>
                <div className="st-split-bottom">
                  <WhatsAppProofFeed proof={proof} elapsedProofSec={timeSec * 0.9} />
                </div>
              </>
            ) : !inProof ? (
              <ProceduralClipCanvas clip={clip} timeSec={timeSec} />
            ) : (
              <WhatsAppProofFeed proof={proof} elapsedProofSec={timeSec - cutSec} />
            )}
          </div>

          {isCommentReply && !inProof && (
            <div className="st-comment-bubble">
              <div className="st-comment-author">Responder ao comentário de @rafael_cg160</div>
              <div className="st-comment-text">Onde vocês acham peça original nesse preço?</div>
            </div>
          )}

          {isMemeTop && !inProof && (
            <div className="st-meme-bar">{variation.hookPhrase1}</div>
          )}

          {/* Legenda Cinética ao Vivo (Anime.js) */}
          {(!isMemeTop || inProof) && activeCaption && (
            <div
              ref={captionWrapRef}
              className="st-caption-layer"
              style={{ top: `${topCaptionY}px` }}
            >
              <span
                className="st-caption-text"
                data-tiktok-box={variation.typography?.tiktokBox ? "true" : "false"}
                style={{
                  fontFamily,
                  fontSize: `${fontSizePx}px`,
                  color: variation.typography?.color || "#FFFFFF",
                  WebkitTextStroke: strokePx ? `${strokePx}px #000000` : "0",
                  paintOrder: "stroke fill",
                  textShadow: glowShadow,
                }}
              >
                {captionWords.map((word, idx) => (
                  <span key={`${word}-${idx}`} className="st-caption-word">
                    {word}
                  </span>
                ))}
              </span>
            </div>
          )}

          {/* CTA / BarraBranca */}
          {variation.ctaStyle === "link_pill" ? (
            <div className="st-link-pill" style={{ top: `${barraY}px` }}>
              {variation.ctaText || "🔗 LINK NA BIO"}
            </div>
          ) : (
            <div className="st-barra-branca" style={{ top: `${barraY}px` }}>
              <div className="st-barra-main">{variation.barraTexto || "Grupo de ofertas aberto hoje"}</div>
              <div className="st-barra-cta">{variation.ctaText || "toca aqui embaixo 👇"}</div>
            </div>
          )}

          {/* Overlay Safe Zone 4:5 (rótulos posicionados fora da área de texto) */}
          {showSafeZone && (
            <div className="st-safezone" aria-hidden="true">
              <div className="st-safezone-crop-top">
                <span className="st-safezone-tag">CORTE 4:5 (0..285px)</span>
                <span className="st-safezone-tag" style={{ color: "var(--st-pass)" }}>SAFE y:285..1490</span>
              </div>
              <div className="st-safezone-box" />
              <div className="st-safezone-crop-bottom">
                <span className="st-safezone-tag">UI META / REELS (1635..1920px)</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Deck de Transporte + Timeline NLE de 3 Faixas (V1, T1, A1) */}
      <div className="st-nle-deck">
        <div className="st-transport-row">
          <div style={{ display: "flex", gap: 6 }}>
            <button
              type="button"
              className="st-btn st-btn-sm st-btn-primary"
              onClick={() => setPlaying(p => !p)}
              aria-label={playing ? "Pausar prévia" : "Reproduzir prévia"}
            >
              {playing ? <Pause className="ico-p" /> : <Play className="ico-p" />}
              {playing ? "Pausar" : "Play"}
            </button>
            <button
              type="button"
              className="st-btn st-btn-sm"
              onClick={() => {
                setPlaying(false);
                setTimeSec(0);
                setAnimNonce(n => n + 1);
              }}
              aria-label="Reiniciar no frame 0"
            >
              <RotateCcw className="ico-p" />
            </button>
          </div>
          <span className="st-mono" style={{ fontSize: 12, color: "var(--st-text)" }}>
            {formatTime(timeSec)} / {formatTime(TOTAL_DURATION)}
          </span>
        </div>

        {/* 3-Track NLE Timeline (clique para fazer scrub) */}
        <div
          ref={tracksRef}
          className="st-nle-tracks"
          onClick={scrubTimeline}
          role="group"
          aria-label="Timeline NLE de 3 faixas (V1 Vídeo, T1 Legenda, A1 Áudio)"
        >
          <div className="st-nle-row">
            <span className="st-nle-label">V1</span>
            <div className="st-nle-lane">
              <div
                className="st-nle-clip"
                style={{
                  left: "0%",
                  width: `${cutPct}%`,
                  background: "oklch(0.32 0.05 245)",
                  color: "#dbeafe",
                }}
              >
                {variation.clipId}
              </div>
              <div
                className="st-nle-clip"
                style={{
                  left: `${cutPct}%`,
                  right: "0%",
                  background: "oklch(0.3 0.06 155)",
                  color: "#dcfce7",
                }}
              >
                PROVA WHATSAPP FULL
              </div>
            </div>
          </div>

          <div className="st-nle-row">
            <span className="st-nle-label">T1</span>
            <div className="st-nle-lane">
              <div
                className="st-nle-clip"
                style={{
                  left: "0%",
                  width: `${cutPct}%`,
                  background: "oklch(0.34 0.07 60)",
                  color: "#fef3c7",
                }}
              >
                HOOK
              </div>
              <div
                className="st-nle-clip"
                style={{
                  left: `${cutPct}%`,
                  width: `${100 - cutPct}%`,
                  background: "oklch(0.25 0.02 250)",
                  color: "#e2e8f0",
                }}
              >
                MID + BARRABRANCA
              </div>
            </div>
          </div>

          <div className="st-nle-row">
            <span className="st-nle-label">A1</span>
            <div className="st-nle-lane">
              <div
                className="st-nle-clip"
                style={{
                  left: variation.audio?.musicOnlyOnDrop ? `${(dropSec / TOTAL_DURATION) * 100}%` : "0%",
                  right: "0%",
                  background: "oklch(0.26 0.04 56)",
                  color: "var(--st-accent)",
                }}
              >
                DROP {dropSec.toFixed(1)}s · {Number(variation.audio?.masterLufs ?? -14.0).toFixed(1)} LUFS
              </div>
            </div>
          </div>

          <div
            className="st-nle-playhead"
            style={{ left: `calc(36px + (100% - 42px) * ${playheadPct / 100})` }}
          />
        </div>

        <input
          type="range"
          className="st-range"
          min={0}
          max={TOTAL_DURATION}
          step={0.05}
          value={timeSec}
          aria-label="Linha do tempo do anúncio"
          onChange={e => setTimeSec(Number(e.target.value))}
        />

        <div className="st-transport-row" style={{ fontSize: 11, color: "var(--st-subtle)" }}>
          <span>{phaseLabel}</span>
          <span className="st-mono">
            Corte: {cutSec.toFixed(1)}s · {variation.transition || "zoom_blur"}
          </span>
        </div>
      </div>
    </div>
  );
}
