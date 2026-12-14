import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { criarStore } from "./server/store.js";
import { criarApiRouter } from "./server/api.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const cliPortIdx = process.argv.indexOf("--port");
const cliPort = cliPortIdx >= 0 ? Number(process.argv[cliPortIdx + 1]) : NaN;
const PORT = Number.isFinite(cliPort) && cliPort > 0 ? cliPort : Number(process.env.DEFAULT_APP_PORT || process.env.PORT || 3000);
const isProd = process.env.NODE_ENV === "production";

process.env.VITE_SO_NOVA ??= "1";

async function iniciar() {
  const app = express();
  const store = criarStore(__dirname);

  app.use("/api", criarApiRouter(store));
  app.use("/vitrine-motion", express.static(path.join(__dirname, "motion_pacotes", "_vitrine")));
  app.use("/docs/readme", express.static(path.join(__dirname, "docs", "readme")));

  if (isProd) {
    const distDir = path.join(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  } else {
    const VITE_CLIENT_NO_WS = `
const sheetsMap = new Map();
let lastInsertedStyle;
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement("style");
    style.setAttribute("type", "text/css");
    style.setAttribute("data-vite-dev-id", id);
    style.textContent = content;
    if (!lastInsertedStyle) {
      document.head.appendChild(style);
      setTimeout(() => { lastInsertedStyle = undefined; }, 0);
    } else {
      lastInsertedStyle.insertAdjacentElement("afterend", style);
    }
    lastInsertedStyle = style;
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
  sheetsMap.set(id, style);
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    style.remove();
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  const data = {};
  return {
    data,
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    decline() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export function injectQuery(url, queryToInject) {
  if (!url || (url[0] !== "." && url[0] !== "/")) return url;
  const pathname = url.replace(/[?#].*$/, "");
  const { search, hash } = new URL(url, "http://vite.dev");
  return pathname + "?" + queryToInject + (search ? "&" + search.slice(1) : "") + (hash || "");
}
export class ErrorOverlay extends HTMLElement {}
`;

    app.get("/@vite/client", (_req, res) => {
      res.setHeader("Content-Type", "application/javascript; charset=utf-8");
      res.setHeader("Cache-Control", "no-store");
      res.send(VITE_CLIENT_NO_WS);
    });

    app.use((req, res, next) => {
      if (req.method === "GET" && (req.path === "/" || req.path.endsWith(".html"))) {
        res.setHeader("Cache-Control", "no-store");
      }
      next();
    });

    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      configFile: path.join(__dirname, "interface", "vite.config.js"),
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: "spa",
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`AdStudio Local rodando em http://0.0.0.0:${PORT}`);
  });
}

iniciar().catch(err => {
  console.error("Falha ao iniciar o servidor PANDORA:", err);
  process.exit(1);
});
