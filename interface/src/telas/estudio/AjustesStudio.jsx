import { useEffect, useState } from "react";
import { CheckCircle2, Cpu, RotateCcw, Save, Sliders } from "lucide-react";
import { api } from "../../api.js";
import { useMovimento } from "../../movimento.js";
import { fetchAdsState, navigateTransition } from "./studioApi.js";

export default function AjustesStudio({ ir }) {
  const mov = useMovimento();
  const [config, setConfig] = useState(null);
  const [maquina, setMaquina] = useState(null);
  const [novidades, setNovidades] = useState(null);
  const [variations, setVariations] = useState([]);
  const [realPct, setRealPct] = useState(40);
  const [motionPct, setMotionPct] = useState(20);
  const [feedback, setFeedback] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    Promise.all([
      api("/api/config"),
      api("/api/perfil-maquina"),
      api("/api/atualizacao/novidades"),
      fetchAdsState(),
    ])
      .then(([cfg, perf, nov, adsState]) => {
        if (!alive) return;
        setConfig(cfg || {});
        setMaquina(perf?.maquina || null);
        setNovidades(nov || null);
        setVariations(adsState?.variations || []);
        setRealPct(cfg?.mistura?.realPct ?? 40);
        setMotionPct(cfg?.mistura?.motionPct ?? 20);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => { alive = false; };
  }, []);

  const iaPct = Math.max(0, 100 - realPct - motionPct);

  const salvarMistura = async (r = realPct, m = motionPct) => {
    const ia = Math.max(0, 100 - r - m);
    await api("/api/config", { mistura: { realPct: r, motionPct: m, iaPct: ia } });
    setRealPct(r);
    setMotionPct(m);
    setFeedback(`Proporção padrão salva: ${r}% real · ${m}% motion · ${ia}% IA.`);
  };

  if (loading) {
    return (
      <div className="st-page">
        <div className="st-panel-box">Carregando ajustes do estúdio e fila GPU...</div>
      </div>
    );
  }

  const prontos = variations.filter(v => v.status === "pronto").length;
  const bloqueados = variations.filter(v => !v.qa?.canExport).length;

  return (
    <div className="st-page">
      <header className="st-header">
        <div className="st-header-copy">
          <div className="st-breadcrumb">
            <span>AdStudio Local</span>
            <span>/</span>
            <span>Fila &amp; Ajustes do Estúdio</span>
          </div>
          <h1 className="st-title">Fila de Render, Mistura de Material &amp; Hardware</h1>
          <p className="st-subtitle">
            Controle da proporção real/motion herdada do PANDORA, perfil da placa de vídeo e preferências da interface.
          </p>
        </div>

        <div className="st-actions">
          <button type="button" className="st-btn st-btn-primary" onClick={() => navigateTransition(ir, "/")}>
            Ir para Fila de Campanhas
          </button>
        </div>
      </header>

      {feedback && (
        <div className="st-alert" role="status">
          <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
            <CheckCircle2 className="ico-p" style={{ color: "var(--st-pass)" }} />
            {feedback}
          </span>
          <button type="button" className="st-btn st-btn-sm st-btn-ghost" onClick={() => setFeedback("")}>
            Fechar
          </button>
        </div>
      )}

      <section className="st-kpi-strip" aria-label="Resumo da fila e hardware">
        <div className="st-kpi-cell">
          <span className="st-kpi-label">Criativos na Fila</span>
          <span className="st-kpi-value st-mono">{variations.length}</span>
          <span className="st-kpi-note">{prontos} prontos · {bloqueados} bloqueados</span>
        </div>
        <div className="st-kpi-cell">
          <span className="st-kpi-label">Placa / Motor GPU</span>
          <span className="st-kpi-value" style={{ fontSize: 16 }}>{maquina?.gpu_nome || "Local GPU"}</span>
          <span className="st-kpi-note st-mono">{maquina ? `${maquina.vram_mb} MB VRAM · ${maquina.ram_gb} GB RAM` : "Fila única"}</span>
        </div>
        <div className="st-kpi-cell">
          <span className="st-kpi-label">Mistura Padrão</span>
          <span className="st-kpi-value st-mono">{realPct}% / {motionPct}%</span>
          <span className="st-kpi-note">Real · Motion ({iaPct}% IA)</span>
        </div>
        <div className="st-kpi-cell">
          <span className="st-kpi-label">Versão Base</span>
          <span className="st-kpi-value st-mono">v{novidades?.atual || "1.0.5"}</span>
          <span className="st-kpi-note">AdStudio sobre núcleo PANDORA</span>
        </div>
      </section>

      <div className="st-grid-2">
        <section className="st-panel-box" aria-label="Mistura de material do estúdio">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
            <h2 style={{ fontSize: 15, fontWeight: 700, display: "inline-flex", alignItems: "center", gap: 8 }}>
              <Sliders className="ico-p" style={{ color: "var(--st-accent)" }} />
              Mistura de Material (Padrão PANDORA)
            </h2>
            <button type="button" className="st-btn st-btn-sm" onClick={() => salvarMistura(40, 20)}>
              <RotateCcw className="ico-p" />
              Padrão 40/20
            </button>
          </div>
          <p style={{ fontSize: 12, color: "var(--st-muted)" }}>
            Define o equilíbrio entre filmagens reais (oficina/WhatsApp), camadas de motion por cima e clipes gerados por IA.
          </p>

          <label className="st-field">
            <div className="st-field-head">
              <span className="st-field-label">Material Real (Filmagem / Provas)</span>
              <span className="st-field-counter">{realPct}%</span>
            </div>
            <input
              type="range"
              className="st-range"
              min={10}
              max={80}
              step={5}
              value={realPct}
              onChange={e => {
                const next = Number(e.target.value);
                setRealPct(next);
                if (next + motionPct > 100) setMotionPct(100 - next);
              }}
            />
          </label>

          <label className="st-field">
            <div className="st-field-head">
              <span className="st-field-label">Motion por cima da filmagem</span>
              <span className="st-field-counter">{motionPct}%</span>
            </div>
            <input
              type="range"
              className="st-range"
              min={0}
              max={Math.min(50, 100 - realPct)}
              step={5}
              value={motionPct}
              onChange={e => setMotionPct(Number(e.target.value))}
            />
          </label>

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingTop: 4 }}>
            <span className="st-mono" style={{ fontSize: 12, color: "var(--st-muted)" }}>
              Clipes gerados por IA (Higgsfield): <strong>{iaPct}%</strong>
            </span>
            <button type="button" className="st-btn st-btn-primary st-btn-sm" onClick={() => salvarMistura(realPct, motionPct)}>
              <Save className="ico-p" />
              Salvar proporção
            </button>
          </div>
        </section>

        <section className="st-panel-box" aria-label="Preferências de interface e fila GPU">
          <h2 style={{ fontSize: 15, fontWeight: 700, display: "inline-flex", alignItems: "center", gap: 8 }}>
            <Cpu className="ico-p" />
            Interface, Movimento &amp; Fila GPU
          </h2>

          <div className="st-field">
            <span className="st-field-label">Animações da interface</span>
            <div className="st-segmented" role="group" aria-label="Modo de animações">
              <button type="button" aria-pressed={mov.modo === "sistema"} onClick={() => mov.definir("sistema")}>
                Seguir sistema
              </button>
              <button type="button" aria-pressed={mov.modo === "sempre"} onClick={() => mov.definir("sempre")}>
                Sempre ligadas
              </button>
              <button type="button" aria-pressed={mov.modo === "nunca"} onClick={() => mov.definir("nunca")}>
                Movimento reduzido
              </button>
            </div>
          </div>

          <div style={{ fontSize: 12, color: "var(--st-muted)", display: "flex", flexDirection: "column", gap: 6 }}>
            <div>• Execução GPU em fila única: voz, Whisper e render nunca competem pela VRAM.</div>
            <div>• Pasta local configurada: <span className="st-mono">{config?.pasta_projetos || "projetos"}</span></div>
            <div>• Núcleos detectados: <span className="st-mono">{maquina?.cpu_nucleos || 8} threads</span></div>
          </div>
        </section>
      </div>

      {novidades?.notas?.length > 0 && (
        <section className="st-panel-box" aria-label="Histórico de novidades do núcleo">
          <h2 style={{ fontSize: 15, fontWeight: 700 }}>Notas de Versão do Estúdio</h2>
          <div className="st-grid-2">
            {novidades.notas.slice(0, 2).map(n => (
              <div
                key={n.versao}
                style={{
                  padding: 12,
                  borderRadius: 6,
                  border: "1px solid var(--st-border)",
                  background: "var(--st-bg)",
                }}
              >
                <div className="st-mono" style={{ fontSize: 12, fontWeight: 700, color: "var(--st-accent)", marginBottom: 6 }}>
                  {n.versao}
                </div>
                <ul style={{ margin: 0, paddingLeft: 16, fontSize: 12, color: "var(--st-muted)", lineHeight: 1.55 }}>
                  {n.itens.slice(0, 4).map((it, idx) => (
                    <li key={idx}>{it}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
