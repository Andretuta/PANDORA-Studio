import { api } from "../../api.js";

export async function fetchAdsState() {
  try {
    return await api("/api/studio/state");
  } catch (firstErr) {
    await new Promise(r => setTimeout(r, 350));
    try {
      return await api("/api/studio/state");
    } catch {
      throw firstErr;
    }
  }
}

export function patchCampaign(data) {
  return fetch("/api/studio/campaign", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  }).then(async r => {
    const res = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(res.erro || "Erro ao atualizar campanha.");
    return res;
  });
}

export function generateAndromeda(topic) {
  return api("/api/studio/andromeda-batch", { topic });
}

export function patchVariation(id, patch) {
  return fetch(`/api/studio/variations/${encodeURIComponent(id)}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(patch),
  }).then(async r => {
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(data.erro || "Erro ao salvar variação.");
    return data;
  });
}

export function autoFixVariation(id) {
  return api(`/api/studio/variations/${encodeURIComponent(id)}/autofix`, {});
}

export function deleteVariation(id) {
  return fetch(`/api/studio/variations/${encodeURIComponent(id)}`, { method: "DELETE" }).then(async r => {
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(data.erro || "Erro ao excluir variação.");
    return data;
  });
}

export function bulkApplyProof(proofId, cobrirTelefones = true) {
  return api("/api/studio/bulk/proof", { proofId, cobrirTelefones });
}

export function bulkAutoFix() {
  return api("/api/studio/bulk/autofix", {});
}

export function toggleOcrMask(proofId, enabled) {
  return api("/api/studio/ocr-mask", { proofId, enabled });
}

export function uploadClipMeta(clip) {
  return api("/api/studio/clips", clip);
}

export function detectTrackDrop(trackId) {
  return api("/api/studio/detect-drop", { trackId });
}

export function toggleHiggsfieldConnect(connected) {
  return api("/api/studio/higgsfield/connect", { connected });
}

export function generateHiggsfieldClip(payload) {
  return api("/api/studio/higgsfield/generate", payload);
}

export function toggleOauthConnection(id) {
  return api("/api/studio/connections/oauth", { id });
}

export function testConnectionLatency(id) {
  return api("/api/studio/connections/test", { id });
}

export function setRoutingRole(role, target) {
  return api("/api/studio/connections/routing", { role, target });
}

export function navigateTransition(ir, path) {
  if (typeof document !== "undefined" && typeof document.startViewTransition === "function") {
    try {
      const vt = document.startViewTransition(() => ir(path));
      vt?.ready?.catch(() => {});
      vt?.finished?.catch(() => {});
    } catch {
      ir(path);
    }
  } else {
    ir(path);
  }
}
