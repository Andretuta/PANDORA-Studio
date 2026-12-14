import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./estilo/base-v2.css";
import "./estilo/studio-theme.css";
import App from "./App.jsx";

createRoot(document.getElementById("raiz")).render(
  <StrictMode>
    <App />
  </StrictMode>
);
