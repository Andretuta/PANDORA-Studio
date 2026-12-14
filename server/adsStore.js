import {
  applyAutoFix,
  buildMetaCopyAndUtm,
  buildSeedancePrompt,
  detectAndromedaDuplicates,
  evaluateAllGates,
  generateAndromedaBatch,
} from "../shared/adsEngine.js";

export function criarAdsStore() {
  const campaign = {
    id: "camp-moto-br-01",
    nome: "Grupo Ofertas Moto BR · Lote Andromeda",
    slug: "ofertas-moto-br",
    nicho: "Peças e Acessórios de Moto",
    landingUrl: "https://ofertas.garagembr.com.br/motos",
    objetivo: "Entrada em Grupo WhatsApp · Meta/TikTok Ads",
  };

  const clipLibrary = [
    {
      id: "B-01",
      prefixo: "B",
      categoria: "Motoboy",
      nome: "Motoboy acelerando avenida SP (9:16)",
      duracaoSec: 7.4,
      autorizadoAds: true,
      licenca: "Gravação própria autorizada",
      cena: "motoboy_avenida",
      cor: "#1e293b",
    },
    {
      id: "B-02",
      prefixo: "B",
      categoria: "Motoboy",
      nome: "Troca de óleo e kit relação na oficina",
      duracaoSec: 8.2,
      autorizadoAds: true,
      licenca: "Gravação própria autorizada",
      cena: "oficina_moto",
      cor: "#27272a",
    },
    {
      id: "P-01",
      prefixo: "P",
      categoria: "Pexels",
      nome: "Garagem noturna com moto esportiva",
      duracaoSec: 9.0,
      autorizadoAds: true,
      licenca: "Pexels License (comercial liberado)",
      cena: "garagem_moto",
      cor: "#17202a",
    },
    {
      id: "M-01",
      prefixo: "M",
      categoria: "Mixkit",
      nome: "Close em capacete e luvas na estrada",
      duracaoSec: 6.5,
      autorizadoAds: true,
      licenca: "Mixkit Stock Video Free (comercial)",
      cena: "capacete_estrada",
      cor: "#1c1f24",
    },
    {
      id: "R-01",
      prefixo: "R",
      categoria: "Memes",
      nome: "Reação olhando nota fiscal cara na oficina",
      duracaoSec: 5.2,
      autorizadoAds: true,
      licenca: "Acervo interno autorizado",
      cena: "reacao_nota",
      cor: "#241e1c",
    },
    {
      id: "Y-01",
      prefixo: "Y",
      categoria: "YouTube Autorizado",
      nome: "Review comparativo pneu esportivo (CC-BY)",
      duracaoSec: 11.0,
      autorizadoAds: true,
      licenca: "Creative Commons / Autorizado pelo canal",
      cena: "review_pneu",
      cor: "#1f2421",
    },
    {
      id: "X-01",
      prefixo: "X",
      categoria: "X / Twitter",
      nome: "Clipe viral pista molhada (só orgânico)",
      duracaoSec: 6.0,
      autorizadoAds: false,
      licenca: "Requer autorização comercial para Ads",
      cena: "viral_pista",
      cor: "#261b1e",
    },
    {
      id: "H-01",
      prefixo: "H",
      categoria: "Higgsfield IA",
      nome: "Hook Seedance 2.5 · Capacete caindo no balcão",
      duracaoSec: 4.0,
      autorizadoAds: true,
      licenca: "Higgsfield MCP (exige self_ai_disclosure)",
      cena: "higgsfield_capacete",
      cor: "#1a222b",
    },
    {
      id: "U-01",
      prefixo: "U",
      categoria: "Meus Vídeos",
      nome: "Unboxing caixa de peças no balcão da loja",
      duracaoSec: 8.8,
      autorizadoAds: true,
      licenca: "Acervo próprio (100% liberado)",
      cena: "unboxing_pecas",
      cor: "#20231e",
    },
  ];

  const proofRecordings = [
    {
      id: "proof-whats-motos",
      nome: "Grupo Ofertas Moto BR · Gravação 01 (0:24)",
      duracaoSec: 24,
      cobrirTelefones: true,
      telefonesMascarados: 14,
      ofertas: [
        { hora: "09:14", titulo: "Capacete LS2 FF358 Sport Preto", precoDe: "R$ 689", precoPor: "R$ 419", loja: "Mercado Livre Oficial", desconto: "-39%" },
        { hora: "09:22", titulo: "Pneu Pirelli Diablo Rosso II 140/70-17", precoDe: "R$ 540", precoPor: "R$ 368", loja: "Loja Oficial Pirelli", desconto: "-32%" },
        { hora: "09:41", titulo: "Kit Relação DID + Corrente com Retentor", precoDe: "R$ 289", precoPor: "R$ 174", loja: "Distribuidora MotoParts", desconto: "-40%" },
        { hora: "10:05", titulo: "Jaqueta Impermeável X11 Evo 4", precoDe: "R$ 790", precoPor: "R$ 489", loja: "Amazon Prime BR", desconto: "-38%" },
        { hora: "10:18", titulo: "Óleo Motul 5100 10W40 (Kit 3 Litros)", precoDe: "R$ 219", precoPor: "R$ 142", loja: "Oficial Motul BR", desconto: "-35%" },
      ],
    },
    {
      id: "proof-whats-oficina",
      nome: "Grupo Peças Direto Fábrica · Gravação 02 (0:19)",
      duracaoSec: 19,
      cobrirTelefones: false,
      telefonesMascarados: 0,
      ofertas: [
        { hora: "11:02", titulo: "Escapamento Esportivo Pro Tork V3", precoDe: "R$ 349", precoPor: "R$ 219", loja: "Loja Oficial Pro Tork", desconto: "-37%" },
        { hora: "11:19", titulo: "Baú Givi 45L Monolock com Base", precoDe: "R$ 620", precoPor: "R$ 399", loja: "Distribuidora Givi", desconto: "-36%" },
        { hora: "11:35", titulo: "Luva X11 Blackout Proteção Carbono", precoDe: "R$ 189", precoPor: "R$ 109", loja: "Mercado Livre Full", desconto: "-42%" },
      ],
    },
  ];

  const audioTracks = [
    { id: "shooting-stars", nome: "Shooting Stars (Edit Feed)", origem: "Acervo Feed", bpm: 125, dropSec: 2.6, licencaAds: "Atenção (usar Meta Sound em Ads)" },
    { id: "sunroof", nome: "Sunroof (Instrumental)", origem: "Acervo Feed", bpm: 132, dropSec: 2.8, licencaAds: "Liberada Meta Sound Collection" },
    { id: "mixkit-trap", nome: "Mixkit Urban Garage Beat", origem: "Mixkit", bpm: 128, dropSec: 2.2, licencaAds: "Mixkit Commercial Free" },
    { id: "meta-pulse", nome: "Meta Sound · Drive Pulse 128", origem: "Meta Sound Collection", bpm: 128, dropSec: 2.4, licencaAds: "100% liberado Meta/IG Ads" },
  ];

  // Semeia 5 variações iniciais Andromeda (AD-01..AD-05)
  const seeded = generateAndromedaBatch(campaign.nicho, 0);
  seeded[0].id = "ad-01";
  seeded[0].status = "pronto";
  seeded[0].renderProgress = 100;
  seeded[0].outputs = {
    vertical9x16: "saida/ad-01_9x16_1080x1920.mp4",
    feed4x5: "saida/ad-01_4x5_1080x1350.mp4",
    poster: "saida/ad-01_poster.jpg",
    copyJson: "saida/ad-01_copy-meta.json",
  };
  seeded[1].id = "ad-02";
  seeded[2].id = "ad-03";
  seeded[3].id = "ad-04";
  // Deixa AD-04 intencionalmente com 1 bloqueio real (pílula 🔗 LINK em tráfego pago) para demonstrar o Gate em ação
  seeded[3].ctaStyle = "link_pill";
  seeded[3].ctaText = "🔗 LINK NA BIO";
  seeded[4].id = "ad-05";

  const variations = new Map(seeded.map(v => [v.id, v]));

  const higgsfield = {
    connected: true,
    account: "estudio.local@adstudio.br",
    plan: "Higgsfield MCP Pro",
    credits: 420,
    lastSync: new Date().toISOString(),
    takes: [
      {
        id: "H-01",
        mode: "A",
        model: "Seedance 2.5",
        durationSec: 4,
        creditsCost: 18,
        prompt: buildSeedancePrompt(),
        createdAt: new Date(Date.now() - 1000 * 60 * 35).toISOString(),
        selfAiDisclosure: true,
      },
    ],
  };

  const connections = {
    nineRouterEndpoint: "http://localhost:20128/v1",
    oauthSubscriptions: [
      { id: "claude-code", nome: "Claude Code (OAuth)", provedor: "9Router", status: "conectado", modelo: "claude-sonnet-4-5", latenciaMs: 310, ordemFallback: 1 },
      { id: "chatgpt-codex", nome: "ChatGPT / Codex (OAuth)", provedor: "9Router", status: "conectado", modelo: "gpt-5-codex", latenciaMs: 280, ordemFallback: 2 },
      { id: "github-copilot", nome: "GitHub Copilot (OAuth)", provedor: "9Router", status: "conectado", modelo: "gpt-4.1", latenciaMs: 240, ordemFallback: 3 },
      { id: "gemini-oauth", nome: "Gemini CLI (OAuth)", provedor: "9Router", status: "conectado", modelo: "gemini-2.5-pro", latenciaMs: 195, ordemFallback: 4 },
      { id: "kiro-oauth", nome: "Kiro (OAuth)", provedor: "9Router", status: "pendente", modelo: "claude-sonnet", latenciaMs: null, ordemFallback: 5 },
    ],
    envProviders: [
      { id: "openrouter", nome: "OpenRouter", envVar: "OPENROUTER_API_KEY", configurado: Boolean(process.env.OPENROUTER_API_KEY), modelo: "anthropic/claude-sonnet-4", latenciaMs: 340 },
      { id: "anthropic", nome: "Anthropic Direct", envVar: "ANTHROPIC_API_KEY", configurado: Boolean(process.env.ANTHROPIC_API_KEY), modelo: "claude-sonnet-4-5", latenciaMs: 290 },
      { id: "openai", nome: "OpenAI Direct", envVar: "OPENAI_API_KEY", configurado: Boolean(process.env.OPENAI_API_KEY), modelo: "gpt-4.1-mini", latenciaMs: 260 },
      { id: "gemini", nome: "Gemini Direct", envVar: "GEMINI_API_KEY", configurado: Boolean(process.env.GEMINI_API_KEY), modelo: "gemini-2.5-flash", latenciaMs: 185 },
      { id: "elevenlabs", nome: "ElevenLabs v4 (Voz)", envVar: "ELEVENLABS_API_KEY", configurado: Boolean(process.env.ELEVENLABS_API_KEY), modelo: "eleven_v4_multilingual", latenciaMs: 420 },
    ],
    localEngines: [
      { id: "ollama", nome: "Ollama / LM Studio", hardware: "RTX 3060 12GB (Local)", status: "pronto", detalhe: "qwen2.5:14b-instruct · R$ 0/token" },
      { id: "deepfilternet", nome: "DeepFilterNet 3", hardware: "Local CPU/GPU", status: "pronto", detalhe: "Limpeza de ruído de microfone caseiro" },
      { id: "whisper", nome: "Whisper large-v3-turbo", hardware: "RTX 3060 CUDA", status: "pronto", detalhe: "Alinhamento palavra a palavra para legendas" },
      { id: "rapidocr", nome: "RapidOCR DirectML", hardware: "GPU DirectML", status: "pronto", detalhe: "Detecção e mascaramento automático de telefones/nomes" },
      { id: "modnet", nome: "MODNet Recorte", hardware: "RTX 3060 Local", status: "pronto", detalhe: "Recorte de pessoa sem fundo verde" },
    ],
    routing: {
      diretor_criativo: "claude-code",
      engenheiro_prompt: "gemini-oauth",
      revisor_rapido: "chatgpt-codex",
      voz: "minha_voz_local",
    },
  };

  function enrichVariation(v) {
    const qa = evaluateAllGates(v, clipLibrary, proofRecordings);
    const derivedStatus =
      v.status === "renderizando"
        ? "renderizando"
        : !qa.canExport
          ? "bloqueado"
          : v.status === "pronto"
            ? "pronto"
            : "rascunho";

    return {
      ...v,
      status: derivedStatus,
      qa,
      metaCopy: buildMetaCopyAndUtm(v, campaign),
    };
  }

  function getState() {
    const list = [...variations.values()].map(enrichVariation);
    const andromedaWarnings = detectAndromedaDuplicates(list);
    return {
      campaign,
      variations: list,
      andromedaWarnings,
      clipLibrary,
      proofRecordings,
      audioTracks,
      higgsfield,
      connections,
    };
  }

  function updateVariation(id, patch = {}) {
    const curr = variations.get(id);
    if (!curr) return null;
    const merged = {
      ...curr,
      ...patch,
      typography: { ...curr.typography, ...(patch.typography || {}) },
      layout: { ...curr.layout, ...(patch.layout || {}) },
      voice: { ...curr.voice, ...(patch.voice || {}) },
      audio: { ...curr.audio, ...(patch.audio || {}) },
    };
    // Regra automática do destino Meta/TikTok Ads vs Orgânico
    if (patch.destination === "meta_ads" && curr.destination !== "meta_ads") {
      if (merged.ctaStyle === "link_pill" || /🔗|link/i.test(merged.ctaText || "")) {
        merged.ctaStyle = "barra_branca";
        merged.ctaText = "toca aqui embaixo 👇";
      }
    }
    if (merged.status === "pronto" && patch.status !== "pronto") {
      merged.status = "rascunho";
      merged.renderProgress = 0;
    }
    variations.set(id, merged);
    return enrichVariation(merged);
  }

  function autoFixVariation(id) {
    const curr = variations.get(id);
    if (!curr) return null;
    const fixed = applyAutoFix(curr);
    // Garante gravação mascarada caso esteja usando gravação sem OCR
    const proof = proofRecordings.find(p => p.id === fixed.proofId);
    if (proof && !proof.cobrirTelefones) {
      proof.cobrirTelefones = true;
      proof.telefonesMascarados = 11;
    }
    // Garante clipe autorizado se em Meta Ads
    const clip = clipLibrary.find(c => c.id === fixed.clipId);
    if (fixed.destination === "meta_ads" && clip && !clip.autorizadoAds) {
      fixed.clipId = "P-01";
    }
    variations.set(id, fixed);
    return enrichVariation(fixed);
  }

  function createAndromedaBatch(topic) {
    const novos = generateAndromedaBatch(topic || campaign.nicho, variations.size);
    for (const v of novos) {
      variations.set(v.id, v);
    }
    return novos.map(enrichVariation);
  }

  function addClip(clip) {
    const prefix = String(clip.prefixo || "U").toUpperCase();
    const count = clipLibrary.filter(c => c.prefixo === prefix).length + 1;
    const item = {
      id: `${prefix}-${String(count).padStart(2, "0")}`,
      prefixo: prefix,
      categoria: clip.categoria || "Meus Vídeos",
      nome: String(clip.nome || "Novo clipe enviado").trim(),
      duracaoSec: Number(clip.duracaoSec || 6.0),
      autorizadoAds: clip.autorizadoAds !== false,
      licenca: clip.licenca || "Acervo próprio (100% liberado)",
      cena: clip.cena || "unboxing_pecas",
      cor: clip.cor || "#1e242b",
    };
    clipLibrary.unshift(item);
    return item;
  }

  function generateHiggsfieldTake({ mode = "A", model = "Seedance 2.5", durationSec = 4, prompt, targetVariationId } = {}) {
    const cost = mode === "B" ? 32 : mode === "C" ? 12 : 18;
    if (!higgsfield.connected) {
      throw new Error("Conecte sua conta Higgsfield MCP antes de gerar clipes.");
    }
    if (higgsfield.credits < cost) {
      throw new Error("Saldo insuficiente de créditos Higgsfield.");
    }
    higgsfield.credits -= cost;
    const nextNum = clipLibrary.filter(c => c.prefixo === "H").length + 1;
    const clipId = `H-${String(nextNum).padStart(2, "0")}`;
    const finalPrompt = String(prompt || buildSeedancePrompt()).trim();

    const clip = {
      id: clipId,
      prefixo: "H",
      categoria: "Higgsfield IA",
      nome: `${model} (${durationSec}s) · Modo ${mode}`,
      duracaoSec: Number(durationSec) || 4,
      autorizadoAds: true,
      licenca: "Higgsfield MCP (exige self_ai_disclosure)",
      cena: "higgsfield_capacete",
      cor: "#1b242c",
    };
    clipLibrary.unshift(clip);

    const take = {
      id: clipId,
      mode,
      model,
      durationSec: Number(durationSec) || 4,
      creditsCost: cost,
      prompt: finalPrompt,
      createdAt: new Date().toISOString(),
      selfAiDisclosure: true,
    };
    higgsfield.takes.unshift(take);

    if (targetVariationId && variations.has(targetVariationId)) {
      const target = variations.get(targetVariationId);
      target.clipId = clipId;
      target.selfAiDisclosure = true;
      variations.set(targetVariationId, target);
    }

    return { take, clip, credits: higgsfield.credits };
  }

  function applyBulkProof({ proofId, cobrirTelefones = true }) {
    const proof = proofRecordings.find(p => p.id === proofId);
    if (!proof) throw new Error("Gravação de prova não encontrada.");
    if (cobrirTelefones) {
      proof.cobrirTelefones = true;
      if (!proof.telefonesMascarados) proof.telefonesMascarados = 12;
    }
    const slices = ["a", "b", "c"];
    let idx = 0;
    for (const v of variations.values()) {
      v.proofId = proof.id;
      v.proofSlice = slices[idx % slices.length];
      v.groupStartFrom = Number((idx * 2.4 + 1.0).toFixed(1));
      idx += 1;
    }
    return getState();
  }

  function deleteVariation(id) {
    return variations.delete(id);
  }

  return {
    campaign,
    variations,
    clipLibrary,
    proofRecordings,
    audioTracks,
    higgsfield,
    connections,
    enrichVariation,
    getState,
    updateVariation,
    autoFixVariation,
    createAndromedaBatch,
    addClip,
    generateHiggsfieldTake,
    applyBulkProof,
    deleteVariation,
  };
}
