import { useEffect, useMemo, useRef, useState } from "react";
import { BookOpen, CheckCircle2, Film, Layers, Play, Search, SlidersHorizontal, X } from "lucide-react";
import { api } from "../../api.js";
import { fetchAdsState, navigateTransition, patchVariation } from "./studioApi.js";

export default function MotionEstilosStudio({ ir }) {
  const [estilos, setEstilos] = useState([]);
  const [capas, setCapas] = useState({});
  const [variations, setVariations] = useState([]);
  const [targetId, setTargetId] = useState("ad-02");
  const [familia, setFamilia] = useState("todas");
  const [busca, setBusca] = useState("");
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState("");
  const [feedback, setFeedback] = useState("");
  const [applyingId, setApplyingId] = useState("");
  const [guiaAberto, setGuiaAberto] = useState({ titulo: "", texto: "" });

  const guiaDialogRef = useRef(null);

  useEffect(() => {
    let alive = true;
    Promise.all([
      api("/api/motion/estilos"),
      api("/api/capas"),
      fetchAdsState(),
    ])
      .then(([listaEstilos, mapaCapas, adsState]) => {
        if (!alive) return;
        setEstilos(Array.isArray(listaEstilos) ? listaEstilos : []);
        setCapas(mapaCapas && typeof mapaCapas === "object" ? mapaCapas : {});
        const vars = adsState?.variations || [];
        setVariations(vars);
        if (vars[1]?.id) setTargetId(vars[1].id);
        else if (vars[0]?.id) setTargetId(vars[0].id);
      })
      .catch(err => {
        if (alive) setErro(err?.message || "Falha ao carregar biblioteca de pacotes de motion.");
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => { alive = false; };
  }, []);

  const familias = useMemo(() => {
    const map = new Map();
    for (const e of estilos) {
      if (e.familia && !map.has(e.familia)) map.set(e.familia, e.familia_nome || e.familia);
    }
    return [...map.entries()];
  }, [estilos]);

  const filtrados = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return estilos.filter(e => {
      if (familia !== "todas" && e.familia !== familia) return false;
      if (!q) return true;
      return (
        e.nome.toLowerCase().includes(q) ||
        e.id.toLowerCase().includes(q) ||
        (e.familia_nome || "").toLowerCase().includes(q) ||
        (e.resumo || "").toLowerCase().includes(q)
      );
    });
  }, [estilos, familia, busca]);

  const abrirGuia = async estilo => {
    setGuiaAberto({ titulo: estilo.nome, texto: "Carregando receita do pacote..." });
    guiaDialogRef.current?.showModal();
    try {
      const res = await api(`/api/motion/guia/${encodeURIComponent(estilo.id)}`);
      setGuiaAberto({
        titulo: `${estilo.nome} · ${estilo.familia_nome}`,
        texto: res?.texto || "Sem receita detalhada para este pacote.",
      });
    } catch {
      setGuiaAberto({ titulo: estilo.nome, texto: "Não foi possível carregar o guia deste pacote." });
    }
  };

  const aplicarNoCriativo = async estilo => {
    if (!targetId) return;
    setApplyingId(estilo.id);
    try {
      const accent = estilo.cores?.[2] || estilo.cores?.[0] || "#f59e0b";
      await patchVariation(targetId, {
        motionStyleId: estilo.id,
        motionStyleName: estilo.nome,
        typography: {
          highlightColor: accent,
        },
      });
      const alvo = variations.find(v => v.id === targetId);
      setFeedback(
        `Pacote "${estilo.nome}" aplicado em ${alvo ? alvo.code : targetId} (camada over-footage + cor de destaque ${accent}).`
      );
    } catch (err) {
      setFeedback(err?.message || "Erro ao aplicar pacote no criativo.");
    } finally {
      setApplyingId("");
    }
  };

  if (erro) {
    return (
      <div className="st-page">
        <div className="st-panel-box" role="alert">
          <strong>Erro ao carregar Estilos de Motion:</strong> {erro}
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="st-page">
        <div className="st-panel-box">Carregando pacotes de motion do estúdio...</div>
      </div>
    );
  }

  return (
    <div className="st-page">
      <header className="st-header">
        <div className="st-header-copy">
          <div className="st-breadcrumb">
            <span>AdStudio Local</span>
            <span>/</span>
            <span>Biblioteca de Motion (PANDORA → Ads)</span>
          </div>
          <h1 className="st-title">Estilos de Motion &amp; Pacotes Visuais</h1>
          <p className="st-subtitle">
            {estilos.length} pacotes reais do catálogo local adaptados para retenção em 9:16 + 4:5 (cenas inteiras e camadas por cima da filmagem real).
          </p>
        </div>

        <div className="st-actions">
          <select
            className="st-select"
            aria-label="Criativo de destino para aplicar estilo"
            value={targetId}
            onChange={e => setTargetId(e.target.value)}
          >
            {variations.map(v => (
              <option key={v.id} value={v.id}>
                Destino: {v.code} · {v.nome}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="st-btn st-btn-primary"
            onClick={() => navigateTransition(ir, `/ads/editor/${targetId}`)}
          >
            <SlidersHorizontal className="ico-p" />
            Abrir Editor
          </button>
        </div>
      </header>

      {feedback && (
        <div className="st-alert" role="status" data-testid="motion-feedback-banner">
          <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
            <CheckCircle2 className="ico-p" style={{ color: "var(--st-pass)" }} />
            {feedback}
          </span>
          <button type="button" className="st-btn st-btn-sm st-btn-ghost" onClick={() => setFeedback("")}>
            Fechar
          </button>
        </div>
      )}

      <div className="st-toolbar">
        <div className="st-toolbar-group" style={{ flex: "1 1 260px" }}>
          <div style={{ position: "relative", flex: 1, maxWidth: 320 }}>
            <Search className="ico-p" style={{ position: "absolute", left: 10, top: 10, color: "var(--st-subtle)" }} />
            <input
              type="search"
              className="st-input"
              style={{ paddingLeft: 32, width: "100%" }}
              placeholder="Buscar pacote, técnica ou família..."
              aria-label="Buscar estilos de motion"
              value={busca}
              onChange={e => setBusca(e.target.value)}
            />
          </div>
          <div className="st-segmented" role="group" aria-label="Filtrar por família de motion">
            <button type="button" aria-pressed={familia === "todas"} onClick={() => setFamilia("todas")}>
              Todos ({estilos.length})
            </button>
            {familias.slice(0, 5).map(([id, nome]) => (
              <button key={id} type="button" aria-pressed={familia === id} onClick={() => setFamilia(id)}>
                {nome}
              </button>
            ))}
          </div>
        </div>
      </div>

      <section className="st-motion-grid" aria-label="Pacotes de motion disponíveis">
        {filtrados.map(estilo => {
          const demoUrl = capas[estilo.id]?.demo || null;
          return (
            <article key={estilo.id} className="st-motion-card">
              <div className="st-motion-media">
                {demoUrl ? (
                  <video
                    src={demoUrl}
                    muted
                    loop
                    playsInline
                    preload="metadata"
                    onMouseEnter={e => e.currentTarget.play().catch(() => {})}
                    onMouseLeave={e => {
                      e.currentTarget.pause();
                      e.currentTarget.currentTime = 0;
                    }}
                    aria-label={`Prévia em vídeo do pacote ${estilo.nome}`}
                  />
                ) : (
                  <div
                    className="st-motion-fallback"
                    style={{
                      background: `linear-gradient(145deg, ${estilo.cores?.[0] || "#1a1f29"}, ${estilo.cores?.[1] || "#0e1015"})`,
                    }}
                  >
                    <Film className="ico-g" style={{ color: estilo.cores?.[2] || "var(--st-accent)" }} />
                    <span className="st-mono" style={{ fontSize: 11, color: "var(--st-muted)" }}>{estilo.id}</span>
                  </div>
                )}
                <div className="st-motion-overlay">
                  <span className="st-mono" style={{ fontSize: 11 }}>{estilo.familia_nome}</span>
                  {demoUrl && (
                    <span className="st-mono" style={{ fontSize: 10, display: "inline-flex", alignItems: "center", gap: 4 }}>
                      <Play style={{ width: 10, height: 10 }} /> MP4
                    </span>
                  )}
                </div>
              </div>

              <div className="st-motion-body">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8 }}>
                  <h2 style={{ fontSize: 14, fontWeight: 700, color: "var(--st-text)" }}>{estilo.nome}</h2>
                  <span className="st-mono" style={{ fontSize: 11, color: "var(--st-subtle)", whiteSpace: "nowrap" }}>
                    {estilo.uso?.inteiras || 0} full · {estilo.uso?.por_cima || 0} overlay
                  </span>
                </div>

                <p className="st-motion-desc">
                  {estilo.resumo || "Pacote com transições e cartões compatíveis com corte rápido de anúncios."}
                </p>

                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginTop: "auto" }}>
                  <div className="st-swatches" aria-label="Paleta do pacote">
                    {(estilo.cores || []).slice(0, 5).map((cor, idx) => (
                      <span key={`${estilo.id}-${idx}`} className="st-swatch" style={{ background: cor }} title={cor} />
                    ))}
                  </div>
                  <span
                    className="st-mono"
                    title={estilo.licenca || "Comercial"}
                    style={{
                      fontSize: 11,
                      color: "var(--st-subtle)",
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      maxWidth: 145,
                    }}
                  >
                    {estilo.licenca || "Comercial"}
                  </span>
                </div>
              </div>

              <div className="st-motion-foot">
                <button type="button" className="st-btn st-btn-sm" onClick={() => abrirGuia(estilo)}>
                  <BookOpen className="ico-p" />
                  Receita
                </button>
                <button
                  type="button"
                  className="st-btn st-btn-sm st-btn-primary"
                  disabled={applyingId === estilo.id}
                  onClick={() => aplicarNoCriativo(estilo)}
                >
                  <Layers className="ico-p" />
                  {applyingId === estilo.id ? "Aplicando..." : "Aplicar no criativo"}
                </button>
              </div>
            </article>
          );
        })}
      </section>

      <dialog ref={guiaDialogRef} className="st-dialog" aria-labelledby="dlg-motion-guia">
        <div className="st-dialog-head">
          <h2 id="dlg-motion-guia" className="st-dialog-title">{guiaAberto.titulo}</h2>
          <button
            type="button"
            className="st-btn st-btn-sm"
            onClick={() => guiaDialogRef.current?.close()}
            aria-label="Fechar receita"
          >
            <X className="ico-p" />
          </button>
        </div>
        <div className="st-dialog-body">
          <pre
            className="st-mono"
            style={{
              whiteSpace: "pre-wrap",
              fontSize: 12,
              lineHeight: 1.6,
              color: "var(--st-muted)",
              margin: 0,
            }}
          >
            {guiaAberto.texto}
          </pre>
        </div>
        <div className="st-dialog-foot">
          <button type="button" className="st-btn" onClick={() => guiaDialogRef.current?.close()}>
            Fechar
          </button>
        </div>
      </dialog>
    </div>
  );
}
