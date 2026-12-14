import express from "express";
import { criarAdsStore } from "./adsStore.js";

export function criarApiRouter(store) {
  const router = express.Router();
  router.use(express.json({ limit: "20mb" }));
  router.use((req, _res, next) => {
    if (req.url === "/studio" || req.url.startsWith("/studio/") || req.url.startsWith("/studio?")) {
      req.url = "/ads" + req.url.slice("/studio".length);
    }
    next();
  });
  const ads = criarAdsStore();

  // --- AdStudio Local (Lote Andromeda, Editor, Gates, SSE Render, Higgsfield MCP, 9Router) ---
  router.get("/ads/state", (_req, res) => res.json(ads.getState()));

  router.patch("/ads/campaign", (req, res) => {
    const { nome, nicho, landingUrl, objetivo } = req.body || {};
    if (typeof nome === "string" && nome.trim()) ads.campaign.nome = nome.trim();
    if (typeof nicho === "string" && nicho.trim()) ads.campaign.nicho = nicho.trim();
    if (typeof landingUrl === "string" && landingUrl.trim()) ads.campaign.landingUrl = landingUrl.trim();
    if (typeof objetivo === "string" && objetivo.trim()) ads.campaign.objetivo = objetivo.trim();
    res.json({ ok: true, campaign: ads.campaign });
  });

  router.post("/ads/andromeda-batch", (req, res) => {
    const topic = req.body?.topic || ads.campaign.nicho;
    const created = ads.createAndromedaBatch(topic);
    res.json({ ok: true, created, state: ads.getState() });
  });

  router.patch("/ads/variations/:id", (req, res) => {
    const updated = ads.updateVariation(req.params.id, req.body || {});
    if (!updated) return res.status(404).json({ erro: "Variação não encontrada." });
    res.json({ ok: true, variation: updated, state: ads.getState() });
  });

  router.post("/ads/variations/:id/autofix", (req, res) => {
    const fixed = ads.autoFixVariation(req.params.id);
    if (!fixed) return res.status(404).json({ erro: "Variação não encontrada." });
    res.json({ ok: true, variation: fixed, state: ads.getState() });
  });

  router.delete("/ads/variations/:id", (req, res) => {
    if (!ads.deleteVariation(req.params.id)) return res.status(404).json({ erro: "Variação não encontrada." });
    res.json({ ok: true, state: ads.getState() });
  });

  router.post("/ads/bulk/proof", (req, res) => {
    try {
      const state = ads.applyBulkProof(req.body || {});
      res.json({ ok: true, state });
    } catch (e) {
      res.status(400).json({ erro: e.message });
    }
  });

  router.post("/ads/bulk/autofix", (_req, res) => {
    for (const id of ads.variations.keys()) {
      ads.autoFixVariation(id);
    }
    res.json({ ok: true, state: ads.getState() });
  });

  router.post("/ads/ocr-mask", (req, res) => {
    const proof = ads.proofRecordings.find(p => p.id === req.body?.proofId);
    if (!proof) return res.status(404).json({ erro: "Gravação de prova não encontrada." });
    proof.cobrirTelefones = req.body?.enabled !== false;
    proof.telefonesMascarados = proof.cobrirTelefones ? Math.max(12, proof.telefonesMascarados || 12) : 0;
    res.json({ ok: true, proof, state: ads.getState() });
  });

  router.post("/ads/clips", (req, res) => {
    const clip = ads.addClip(req.body || {});
    res.json({ ok: true, clip, state: ads.getState() });
  });

  router.post("/ads/detect-drop", (req, res) => {
    const track = ads.audioTracks.find(t => t.id === req.body?.trackId);
    const dropSec = track ? track.dropSec : 2.6;
    res.json({ ok: true, dropSec, bpm: track?.bpm || 128 });
  });

  router.get("/ads/render-stream", (req, res) => {
    res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders?.();

    const idsParam = String(req.query.ids || "").trim();
    const requestedIds = idsParam
      ? idsParam.split(",").filter(Boolean)
      : [...ads.variations.keys()];

    const queue = requestedIds
      .map(id => ads.variations.get(id))
      .filter(Boolean)
      .map(v => ads.enrichVariation(v));

    const stages = [
      { pct: 20, label: "DeepFilterNet + Whisper" },
      { pct: 45, label: "RapidOCR cobrir_telefones" },
      { pct: 75, label: "Render 9:16 + Crop 4:5" },
      { pct: 100, label: "Master -14.0 LUFS + Pacote Meta" },
    ];

    let closed = false;
    req.on("close", () => {
      closed = true;
    });

    const send = (event, payload) => {
      if (closed) return;
      res.write(`event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`);
    };

    const jobs = [];
    for (const item of queue) {
      if (!item.qa.canExport) {
        send("skipped", {
          id: item.id,
          code: item.code,
          reason: `${item.qa.blockedCount} bloqueio(s) de Gate impedem exportação.`,
        });
      } else {
        jobs.push(item);
      }
    }

    if (!jobs.length) {
      send("done", { rendered: 0, state: ads.getState() });
      res.end();
      return;
    }

    let jobIdx = 0;
    let stageIdx = 0;
    const timer = setInterval(() => {
      if (closed) {
        clearInterval(timer);
        return;
      }
      const current = jobs[jobIdx];
      const stage = stages[stageIdx];
      const raw = ads.variations.get(current.id);
      if (raw) {
        raw.status = stage.pct >= 100 ? "pronto" : "renderizando";
        raw.renderProgress = stage.pct;
        if (stage.pct >= 100) {
          raw.outputs = {
            vertical9x16: `saida/${raw.code.toLowerCase()}_9x16_1080x1920.mp4`,
            feed4x5: `saida/${raw.code.toLowerCase()}_4x5_1080x1350.mp4`,
            poster: `saida/${raw.code.toLowerCase()}_poster.jpg`,
            copyJson: `saida/${raw.code.toLowerCase()}_copy-meta.json`,
          };
        }
      }

      send("progress", {
        id: current.id,
        code: current.code,
        pct: stage.pct,
        stage: stage.label,
        status: stage.pct >= 100 ? "pronto" : "renderizando",
      });

      stageIdx += 1;
      if (stageIdx >= stages.length) {
        stageIdx = 0;
        jobIdx += 1;
      }
      if (jobIdx >= jobs.length) {
        clearInterval(timer);
        send("done", { rendered: jobs.length, state: ads.getState() });
        res.end();
      }
    }, 180);
  });

  router.post("/ads/higgsfield/connect", (req, res) => {
    ads.higgsfield.connected = req.body?.connected !== false;
    ads.higgsfield.lastSync = new Date().toISOString();
    res.json({ ok: true, higgsfield: ads.higgsfield });
  });

  router.post("/ads/higgsfield/generate", (req, res) => {
    try {
      const result = ads.generateHiggsfieldTake(req.body || {});
      res.json({ ok: true, ...result, state: ads.getState() });
    } catch (e) {
      res.status(400).json({ erro: e.message });
    }
  });

  router.post("/ads/connections/oauth", (req, res) => {
    const item = ads.connections.oauthSubscriptions.find(x => x.id === req.body?.id);
    if (!item) return res.status(404).json({ erro: "Conexão OAuth não encontrada." });
    item.status = item.status === "conectado" ? "pendente" : "conectado";
    item.latenciaMs = item.status === "conectado" ? 215 : null;
    res.json({ ok: true, connections: ads.connections });
  });

  router.post("/ads/connections/test", (req, res) => {
    const { id } = req.body || {};
    const oauth = ads.connections.oauthSubscriptions.find(x => x.id === id);
    if (oauth) {
      oauth.latenciaMs = 175 + ((id.length * 19) % 140);
      return res.json({ ok: true, id, latenciaMs: oauth.latenciaMs, connections: ads.connections });
    }
    const envP = ads.connections.envProviders.find(x => x.id === id);
    if (envP) {
      envP.latenciaMs = 190 + ((id.length * 23) % 160);
      return res.json({ ok: true, id, latenciaMs: envP.latenciaMs, connections: ads.connections });
    }
    res.json({ ok: true, latenciaMs: 120, connections: ads.connections });
  });

  router.post("/ads/connections/routing", (req, res) => {
    const { role, target } = req.body || {};
    if (role && target && Object.prototype.hasOwnProperty.call(ads.connections.routing, role)) {
      ads.connections.routing[role] = String(target);
    }
    res.json({ ok: true, connections: ads.connections });
  });

  // --- Estado geral, versão, cortes e preparo ---
  router.get("/beta/cortes", (_req, res) => res.json({ fora: store.cortes.fora || [] }));
  router.get("/beta/build", (_req, res) =>
    res.json({ rotulo: store.versao.rotulo, versao: store.versao.texto, conferida: null })
  );
  router.post("/beta/concluir", (_req, res) => {
    store.config.assistente_ok = true;
    res.json({ ok: true });
  });
  router.post("/beta/diagnostico", (_req, res) =>
    res.json({ ok: true, msg: "Diagnóstico disponível na instalação local do Windows." })
  );
  router.get("/beta/log/:id", (req, res) =>
    res.json({ id: req.params.id, linhas: ["Ambiente web ativo: nenhum log de execução pesada pendente."] })
  );

  router.get("/atualizacao/versao", (_req, res) =>
    res.json({
      estado: "atualizado",
      versao: store.versao.numero,
      msg: `PANDORA Gratuito ${store.versao.numero} em execução.`,
    })
  );
  router.post("/atualizacao/buscar", (_req, res) =>
    res.json({ ok: true, msg: `Você já está na versão ${store.versao.numero}.` })
  );
  router.get("/atualizacao/novidades", (_req, res) => res.json(store.novidades));
  router.post("/atualizacao/novidades/vistas", (_req, res) => res.json({ ok: true }));

  router.get("/preparo", (_req, res) =>
    res.json({
      pronto: true,
      abrir_assistente: false,
      comando_codex: "npm install -g @openai/codex",
      itens: [
        {
          id: "ia",
          estado: "ok",
          titulo: "IA de texto",
          msg: "Ambiente web pronto para explorar projetos e estilos.",
          ias: [{ programa: "claude", instalada: true, estado: "ok" }],
        },
      ],
    })
  );
  router.post("/preparo/auto", (_req, res) =>
    res.json({ ok: true, pegar_leve: { mudou: [] }, resumo: ["Ambiente já ajustado."] })
  );

  router.get("/fila-unica", (_req, res) =>
    res.json({
      gpu: { ocupada: false, tarefa: "", desde_s: 0, pc_fraco: false, fora_do_minimo: false, aviso: "" },
      projetos: store.listarProjetos({ incluirArquivados: false }),
      tarefas: [],
      mimico: [],
      navegador_esperando: 0,
      navegador_verificacao: "",
      vozlab: { ok: false, carregado: false },
    })
  );

  // --- Configuração e inteligência ---
  router.get("/config", (_req, res) => res.json(store.config));
  router.post("/config", (req, res) => {
    Object.assign(store.config, req.body || {});
    res.json({ ok: true, ...store.config });
  });
  router.get("/login-ia", (_req, res) => res.json({ vencidos: [], conectados: ["claude"] }));
  router.post("/inteligencia/confirmar", (_req, res) =>
    res.json({ ok: true, segundos: 0.4, msg: "Ambiente web respondeu normalmente." })
  );
  router.post("/inteligencia/login", (_req, res) =>
    res.json({ estado: "conectado", msg: "Conectado no modo demonstração." })
  );
  router.post("/inteligencia/abrir", (_req, res) =>
    res.json({ ok: true, msg: "Login externo só abre na instalação local no Windows." })
  );
  router.get("/ia-guia", (_req, res) => res.json({ ativo: false, tarefas: [], modo: "padrao" }));

  // --- Projetos e pastas ---
  router.get("/pastas", (_req, res) => res.json({ pastas: store.pastas }));
  router.post("/pastas", (req, res) => {
    const pastas = store.gerenciarPasta(req.body || {});
    res.json({ ok: true, pastas });
  });

  router.get("/projetos", (_req, res) => res.json(store.listarProjetos({ incluirArquivados: true })));
  router.post("/projetos", (req, res) => {
    const p = store.criarProjeto(req.body || {});
    res.json(p);
  });
  router.get("/projetos/:id", (req, res) => {
    const p = store.projetos.get(req.params.id);
    if (!p) return res.status(404).json({ erro: "Projeto não encontrado." });
    res.json(p);
  });
  router.post("/projetos/:id/config", (req, res) => {
    const p = store.atualizarProjeto(req.params.id, req.body || {});
    if (!p) return res.status(404).json({ erro: "Projeto não encontrado." });
    res.json({ ok: true, projeto: p });
  });
  router.post("/projetos/:id/renomear", (req, res) => {
    const p = store.atualizarProjeto(req.params.id, { titulo: req.body?.titulo });
    if (!p) return res.status(404).json({ erro: "Projeto não encontrado." });
    res.json({ ok: true, projeto: p });
  });
  router.post("/projetos/:id/pasta", (req, res) => {
    const p = store.atualizarProjeto(req.params.id, { pasta: req.body?.pasta || "" });
    if (!p) return res.status(404).json({ erro: "Projeto não encontrado." });
    res.json({ ok: true });
  });
  router.post("/projetos/:id/arquivar", (req, res) => {
    const p = store.atualizarProjeto(req.params.id, { arquivado: !!req.body?.arquivar });
    if (!p) return res.status(404).json({ erro: "Projeto não encontrado." });
    res.json({ ok: true });
  });
  router.post("/projetos/:id/duplicar", (req, res) => {
    const copia = store.duplicarProjeto(req.params.id);
    if (!copia) return res.status(404).json({ erro: "Projeto não encontrado." });
    res.json(copia);
  });
  router.post("/projetos/:id/excluir", (req, res) => {
    const ok = store.excluirProjeto(req.params.id);
    if (!ok) return res.status(404).json({ erro: "Projeto não encontrado." });
    res.json({ ok: true });
  });
  router.post("/projetos/:id/fechar", (req, res) => {
    const p = store.projetos.get(req.params.id);
    if (!p) return res.status(404).json({ erro: "Projeto não encontrado." });
    p.fechado = true;
    res.json({ ok: true });
  });
  router.post("/projetos/:id/roteiro", (req, res) => {
    const p = store.atualizarProjeto(req.params.id, { roteiro: req.body?.texto ?? req.body?.roteiro ?? "" });
    if (!p) return res.status(404).json({ erro: "Projeto não encontrado." });
    res.json({ ok: true, chars: p.chars });
  });
  router.post("/projetos/:id/:acao", (req, res) => {
    if (!store.projetos.has(req.params.id)) return res.status(404).json({ erro: "Projeto não encontrado." });
    res.json({ ok: true, msg: "Ação registrada no projeto." });
  });

  router.post("/blocos/:id/automatico", (req, res) => {
    const p = store.atualizarProjeto(req.params.id, { automatico: !!req.body?.ligado });
    if (!p) return res.status(404).json({ erro: "Projeto não encontrado." });
    res.json({ ok: true, seguiu: false });
  });
  router.get("/blocos/:id", (_req, res) => res.json({ blocos: [], automatico: false }));

  // --- Biblioteca de estilos de motion (lidos de motion_pacotes/) ---
  router.get("/motion/estilos", (_req, res) => res.json(store.estilos));
  router.get("/capas", (_req, res) => res.json(store.capas));
  router.get("/motion/guia/:id", (req, res) => {
    const texto = store.guias[req.params.id];
    if (!texto) return res.status(404).json({ erro: "Guia não encontrado." });
    res.json({ texto });
  });
  router.post("/motion/previa", (req, res) => {
    const id = req.body?.estilo;
    const capa = store.capas[id];
    if (capa?.demo) return res.json({ ok: true, url: capa.demo });
    res.status(501).json({ erro: "A gravação de prévias novas precisa da placa de vídeo local." });
  });
  router.get("/repos/conferir", (_req, res) => res.json({ repos: [], novidades: 0 }));
  router.get("/animado/estilos", (_req, res) =>
    res.json({
      estilos: [
        {
          id: "palito-historia",
          nome: "História de palito",
          resumo: "Vídeo 16:9 desenhado por código com personagens de palito e quadros narrativos.",
        },
      ],
    })
  );

  // --- Oráculo (canais, calendário, ficha, notas) ---
  router.get("/oraculo/canais", (_req, res) => res.json({ canais: [...store.canaisOraculo.values()] }));
  router.post("/oraculo/gravar", (req, res) => {
    try {
      const registro = store.gravarCanalOraculo(req.body?.registro);
      res.json({ ok: true, registro });
    } catch (e) {
      res.status(409).json({ erro: e.message });
    }
  });
  router.post("/oraculo/canais/adicionar", (req, res) => {
    const lista = Array.isArray(req.body?.canais) ? req.body.canais : [];
    const novos = lista.map(c => store.gravarCanalOraculo(c));
    res.json({ ok: true, canais: novos });
  });
  router.post("/oraculo/canais/:id/apagar", (req, res) => {
    store.canaisOraculo.delete(req.params.id);
    res.json({ ok: true });
  });
  router.get("/oraculo/anexos/:canal", (_req, res) => res.json({ anexos: [] }));
  router.get("/oraculo/cofre/:canal", (_req, res) => res.json({ registro: null }));

  // --- Cidade Pandora / Reinado ---
  router.get("/reinado/estado", (_req, res) =>
    res.json({
      ruas: store.ruasCidade,
      avulsos: { total: store.projetos.size, projetos: store.listarProjetos() },
      chamados: [],
      esquecidos: [],
      sinal: { algo_errado: 0, esperando_voce: 0 },
      mapa: { existe: false },
      moradoras: [],
      diario: [],
    })
  );
  router.post("/reinado/rua", (req, res) => {
    const { acao, nome } = req.body || {};
    if (acao === "criar" && nome) {
      store.ruasCidade.push({
        id: `rua-${store.ruasCidade.length + 1}`,
        nome: String(nome).trim(),
        casas: [],
      });
    }
    res.json({ ok: true, ruas: store.ruasCidade });
  });

  // --- Conversa / Pandorinha ---
  router.get("/chat/:id", (req, res) => res.json({ mensagens: store.lerMensagens(`p:${req.params.id}`) }));
  router.post("/chat/:id/anotar", (req, res) => {
    const msg = { quem: req.body?.quem || "voce", texto: String(req.body?.texto || "") };
    store.adicionarMensagem(`p:${req.params.id}`, msg);
    res.json({ ok: true });
  });
  router.post("/chat/:id", (req, res) => {
    const texto = String(req.body?.texto || "").trim();
    const chave = `p:${req.params.id}`;
    const voce = { quem: "voce", texto };
    const pandora = {
      quem: "pandora",
      texto:
        "Anotei o seu recado neste projeto! Como estamos no ambiente web de demonstração, a produção pesada de vídeo e IA local só roda no PANDORA instalado no Windows.",
    };
    store.adicionarMensagem(chave, voce);
    store.adicionarMensagem(chave, pandora);
    res.json({ mensagens: [voce, pandora] });
  });
  router.get("/chat-area/:area", (req, res) => res.json({ mensagens: store.lerMensagens(`a:${req.params.area}`) }));
  router.post("/chat-area/:area", (req, res) => {
    const texto = String(req.body?.texto || "").trim();
    const chave = `a:${req.params.area}`;
    const voce = { quem: "voce", texto };
    const pandora = {
      quem: "pandora",
      texto: "Recebi sua mensagem! Você pode explorar projetos, estilos de motion, Oráculo e ajustes livremente por aqui.",
    };
    store.adicionarMensagem(chave, voce);
    store.adicionarMensagem(chave, pandora);
    res.json({ mensagens: [voce, pandora] });
  });

  // --- Vozes, Navegador, Ajustes, Busca, Conserte ---
  router.get("/vozlab/omnivoice/status", (_req, res) =>
    res.json({ status: "offline", model_loaded: false, loaded: false })
  );
  router.post("/vozlab/omnivoice/control", (_req, res) => res.json({ ok: true }));
  router.get("/vozlab/omnivoice/voices", (_req, res) =>
    res.json({
      voices: [
        {
          id: "jonas-eleven-v4",
          name: "Jonas (Ad Narrado BR)",
          lang: "pt-BR",
          motor: "ElevenLabs v4",
          cadenciaWpm: 162,
          perfil: "Varejo / Ofertas · Ritmo firme de feed",
          custo: "Crédito ElevenLabs",
          sampleText: "Parei de pagar o dobro na oficina depois que entrei nesse grupo de ofertas.",
        },
        {
          id: "diego-eleven-v4",
          name: "Diego (Garagem Direto)",
          lang: "pt-BR",
          motor: "ElevenLabs v4",
          cadenciaWpm: 168,
          perfil: "UGC Conversacional · Quebra de objeção",
          custo: "Crédito ElevenLabs",
          sampleText: "Olha a diferença de preço dessa peça hoje no grupo do WhatsApp.",
        },
        {
          id: "pt-BR-AntonioNeural",
          name: "Antônio (Narrador Padrão)",
          lang: "pt-BR",
          motor: "Local / Edge",
          cadenciaWpm: 156,
          perfil: "Explicativo / Prova Técnica · R$ 0",
          custo: "Grátis (local)",
          sampleText: "Compare o preço real da loja com as ofertas verificadas de hoje.",
        },
        {
          id: "pt-BR-FranciscaNeural",
          name: "Francisca (Editorial Claro)",
          lang: "pt-BR",
          motor: "Local / Edge",
          cadenciaWpm: 154,
          perfil: "Review / Demonstração calma · R$ 0",
          custo: "Grátis (local)",
          sampleText: "Veja como funciona na prática antes de decidir pela troca.",
        },
        {
          id: "lucas-ugc-local",
          name: "Lucas (OmniVoice Local)",
          lang: "pt-BR",
          motor: "OmniVoice GPU",
          cadenciaWpm: 165,
          perfil: "Dinâmico · Hook rápido de 3 segundos",
          custo: "GPU Local (R$ 0)",
          sampleText: "Em três segundos você entende por que ninguém mais compra fora do grupo.",
        },
        {
          id: "minha-voz-mic",
          name: "Minha Voz (Mic + DeepFilterNet)",
          lang: "pt-BR",
          motor: "Microfone Local",
          cadenciaWpm: 160,
          perfil: "Autenticidade máxima · Limpeza de ruído local",
          custo: "Local (R$ 0)",
          sampleText: "Gravação direta no estúdio com remoção automática de ruído e silêncios.",
        },
      ],
    })
  );
  router.get("/vozlab/omnivoice/historico", (_req, res) => res.json({ geracoes: [] }));
  router.get("/voz/favoritos", (_req, res) => res.json({ ids: [...store.vozesFavoritas] }));
  router.post("/voz/favoritos", (req, res) => {
    const id = req.body?.id;
    if (id) {
      if (store.vozesFavoritas.has(id)) store.vozesFavoritas.delete(id);
      else store.vozesFavoritas.add(id);
    }
    res.json({ ids: [...store.vozesFavoritas] });
  });
  router.get("/voz-motor/ritmo", (_req, res) => res.json({ cps: 15.5, palavras_min: 160 }));
  router.get("/voz-motor/ajustes", (_req, res) => res.json({ velocidade: 1.04, pausa_ms: 280 }));
  router.get("/voz-motor/arquivos", (_req, res) => res.json({ arquivos: [] }));

  router.get("/navegador", (_req, res) =>
    res.json({
      extensao: { vista: 0 },
      codigo_extensao: "pandora-web",
      navegador: { padrao: null, instalados: [] },
      pedidos: [],
    })
  );
  router.get("/navegador/historico", (_req, res) => res.json({ itens: [] }));
  router.get("/geracao-ia", (_req, res) => res.json({ itens: [], pendentes: [] }));
  router.get("/geracao-ia/opcoes", (_req, res) => res.json({ sites: [], proporcoes: ["9:16", "4:5", "16:9"] }));

  router.get("/predefinicoes", (_req, res) => res.json(store.predefinicoes));
  router.get("/instrucoes", (_req, res) => res.json(store.instrucoes));
  router.post("/instrucoes", (req, res) => {
    const { nome, texto, categoria } = req.body || {};
    if (nome && String(nome).trim()) {
      store.instrucoes.unshift({
        nome: String(nome).trim(),
        categoria: String(categoria || "Roteiro").trim(),
        ativa: true,
        texto: String(texto || "").trim(),
      });
    }
    res.json({ ok: true, itens: store.instrucoes });
  });
  router.post("/instrucoes/toggle", (req, res) => {
    const item = store.instrucoes.find(x => x.nome === req.body?.nome);
    if (item) item.ativa = item.ativa === false;
    res.json({ ok: true, itens: store.instrucoes });
  });
  router.post("/instrucoes/remover", (req, res) => {
    const i = store.instrucoes.findIndex(x => x.nome === req.body?.nome);
    if (i >= 0) store.instrucoes.splice(i, 1);
    res.json({ ok: true, itens: store.instrucoes });
  });
  router.get("/preferencias", (_req, res) => res.json({ itens: store.preferencias }));
  router.get("/skills", (_req, res) => res.json({ skills: [] }));
  router.get("/sons", (_req, res) => res.json({ sons: [], seus: [] }));
  router.get("/musicas", (_req, res) => res.json({ musicas: [] }));

  router.get("/perfil-maquina", (_req, res) =>
    res.json({
      maquina: { ram_gb: 16, cpu_nucleos: 8, vram_mb: 8192, gpu_nome: "Ambiente Web (emulação)" },
      recomendado: {},
      aplicado: true,
    })
  );
  router.post("/perfil-maquina/aplicar", (_req, res) => res.json({ ok: true, mudou: [] }));

  router.get("/conserto", (_req, res) =>
    res.json({
      itens: [
        { id: "versao", estado: "ok", titulo: "Versão do PANDORA", msg: `Versão ${store.versao.numero} ativa.` },
        { id: "ia", estado: "ok", titulo: "Interface web", msg: "Servidor Express e interface React operando normalmente." },
      ],
      consertos: {},
    })
  );

  router.get("/procurar", (req, res) => {
    const q = String(req.query.q || "").trim().toLowerCase();
    const projetos = store
      .listarProjetos({ incluirArquivados: true })
      .filter(p => !q || p.titulo.toLowerCase().includes(q) || p.nome.toLowerCase().includes(q));
    const estilos = store.estilos.filter(
      e => !q || e.nome.toLowerCase().includes(q) || e.familia_nome.toLowerCase().includes(q)
    );
    res.json({ projetos, estilos, vozes: [], blocos: [] });
  });

  // Fallback seguro para demais rotas /api/*
  router.all("*", (req, res) => {
    if (req.method === "GET") return res.json({});
    res.json({ ok: true });
  });

  return router;
}
