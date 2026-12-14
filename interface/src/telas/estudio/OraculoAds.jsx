import { useEffect, useState } from "react";
import { CheckCircle2, Compass, Plus, Save, Sparkles, Trash2 } from "lucide-react";
import { api } from "../../api.js";
import { generateAndromeda, navigateTransition } from "./studioApi.js";

export default function OraculoAds({ ir }) {
  const [canais, setCanais] = useState([]);
  const [ativoId, setAtivoId] = useState("");
  const [novoNome, setNovoNome] = useState("");
  const [novaPlataforma, setNovaPlataforma] = useState("Meta Ads Library");
  const [novoNicho, setNovoNicho] = useState("");
  const [notaTitulo, setNotaTitulo] = useState("");
  const [notaTexto, setNotaTexto] = useState("");
  const [feedback, setFeedback] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState("");

  useEffect(() => {
    let alive = true;
    api("/api/oraculo/canais")
      .then(res => {
        if (!alive) return;
        const lista = Array.isArray(res?.canais) ? res.canais : [];
        setCanais(lista);
        const preferido = lista.find(c => c.id !== "canal-principal") || lista[0];
        if (preferido) setAtivoId(preferido.id);
      })
      .catch(err => {
        if (alive) setErro(err?.message || "Falha ao carregar canais do Oráculo.");
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => { alive = false; };
  }, []);

  const canalAtivo = canais.find(c => c.id === ativoId) || canais[0] || null;

  const adicionarCanal = async e => {
    e.preventDefault();
    const nome = novoNome.trim();
    if (!nome) return;
    setBusy(true);
    try {
      const id = `ref-${Date.now()}`;
      const registro = {
        id,
        name: nome,
        platform: novaPlataforma,
        color: "amber",
        stage: "active",
        posts: [],
        notes: [],
        folders: ["Hooks", "Provas"],
        briefing: {
          niche: novoNicho.trim() || nome,
          audience: "Público comprador no Brasil",
          tone: "Direto, prova real e zero jargão artificial",
          guidelines: "Formato 9:16 + 4:5 · Gancho em até 2.8s · Safe Zone ativa.",
          references: `${novaPlataforma} · Referência adicionada manualmente`,
        },
        logins: [],
        createdAt: new Date().toISOString(),
        revision: null,
      };
      const res = await api("/api/oraculo/canais/adicionar", { canais: [registro] });
      const salvo = res?.canais?.[0] || registro;
      setCanais(prev => [...prev, salvo]);
      setAtivoId(salvo.id);
      setNovoNome("");
      setNovoNicho("");
      setFeedback(`Referência "${salvo.name}" adicionada ao Oráculo de Ads.`);
    } finally {
      setBusy(false);
    }
  };

  const salvarNota = async e => {
    e.preventDefault();
    if (!canalAtivo || !notaTitulo.trim()) return;
    setBusy(true);
    try {
      const atualizado = {
        ...canalAtivo,
        notes: [
          {
            id: `n-${Date.now()}`,
            title: notaTitulo.trim(),
            body: notaTexto.trim() || "Padrão de gancho salvo para reutilização em lote.",
          },
          ...(canalAtivo.notes || []),
        ],
      };
      const res = await api("/api/oraculo/gravar", { registro: atualizado });
      const salvo = res?.registro || atualizado;
      setCanais(prev => prev.map(c => (c.id === salvo.id ? salvo : c)));
      setNotaTitulo("");
      setNotaTexto("");
      setFeedback(`Anotação de gancho gravada em "${salvo.name}" (revisão #${salvo.revision}).`);
    } catch (err) {
      setFeedback(err?.message || "Erro ao gravar anotação.");
    } finally {
      setBusy(false);
    }
  };

  const salvarBriefing = async campoPatch => {
    if (!canalAtivo) return;
    const atualizado = {
      ...canalAtivo,
      briefing: { ...(canalAtivo.briefing || {}), ...campoPatch },
    };
    setCanais(prev => prev.map(c => (c.id === atualizado.id ? atualizado : c)));
  };

  const persistirBriefing = async () => {
    if (!canalAtivo) return;
    setBusy(true);
    try {
      const res = await api("/api/oraculo/gravar", { registro: canalAtivo });
      const salvo = res?.registro || canalAtivo;
      setCanais(prev => prev.map(c => (c.id === salvo.id ? salvo : c)));
      setFeedback(`Ficha do canal "${salvo.name}" salva (revisão #${salvo.revision}).`);
    } finally {
      setBusy(false);
    }
  };

  const apagarCanal = async id => {
    await api(`/api/oraculo/canais/${encodeURIComponent(id)}/apagar`, {});
    setCanais(prev => {
      const rest = prev.filter(c => c.id !== id);
      if (ativoId === id) setAtivoId(rest[0]?.id || "");
      return rest;
    });
    setFeedback("Canal removido do Oráculo.");
  };

  const transformarEmLote = async () => {
    if (!canalAtivo) return;
    setBusy(true);
    try {
      const tema = canalAtivo.briefing?.niche || canalAtivo.name;
      await generateAndromeda(tema);
      setFeedback(`5 novos ângulos Andromeda criados a partir de "${tema}". Abrindo Campanhas...`);
      setTimeout(() => navigateTransition(ir, "/"), 500);
    } finally {
      setBusy(false);
    }
  };

  if (erro) {
    return (
      <div className="st-page">
        <div className="st-panel-box" role="alert">
          <strong>Erro ao carregar Oráculo:</strong> {erro}
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="st-page">
        <div className="st-panel-box">Carregando Oráculo de referências...</div>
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
            <span>Oráculo de Ads &amp; Swipe File</span>
          </div>
          <h1 className="st-title">Oráculo de Referências &amp; Concorrentes</h1>
          <p className="st-subtitle">
            O Oráculo original do PANDORA adaptado para biblioteca de referências de Meta Ads, TikTok Creative Center e canais de nicho.
          </p>
        </div>

        <div className="st-actions">
          <button
            type="button"
            className="st-btn st-btn-primary"
            disabled={!canalAtivo || busy}
            onClick={transformarEmLote}
          >
            <Sparkles className="ico-p" />
            Gerar 5 Ângulos Andromeda
          </button>
        </div>
      </header>

      {feedback && (
        <div className="st-alert" role="status" data-testid="oraculo-feedback-banner">
          <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
            <CheckCircle2 className="ico-p" style={{ color: "var(--st-pass)" }} />
            {feedback}
          </span>
          <button type="button" className="st-btn st-btn-sm st-btn-ghost" onClick={() => setFeedback("")}>
            Fechar
          </button>
        </div>
      )}

      <div className="st-split-layout">
        {/* Lista de Canais / Bibliotecas Monitoradas */}
        <aside className="st-panel-box" aria-label="Canais e bibliotecas de referência">
          <h2 style={{ fontSize: 14, fontWeight: 700, display: "inline-flex", alignItems: "center", gap: 8 }}>
            <Compass className="ico-p" style={{ color: "var(--st-accent)" }} />
            Referências Salvas ({canais.length})
          </h2>

          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {canais.map(c => (
              <div
                key={c.id}
                className="st-clip-item"
                data-selected={canalAtivo?.id === c.id ? "true" : "false"}
                style={{ cursor: "pointer" }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                  <button
                    type="button"
                    onClick={() => setAtivoId(c.id)}
                    style={{
                      textAlign: "left",
                      flex: 1,
                      fontWeight: 700,
                      fontSize: 13,
                      color: "var(--st-text)",
                    }}
                  >
                    {c.name}
                  </button>
                  {canais.length > 1 && (
                    <button
                      type="button"
                      className="st-btn st-btn-sm st-btn-ghost"
                      aria-label={`Remover referência ${c.name}`}
                      onClick={() => apagarCanal(c.id)}
                      style={{ padding: "0 6px" }}
                    >
                      <Trash2 className="ico-p" />
                    </button>
                  )}
                </div>
                <span style={{ fontSize: 11, color: "var(--st-subtle)" }}>
                  {c.platform || "Referência"} · {(c.notes || []).length} notas · rev #{c.revision || 1}
                </span>
              </div>
            ))}
          </div>

          <form onSubmit={adicionarCanal} style={{ display: "flex", flexDirection: "column", gap: 8, paddingTop: 10, borderTop: "1px solid var(--st-border)" }}>
            <span className="st-field-label">Adicionar biblioteca ou canal</span>
            <input
              type="text"
              className="st-input"
              placeholder="Ex.: Meta Ads · Suplementos BR"
              value={novoNome}
              onChange={e => setNovoNome(e.target.value)}
            />
            <select
              className="st-select"
              aria-label="Plataforma da referência"
              value={novaPlataforma}
              onChange={e => setNovaPlataforma(e.target.value)}
            >
              <option value="Meta Ads Library">Meta Ads Library</option>
              <option value="TikTok Ads">TikTok Creative Center</option>
              <option value="YouTube Shorts">YouTube Shorts</option>
              <option value="Instagram Reels">Instagram Reels</option>
            </select>
            <input
              type="text"
              className="st-input"
              placeholder="Nicho principal (opcional)"
              value={novoNicho}
              onChange={e => setNovoNicho(e.target.value)}
            />
            <button type="submit" className="st-btn" disabled={!novoNome.trim() || busy}>
              <Plus className="ico-p" />
              Salvar Referência
            </button>
          </form>
        </aside>

        {/* Detalhe do Canal Ativo: Ficha + Swipe File de Hooks */}
        {canalAtivo ? (
          <section style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div className="st-panel-box">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
                <div>
                  <h2 style={{ fontSize: 16, fontWeight: 700 }}>{canalAtivo.name}</h2>
                  <p style={{ fontSize: 12, color: "var(--st-muted)" }}>
                    {canalAtivo.platform} · {canalAtivo.briefing?.references || "Ficha estratégica para criação em lote"}
                  </p>
                </div>
                <button type="button" className="st-btn st-btn-sm" disabled={busy} onClick={persistirBriefing}>
                  <Save className="ico-p" />
                  Salvar ficha
                </button>
              </div>

              <div className="st-grid-2">
                <label className="st-field">
                  <span className="st-field-label">Nicho / Oferta</span>
                  <input
                    type="text"
                    className="st-input"
                    value={canalAtivo.briefing?.niche || ""}
                    onChange={e => salvarBriefing({ niche: e.target.value })}
                  />
                </label>
                <label className="st-field">
                  <span className="st-field-label">Público-alvo</span>
                  <input
                    type="text"
                    className="st-input"
                    value={canalAtivo.briefing?.audience || ""}
                    onChange={e => salvarBriefing({ audience: e.target.value })}
                  />
                </label>
                <label className="st-field">
                  <span className="st-field-label">Tom &amp; Ritmo</span>
                  <input
                    type="text"
                    className="st-input"
                    value={canalAtivo.briefing?.tone || ""}
                    onChange={e => salvarBriefing({ tone: e.target.value })}
                  />
                </label>
                <label className="st-field">
                  <span className="st-field-label">Diretrizes de Formato</span>
                  <input
                    type="text"
                    className="st-input"
                    value={canalAtivo.briefing?.guidelines || ""}
                    onChange={e => salvarBriefing({ guidelines: e.target.value })}
                  />
                </label>
              </div>
            </div>

            <div className="st-panel-box">
              <h3 style={{ fontSize: 15, fontWeight: 700 }}>Swipe File · Notas de Hooks &amp; Provas</h3>
              <form onSubmit={salvarNota} className="st-grid-2" style={{ alignItems: "end" }}>
                <label className="st-field">
                  <span className="st-field-label">Título do padrão vencedor</span>
                  <input
                    type="text"
                    className="st-input"
                    placeholder="Ex.: Hook 2.2s com comparação na mão"
                    value={notaTitulo}
                    onChange={e => setNotaTitulo(e.target.value)}
                  />
                </label>
                <div style={{ display: "flex", gap: 8 }}>
                  <input
                    type="text"
                    className="st-input"
                    style={{ flex: 1 }}
                    placeholder="Resumo do corte, texto ou prova..."
                    value={notaTexto}
                    onChange={e => setNotaTexto(e.target.value)}
                  />
                  <button type="submit" className="st-btn st-btn-primary" disabled={!notaTitulo.trim() || busy}>
                    <Plus className="ico-p" />
                    Anotar
                  </button>
                </div>
              </form>

              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {(canalAtivo.notes || []).length === 0 ? (
                  <p style={{ fontSize: 12, color: "var(--st-subtle)" }}>
                    Nenhuma anotação de gancho salva ainda para este canal. Registre padrões vencedores acima.
                  </p>
                ) : (
                  (canalAtivo.notes || []).map(nota => (
                    <div
                      key={nota.id}
                      style={{
                        padding: "11px 12px",
                        borderRadius: 6,
                        border: "1px solid var(--st-border)",
                        background: "var(--st-bg)",
                      }}
                    >
                      <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 4 }}>{nota.title}</div>
                      <div style={{ fontSize: 12, color: "var(--st-muted)", lineHeight: 1.5 }}>{nota.body}</div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </section>
        ) : (
          <div className="st-panel-box">Selecione ou adicione uma referência ao lado.</div>
        )}
      </div>
    </div>
  );
}
