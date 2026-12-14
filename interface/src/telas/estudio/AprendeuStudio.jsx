import { useEffect, useMemo, useState } from "react";
import { BookMarked, CheckCircle2, Plus, Trash2 } from "lucide-react";
import { api } from "../../api.js";

const CATEGORIAS = ["Todas", "Roteiro", "Policy", "Visual", "Áudio"];

const PRESETS = [
  {
    nome: "Sem jargão de agência",
    categoria: "Roteiro",
    texto: "Banir termos como 'descubra o segredo', 'revolucionário' e 'transforme sua vida'. Usar fala real de consumidor brasileiro.",
  },
  {
    nome: "Prova real antes dos 6 segundos",
    categoria: "Visual",
    texto: "Inserir gravação de tela WhatsApp, produto físico ou nota fiscal com OCR mascarado antes do segundo 6.",
  },
  {
    nome: "Safe Zone 4:5 obrigatória",
    categoria: "Policy",
    texto: "Nunca posicionar legendas ou CTA fora de y 285..1490 px para evitar corte no Feed 4:5 e sobreposição da interface Reels/TikTok.",
  },
];

export default function AprendeuStudio() {
  const [regras, setRegras] = useState([]);
  const [filtro, setFiltro] = useState("Todas");
  const [nome, setNome] = useState("");
  const [categoria, setCategoria] = useState("Roteiro");
  const [texto, setTexto] = useState("");
  const [feedback, setFeedback] = useState("");
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState("");

  useEffect(() => {
    let alive = true;
    api("/api/instrucoes")
      .then(lista => {
        if (alive) setRegras(Array.isArray(lista) ? lista : []);
      })
      .catch(err => {
        if (alive) setErro(err?.message || "Falha ao carregar memória de regras.");
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => { alive = false; };
  }, []);

  const filtradas = useMemo(() => {
    return regras.filter(r => filtro === "Todas" || (r.categoria || "Roteiro") === filtro);
  }, [regras, filtro]);

  const adicionarRegra = async e => {
    e.preventDefault();
    if (!nome.trim()) return;
    const res = await api("/api/instrucoes", { nome: nome.trim(), categoria, texto: texto.trim() });
    if (Array.isArray(res?.itens)) setRegras(res.itens);
    setNome("");
    setTexto("");
    setFeedback("Nova regra salva na memória permanente do estúdio.");
  };

  const aplicarPreset = async preset => {
    const res = await api("/api/instrucoes", preset);
    if (Array.isArray(res?.itens)) setRegras(res.itens);
    setFeedback(`Regra "${preset.nome}" adicionada ao estúdio.`);
  };

  const alternarRegra = async itemNome => {
    const res = await api("/api/instrucoes/toggle", { nome: itemNome });
    if (Array.isArray(res?.itens)) setRegras(res.itens);
  };

  const removerRegra = async itemNome => {
    const res = await api("/api/instrucoes/remover", { nome: itemNome });
    if (Array.isArray(res?.itens)) setRegras(res.itens);
    setFeedback(`Regra "${itemNome}" removida.`);
  };

  if (erro) {
    return (
      <div className="st-page">
        <div className="st-panel-box" role="alert">
          <strong>Erro ao carregar Aprendeu:</strong> {erro}
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="st-page">
        <div className="st-panel-box">Carregando regras aprendidas...</div>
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
            <span>Aprendeu &amp; Memória da Marca</span>
          </div>
          <h1 className="st-title">Aprendeu · Regras Permanentes de Produção</h1>
          <p className="st-subtitle">
            Ensine preferências de roteiro, policy Meta/TikTok, proporção visual e áudio para orientar todos os novos lotes Andromeda.
          </p>
        </div>
      </header>

      {feedback && (
        <div className="st-alert" role="status" data-testid="aprendeu-feedback-banner">
          <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
            <CheckCircle2 className="ico-p" style={{ color: "var(--st-pass)" }} />
            {feedback}
          </span>
          <button type="button" className="st-btn st-btn-sm st-btn-ghost" onClick={() => setFeedback("")}>
            Fechar
          </button>
        </div>
      )}

      <section className="st-panel-box" aria-label="Ensinar nova regra">
        <h2 style={{ fontSize: 15, fontWeight: 700, display: "inline-flex", alignItems: "center", gap: 8 }}>
          <BookMarked className="ico-p" style={{ color: "var(--st-accent)" }} />
          Ensinar nova regra ao estúdio
        </h2>

        <form onSubmit={adicionarRegra} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div className="st-grid-2">
            <label className="st-field">
              <span className="st-field-label">Título da regra</span>
              <input
                type="text"
                className="st-input"
                placeholder="Ex.: Sempre mostrar nota fiscal nos primeiros 3s"
                value={nome}
                onChange={e => setNome(e.target.value)}
              />
            </label>
            <label className="st-field">
              <span className="st-field-label">Categoria</span>
              <select className="st-select" value={categoria} onChange={e => setCategoria(e.target.value)}>
                {CATEGORIAS.filter(c => c !== "Todas").map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </label>
          </div>

          <label className="st-field">
            <span className="st-field-label">Instrução detalhada</span>
            <textarea
              className="st-textarea"
              style={{ minHeight: 68 }}
              placeholder="Descreva o que o estúdio deve sempre fazer ou evitar nos criativos..."
              value={texto}
              onChange={e => setTexto(e.target.value)}
            />
          </label>

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {PRESETS.map(p => (
                <button key={p.nome} type="button" className="st-btn st-btn-sm" onClick={() => aplicarPreset(p)}>
                  + {p.nome}
                </button>
              ))}
            </div>
            <button type="submit" className="st-btn st-btn-primary" disabled={!nome.trim()}>
              <Plus className="ico-p" />
              Salvar regra
            </button>
          </div>
        </form>
      </section>

      <div className="st-toolbar">
        <div className="st-segmented" role="group" aria-label="Filtrar regras por categoria">
          {CATEGORIAS.map(c => (
            <button key={c} type="button" aria-pressed={filtro === c} onClick={() => setFiltro(c)}>
              {c}
            </button>
          ))}
        </div>
      </div>

      <section className="st-table-wrap" aria-label="Lista de regras ativas">
        <table className="st-table" style={{ minWidth: 680 }}>
          <thead>
            <tr>
              <th style={{ width: 110 }}>Categoria</th>
              <th>Regra e Diretriz</th>
              <th style={{ width: 120 }}>Estado</th>
              <th style={{ width: 170, textAlign: "right" }}>Ações</th>
            </tr>
          </thead>
          <tbody>
            {filtradas.map(r => {
              const ativa = r.ativa !== false;
              return (
                <tr key={r.nome}>
                  <td className="st-mono" style={{ fontSize: 12 }}>{r.categoria || "Roteiro"}</td>
                  <td>
                    <span className="st-row-title">{r.nome}</span>
                    <span className="st-row-meta">{r.texto}</span>
                  </td>
                  <td>
                    <span className={`st-status ${ativa ? "st-status-pass" : "st-status-neutral"}`}>
                      <span className="st-dot" />
                      {ativa ? "Ativa" : "Pausada"}
                    </span>
                  </td>
                  <td style={{ textAlign: "right" }}>
                    <div style={{ display: "inline-flex", gap: 6 }}>
                      <button type="button" className="st-btn st-btn-sm" onClick={() => alternarRegra(r.nome)}>
                        {ativa ? "Pausar" : "Ativar"}
                      </button>
                      <button
                        type="button"
                        className="st-btn st-btn-sm st-btn-ghost"
                        aria-label={`Remover regra ${r.nome}`}
                        onClick={() => removerRegra(r.nome)}
                      >
                        <Trash2 className="ico-p" />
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
