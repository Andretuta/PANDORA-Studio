import { useRef } from "react";
import { LayoutGroup, motion } from "motion/react";
import {
  BookMarked,
  ChevronDown,
  Compass,
  Film,
  Layers,
  Mic,
  Plug,
  Settings2,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import { navigateTransition } from "./studioApi.js";

const PRIMARY_NAV = [
  { id: "campanhas", path: "/", match: r => r === "/", label: "Campanhas", Icon: Film },
  { id: "editor", path: "/ads/editor/ad-02", match: r => r.startsWith("/ads/editor") || r.startsWith("/editor"), label: "Editor", Icon: SlidersHorizontal },
  { id: "estilos", path: "/estilos", match: r => r.startsWith("/estilos"), label: "Estilos", Icon: Layers },
  { id: "vozes", path: "/vozes", match: r => r.startsWith("/vozes"), label: "Vozes", Icon: Mic },
  { id: "oraculo", path: "/oraculo", match: r => r.startsWith("/oraculo"), label: "Oráculo", Icon: Compass },
];

const SECONDARY_TOOLS = [
  {
    id: "higgsfield",
    path: "/ads/higgsfield",
    match: r => r.startsWith("/ads/higgsfield") || r.startsWith("/higgsfield"),
    label: "Higgsfield MCP",
    desc: "Cinema IA · Pattern Interrupt 3–5s",
    Icon: Sparkles,
  },
  {
    id: "aprendeu",
    path: "/aprendeu",
    match: r => r.startsWith("/aprendeu"),
    label: "Aprendeu & Regras",
    desc: "Memória de roteiro, policy e marca",
    Icon: BookMarked,
  },
  {
    id: "conexoes",
    path: "/ads/conexoes",
    match: r => r.startsWith("/ads/conexoes") || r.startsWith("/conexoes"),
    label: "Conexões 9Router",
    desc: "Assinaturas OAuth, fallback e GPU",
    Icon: Plug,
  },
  {
    id: "ajustes",
    path: "/ajustes",
    match: r => r.startsWith("/ajustes") || r.startsWith("/fila"),
    label: "Fila & Ajustes",
    desc: "Mistura 40/20, hardware e novidades",
    Icon: Settings2,
  },
];

export default function StudioTopBar({ rota, ir }) {
  const menuRef = useRef(null);
  const activeTool = SECONDARY_TOOLS.find(t => t.match(rota)) || null;

  const openRoute = path => {
    try {
      menuRef.current?.hidePopover?.();
    } catch {
      // Ignore if popover is already closed.
    }
    navigateTransition(ir, path);
  };

  return (
    <header className="studio-topbar" aria-label="Barra principal do AdStudio">
      <div className="studio-brand-wrap">
        <a
          href="#/"
          className="studio-brand"
          onClick={e => {
            e.preventDefault();
            openRoute("/");
          }}
        >
          <span className="studio-brand-mark" aria-hidden="true">
            <span className="studio-brand-rec" />
          </span>
          <span className="studio-brand-name">AdStudio</span>
        </a>
      </div>

      <LayoutGroup id="studio-top-nav">
        <nav className="studio-nav" aria-label="Áreas principais do estúdio">
          {PRIMARY_NAV.map(({ id, path, match, label, Icon }) => {
            const active = match(rota);
            return (
              <a
                key={id}
                href={`#${path}`}
                className="studio-nav-link"
                aria-current={active ? "page" : undefined}
                data-active={active ? "true" : "false"}
                onClick={e => {
                  e.preventDefault();
                  openRoute(path);
                }}
              >
                {active && (
                  <motion.span
                    layoutId="studio-nav-pill"
                    className="studio-nav-bg"
                    transition={{ type: "spring", stiffness: 520, damping: 38 }}
                  />
                )}
                <span className="studio-nav-inner">
                  <Icon className="ico-p" />
                  <span>{label}</span>
                </span>
              </a>
            );
          })}
        </nav>
      </LayoutGroup>

      <div className="studio-topbar-right">
        <button
          type="button"
          className={`st-btn st-btn-sm ${activeTool ? "st-btn-primary" : ""}`}
          popoverTarget="studio-tools-popover"
          aria-label="Abrir ferramentas do estúdio"
        >
          <span>{activeTool ? activeTool.label : "Estúdio"}</span>
          <ChevronDown className="ico-p" />
        </button>

        <div ref={menuRef} id="studio-tools-popover" popover="auto" className="st-popover st-studio-menu">
          <div className="st-studio-menu-list" role="menu" aria-label="Ferramentas do estúdio">
            {SECONDARY_TOOLS.map(({ id, path, match, label, desc, Icon }) => {
              const isCurrent = match(rota);
              return (
                <a
                  key={id}
                  href={`#${path}`}
                  role="menuitem"
                  className="st-studio-menu-item"
                  data-active={isCurrent ? "true" : "false"}
                  onClick={e => {
                    e.preventDefault();
                    openRoute(path);
                  }}
                >
                  <Icon className="ico-p" style={{ color: isCurrent ? "var(--st-accent)" : "var(--st-muted)", flexShrink: 0 }} />
                  <span style={{ display: "flex", flexDirection: "column", gap: 1, minWidth: 0 }}>
                    <strong style={{ fontSize: 13, color: "var(--st-text)", fontWeight: 600 }}>{label}</strong>
                    <span style={{ fontSize: 11, color: "var(--st-subtle)" }}>{desc}</span>
                  </span>
                </a>
              );
            })}
          </div>
          <div className="st-studio-menu-spec st-mono">
            Saída 9:16 (1080×1920) + 4:5 (1080×1350) · -14.0 LUFS
          </div>
        </div>
      </div>
    </header>
  );
}
