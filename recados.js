// Cockpit Utarget — Recados (pedidos de decisão entre duas pessoas) e caixa de sugestões sobre a ferramenta.
// RPCs: app_rec_lista, app_rec_enviar, app_rec_responder, app_rec_lidos, app_sug_enviar, app_sug_responder.
// Recado: só quem enviou e quem recebeu veem. Sugestão: quem enviou e a diretoria. Quem garante é o banco (esquema equipe).
let RC = { rec: [], sug: [], pessoas: [], cuida: false };
const RC_S = { nova: ["Nova", "at"], vai: ["Vamos fazer", "az"], feita: ["Pronta", "ok"], nao: ["Agora não", "nt"] };
const rcQd = (em) => { const o = { timeZone: "America/Sao_Paulo" }, d = new Date(em), iso = new Intl.DateTimeFormat("en-CA", o).format(d); return `${iso === hojeISO() ? "hoje" : dm(iso)} às ${d.toLocaleTimeString("pt-BR", { ...o, hour: "2-digit", minute: "2-digit" })}`; };
const rcMeus = () => RC.rec.filter((x) => !x.meu), rcEnv = () => RC.rec.filter((x) => x.meu);
const rcNovos = () => rcMeus().filter((x) => !x.r).length + rcEnv().filter((x) => x.r && !x.lido).length + (RC.cuida ? RC.sug.filter((x) => x.s === "nova").length : 0);
async function rcCarrega() { if (!temMod("recados")) return; RC = await rpcMod("app_rec_lista", {}, true); rcSelo(); }
async function rcFaz(nome, args) { const { error } = await sb.rpc(nome, args); if (error) { toast("Não gravou: " + error.message); return false; } try { await rcCarrega(); } catch { /* a próxima leitura atualiza */ } return true; }
const rcEnvia = (para, t, sobre = "") => rcFaz("app_rec_enviar", { p_para: para, p_texto: t, p_sobre: sobre || null });
function rcSelo() { const n = rcNovos(); [$('.nav [data-v="recados"]'), $("#mais-m")].forEach((b) => { if (!b) return; b.querySelector(".badge")?.remove(); if (n) b.insertAdjacentHTML("beforeend", `<span class="badge" aria-label="${plural(n, "novo", "novos")}">${n}</span>`); }); }

const rcCard = (x) => { const meu = !x.meu; return `<li><div class="pc-m"><strong class="rc-t">${esc(x.t)}</strong><span>${meu ? `De ${esc(x.de)}` : `Para ${esc(x.para)}`}, ${rcQd(x.em)}${x.sobre ? `. Tarefa: ${esc(x.sobre)}` : ""}</span>${x.r ? `<div class="rc-r"><b>${meu ? "Você respondeu" : esc(x.para) + " respondeu"}</b><p>${esc(x.r)}</p></div>` : ""}${meu && !x.r ? `<div class="pc-b"><button class="vd" data-rr="${x.id}">Responder</button></div>` : ""}</div>${pcTag(...(x.r ? ["Respondido", "ok"] : meu ? ["Responder", "at"] : ["Aguardando", "az"]))}</li>`; };
const rcUl = (l, vz) => (l.length ? `<ul class="pc-ul">${l.map(rcCard).join("")}</ul>` : `<p class="pc-vz">${vz}</p>`);
function rcNovo() {
  return pcSec("Novo recado", "", `<div class="pc-b"><button data-rn>Escrever recado</button></div>`);
}
function rcSugs() {
  const c = RC.cuida, l = RC.sug;
  return pcSec("Caixa de sugestões", c ? "só a diretoria vê todas" : "vai para a diretoria", `<p class="pc-nt">Algo que não funciona, ficou difícil ou poderia melhorar na ferramenta.</p><div class="pc-b"><button data-sg>Enviar sugestão</button></div>${l.length ? `<ul class="pc-ul">${l.map((x) => `<li><div class="pc-m"><strong class="rc-t">${esc(x.t)}</strong><span>${esc(x.tipo)}, na tela ${esc(x.tela)}. ${x.meu ? "Você" : esc(x.de)}, ${rcQd(x.em)}</span>${x.r ? `<div class="rc-r"><b>${esc(x.por)} respondeu</b><p>${esc(x.r)}</p></div>` : ""}${c ? `<div class="pc-b"><button data-sr="${x.id}" class="${x.s === "nova" ? "vd" : ""}">${x.s === "nova" ? "Responder" : "Atualizar"}</button></div>` : ""}</div>${pcTag(...RC_S[x.s])}</li>`).join("")}</ul>` : `<p class="pc-vz">${c ? "Nenhuma sugestão recebida." : "Você ainda não enviou sugestões."}</p>`}`, { cobre: 1 });
}
async function telaRecados() {
  cabecalho("Recados", "Pedidos de decisão, respostas e sugestões"); if (!$("#view .rc-tela")) carregandoView();
  try { await rcCarrega(); } catch (e) { return st.view === "recados" && erroView(e); } if (st.view !== "recados") return;
  const m = rcMeus(), e = rcEnv(), ab = m.filter((x) => !x.r).length, nv = e.filter((x) => x.r && !x.lido).length;
  $("#view").innerHTML = `<div class="pc rc-tela"><div class="pc-h"><h1>${ab ? plural(ab, "recado espera", "recados esperam") + " a sua resposta" : nv ? plural(nv, "resposta nova", "respostas novas") + " para você" : "Nenhum recado esperando você"}</h1></div>${pcCol([pcSec("Recebidos", "resposta em até 2 dias úteis", rcUl([...m].sort((a, b) => !!a.r - !!b.r), "Ninguém pediu decisão a você.")), pcSec("Enviados", "", rcUl(e, "Você ainda não enviou pedidos."))], [rcNovo(), rcSugs()])}</div>`;
  rcLiga(telaRecados); if (nv) { const { error } = await sb.rpc("app_rec_lidos"); if (!error) { e.forEach((x) => x.r && (x.lido = true)); rcSelo(); } }
}
// Botão que grava: trava o clique duplo e só fecha se gravou.
const rcOk = (g, id, f, msg, re) => (g.querySelector(id).onclick = async (ev) => { const b = ev.currentTarget; b.disabled = true; const r = await f(); if (r) { fecharGaveta(true); toast(msg); re?.(); } else b.disabled = false; });
const rcTx = (id, rot, n, ph = "", v = "") => `<label class="pt-c cr-tx"><span>${rot}</span><textarea class="inp" id="${id}" rows="${n}" maxlength="4000" placeholder="${esc(ph)}">${esc(v)}</textarea></label>`;
function rcLiga(re) {
  $$("[data-rr]").forEach((b) => (b.onclick = () => rcResponde(b.dataset.rr, re))); $$("[data-sg]").forEach((b) => (b.onclick = () => rcSugere(re))); $$("[data-rn]").forEach((b) => (b.onclick = () => rcEscreve(re)));
  $$("[data-sr]").forEach((b) => (b.onclick = () => { const x = RC.sug.find((y) => y.id === b.dataset.sr), g = lcFrm("Sugestão", `De ${x.de}`, `<p style="overflow-wrap:anywhere">${esc(x.t)}</p>${lcSel("sr-s", "Situação", [["vai", "Vamos fazer"], ["feita", "Pronta"], ["nao", "Agora não"]], x.s)}${rcTx("sr-t", "Resposta (aparece para quem sugeriu)", 3, "", x.r || "")}`, '<button class="btn p" id="sr-ok">Salvar resposta</button>'); rcOk(g, "#sr-ok", () => { const s = lcV(g, "sr-s"), r = lcV(g, "sr-t"); if (s === "nao" && !r) return toast("Explique por que não agora"); return rcFaz("app_sug_responder", { p_id: x.id, p_situacao: s, p_resposta: r || null }); }, "Sugestão respondida.", re); }));
}
function rcEscreve(re) {
  const g = lcFrm("Recado", "Escrever recado", `${lcSel("rn-p", "Para", [["", "Escolha"], ...RC.pessoas.map((p) => [p.k, p.n])])}${rcTx("rn-t", "O que você precisa", 5, "Conte o caso e o que precisa ser decidido")}<p class="pc-nt">Só vocês dois veem. Não coloque senha.</p>`, '<button class="btn p" id="rn-ok">Enviar recado</button>');
  rcOk(g, "#rn-ok", () => { const p = lcV(g, "rn-p"), t = lcV(g, "rn-t"); if (!p) return toast("Escolha para quem enviar"); if (!t) return toast("Escreva o recado"); return rcEnvia(p, t); }, "Recado enviado.", re);
}
function rcResponde(id, re) {
  const x = RC.rec.find((y) => y.id === id), g = lcFrm("Pedido de decisão", `De ${x.de}`, `<p style="overflow-wrap:anywhere;white-space:pre-wrap">${esc(x.t)}</p>${x.sobre ? `<p class="pc-nt">Tarefa: ${esc(x.sobre)}</p>` : ""}${rcTx("rr-t", "Sua resposta", 5, "Decisão e, se precisar, o próximo passo")}`, '<button class="btn p" id="rr-ok">Enviar resposta</button>');
  rcOk(g, "#rr-ok", () => { const r = lcV(g, "rr-t"); if (!r) return toast("Escreva a resposta"); return rcFaz("app_rec_responder", { p_id: id, p_texto: r }); }, "Resposta enviada.", re);
}
function rcSugere(re) {
  const tela = $("#titulo").textContent, telas = [...new Set([tela, ...navItens().map((a) => a[1]), "Geral"])].filter((x) => x && x !== "Recados"), g = lcFrm("Caixa de sugestões", "O que podemos melhorar?", `${lcSel("sg-k", "Tipo", ["Ideia nova", "Ficou difícil de usar", "Não funciona"].map((x) => [x, x]))}<div style="margin-top:14px">${lcSel("sg-v", "Em qual tela", telas.map((x) => [x, x]))}</div>${rcTx("sg-t", "Conte com as suas palavras", 5, "Ex.: queria filtrar as tarefas por cliente")}<p class="pc-nt">Vai para a diretoria com o seu nome. Não coloque senha nem dado de cliente.</p>`, '<button class="btn p" id="sg-ok">Enviar sugestão</button>');
  rcOk(g, "#sg-ok", () => { const t = lcV(g, "sg-t"); if (!t) return toast("Escreva a sugestão"); return rcFaz("app_sug_enviar", { p_tipo: lcV(g, "sg-k"), p_tela: lcV(g, "sg-v").slice(0, 80), p_texto: t }); }, "Sugestão enviada. A resposta aparece em Recados.", re);
}
// Aviso no topo do painel de quem recebe
function rcAviso() { const m = rcMeus().filter((x) => !x.r), nv = rcEnv().filter((x) => x.r && !x.lido).length; if (!m.length && !nv) return ""; return pcSec(m.length ? "Esperam a sua resposta" : "Você tem resposta", plural(m.length || nv, "recado", "recados"), `${m.length ? rcUl(m.slice(0, 3)) : ""}<div class="pc-p"><button class="pc-l" data-irr>${m.length ? "Ver todos os recados" : "Ler a resposta"}</button></div>`, { cobre: 1 }); }
function rcLigaAviso(re) { rcLiga(re); $$("[data-irr]").forEach((b) => (b.onclick = () => irPara("recados"))); }

I.recados = I.entrada; Object.assign(MODS, { recados: telaRecados });
{ // Selo no menu, botão "Sugerir melhoria" e leitura de recados novos a cada 5 minutos, com a aba visível.
  const c0 = casca; let em = 0;
  casca = function () { c0(); if (!temMod("recados") || st.portalPrev) return; const t = $(".side .tema"); if (t) { t.insertAdjacentHTML("afterend", '<button class="rc-sg" id="rc-sg">Sugerir melhoria</button>'); $("#rc-sg").onclick = () => rcSugere(() => st.view === "recados" && telaRecados()); } rcSelo(); if (Date.now() - em > 60000) { em = Date.now(); rcCarrega().catch(() => {}); } };
  setInterval(() => { if (document.visibilityState === "visible" && st.eu && temMod("recados")) rcCarrega().catch(() => {}); }, 300000);
}
