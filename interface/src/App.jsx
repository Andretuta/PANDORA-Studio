import { Component, useEffect, useMemo } from "react";
import { MotionConfig, motion } from "motion/react";
import { TriangleAlert } from "lucide-react";
import StudioTopBar from "./telas/estudio/StudioTopBar.jsx";
import { ROTAS } from "./telas/indice.js";
import { casar, useRota } from "./rota.js";
import { useMovimento } from "./movimento.js";

function TelaErro({ mensagem, ir }) {
  return (
    <div className="st-page">
      <div className="st-panel-box" role="alert" style={{ alignItems: "flex-start" }}>
        <strong style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
          <TriangleAlert className="ico-p" style={{ color: "var(--st-block)" }} />
          Não foi possível abrir esta visão
        </strong>
        <p style={{ color: "var(--st-muted)", fontSize: 13 }}>{mensagem}</p>
        <button type="button" className="st-btn st-btn-primary" onClick={() => ir("/")}>
          Voltar às Campanhas
        </button>
      </div>
    </div>
  );
}

class Guarda extends Component {
  constructor(props) {
    super(props);
    this.state = { erro: null };
  }
  static getDerivedStateFromError(erro) {
    return { erro };
  }
  render() {
    const e = this.state.erro;
    return e ? <TelaErro mensagem={String((e && e.message) || e)} ir={this.props.ir} /> : this.props.children;
  }
}

export default function App() {
  const { caminho, query, ir } = useRota();
  const mov = useMovimento();

  const resolved = useMemo(() => {
    for (const [padrao, T, c] of ROTAS) {
      const params = casar(padrao, caminho);
      if (params) return { Tela: T, params, cerca: c, matched: true };
    }
    const home = ROTAS[0];
    return { Tela: home[1], params: {}, cerca: home[2], matched: false };
  }, [caminho]);

  useEffect(() => {
    if (!resolved.matched && caminho !== "/") {
      try {
        history.replaceState(null, "", "#/");
      } catch {
        // Ignore restricted history state in sandboxed frames.
      }
    }
  }, [resolved.matched, caminho]);

  const { Tela, params, cerca } = resolved;

  return (
    <MotionConfig reducedMotion={mov.modo === "sempre" ? "never" : mov.modo === "nunca" ? "always" : "user"}>
      <div className="studio-shell">
        <StudioTopBar rota={resolved.matched ? caminho : "/"} ir={ir} />
        <motion.main
          key={resolved.matched ? caminho : "/"}
          className={`studio-main ${cerca}`}
          initial={{ opacity: 0, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
        >
          <Guarda key={caminho} ir={ir}>
            <Tela params={params} query={query} ir={ir} />
          </Guarda>
        </motion.main>
      </div>
    </MotionConfig>
  );
}
