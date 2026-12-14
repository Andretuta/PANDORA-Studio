import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, Mic, SlidersHorizontal, Star, Volume2 } from "lucide-react";
import { api } from "../../api.js";
import { fetchAdsState, navigateTransition, patchVariation } from "./studioApi.js";

export default function VozesStudio({ ir }) {
  const [voices, setVoices] = useState([]);
  const [favoritos, setFavoritos] = useState([]);
  const [ritmo, setRitmo] = useState({ cps: 15.5, palavras_min: 160 });
  const [ajustes, setAjustes] = useState({ velocidade: 1.04, pausa_ms: 280 });
  const [variations, setVariations] = useState([]);
  const [targetId, setTargetId] = useState("ad-02");
  const [filtro, setFiltro] = useState("todas");
  const [playingId, setPlayingId] = useState("");
  const [feedback, setFeedback] = useState("");
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState("");

  useEffect(() => {
    let alive = true;
    Promise.all([
      api("/api/vozlab/omnivoice/voices"),
      api("/api/voz/favoritos"),
      api("/api/voz-motor/ritmo"),
      api("/api/voz-motor/ajustes"),
      fetchAdsState(),
    ])
      .then(([vRes, favRes, ritmoRes, ajRes, adsState]) => {
        if (!alive) return;
        setVoices(Array.isArray(vRes?.voices) ? vRes.voices : []);
        setFavoritos(Array.isArray(favRes?.ids) ? favRes.ids : []);
        if (ritmoRes) setRitmo(ritmoRes);
        if (ajRes) setAjustes(ajRes);
        const vars = adsState?.variations || [];
        setVariations(vars);
        if (vars[1]?.id) setTargetId(vars[1].id);
        else if (vars[0]?.id) setTargetId(vars[0].id);
      })
      .catch(err => {
        if (alive) setErro(err?.message || "Falha ao carregar biblioteca de vozes.");
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => { alive = false; };
  }, []);

  const favSet = useMemo(() => new Set(favoritos), [favoritos]);

  const filtradas = useMemo(() => {
    return voices.filter(v => {
      if (filtro === "favoritas") return favSet.has(v.id);
      if (filtro === "eleven") return (v.motor || "").toLowerCase().includes("eleven");
      if (filtro === "local") return !(v.motor || "").toLowerCase().includes("eleven");
      return true;
    });
  }, [voices, filtro, favSet]);

  const toggleFavorito = async id => {
    const res = await api("/api/voz/favoritos", { id });
    if (Array.isArray(res?.ids)) setFavoritos(res.ids);
  };

  const ouvirAmostra = voice => {
    setPlayingId(voice.id);
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(
          voice.sampleText || "Parei de pagar o dobro na oficina depois que entrei no grupo de ofertas."
        );
        utter.lang = voice.lang || "pt-BR";
        utter.rate = Math.min(1.4, Math.max(0.85, (voice.cadenciaWpm || 160) / 150));
        utter.onend = () => setPlayingId("");
        utter.onerror = () => setPlayingId("");
        window.speechSynthesis.speak(utter);
        setTimeout(() => setPlayingId(cur => (cur === voice.id ? "" : cur)), 4500);
        return;
      } catch {
        // Fallback visual abaixo caso speechSynthesis esteja indisponível.
      }
    }
    setTimeout(() => setPlayingId(""), 1200);
  };

  const aplicarVoz = async voice => {
    if (!targetId) return;
    const isEleven = (voice.motor || "").toLowerCase().includes("eleven");
    const isMic = voice.id === "minha-voz-mic";
    await patchVariation(targetId, {
      voice: {
        mode: isMic ? "minha_voz_local" : isEleven ? "elevenlabs" : "tts_local",
        name: voice.name,
        wpm: voice.cadenciaWpm || ritmo.palavras_min || 160,
      },
    });
    const alvo = variations.find(v => v.id === targetId);
    setFeedback(`Voz "${voice.name}" (${voice.cadenciaWpm || 160} WPM) vinculada ao criativo ${alvo ? alvo.code : targetId}.`);
  };

  if (erro) {
    return (
      <div className="st-page">
        <div className="st-panel-box" role="alert">
          <strong>Erro ao carregar Vozes:</strong> {erro}
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="st-page">
        <div className="st-panel-box">Carregando biblioteca de vozes e motor de ritmo...</div>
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
            <span>VozLab &amp; Narração BR</span>
          </div>
          <h1 className="st-title">Biblioteca de Vozes para Anúncios</h1>
          <p className="st-subtitle">
            Vozes locais OmniVoice/Edge (R$ 0), microfone com DeepFilterNet e perfis ElevenLabs v4 calibrados para retenção em feed.
          </p>
        </div>

        <div className="st-actions">
          <select
            className="st-select"
            aria-label="Criativo para vincular voz"
            value={targetId}
            onChange={e => setTargetId(e.target.value)}
          >
            {variations.map(v => (
              <option key={v.id} value={v.id}>
                Aplicar em {v.code} · {v.nome}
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

      <section className="st-kpi-strip" aria-label="Calibração de áudio padrão">
        <div className="st-kpi-cell">
          <span className="st-kpi-label">Cadência Alvo</span>
          <span className="st-kpi-value st-mono">{ritmo.palavras_min} WPM</span>
          <span className="st-kpi-note">{ritmo.cps} caracteres/s</span>
        </div>
        <div className="st-kpi-cell">
          <span className="st-kpi-label">Corte de Silêncio</span>
          <span className="st-kpi-value st-mono">{ajustes.pausa_ms} ms</span>
          <span className="st-kpi-note">Velocidade {ajustes.velocidade}x</span>
        </div>
        <div className="st-kpi-cell">
          <span className="st-kpi-label">Master Loudness</span>
          <span className="st-kpi-value st-mono">-14.0 LUFS</span>
          <span className="st-kpi-note">True Peak &lt; -1.0 dBFS</span>
        </div>
        <div className="st-kpi-cell">
          <span className="st-kpi-label">Vozes Favoritas</span>
          <span className="st-kpi-value st-mono">{favoritos.length}</span>
          <span className="st-kpi-note">de {voices.length} perfis prontos</span>
        </div>
      </section>

      {feedback && (
        <div className="st-alert" role="status" data-testid="voice-feedback-banner">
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
        <div className="st-segmented" role="group" aria-label="Filtrar catálogo de vozes">
          <button type="button" aria-pressed={filtro === "todas"} onClick={() => setFiltro("todas")}>
            Todas ({voices.length})
          </button>
          <button type="button" aria-pressed={filtro === "favoritas"} onClick={() => setFiltro("favoritas")}>
            Favoritas ({favoritos.length})
          </button>
          <button type="button" aria-pressed={filtro === "local"} onClick={() => setFiltro("local")}>
            Locais / R$ 0
          </button>
          <button type="button" aria-pressed={filtro === "eleven"} onClick={() => setFiltro("eleven")}>
            ElevenLabs v4
          </button>
        </div>
      </div>

      <section className="st-table-wrap" aria-label="Catálogo de vozes">
        <table className="st-table" style={{ minWidth: 740 }}>
          <thead>
            <tr>
              <th style={{ width: 46 }}>Fav</th>
              <th>Locutor / Perfil</th>
              <th style={{ width: 150 }}>Motor</th>
              <th style={{ width: 110 }}>Cadência</th>
              <th style={{ width: 150 }}>Custo</th>
              <th style={{ width: 230, textAlign: "right" }}>Ações</th>
            </tr>
          </thead>
          <tbody>
            {filtradas.map(v => {
              const isFav = favSet.has(v.id);
              const isPlaying = playingId === v.id;
              return (
                <tr key={v.id}>
                  <td>
                    <button
                      type="button"
                      className="st-btn st-btn-sm st-btn-ghost"
                      aria-label={isFav ? `Remover ${v.name} dos favoritos` : `Favoritar ${v.name}`}
                      aria-pressed={isFav}
                      onClick={() => toggleFavorito(v.id)}
                      style={{ padding: "0 6px" }}
                    >
                      <Star
                        className="ico-p"
                        style={{
                          color: isFav ? "var(--st-accent)" : "var(--st-subtle)",
                          fill: isFav ? "var(--st-accent)" : "none",
                        }}
                      />
                    </button>
                  </td>
                  <td>
                    <span className="st-row-title">{v.name}</span>
                    <span className="st-row-meta">{v.perfil || v.lang}</span>
                  </td>
                  <td style={{ fontSize: 12 }}>{v.motor || "Local"}</td>
                  <td className="st-mono" style={{ fontSize: 12 }}>{v.cadenciaWpm || 160} WPM</td>
                  <td style={{ fontSize: 12, color: "var(--st-muted)" }}>{v.custo || "R$ 0"}</td>
                  <td style={{ textAlign: "right" }}>
                    <div style={{ display: "inline-flex", gap: 6 }}>
                      <button
                        type="button"
                        className="st-btn st-btn-sm"
                        onClick={() => ouvirAmostra(v)}
                      >
                        <Volume2 className="ico-p" />
                        {isPlaying ? "Tocando..." : "Ouvir"}
                      </button>
                      <button
                        type="button"
                        className="st-btn st-btn-sm st-btn-primary"
                        onClick={() => aplicarVoz(v)}
                      >
                        <Mic className="ico-p" />
                        Usar voz
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
    </div>
  );
}
