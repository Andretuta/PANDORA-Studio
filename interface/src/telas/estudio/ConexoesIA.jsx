import { useEffect, useState } from "react";
import { Activity, Cpu, GitBranch, Info, Plug, Server } from "lucide-react";
import {
  fetchAdsState,
  setRoutingRole,
  testConnectionLatency,
  toggleOauthConnection,
} from "./studioApi.js";

const ROUTING_ROLES = [
  {
    key: "diretor_criativo",
    titulo: "Diretor Criativo (Roteiros & Ângulos Andromeda)",
    opcoes: [
      { id: "claude-code", label: "9Router · Claude Code (OAuth)" },
      { id: "chatgpt-codex", label: "9Router · ChatGPT / Codex (OAuth)" },
      { id: "gemini-oauth", label: "9Router · Gemini CLI (OAuth)" },
      { id: "ollama", label: "Local RTX 3060 · Ollama (qwen2.5:14b)" },
    ],
  },
  {
    key: "engenheiro_prompt",
    titulo: "Engenheiro de Prompt (Seedance 2.5 / Higgsfield)",
    opcoes: [
      { id: "gemini-oauth", label: "9Router · Gemini CLI (OAuth)" },
      { id: "claude-code", label: "9Router · Claude Code (OAuth)" },
      { id: "chatgpt-codex", label: "9Router · ChatGPT / Codex (OAuth)" },
    ],
  },
  {
    key: "revisor_rapido",
    titulo: "Revisor Rápido (Policy Lint & Headlines Meta Ads)",
    opcoes: [
      { id: "chatgpt-codex", label: "9Router · ChatGPT / Codex (OAuth)" },
      { id: "github-copilot", label: "9Router · GitHub Copilot (OAuth)" },
      { id: "ollama", label: "Local RTX 3060 · Ollama (R$ 0/token)" },
    ],
  },
  {
    key: "voz",
    titulo: "Motor de Voz Padrão",
    opcoes: [
      { id: "minha_voz_local", label: "Minha Voz (Mic + DeepFilterNet + Whisper)" },
      { id: "elevenlabs", label: "ElevenLabs v4 (Jonas / Diego / Lucas / Ezreal)" },
      { id: "tts_local", label: "TTS Local / Edge (R$ 0)" },
      { id: "sem_voz", label: "0 Fricção (Sem Voz · apenas Drop)" },
    ],
  },
];

export default function ConexoesIA() {
  const [connections, setConnections] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [msg, setMsg] = useState("");
  const [testingId, setTestingId] = useState("");

  useEffect(() => {
    let alive = true;
    fetchAdsState()
      .then(data => {
        if (alive) setConnections(data.connections);
      })
      .catch(err => {
        if (alive) setLoadError(err?.message || "Falha ao carregar conexões.");
      });
    return () => { alive = false; };
  }, []);

  const handleToggleOauth = async id => {
    const res = await toggleOauthConnection(id);
    if (res.connections) setConnections(res.connections);
  };

  const handleTest = async id => {
    setTestingId(id);
    try {
      const res = await testConnectionLatency(id);
      if (res.connections) setConnections(res.connections);
      setMsg(`Teste de rota "${id}" respondeu em ${res.latenciaMs} ms.`);
    } finally {
      setTestingId("");
    }
  };

  const handleRoute = async (role, target) => {
    const res = await setRoutingRole(role, target);
    if (res.connections) setConnections(res.connections);
    setMsg("Roteamento inteligente atualizado.");
  };

  if (loadError) {
    return (
      <div className="st-page">
        <div className="st-panel-box" role="alert">
          <strong>Erro ao carregar motores e conexões:</strong> {loadError}
        </div>
      </div>
    );
  }

  if (!connections) {
    return (
      <div className="st-page">
        <div className="st-panel-box">Carregando motores e conexões...</div>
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
            <span>Motores de IA &amp; 9Router</span>
          </div>
          <h1 className="st-title">Motores de IA, 9Router OAuth &amp; GPU Local</h1>
          <p className="st-subtitle">
            Endpoint local <span className="st-mono">{connections.nineRouterEndpoint}</span> · Fallback automático por assinatura + variáveis seguras no servidor.
          </p>
        </div>

        <div className="st-actions">
          <button type="button" className="st-btn st-btn-sm" popoverTarget="conn-fallback-popover">
            <Info className="ico-p" />
            Como funciona o fallback
          </button>
          <div id="conn-fallback-popover" popover="auto" className="st-popover">
            <div style={{ fontWeight: 700, marginBottom: 6 }}>Cadeia de Fallback 9Router</div>
            <p style={{ color: "var(--st-muted)", marginBottom: 6 }}>
              As chamadas de roteiro e revisão tentam primeiro as assinaturas OAuth conectadas na ordem #1 → #4.
            </p>
            <p style={{ color: "var(--st-muted)" }}>
              Se uma assinatura atingir o limite de cota, o 9Router rota automaticamente para a próxima ou para o Ollama local na RTX 3060 (R$ 0/token).
            </p>
          </div>
        </div>
      </header>

      {msg && (
        <div className="st-alert" role="status" data-testid="conn-status-banner">
          <span className="st-mono" style={{ fontSize: 12 }}>{msg}</span>
          <button type="button" className="st-btn st-btn-sm st-btn-ghost" onClick={() => setMsg("")}>
            Fechar
          </button>
        </div>
      )}

      {/* Camada 1 · Assinaturas OAuth via 9Router */}
      <section className="st-panel-box" aria-label="Assinaturas OAuth via 9Router">
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
          <h2 style={{ fontSize: 15, fontWeight: 700, display: "inline-flex", alignItems: "center", gap: 8 }}>
            <Plug className="ico-p" style={{ color: "var(--st-accent)" }} />
            Camada 1 · Assinaturas OAuth via 9Router (Prioridade &amp; Fallback)
          </h2>
          <span className="st-mono" style={{ fontSize: 11, color: "var(--st-subtle)" }}>
            {connections.nineRouterEndpoint}
          </span>
        </div>

        <div className="st-table-wrap">
          <table className="st-table" style={{ minWidth: 680 }}>
            <thead>
              <tr>
                <th style={{ width: 76 }}>Ordem</th>
                <th>Assinatura OAuth</th>
                <th>Modelo Ativo</th>
                <th style={{ width: 120 }}>Latência</th>
                <th style={{ width: 130 }}>Estado</th>
                <th style={{ width: 210, textAlign: "right" }}>Ações</th>
              </tr>
            </thead>
            <tbody>
              {connections.oauthSubscriptions.map(item => (
                <tr key={item.id}>
                  <td className="st-row-code">#{item.ordemFallback}</td>
                  <td style={{ color: "var(--st-text)", fontWeight: 600 }}>{item.nome}</td>
                  <td className="st-mono" style={{ fontSize: 12 }}>{item.modelo}</td>
                  <td className="st-mono" style={{ fontSize: 12 }}>
                    {item.latenciaMs != null ? `${item.latenciaMs} ms` : "—"}
                  </td>
                  <td>
                    <span className={`st-status ${item.status === "conectado" ? "st-status-pass" : "st-status-warn"}`}>
                      <span className="st-dot" />
                      {item.status === "conectado" ? "Conectado" : "Pendente"}
                    </span>
                  </td>
                  <td style={{ textAlign: "right" }}>
                    <div style={{ display: "inline-flex", gap: 6 }}>
                      <button
                        type="button"
                        className="st-btn st-btn-sm"
                        disabled={testingId === item.id}
                        onClick={() => handleTest(item.id)}
                      >
                        <Activity className="ico-p" />
                        Testar
                      </button>
                      <button
                        type="button"
                        className="st-btn st-btn-sm"
                        onClick={() => handleToggleOauth(item.id)}
                      >
                        {item.status === "conectado" ? "Desconectar" : "Conectar OAuth"}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Roteamento Inteligente por Papel */}
      <section className="st-panel-box" aria-label="Roteamento inteligente por papel">
        <h2 style={{ fontSize: 15, fontWeight: 700, display: "inline-flex", alignItems: "center", gap: 8 }}>
          <GitBranch className="ico-p" style={{ color: "var(--st-accent)" }} />
          Roteamento Inteligente por Papel
        </h2>
        <div className="st-grid-2">
          {ROUTING_ROLES.map(role => (
            <label className="st-field" key={role.key}>
              <span className="st-field-label">{role.titulo}</span>
              <select
                className="st-select"
                value={connections.routing[role.key] || role.opcoes[0].id}
                onChange={e => handleRoute(role.key, e.target.value)}
              >
                {role.opcoes.map(op => (
                  <option key={op.id} value={op.id}>{op.label}</option>
                ))}
              </select>
            </label>
          ))}
        </div>
      </section>

      {/* Camadas 2 e 3 lado a lado */}
      <div className="st-grid-2">
        {/* Camada 2 · Provedores via .env.local (sem inputs de chave na UI por segurança) */}
        <section className="st-panel-box" aria-label="Provedores de servidor configurados via ambiente">
          <h2 style={{ fontSize: 15, fontWeight: 700, display: "inline-flex", alignItems: "center", gap: 8 }}>
            <Server className="ico-p" />
            Camada 2 · Provedores via Ambiente (.env.local)
          </h2>
          <p style={{ fontSize: 12, color: "var(--st-muted)" }}>
            Por segurança, credenciais nunca são digitadas no navegador: defina as variáveis abaixo no arquivo <code>.env.local</code> do servidor.
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {connections.envProviders.map(p => (
              <div
                key={p.id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 10,
                  padding: "9px 10px",
                  borderRadius: 6,
                  border: "1px solid var(--st-border)",
                  background: "var(--st-bg)",
                }}
              >
                <div>
                  <div style={{ fontWeight: 600, fontSize: 13 }}>{p.nome}</div>
                  <div className="st-mono" style={{ fontSize: 11, color: "var(--st-subtle)" }}>
                    {p.envVar} · {p.modelo}
                  </div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span className={`st-status ${p.configurado ? "st-status-pass" : "st-status-neutral"}`}>
                    <span className="st-dot" />
                    {p.configurado ? "Ativo no .env" : "Via .env.local"}
                  </span>
                  <button
                    type="button"
                    className="st-btn st-btn-sm"
                    disabled={testingId === p.id}
                    onClick={() => handleTest(p.id)}
                  >
                    {p.latenciaMs} ms
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Camada 3 · Motores Locais RTX 3060 (Offline / R$ 0) */}
        <section className="st-panel-box" aria-label="Motores locais RTX 3060">
          <h2 style={{ fontSize: 15, fontWeight: 700, display: "inline-flex", alignItems: "center", gap: 8 }}>
            <Cpu className="ico-p" />
            Camada 3 · Motores Locais Offline (R$ 0)
          </h2>
          <p style={{ fontSize: 12, color: "var(--st-muted)" }}>
            Processamento pesado executado localmente na placa de vídeo, um por vez na fila.
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {connections.localEngines.map(eng => (
              <div
                key={eng.id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 10,
                  padding: "9px 10px",
                  borderRadius: 6,
                  border: "1px solid var(--st-border)",
                  background: "var(--st-bg)",
                }}
              >
                <div>
                  <div style={{ fontWeight: 600, fontSize: 13 }}>{eng.nome}</div>
                  <div style={{ fontSize: 11, color: "var(--st-subtle)" }}>{eng.detalhe}</div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <span className="st-status st-status-pass">
                    <span className="st-dot" />
                    Pronto
                  </span>
                  <div className="st-mono" style={{ fontSize: 10, color: "var(--st-subtle)", marginTop: 2 }}>
                    {eng.hardware}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
