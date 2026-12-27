// Cockpit Utarget — Painel do colaborador (espelho do G-Click, com o que cada pessoa faz hoje).
// RPCs: app_car_lista (carreira.js), app_tar_ficha, app_tar_painel, app_tar_fin, app_tar_estado, app_fin_paguei, app_pops, app_pop, app_alertas_parados, app_alerta_tratar. Quem vê quem é decidido no banco (esquema equipe).
// Nenhum nome, cliente ou regra de pessoa fica neste arquivo: tudo vem da ficha. A baixa oficial continua no G-Click.
const GCLICK = "https://app.gclick.com.br";
const lcCampo = (id, rot, tipo = "text", v = "", ex = "") => `<label class="pt-c"><span>${rot}</span><input class="inp" id="${id}" type="${tipo}" value="${esc(v)}" ${ex}></label>`;
const lcSel = (id, rot, ops, v = "") => `<label class="pt-c"><span>${rot}</span><select class="inp" id="${id}">${ops.map(([k, n]) => `<option value="${esc(k)}" ${String(k) === String(v) ? "selected" : ""}>${esc(n)}</option>`).join("")}</select></label>`;
const lcFrm = (ey, tit, corpo, bot) => gaveta(`<div class="gh"><button class="ib gx" aria-label="Fechar">${I.x}</button><div class="ey">${ey}</div><h3>${esc(tit)}</h3></div><div class="gb">${corpo}</div><div class="gf">${bot}</div>`);
const lcV = (g, i) => g.querySelector("#" + i).value.trim();
const laR = (v) => "R$ " + fe2(v), laSoma = (l, k) => l.reduce((a, t) => a + +t[k], 0);
const TA = { aba: "", f: "", g: "", q: "tar", d: null, est: {}, pops: null };
let EQ = { eu: "", ve: [], pessoas: [], fichas: {} }; // quem sou, quem acompanho, nomes e fichas (app_tar_ficha)
const eqN = (k) => EQ.pessoas.find((p) => p.k === k)?.n || k, eqF = (k) => (EQ.fichas[k]?.tipo === "gestao" ? null : EQ.fichas[k]), eqT = () => eqF(TA.d?.quem)?.tipo, eqMeu = () => TA.d?.quem === EQ.eu, eqCom = () => EQ.ve.filter(eqF);
const taNome = (s) => String(s || "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
const taSit = (t, h) => (!t.venc ? "dep" : t.venc < h ? "atr" : diff(t.venc, h) <= 7 ? "v7" : "dep");
const TA_S = { atr: ["Atrasada", "atr"], v7: ["Vence em 7 dias", "risco"], dep: ["Depois", "neu"] };

// ---------- Peças do painel ----------
const pcSec = (tit, sub, corpo, op = {}) => `<section class="pc-s${op.cobre ? " cobre" : ""}${op.larga ? " larga" : ""}" ${op.id ? `id="${op.id}"` : ""}><header><h2>${tit}</h2>${sub ? `<span>${sub}</span>` : ""}</header>${corpo}</section>`;
const pcCol = (a, b) => `<div class="pc-g"><div>${a.join("")}</div><div>${b.join("")}</div></div>`;
const pcTag = (t, c) => `<span class="pc-t ${c || "az"}">${t}</span>`;
const pcCorta = (s, n = 120) => { s = String(s || ""); return s.length <= n ? s : s.slice(0, s.lastIndexOf(" ", n)).replace(/[,;:(]+$/, "") + "…"; };
const pcH = (h) => n1(h) + " h", pcMin = (m) => (m < 60 ? `${Math.round(m)} min` : `${Math.floor(m / 60)}h${String(Math.round(m % 60)).padStart(2, "0")}`);
const pcNomeCli = (s) => (String(s) === String(s).toUpperCase() && String(s).length > 12 ? String(s).toLowerCase().replace(/(^|\s)\p{L}/gu, (c) => c.toUpperCase()).replace(/\b(De|Da|Do|Dos|Das|E)\b/g, (c) => c.toLowerCase()) : s);
const pcSauda = () => { const h = +new Date().toLocaleString("en-US", { timeZone: "America/Sao_Paulo", hour: "2-digit", hour12: false }) % 24; return h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite"; };
const PC_POP = [[/certificado digital/i, "POP-LEG-01"], [/cmdca/i, "POP-LEG-06"], [/comas/i, "POP-LEG-07"], [/cents|crce/i, "POP-LEG-08"], [/abertura de osc/i, "POP-LEG-03"], [/baixa de cnpj/i, "POP-LEG-16"], [/altera[cç][aã]o (de|na) (endere|diretoria)/i, "POP-LEG-15"], [/13[°º]|esocial|e-social/i, ""], [/folha de pagamento/i, "POP-DP-03"], [/fgts/i, "POP-DP-04"], [/admiss/i, "POP-DP-01"], [/prospec/i, "POP-COM-06"], [/boleto/i, "POP-FIN-02"], [/faturar/i, "POP-FIN-01"], [/pix|receb/i, "POP-FIN-03"], [/onboarding/i, "POP-CON-01"], [/concilia/i, "POP-CON-04"], [/folha/i, "POP-CON-05"], [/fechamento/i, "POP-CON-06"], [/presta[cç][aã]o de contas/i, "POP-LEG-10"], [/ecd|ecf/i, "POP-CON-11"]];
const pcPopDe = (n) => PC_POP.find(([r]) => r.test(n))?.[1] || "";
const pcPop = (cod) => { const p = (TA.pops || []).find((x) => x.cod === cod); return p ? `<button class="pc-l" data-pop="${cod}">${cod} ${esc(p.titulo.split(" — ")[0].split(" (")[0])}</button>` : ""; };
async function pcAbrePop(cod) { let p = TA.pops.find((x) => x.cod === cod); try { p = await rpcMod("app_pop", { p_id: +p.id }, true); } catch (e) { return toast("Não abriu: " + e.message); } const e = PO_EST[p.estado] || [p.estado, "neu"], g = gaveta(`<div class="gh"><button class="ib gx" aria-label="Fechar">${I.x}</button><div class="ey">${esc(p.cod)} · ${esc(p.depn)}</div><h3>${esc(p.titulo)}</h3><div class="gp"><span class="pill ${e[1]}">${esc(e[0])}</span></div></div><div class="gb fe-pop">${p.html || '<div class="vazio-g">Este POP ainda não foi escrito.</div>'}${poOpina(p)}</div>`); g.classList.add("fe-larga"); poLiga(g, p); }

// ---------- Situação que a pessoa marca (iniciar, travou, aguardando baixa) ----------
// A chave leva o vencimento, para a marca de um mês não passar para o mês seguinte.
const taK = (g) => (g.n + "|" + (g.l[0].venc || "")).slice(0, 400);
async function taMarca(k, s, falta) {
  const { error } = await sb.rpc("app_tar_estado", { p_chave: k, p_situacao: s || null, p_falta: falta || null }); if (error) { toast("Não gravou: " + error.message); return false; }
  if (s === "run") Object.keys(TA.est).forEach((x) => TA.est[x].s === "run" && delete TA.est[x]); if (s) TA.est[k] = { s, txt: falta }; else delete TA.est[k]; limpaCacheMod(); return true;
}
function taTrava(k, nome, re) {
  const at = TA.est[k]?.txt || "", rec = temMod("recados"), g = lcFrm("Travou", nome, `<p>Escreva o que falta e com quem está.</p><label class="pt-c"><span>O que falta</span><textarea class="inp" id="tv-t" rows="3" maxlength="1000" placeholder="Ex.: extrato de novembro, com a tesoureira">${esc(at)}</textarea></label>${rec ? `<div style="margin-top:14px">${lcSel("tv-p", "Avisar alguém da equipe?", [["", "Não"], ...(eqF(TA.d.quem).para || []).map((x) => [x.k, eqN(x.k)])])}</div>` : ""}`, '<button class="btn p" id="tv-ok">Marcar como travada</button>');
  g.querySelector("#tv-ok").onclick = async (ev) => { const b = ev.currentTarget, v = lcV(g, "tv-t"), p = rec ? lcV(g, "tv-p") : ""; if (!v) return toast("Escreva o que falta"); b.disabled = true; if (!(await taMarca(k, "trava", v))) return void (b.disabled = false); const ok = !p || (await rcEnvia(p, v, nome)); fecharGaveta(true); toast(p && ok ? `Tarefa travada. ${eqN(p)} recebeu o recado.` : ok ? "Tarefa travada." : "Tarefa travada, mas o recado não foi enviado."); re(); };
}

async function telaTarefas() {
  cabecalho("Painel do colaborador", "O que importa hoje"); carregandoView();
  try { [EQ] = await Promise.all([rpcMod("app_tar_ficha"), caCarrega().catch(() => (CA = {}))]); } catch (e) { return erroView(e); }
  if (st.view !== "minhas") return; if (!EQ.eu) return void ($("#view").innerHTML = '<div class="vazio-g">O seu painel ainda não foi configurado. Fale com a diretoria.</div>');
  if (!TA.pops) try { TA.pops = temMod("pops") ? await rpcMod("app_pops") : []; } catch { TA.pops = []; }
  const lid = EQ.ve.length > 0; if (!lid) cabecalho("Meu painel", "O que importa hoje"); TA.g ||= lid && !eqF(EQ.eu) ? "equipe" : EQ.eu;
  if (lid && TA.g === "equipe") return pcEquipe();
  let d; try { d = await rpcMod("app_tar_painel", { p_quem: TA.g }); } catch (e) { return erroView(e); }
  if (st.view !== "minhas" || d.quem !== TA.g) return; pcPrepara(d); TA.d = d; TA.est = { ...(d.est || {}) };
  if (!eqF(d.quem)) TA.aba = "lista"; else if (!TA.aba || (TA.aba === "quadro" && eqT() !== "fin") || (TA.aba === "carreira" && !crC(d.quem))) TA.aba = "dia";
  const abas = [eqF(d.quem) && ["dia", "Meu dia"], eqT() === "fin" && ["quadro", "Quadro"], crC(d.quem) && ["carreira", crDono() ? "Minha carreira" : "Carreira"], ["lista", "Todas as tarefas"]].filter(Boolean);
  $("#view").innerHTML = `${pcTopo()}<div class="pc-abas" role="tablist">${abas.map(([k, n]) => `<button role="tab" data-ta="${k}" aria-selected="${TA.aba === k}">${n}</button>`).join("")}</div><div id="ta-c"></div>`;
  pcTopoLiga(); $$("[data-ta]").forEach((b) => (b.onclick = () => pcAba(b.dataset.ta))); taAba();
}
function pcPrepara(d) { d.tarefas.forEach((t) => (t.nome = taNome(t.nome))); return d; }
function pcAba(k) { TA.aba = k; $$("[data-ta]").forEach((x) => x.setAttribute("aria-selected", x.dataset.ta === k)); taAba(); scrollTo({ top: 0 }); }
function pcTopo() { return EQ.ve.length ? `<nav class="pc-q" aria-label="Pessoa">${[["equipe", "Equipe"], [EQ.eu, "Eu"], ...EQ.ve.map((k) => [k, eqN(k)])].map(([k, n]) => `<button data-pq="${k}" aria-pressed="${TA.g === k}">${esc(n)}</button>`).join("")}</nav>` : ""; }
function pcTopoLiga() { $$("[data-pq]").forEach((b) => (b.onclick = () => { TA.g = b.dataset.pq; TA.f = ""; TA.aba = ""; telaTarefas(); })); }
function taAba() { if (TA.aba === "dia") return pcDia(); if (TA.aba === "carreira") return crTela(); $("#ta-c").className = ""; if (TA.aba !== "quadro") return taLista(); fqQuadros(); }

// ---------- Meu dia ----------
function pcGrupos(l) { const g = {}; l.forEach((t) => (g[t.nome] ||= []).push(t)); return Object.entries(g).map(([n, l]) => ({ n, l: l.sort((a, b) => (a.venc || "9").localeCompare(b.venc || "9")) })).sort((a, b) => (a.l[0].venc || "9").localeCompare(b.l[0].venc || "9")); }
const pcCert = (t) => /cents|crce|cmdca|comas|credenciamento|certid/i.test(t.nome);
function pcDele(d) { const ab = d.tarefas.filter((t) => t.ab && !t.sem); return eqF(d.quem)?.tipo === "contabil" ? ab.filter((t) => t.cinco || pcCert(t)) : ab; }
function pcCarteira(d) { const h = hojeISO(), v = d.titulos.filter((t) => t.natureza === "receber" && +t.aberto > 0 && t.venc < h); const fx = [["1 a 30 dias", 1, 30, "a"], ["31 a 60 dias", 31, 60, "b"], ["61 a 90 dias", 61, 90, "c"], ["Mais de 90 dias", 91, 1e5, "d"]].map(([r, a, b, c]) => { const l = v.filter((t) => { const x = diff(h, t.venc); return x >= a && x <= b; }); return { r, c, v: laSoma(l, "aberto"), n: l.length, cl: new Set(l.map((t) => t.nome)).size }; }), velho = {}; v.forEach((t) => (velho[t.nome] = Math.max(velho[t.nome] || 0, diff(h, t.venc)))); return { v, fx, tot: laSoma(v, "aberto"), cl: Object.keys(velho).length, m15: Object.values(velho).filter((x) => x > 15).length, m60: Object.values(velho).filter((x) => x > 60).length, p60: v.filter((t) => diff(h, t.venc) > 60).length }; }
function pcDia() {
  const d = TA.d, h = hojeISO(), iz = eqT() === "fin", me = pcDele(d), atr = me.filter((t) => taSit(t, h) === "atr").length, v7 = me.filter((t) => taSit(t, h) === "v7").length, nome = eqN(d.quem);
  const fr = atr ? `${plural(atr, "tarefa está atrasada", "tarefas estão atrasadas")}${v7 ? ` e ${v7 === 1 ? "1 vence" : v7 + " vencem"} nesta semana` : ""}` : v7 ? `nada atrasado, e ${v7 === 1 ? "1 tarefa vence" : v7 + " tarefas vencem"} nesta semana` : d.tarefas.some((t) => t.ab && t.sem) ? "nada com prazo perto no seu nome" : "está tudo em dia";
  const sk = (t, id) => pcSec(t, "carregando", '<div class="sk" style="height:140px"></div>', { id }), T = pcBTarefas(d, me), D = pcBDecisao(d), M = pcBTempo(d), P = pcBPops(d), F = pcFoco(d), K = pcBCriterios(d), R = pcBTrilha(d);
  const corpo = { fin: () => pcCol([T], [sk("Carteira de vencidos", "pc-cart"), D, M]) + sk("Contas a pagar", "pc-pag") + pcCol([P, R], [pcBCertDig(d), K]), contabil: () => (F ? pcBCertTrav(d) : "") + pcCol([T], [pcBTravas(d), D]) + (F ? "" : pcBCertTrav(d)) + pcBCerts(d) + pcCol([P, K], [M, R]), mkt: () => pcCol([T], [pcBPosts(d), D, M]) + pcBMetas(d) + pcCol([P], [R]) }[eqT()] || (() => pcCol([T, pcBPedidos(d)], [pcBPrazos(d), D]) + pcCol([P, R], [M, K]));
  const cart = eqT() === "contabil" ? pcBCarteira(d) : "";
  $("#ta-c").className = "pc"; $("#ta-c").innerHTML = `<div class="pc-h"><span>${extenso(h)}</span><h1>${pcSauda()}, ${esc(nome)}: ${fr}</h1></div>${eqMeu() ? rcAviso() : ""}${pcBSemana(d)}${F ? "" : cart}${corpo()}${F ? cart : ""}`;
  pcLiga(); rcLigaAviso(pcDia); if (iz) rpcMod("app_tar_fin").then((f) => { if (TA.aba !== "dia" || !$("#pc-pag")) return; $("#pc-pag").outerHTML = pcBPagar(f); $("#pc-cart").outerHTML = pcBVencidos(pcCarteira(f)); pcLiga(); }).catch((e) => ["#pc-pag", "#pc-cart"].forEach((k) => $(k) && feErro($(k), e)));
}
function pcBTarefas(d, me) {
  const h = hojeISO(), iz = eqT() === "fin", F = eqF(d.quem), meu = eqMeu(), gs = pcGrupos(me.filter((t) => taSit(t, h) !== "dep")), vis = gs.slice(0, TA.mais ? 99 : 6), fora = d.tarefas.filter((t) => t.ab && !t.sem).length - me.length, md = Object.fromEntries((d.medias || []).map((x) => [taNome(x.tipo).toUpperCase(), x]));
  const lin = vis.map((g) => { const p = g.l[0], s = taSit(p, h), k = taK(g), e = TA.est[k], m = md[g.n.toUpperCase()], cl = [...new Set(g.l.map((t) => t.cli || "Utarget"))], q = e?.s === "ok" ? ["Aguardando baixa", "at"] : e?.s === "trava" ? ["Travada", "at"] : e?.s === "run" ? ["Em andamento", "az"] : s === "atr" ? ["Atrasada", "vm"] : ["Esta semana", "az"];
    return `<li><b class="pc-d">${p.venc ? dm(p.venc) : "sem data"}</b><div class="pc-m"><button class="pc-n" data-pg="${esc(g.n)}">${esc(g.n)}</button><span>${g.l.length === 1 ? esc(pcNomeCli(cl[0])) : `${g.l.length} tarefas: ${esc(cl.slice(0, 3).join(", "))}${cl.length > 3 ? ` e mais ${cl.length - 3}` : ""}`}</span>${e?.txt ? `<span class="pc-tv">Falta: ${esc(e.txt)}</span>` : ""}${pcPop(pcPopDe(g.n))}${m ? `<span>Sua média: ${pcMin(m.m)} por tarefa</span>` : ""}${!meu ? "" : e?.s === "ok" ? `<span>Sai daqui quando o painel ler a baixa no G-Click, a cada 2 horas nos dias úteis.</span><div class="pc-b"><button data-pd="${esc(k)}">Ainda não dei baixa</button></div>` : `<div class="pc-b"><button data-pr="${esc(k)}" class="${e?.s === "run" ? "on" : ""}">${e?.s === "run" ? "Pausar" : "Iniciar"}</button><button data-pt="${esc(k)}" data-pn="${esc(g.n)}">Travou</button><button data-pf="${esc(k)}" class="vd">Dar baixa no G-Click</button></div>`}</div>${pcTag(q[0], q[1])}</li>`; }).join("");
  const rot = (F.rot ? `<h3>Rotinas fixas</h3><ul class="pc-ul">${F.rot.map(([q, t, x, c]) => `<li><b class="pc-d">${q}</b><div class="pc-m"><strong>${esc(t)}</strong><span>${esc(x)}</span>${pcPop(c)}</div></li>`).join("")}</ul>` : "") + (!F.nota && eqT() !== "contabil" ? "" : `<p class="pc-nt">${esc(F.nota || "")}${eqT() === "contabil" && fora > 0 ? ` O G-Click ainda põe o seu nome em outras ${n0(fora)} tarefas, de empresas que não são suas.` : ""}</p>`);
  return pcSec("Hoje e esta semana", "a baixa é no G-Click", `${lin ? `<ul class="pc-ul">${lin}</ul>` : '<p class="pc-vz">Nada atrasado e nada vencendo em 7 dias.</p>'}<div class="pc-p">${gs.length > 6 ? `<button class="pc-l" id="pc-mais">${TA.mais ? "Mostrar menos" : `Mostrar mais ${gs.length - 6}`}</button>` : ""}<button class="pc-l" data-ir-aba="lista">Ver todas as tarefas</button>${iz ? '<button class="pc-l" data-ir-aba="quadro">Ver em quadro</button>' : ""}</div>${rot}`);
}
function pcBTempo(d) {
  const l = (d.tempo || []).slice(0, 8), mx = l[0]?.h || 1; if (!l.length) return pcSec("Meu tempo", "", '<p class="pc-vz">Sem horas registradas.</p>');
  return pcSec("Meu tempo", `${comp(d.mes_tempo)}, do G-Click${d.aprov?.a ? `, aproveitamento ${Math.round(d.aprov.a * 100)}%` : ""}`, `<div class="pc-br">${l.map((x) => `<span>${esc(pcNomeCli(x.nome))}</span><i><u style="width:${Math.max(2, (100 * x.h) / mx)}%"></u></i><b>${pcH(x.h)}</b>`).join("")}</div><p class="pc-nt">Tarefas abertas ao mesmo tempo contam em dobro no G-Click.${d.aprov?.a ? " O aproveitamento já desconta isso: são as horas registradas divididas pela jornada." : ""}</p>${(d.medias || []).length ? `<h3>Onde o tempo vai</h3><div class="pc-br sb">${[...d.medias].sort((a, b) => b.n * b.m - a.n * a.m).slice(0, 4).map((x) => { const n = taNome(x.tipo).toLowerCase(); return `<span>${esc(n[0].toUpperCase() + n.slice(1))}</span><b>${x.n} × ${pcMin(x.m)}</b>`; }).join("")}</div>` : ""}`);
}
function pcBPagar(f) {
  const h = hojeISO(), lim = addD(h, 30), p = f.titulos.filter((t) => t.natureza === "pagar" && +t.aberto > 0), v = p.filter((t) => t.venc < h), l = p.filter((t) => t.venc >= h && t.venc <= lim).sort((a, b) => a.venc.localeCompare(b.venc)), pg = f.pagos || {}, bt = (t) => (f.grava ? `<td class="n"><button class="pc-bt ${pg[t.id] ? "" : "vd"}" data-pp="${esc(t.id)}">${pg[t.id] ? "Desfazer" : "Paguei"}</button></td>` : ""), falta = laSoma(l.filter((t) => !pg[t.id]), "aberto");
  return pcSec("Contas a pagar", `${dm(h)} a ${dm(lim)}, falta pagar ${laR(falta)}`, `<p class="pc-nt">Vem do Conta Azul, duas vezes por dia. ${f.grava ? "“Paguei” só marca aqui: guarde o comprovante e dê a baixa lá." : "A baixa é dada lá."}</p>
    ${l.length ? `<div class="pc-tw"><table class="pc-tb"><thead><tr><th>Vence</th><th>Fornecedor</th><th>O quê</th><th class="n">Valor</th><th>Situação</th>${f.grava ? "<th></th>" : ""}</tr></thead><tbody>${l.map((t) => `<tr><td><b>${dm(t.venc)}</b></td><td><strong>${esc(pcNomeCli(t.nome || "sem nome"))}</strong></td><td>${esc(pcCorta(String(t.descricao || t.cat || "").toLowerCase().replace(/^./, (c) => c.toUpperCase()), 46))}</td><td class="n"><b>${laR(t.aberto)}</b></td><td>${pcTag(pg[t.id] ? "Paga, falta a baixa" : "A pagar", pg[t.id] ? "at" : "az")}</td>${bt(t)}</tr>`).join("")}</tbody></table></div>` : '<p class="pc-vz">Nada a pagar nos próximos 30 dias.</p>'}
    ${v.length ? `<div class="pc-av vm"><b>Antes de começar:</b> ${plural(v.length, "conta aparece vencida", "contas aparecem vencidas")} no Conta Azul, ${laR(laSoma(v, "aberto"))} desde ${dmy(v.reduce((a, t) => (t.venc < a ? t.venc : a), "9"))}. Confira com o extrato: o que já foi pago precisa de baixa.</div>` : ""}`, { cobre: 1, larga: 1, id: "pc-pag" });
}
function pcBVencidos(c) {
  return pcSec("Carteira de vencidos", `${laR(c.tot)}, ${plural(c.cl, "cliente", "clientes")}`, `${c.fx.map((x) => `<div class="pc-fx"><div><strong>${x.r}</strong><b>${laR(x.v)}</b></div><i><u class="${x.c}" style="width:${c.tot ? (100 * x.v) / c.tot : 0}%"></u></i><span>${plural(x.n, "parcela", "parcelas")}, ${plural(x.cl, "cliente", "clientes")}</span></div>`).join("")}<div class="pc-p"><button class="pc-l" id="pc-qc">Ver cliente por cliente no quadro</button></div>`, { id: "pc-cart" });
}
function pcBDecisao(d) {
  if (!temMod("recados")) return ""; const f = eqF(d.quem);
  if (!eqMeu()) { const n = eqN(d.quem), l = rcMeus().filter((x) => x.de === n); return pcSec(`Pedidos de ${esc(n)} para você`, "", rcUl(l, "Nenhum pedido."), { cobre: 1 }); }
  return pcSec("Preciso de decisão", "resposta em até 2 dias úteis", `<label class="pc-c">Sobre o quê<textarea class="inp" id="pd-t" rows="3" maxlength="4000" placeholder="${esc(f.ex || "")}"></textarea></label><div class="pc-fr"><label class="pc-c">Para<select class="inp" id="pd-p">${(f.para || []).map((x) => `<option value="${x.k}">${esc(x.t)}</option>`).join("")}</select></label><button class="btn p" id="pd-ok">Enviar pedido</button></div><h3>Meus pedidos</h3>${rcUl(rcEnv().slice(0, 3), "Nenhum pedido enviado ainda.")}<p class="pc-nt">O pedido chega em Recados, no painel de quem você escolheu. Só vocês dois veem.</p>`, { cobre: 1 });
}
function pcBCertDig(d) {
  const h = hojeISO(), l = d.tarefas.filter((t) => t.ab && /certificado digital/i.test(t.nome)).sort((a, b) => (a.venc || "9").localeCompare(b.venc || "9")), f = eqF(d.quem).tarefas || [];
  return pcSec("Certificados digitais", "", `${f.length ? `<h3>Para fazer</h3>${f.map(([a, b]) => `<div class="pc-cx at"><strong>${esc(a)}</strong><span>${esc(b)}</span></div>`).join("")}` : ""}<h3>Renovações abertas no G-Click</h3>${l.length ? l.map((t) => `<div class="pc-cx ln"><b>${t.venc ? dm(t.venc) : "—"}</b><strong>${esc(pcNomeCli(t.cli || "Utarget"))}</strong>${pcTag(...(taSit(t, h) === "atr" ? ["Atrasada", "vm"] : ["No prazo", "az"]))}</div>`).join("") : '<p class="pc-vz">Nenhuma renovação aberta.</p>'}<p class="pc-nt">A senha do certificado fica só no cofre.</p>`);
}
function pcBPops(d) {
  const f = eqF(d.quem), dp = f.pops?.[0] === "DP", ps = dp ? TA.pops.filter((p) => p.dep === "DP") : f.pops ? f.pops.map((c) => TA.pops.find((p) => p.cod === c)).filter(Boolean) : TA.pops.filter((p) => /^POP-CON|^POP-LEG-0[678]$/.test(p.cod)), red = ps.filter((p) => p.estado === "redigir").length, est = { publicado: "aprovado", revisao: "em revisão", redigir: "a escrever" }, a = (l) => l.map((p) => `<button class="pc-po" data-pop="${esc(p.cod)}"><b>${esc(p.cod)}</b><span>${esc(p.titulo)}</span><em>${est[p.estado] || "em análise"}</em></button>`).join("");
  if (!ps.length) return ""; return pcSec("Meus POPs", f.popsub || "", `${red ? `<div class="pc-av">${red === ps.length ? `Os ${red} ainda não foram escritos.` : plural(red, "ainda não foi escrito", "ainda não foram escritos") + "."} Abra um deles e conte como você faz hoje, passo a passo. É assim que o POP nasce.</div>` : ""}${f.pops ? a(ps) : `<h3>Contábil</h3>${a(ps.filter((p) => p.dep === "CON"))}<h3>Certificações</h3>${a(ps.filter((p) => p.dep === "LEG"))}`}`);
}

// ---------- DP e marketing ----------
function pcBPrazos(d) {
  const h = hojeISO(), lim = addD(h, 45), g = {}; d.tarefas.filter((t) => t.ab && t.venc >= h && t.venc <= lim).forEach((t) => { const k = t.venc + "|" + t.nome; (g[k] ||= { v: t.venc, n: t.nome, q: 0, sem: 0 }).q++; if (t.sem) g[k].sem++; }); const l = Object.values(g).sort((a, b) => a.v.localeCompare(b.v));
  return pcSec("Próximos prazos do DP", "45 dias, a área toda", `${l.length ? `<ul class="pc-ul">${l.slice(0, 10).map((x) => `<li><b class="pc-d">${dm(x.v)}</b><div class="pc-m"><strong>${esc(x.n)}</strong><span>${plural(x.q, "tarefa", "tarefas")}${x.sem ? `, ${x.sem === x.q ? "sem responsável identificado" : x.sem + " sem responsável identificado"}` : ""}</span></div>${pcTag(x.v === h ? "hoje" : plural(diff(x.v, h), "dia", "dias"), diff(x.v, h) <= 7 ? "at" : "az")}</li>`).join("")}</ul>` : '<p class="pc-vz">Nenhum prazo nos próximos 45 dias.</p>'}`);
}
function pcBPedidos(d) {
  const t = d.travas || [], g = {}; t.forEach((x) => (g[x.sigla] = (g[x.sigla] || 0) + 1));
  return pcSec("O fechamento espera o DP", plural(t.length, "pedido", "pedidos"), `${t.length ? `<p class="pc-nt">${Object.entries(g).sort((a, b) => b[1] - a[1]).map(([s, n]) => `${esc(s)}: ${n}`).join(", ")}. São documentos ou respostas que a contabilidade precisa para fechar.</p>${t.slice(0, 4).map(pcTrv).join("")}<div class="pc-p"><button class="pc-l" data-tvs="equipe">Ver todos por entidade</button></div>` : '<p class="pc-vz">Nenhum pedido aberto.</p>'}`, { cobre: 1 });
}
function pcBPosts(d) {
  const h = hojeISO(), l = d.tarefas.filter((t) => t.ab && /post|blog|reel|story/i.test(t.nome) && t.venc).sort((a, b) => a.venc.localeCompare(b.venc)).slice(0, 8);
  return pcSec("Próximas publicações", "do G-Click", `${l.length ? `<ul class="pc-ul">${l.map((t) => { const s = taSit(t, h); return `<li><b class="pc-d">${dm(t.venc)}</b><div class="pc-m"><strong>${esc(t.nome)}</strong></div>${pcTag(...(s === "atr" ? ["Atrasada", "vm"] : s === "v7" ? ["Esta semana", "at"] : ["No prazo", "az"]))}</li>`; }).join("")}</ul>` : '<p class="pc-vz">Nenhuma publicação programada.</p>'}`);
}

// ---------- Contábil e certificações ----------
// Agenda da semana: vem da ficha ({ foco: [[dia, das, até]], dias, nota }). Nos horários de foco, as certificações travadas sobem para o topo.
const pcAgora = () => ({ d: dt(hojeISO()).getUTCDay(), h: +new Date().toLocaleString("en-US", { timeZone: "America/Sao_Paulo", hour: "2-digit", hour12: false }) % 24 });
const pcFoco = (d) => { const a = pcAgora(); return (eqF(d.quem)?.semana?.foco || []).some(([w, i, f]) => a.d === w && a.h >= i && a.h < f); };
function pcTravadas(d) {
  const h = hojeISO(), l = d.tarefas.filter((t) => t.ab && !t.sem && t.venc && t.venc < h && !/certificado digital/i.test(t.nome) && /certif|legaliz/i.test(t.dep || "")).map((t) => ({ k: t.nome + ", " + (t.cli || "Utarget"), n: t.nome, c: t.cli || "Utarget", i: /certif/i.test(t.dep) ? "c" : "l", x: `No G-Click, venceu em ${dmy(t.venc)}`, o: t.venc }));
  (d.crt || []).forEach((c) => { const j = l.find((y) => y.i === "c" && y.c === c.sigla && y.n.toUpperCase().includes(c.tipo.toUpperCase())); if (j) j.x += `. Cadastro: ${c.obs || c.s}`; else l.push({ k: c.tipo + ", " + c.sigla, n: c.tipo === "CRED-SME" ? "Credenciamento SME" : c.tipo, c: c.sigla, i: "c", x: `${c.s[0].toUpperCase() + c.s.slice(1)}. ${c.obs || ""}`, o: c.validade || "9" }); });
  return l.sort((a, b) => a.o.localeCompare(b.o));
}
function pcBSemana(d) {
  const s = eqF(d.quem).semana, a = pcAgora(); if (!s) return ""; const n = pcTravadas(d).length, foco = new Set(s.foco.map((x) => x[0]));
  return `<div class="pc-sem"><h2>Minha semana</h2><ol>${s.dias.map(([q, t, x], i) => `<li class="${foco.has(i + 1) ? "f" : ""}"${a.d === i + 1 ? ' aria-current="date"' : ""}><b>${esc(q)}${a.d === i + 1 ? ", hoje" : ""}</b><strong>${esc(t)}</strong>${x ? `<span>${esc(x)}</span>` : ""}</li>`).join("")}</ol><p class="pc-nt">${pcFoco(d) ? (n ? "Agora é hora das certificações travadas. " : "Nada travado: siga com a contabilidade dos clientes. ") : ""}${esc(s.nota || "")}</p></div>`;
}
function pcBCertTrav(d) {
  const l = pcTravadas(d), E = TA.est, meu = eqMeu(), um = (x) => { const e = E[x.k]; return `<li><div class="pc-m"><strong>${esc(x.n)}</strong><span>${esc(pcNomeCli(x.c))}</span><span>${esc(x.x)}</span>${e?.txt ? `<span class="pc-tv">Falta: ${esc(e.txt)}</span>` : ""}${meu ? `<div class="pc-b"><button data-pt="${esc(x.k)}" data-pn="${esc(x.k)}">${e?.txt ? "Atualizar" : "Dizer o que falta"}</button></div>` : ""}</div>${pcTag(e?.txt ? "Falta registrada" : "Sem motivo", e?.txt ? "at" : "vm")}</li>`; }, b = (i) => l.filter((x) => x.i === i), ul = (a, v) => (a.length ? `<ul class="pc-ul">${a.map(um).join("")}</ul>` : `<p class="pc-vz">${v}</p>`);
  return pcSec("Certificações travadas", l.length ? plural(l.length, "processo", "processos") : "nada travado", l.length ? `<p class="pc-nt">Em cada uma, escreva o que falta e com quem está. Se depende do cliente, avise e passe para a próxima.</p><div class="pc-2"><div><h3>Certificações (${b("c").length})</h3>${ul(b("c"), "Nenhuma travada.")}</div><div><h3>Legalização atrasada (${b("l").length})</h3>${ul(b("l"), "Nenhuma atrasada.")}</div></div>` : '<p class="pc-vz">Nada travado. Siga com a contabilidade dos clientes.</p>', { cobre: 1, larga: 1, id: "pc-ct" });
}
function pcBCarteira(d) {
  return `<div class="pc-k"><h2>Minha carteira</h2><div>${(d.carteira || []).map((e) => { const x = eqF(d.quem).carteira?.[e.sigla] || ["", ""], pct = Math.round(+e.pct || 0); return `<article class="${x[0] === "A quatro mãos" ? "cobre" : ""}"><header><strong>${esc(e.sigla)}</strong><em>${esc(x[0])}</em></header><span>${esc(pcNomeCli(e.nome))}</span><b>Documentos de ${esc(e.comp || "—")}: ${pct}%</b><i><u style="width:${pct}%"></u></i><span>${plural(e.pc, "item espera", "itens esperam")} o cliente, ${plural(e.pe, "pedido", "pedidos")} à equipe</span><span>${esc(x[1])}</span><div class="pc-p"><button class="pc-l" data-cs="${esc(e.sigla)}">Ver o que falta</button></div></article>`; }).join("")}</div></div>`;
}
const pcTrv = (x) => `<button class="pc-cx ${x.classe === "cliente" ? "" : "at"}" data-tv="${x.id}"><strong>${esc(pcCorta(fePartes(x.t).o, 96))}</strong><span>${esc(x.sigla)}, desde ${dm(x.em)}</span></button>`;
function pcBTravas(d) {
  const t = d.travas || [], c = t.filter((x) => x.classe === "cliente"), m = t.filter((x) => x.classe !== "cliente"), um = (l) => { const s = {}, r = []; l.forEach((x) => (s[x.sigla] ||= []).push(x)); while (r.length < 4 && Object.values(s).some((a) => a.length)) Object.values(s).forEach((a) => a.length && r.length < 4 && r.push(a.shift())); return r; };
  return pcSec("Travado com quem", "", `<div class="pc-2"><div><h3>Com o cliente (${c.length})</h3>${um(c).map(pcTrv).join("") || '<p class="pc-vz">Nada.</p>'}<button class="pc-l" data-tvs="cliente">Ver todos por entidade</button></div><div><h3>Comigo (${m.length})</h3>${um(m).map(pcTrv).join("") || '<p class="pc-vz">Nada.</p>'}<button class="pc-l" data-tvs="equipe">Ver todos por entidade</button></div></div>`);
}
function pcTravas(cl, sig) {
  const l = (TA.d.travas || []).filter((x) => (!cl || (cl === "cliente") === (x.classe === "cliente")) && (!sig || x.sigla === sig)), g = {}; l.forEach((x) => (g[x.sigla + "|" + x.classe] ||= []).push(x));
  const v = lcFrm("Travado com quem", sig ? sig + ": o que falta" : cl === "cliente" ? "Esperando o cliente" : "Esperando você", Object.entries(g).sort().map(([k, a]) => { const [s, c] = k.split("|"); return `<details class="cd-b" ${sig ? "open" : ""}><summary>${sig ? (c === "cliente" ? "Com o cliente" : "Comigo") : esc(s)} (${a.length})</summary><div class="cd-c">${a.map((x) => { const p = fePartes(x.t); return `<div class="pc-it"><strong>${esc(p.o)}</strong>${p.onde ? `<span>Onde: ${esc(p.onde)}</span>` : ""}<span>desde ${dmy(x.em)}${x.v ? ", " + laR(x.v) : ""}</span></div>`; }).join("")}${c === "cliente" ? `<button class="btn-m" data-cp="${esc(s)}">Copiar mensagem de cobrança</button><p class="fe-sub">A responsável técnica revisa antes de enviar.</p>` : ""}</div></details>`; }).join("") || "<p>Nada pendente.</p>", '<button class="btn p" id="pc-fe">Responder no Fechamento contábil</button>');
  v.querySelectorAll("[data-cp]").forEach((b) => (b.onclick = async () => { const a = l.filter((x) => x.sigla === b.dataset.cp && x.classe === "cliente"); try { await navigator.clipboard.writeText(feCobranca({ razao_social: a[0].razao_social, itens: a })); toast("Mensagem copiada"); } catch { toast("O navegador não deixou copiar"); } }));
  v.querySelector("#pc-fe").onclick = () => { fecharGaveta(true); irPara("fechamento"); };
}
function pcBCerts(d) {
  const h = hojeISO(), v = (d.venc || []), prox = v.filter((x) => x.dias >= 0 && x.dias <= 180), venc = v.filter((x) => x.dias < 0), lim = (x) => (x.item === "mandato" || /cmdca/i.test(x.tipo) ? 120 : 90);
  return pcSec("Minhas certificações", esc(eqF(d.quem).certnota || ""), `<div class="pc-2"><div><h3>Processos em que você trabalhou</h3><div class="pc-tw"><table class="pc-tb az"><thead><tr><th>Entidade</th><th>Processo</th><th class="n">Horas</th><th>Último registro</th></tr></thead><tbody>${(d.certs || []).map((c) => { const p = c.u < d.mes_tempo; return `<tr><td><strong>${esc(pcNomeCli(c.ent))}</strong></td><td>${esc(c.proc)}</td><td class="n">${n1(c.h)}</td><td class="${p ? "pc-pa" : ""}">${dmy(c.u)}${p ? ", sem registro depois" : ""}</td></tr>`; }).join("")}</tbody></table></div><p class="pc-nt">Horas do G-Click nos últimos 4 meses, carregadas até ${dmy(d.mes_tempo).slice(3)}.</p></div>
    <div><h3>Vencimentos nos próximos 6 meses</h3>${prox.map((x) => `<div class="pc-cx ln ${x.dias <= 35 ? "vm" : x.dias <= lim(x) ? "at" : ""}"><b>${x.dias} dias</b><div><strong>${x.item === "mandato" ? "Mandato da diretoria" : esc(x.tipo)}, ${esc(x.sigla)}</strong><span>vence em ${dmy(x.validade)}${/a_confirmar/.test(x.tipo) ? ", data a confirmar" : ""}</span></div></div>`).join("") || '<p class="pc-vz">Nada vencendo.</p>'}${venc.length ? `<div class="pc-av vm"><b>Já vencidos no cadastro:</b> ${venc.map((x) => `${x.item === "mandato" ? "mandato" : esc(x.tipo)} ${esc(x.sigla)}`).join(", ")}. Confirme se já houve renovação.</div>` : ""}<div class="pc-av">Quando avisar: certidões com 30 dias, COMAS e licenças com 90, mandato e CMDCA com 120. Ata e assinatura são do dirigente.</div></div></div>`);
}

// ---------- Ações ----------
function pcLiga() {
  const on = (s, f) => $$(s).forEach((b) => (b.onclick = () => f(b))), re = () => TA.aba === "dia" && $("#ta-c") && pcDia(), marca = async (b, s) => { b.disabled = true; if (await taMarca(b.dataset.pr || b.dataset.pf || b.dataset.pd, s)) re(); else b.disabled = false; };
  on("[data-pop]", (b) => pcAbrePop(b.dataset.pop)); on("[data-ir-aba]", (b) => { if (b.dataset.irAba === "quadro") TA.q = "tar"; pcAba(b.dataset.irAba); }); if ($("#pc-mais")) $("#pc-mais").onclick = () => { TA.mais = !TA.mais; re(); };
  on("[data-pp]", async (b) => { const id = b.dataset.pp, pago = b.textContent.trim() === "Paguei"; b.disabled = true; const { error } = await sb.rpc("app_fin_paguei", { p_parcela: id, p_pago: pago }); if (error) { b.disabled = false; return toast("Não gravou: " + error.message); } const y = scrollY; try { const f = await rpcMod("app_tar_fin", {}, true); if (TA.aba === "dia" && $("#pc-pag")) { $("#pc-pag").outerHTML = pcBPagar(f); pcLiga(); scrollTo(0, y); } } catch { /* a próxima leitura atualiza */ } toast(pago ? "Marcada como paga. Falta dar a baixa no Conta Azul." : "Marcação desfeita."); });
  if ($("#pc-qc")) $("#pc-qc").onclick = () => { TA.q = "cob"; pcAba("quadro"); };
  on("[data-pg]", (b) => taAbre(pcGrupos(pcDele(TA.d)).find((g) => g.n === b.dataset.pg)));
  on("[data-pr]", (b) => marca(b, TA.est[b.dataset.pr]?.s === "run" ? "" : "run"));
  on("[data-pt]", (b) => taTrava(b.dataset.pt, b.dataset.pn, re));
  on("[data-pf]", (b) => { window.open(GCLICK, "_blank", "noopener"); marca(b, "ok"); toast("Dê a baixa no G-Click. Aqui ela fica aguardando."); });
  on("[data-pd]", (b) => marca(b, ""));
  on("[data-tv]", (b) => { const x = TA.d.travas.find((y) => String(y.id) === b.dataset.tv), p = fePartes(x.t); lcFrm(esc(x.sigla), x.classe === "cliente" ? "Esperando o cliente" : "Esperando a equipe", `<div class="pc-it"><strong>${esc(p.o)}</strong>${p.onde ? `<span>Onde: ${esc(p.onde)}</span>` : ""}${(p.hist || []).map((z) => `<span>${esc(z)}</span>`).join("")}<span>desde ${dmy(x.em)}</span></div>`, ""); }); on("[data-tvs]", (b) => pcTravas(b.dataset.tvs)); on("[data-cs]", (b) => pcTravas("", b.dataset.cs));
  if ($("#pd-ok")) $("#pd-ok").onclick = async (ev) => { const b = ev.currentTarget, t = $("#pd-t").value.trim(); if (!t) return toast("Escreva o que precisa ser decidido"); b.disabled = true; const p = $("#pd-p").value; if (await rcEnvia(p, t)) { toast(`Pedido enviado para ${eqN(p)}.`); re(); } else b.disabled = false; };
}

// ---------- Alertas parados do G-Click (gestão e diretoria) ----------
// RPCs: app_alertas_parados, app_alerta_tratar. Registra quem cuida; não altera o G-Click.
let AL = null;
const alVe = () => ["admin", "lider"].includes(st.eu?.papel), alSem = (x) => !x.s || (x.s === "resp" && x.prazo < hojeISO()), alPede = () => (AL?.l || []).filter((x) => alSem(x) || (x.s === "cancelar" && AL.decide)).length;
function pcBAlertas() {
  if (!AL) return ""; if (AL.erro) return pcSec("Alertas parados do G-Click", "", `<p class="pc-vz">Não abriu: ${esc(AL.erro)}</p>`, { cobre: 1 });
  const h = hojeISO(), sem = AL.l.filter(alSem), can = AL.l.filter((x) => x.s === "cancelar"), com = AL.l.filter((x) => x.s === "resp" && x.prazo >= h).sort((a, b) => a.prazo.localeCompare(b.prazo));
  const li = (x, bt, tag) => `<li><div class="pc-m"><strong>${esc(x.titulo)}</strong><span>${esc(x.detalhe || "")}</span><span>Tarefa ${esc(x.tarefa)} no G-Click, há ${plural(x.dias, "dia", "dias")}</span>${x.s === "resp" ? `<span class="pc-tv">Com ${esc(x.nome)}, até ${dm(x.prazo)}</span>` : ""}${x.motivo ? `<span class="pc-tv">${esc(x.motivo)}</span>` : ""}<div class="pc-b">${bt}</div></div>${tag}</li>`;
  const b = (a, x, t, c = "") => `<button data-al="${a}" data-ak="${esc(x.chave)}" class="${c}">${t}</button>`, ul = (l, f) => `<ul class="pc-ul">${l.map(f).join("")}</ul>`;
  return pcSec("Alertas parados do G-Click", "todo alerta precisa de alguém cuidando", `${sem.length ? `<h3>Sem ninguém cuidando (${sem.length})</h3>${ul(sem, (x) => li(x, b("resp", x, "Definir quem cuida", "on") + b("cancelar", x, "Pedir cancelamento"), pcTag(x.s ? "Prazo vencido" : "Sem dono", "vm")))}` : '<p class="pc-vz">Todo alerta tem alguém cuidando.</p>'}
    ${can.length ? `<h3>Cancelar? Espera a diretoria (${can.length})</h3>${ul(can, (x) => li(x, (AL.decide ? b("encerrado", x, "Confirmar cancelamento", "vd") : "") + b("resp", x, "Manter e definir quem cuida"), pcTag("Cancelar?", "at")))}` : ""}
    ${com.length ? `<details class="cd-b"><summary>Com alguém cuidando (${com.length})</summary><div class="cd-c">${ul(com, (x) => li(x, b("resp", x, "Mudar"), pcTag("No prazo", "ok")))}</div></details>` : ""}<p class="pc-nt">O alerta some quando o cadastro é corrigido ou a tarefa anda no G-Click. Cancelar aqui não cancela a tarefa lá.</p>`, { cobre: 1, id: "pc-al" });
}
function alLiga() {
  $$("[data-al]").forEach((b) => (b.onclick = () => {
    const x = AL.l.find((y) => y.chave === b.dataset.ak), a = b.dataset.al, h = hojeISO();
    const g = lcFrm("Alerta parado", x.titulo, `<p>${esc(x.detalhe || "")}</p>${a === "resp" ? `<div class="pc-fr">${lcSel("al-q", "Quem cuida", [["", "Escolha"], ...AL.pessoas.map((p) => [p.k, p.n])], x.quem || "")}${lcCampo("al-p", "Prazo", "date", x.prazo && x.prazo >= h ? x.prazo : addD(h, 7), `min="${h}"`)}</div>` : ""}${a === "encerrado" ? `<p><b>Motivo:</b> ${esc(x.motivo)}</p><p>O alerta sai do Cockpit. A tarefa ${esc(x.tarefa)} ainda precisa ser cancelada no G-Click.</p>` : `<label class="pc-c" style="margin-top:14px">${a === "resp" ? "Observação (opcional)" : "Motivo"}<textarea class="inp" id="al-m" rows="3" maxlength="1000">${esc(a === "cancelar" ? x.motivo || "" : "")}</textarea></label>`}`, `<button class="btn p" id="al-ok">${{ resp: "Salvar", cancelar: "Pedir cancelamento", encerrado: "Confirmar cancelamento" }[a]}</button>`);
    g.querySelector("#al-ok").onclick = async (ev) => {
      const o = ev.currentTarget, m = a === "encerrado" ? "" : lcV(g, "al-m"), q = a === "resp" ? lcV(g, "al-q") : "", p = a === "resp" ? lcV(g, "al-p") : "";
      if (a === "resp" && !q) return toast("Escolha quem cuida"); if (a === "resp" && !p) return toast("Escolha o prazo"); if (a === "cancelar" && !m) return toast("Escreva o motivo"); o.disabled = true;
      const { data, error } = await sb.rpc("app_alerta_tratar", { p_chave: x.chave, p_situacao: a, p_quem: q || null, p_prazo: p || null, p_motivo: m || null }); if (error) { o.disabled = false; return toast("Não gravou: " + error.message); }
      const n = AL.pessoas.find((y) => y.k === q)?.n; limpaCacheMod(); fecharGaveta(true); toast(a !== "resp" ? (a === "cancelar" ? "Pedido enviado à diretoria." : "Alerta encerrado. Falta cancelar no G-Click.") : data?.recado === false ? `${n} ainda não vê Recados. Avise por fora.` : data?.recado ? `Salvo. ${n} recebeu um recado.` : "Salvo."); telaTarefas();
    };
  }));
}

// ---------- Equipe ----------
async function pcEquipe() {
  const ks = eqCom(), kf = ks.find((k) => eqF(k).tipo === "fin"); let ds, f = { titulos: [] };
  try { [ds, f, AL] = await Promise.all([Promise.all(ks.map((k) => rpcMod("app_tar_painel", { p_quem: k }))), kf ? rpcMod("app_tar_fin") : f, alVe() ? rpcMod("app_alertas_parados").catch((e) => ({ erro: e.message })) : null]); } catch (e) { return erroView(e); }
  if (st.view !== "minhas" || TA.g !== "equipe") return; ds.forEach(pcPrepara); TA.d = null;
  const h = hojeISO(), D = Object.fromEntries(ds.map((d) => [d.quem, d])), nm = (k) => esc(eqN(k)), de = (t) => ks.filter((k) => eqF(k).tipo === t), A = Object.fromEntries(ks.map((k) => [k, pcDele(D[k]).filter((t) => taSit(t, h) === "atr").sort((a, b) => a.venc.localeCompare(b.venc))]));
  const c = pcCarteira(f), pv = f.titulos.filter((t) => t.natureza === "pagar" && t.venc < h), it = [];
  if (kf) it.push(["Cobrança parada", "vm", c.m60, `${plural(c.m60, "cliente passa", "clientes passam")} de 60 dias de atraso, ${laR(c.tot)} vencidos ao todo.`, nm(kf), kf]);
  ks.forEach((k) => { const l = A[k], tv = Object.entries(D[k].est || {}).filter(([, x]) => x.s === "trava"); if (l.length) it.push(["Tarefa atrasada", "vm", l.length, `${plural(l.length, "tarefa atrasada", "tarefas atrasadas")}. A mais antiga: ${esc(l[0].nome)}, de ${dm(l[0].venc)}.`, nm(k), k]); if (tv.length) it.push(["Travou", "at", tv.length, `${plural(tv.length, "tarefa travada", "tarefas travadas")}: ${esc(tv.slice(0, 2).map(([n, x]) => `${n.split("|")[0]} (falta ${x.txt})`).join("; "))}.`, nm(k), k]); });
  const dp = de("dp"); if (dp.length) { const n = Math.max(...dp.map((k) => (D[k].travas || []).length)), r = TA.pops.filter((p) => p.dep === "DP" && p.estado === "redigir").length; it.push(["Fechamento espera o DP", "at", n, `${plural(n, "pedido aberto", "pedidos abertos")} da contabilidade para o DP.`, dp.map(nm).join(" e "), dp[0]], ["POP a escrever", "at", r, `${plural(r, "POP do DP ainda não foi escrito", "POPs do DP ainda não foram escritos")}.`, dp.map(nm).join(" e "), dp[0]]); }
  de("contabil").forEach((k) => { const n = pcTravadas(D[k]).length, fo = D[k].tarefas.filter((t) => t.ab && !t.sem).length - pcDele(D[k]).length; it.push(["Certificação travada", "at", n, `${plural(n, "processo de certificação ou legalização parado", "processos de certificação ou legalização parados")}.`, nm(k), k], ["Responsável no G-Click", "az", fo, `${nm(k)} consta em ${n0(fo)} tarefas de empresas que não são da carteira. Corrigir no G-Click limpa o painel.`, "Gestão", ""]); });
  if (pv.length) it.push(["Contas sem baixa", "at", pv.length, `${plural(pv.length, "conta vencida", "contas vencidas")} no Conta Azul, ${laR(laSoma(pv, "aberto"))}. Conferir com o extrato o que já foi pago.`, nm(kf), kf]);
  const l = it.filter((x) => x[2]).sort((a, b) => ["vm", "at", "az"].indexOf(a[1]) - ["vm", "at", "az"].indexOf(b[1]));
  const na = AL && !AL.erro ? alPede() : 0;
  const cd = (k) => `<article class="pc-pe"><strong>${nm(k)}</strong><span>${esc(eqF(k).cargo || "")}</span><b class="${A[k].length ? "vm" : "ok"}">${A[k].length ? plural(A[k].length, "tarefa atrasada", "tarefas atrasadas") : "Nada atrasado"}</b><span>${D[k].aprov?.a ? `Aproveitamento de ${Math.round(D[k].aprov.a * 100)}% em ${comp(D[k].mes_tempo)}` : ""}</span><button class="btn s" data-pq="${k}">Abrir painel</button></article>`;
  $("#view").innerHTML = `${pcTopo()}<div class="pc"><div class="pc-h"><span>${extenso(h)}</span><h1>${l.length + na ? plural(l.length + na, "ponto pede", "pontos pedem") + " ação na equipe" : "Equipe em dia: nada pede ação hoje"}</h1></div>${pcBAlertas()}${rcAviso()}<div class="pc-ps">${ks.map(cd).join("")}</div>${pcSec("Pedem ação", "só o que saiu do combinado", `<ul class="pc-ac">${l.map((x) => `<li>${pcTag(x[0], x[1])}<div class="pc-m"><strong>${x[3]}</strong><span>${x[4]}</span></div>${x[5] ? `<button class="pc-bt" data-pq="${x[5]}">Abrir</button>` : ""}</li>`).join("")}</ul>`)}${crEquipe()}</div>`; pcTopoLiga(); alLiga(); $$("[data-pc]").forEach((b) => (b.onclick = () => { TA.g = b.dataset.pc; TA.f = ""; TA.aba = "carreira"; telaTarefas(); })); rcLigaAviso(telaTarefas);
}

// ---------- Lista ----------
function taLista() {
  const h = hojeISO(), d = TA.d, ab = d.tarefas.filter((t) => t.ab), meu = ab.filter((t) => !t.sem), sem = ab.filter((t) => t.sem);
  const F = { atr: (t) => taSit(t, h) === "atr", v7: (t) => taSit(t, h) === "v7", dep: (t) => taSit(t, h) === "dep", so: (t) => t.nr === 1, cinco: (t) => t.cinco }, c = (k) => meu.filter(F[k]).length;
  if (!TA.f) TA.f = c("atr") ? "atr" : c("v7") ? "v7" : "todas"; if (TA.f !== "todas" && !c(TA.f)) TA.f = "todas";
  const vis = meu.filter((t) => TA.f === "todas" || F[TA.f](t)).filter((t) => casa(t, ["nome", "cli", "dep"]));
  const gr = {}; vis.forEach((t) => (gr[t.nome] ||= []).push(t)); const gs = Object.entries(gr).map(([n, l]) => ({ n, l: l.sort((a, b) => (a.venc || "9").localeCompare(b.venc || "9")) })).sort((a, b) => (a.l[0].venc || "9").localeCompare(b.l[0].venc || "9"));
  const chip = (k, r, n) => (n || k === "todas" ? `<button class="chip" data-tf="${k}" aria-pressed="${TA.f === k}">${r} <b>${n}</b></button>` : "");
  const lin = (g, i, a) => { const p = g.l[0], s = TA_S[taSit(p, h)], div = g.l.filter((t) => t.nr > 1).length; return `<tr data-${a}="${i}" tabindex="0"><td class="forte fe-wrap">${esc(g.n)}<div class="fe-sub">${g.l.length === 1 ? esc(p.cli || "Utarget") : plural(g.l.length, "tarefa", "tarefas") + " em " + plural(new Set(g.l.map((t) => t.cli)).size, "cliente", "clientes")}${div ? " · dividida com a equipe" : ""}</div><div class="fe-sub sm-so">${p.venc ? dmy(p.venc) : "sem data"}</div></td><td class="hm">${esc(DEP_CURTO(p.dep))}</td><td class="hm">${p.venc ? dmy(p.venc) : "sem data"}</td><td class="n">${n0(g.l.length)}</td><td><span class="pill ${s[1]}">${s[0]}</span></td></tr>`; };
  const cab = [["Tarefa"], ["Área", "hm"], ["Vencimento mais antigo", "hm"], ["Qtd.", "n"], ["Situação"]];
  const gsem = {}; sem.filter((t) => casa(t, ["nome", "cli", "dep"])).forEach((t) => (gsem[t.nome] ||= []).push(t)); const ss = Object.entries(gsem).map(([n, l]) => ({ n, l: l.sort((a, b) => (a.venc || "9").localeCompare(b.venc || "9")) })).sort((a, b) => (a.l[0].venc || "9").localeCompare(b.l[0].venc || "9"));
  $("#ta-c").innerHTML = `<div class="kpis">${kpiM("Atrasadas", n0(c("atr")), "abertas depois do prazo", c("atr") ? "atr" : "ok")}${kpiM("Vencem em 7 dias", n0(c("v7")), "até " + dm(addD(h, 7)), c("v7") ? "risco" : "ok")}${kpiM("Depois", n0(c("dep")), "ainda no prazo")}${kpiM("Pedidos do fechamento", n0(d.pedidos), "correções e respostas", d.pedidos ? "risco" : "ok", "fechamento")}</div>
    <section class="card"><div class="sec-h"><div><h2>${plural(vis.length, "tarefa", "tarefas")}</h2><p>Juntas por nome, da mais antiga para a mais nova. Abra para ver os clientes.</p></div></div>
      <div class="fe-ch">${chip("atr", "Atrasadas", c("atr"))}${chip("v7", "Próximos 7 dias", c("v7"))}${chip("cinco", "Da carteira", c("cinco"))}${chip("so", "Só desta pessoa", c("so"))}${chip("todas", "Todas", meu.length)}</div>
      ${tabela(cab, gs.map((g, i) => lin(g, i, "tg")), "Nada aqui.")}</section>
    ${ss.length ? `<section class="card" style="margin-top:16px"><div class="sec-h"><div><h2>Sem responsável identificado</h2><p>${plural(sem.length, "tarefa", "tarefas")} da área, em que a nossa cópia do G-Click ainda não trouxe o nome de quem faz.</p></div></div>${tabela(cab, ss.map((g, i) => lin(g, i, "ts")), "Nada aqui.")}</section>` : ""}`;
  $$("[data-tf]").forEach((b) => (b.onclick = () => { TA.f = b.dataset.tf; taLista(); })); ligaIr();
  const liga = (a, l) => $$(`[data-${a}]`).forEach((r) => { const ir = () => taAbre(l[+r.dataset[a]]); r.onclick = ir; r.onkeydown = (e) => { if (e.key === "Enter") ir(); }; }); liga("tg", gs); liga("ts", ss);
}
function taAbre(g) {
  const h = hojeISO(), LIM = 60;
  lcFrm(DEP_CURTO(g.l[0].dep), g.n, `${tabela([["Cliente"], ["Vence", "n"], ["Situação"]], g.l.slice(0, LIM).map((t) => { const s = TA_S[taSit(t, h)]; return `<tr style="cursor:default"><td class="forte fe-wrap">${esc(t.cli || "Utarget")}<div class="fe-sub">${t.comp ? "competência " + comp(t.comp) : ""}${t.com ? `${t.comp ? " · " : ""}com ${esc(t.com)}` : ""}</div></td><td class="n">${t.venc ? dmy(t.venc) : "—"}</td><td><span class="pill ${s[1]}">${s[0]}</span>${t.multa ? ' <span class="pill multa">multa</span>' : ""}</td></tr>`; }), "")}${g.l.length > LIM ? `<p class="fe-sub">Mais ${g.l.length - LIM} não mostradas.</p>` : ""}<p class="fe-sub" style="margin-top:14px">A baixa é feita no G-Click e aparece aqui na leitura seguinte.</p>`, '<a class="btn p" href="' + GCLICK + '" target="_blank" rel="noopener">Abrir o G-Click</a>');
}

// ---------- Quadro ----------
function kbPinta(cols, cards, { cab, move, abre }) {
  $("#ta-k").innerHTML = `${cab || ""}<div class="kb" tabindex="0" aria-label="Quadro, role para o lado">${cols.map(([k, n, sub]) => { const l = cards.filter((c) => c.col === k); return `<section class="kb-c${!l.length && !move ? " vz" : ""}" data-kc="${k}"><header><b>${n}</b><span>${l.length}</span><small>${sub}</small></header><div class="kb-l">${l.map((c) => `<article class="kb-k${c.al ? " al" : ""}" data-kk="${esc(c.id)}" ${move && !c.fixo ? 'draggable="true"' : ""}><button class="kb-t" data-ka="${esc(c.id)}">${esc(c.t)}</button><div class="fe-sub">${c.s}</div>${c.p ? `<div class="kb-p">${c.p}</div>` : ""}${move && !c.fixo ? `<select class="kb-m" data-km="${esc(c.id)}" aria-label="Mover ${esc(c.t)}"><option value="">Mover para…</option>${cols.filter((x) => x[0] !== k).map((x) => `<option value="${x[0]}">${x[1]}</option>`).join("")}</select>` : ""}</article>`).join("") || '<p class="kb-v">Vazio</p>'}</div></section>`; }).join("")}</div>`;
  const de = (id) => cards.find((c) => c.id === id);
  $$("[data-ka]").forEach((b) => (b.onclick = () => abre(de(b.dataset.ka))));
  if (!move) return;
  $$("[data-km]").forEach((s) => (s.onchange = () => { const v = s.value; s.value = ""; if (v) move(de(s.dataset.km), v); }));
  $$("[data-kk]").forEach((a) => { a.ondragstart = (e) => { e.dataTransfer.setData("text/plain", a.dataset.kk); a.classList.add("vai"); }; a.ondragend = () => a.classList.remove("vai"); });
  $$("[data-kc]").forEach((z) => { z.ondragover = (e) => { e.preventDefault(); z.classList.add("sobre"); }; z.ondragleave = (e) => { if (!z.contains(e.relatedTarget)) z.classList.remove("sobre"); }; z.ondrop = (e) => { e.preventDefault(); z.classList.remove("sobre"); const c = de(e.dataTransfer.getData("text/plain")); if (c && c.col !== z.dataset.kc) move(c, z.dataset.kc); }; });
}
// Tarefas do G-Click, juntas por nome e vencimento. A coluna é a mesma situação marcada em Meu dia.
function kbTarefas() {
  const h = hojeISO(), lim = addD(h, 30), gr = {}, meu = eqMeu(), C = { run: "and", trava: "esp", ok: "bx" }; let dep = 0;
  TA.d.tarefas.filter((t) => casa(t, ["nome", "cli"]) && (!t.sem || !t.ab)).forEach((t) => { if (t.ab && t.venc > lim) return void dep++; const id = (t.ab ? "" : "f|") + t.nome + "|" + (t.ab ? t.venc || "" : ""); (gr[id] ||= { id, l: [], t }).l.push(t); });
  const cards = Object.values(gr).map((g) => { const t = g.t, s = TA_S[taSit(t, h)], e = TA.est[g.id.slice(0, 400)]; return { id: g.id, g, fixo: !t.ab, col: t.ab ? C[e?.s] || "faz" : "ok", t: t.nome, s: g.l.length === 1 ? esc(t.cli || "Utarget") : plural(new Set(g.l.map((x) => x.cli)).size, "cliente", "clientes"), al: t.ab && s[1] === "atr", p: t.ab ? `${t.venc ? "Vence " + dm(t.venc) : "Sem data"} <span class="pill ${s[1]}">${s[0]}</span>${e?.txt ? `<div class="fe-sub">Falta: ${esc(e.txt)}</div>` : ""}` : `${plural(g.l.length, "baixada", "baixadas")} no G-Click`, v: t.venc || "9" }; }).sort((a, b) => a.v.localeCompare(b.v));
  const re = () => TA.aba === "quadro" && (TA.q || "tar") === "tar" && $("#ta-k") && kbTarefas();
  kbPinta([["faz", "A fazer", "atrasadas e próximos 30 dias"], ["and", "Fazendo", "uma por vez"], ["esp", "Travada", "falta algo de alguém"], ["bx", "Aguardando baixa", "pronto, falta baixar no G-Click"], ["ok", "Baixado", "últimos 7 dias, lido do G-Click"]], cards, {
    cab: `<p class="fe-sub" style="margin:0 0 14px">${meu ? "Arraste ou use “Mover para”. " : ""}A baixa é no G-Click; a coluna Baixado se preenche sozinha.${dep ? ` ${plural(dep, "tarefa vence", "tarefas vencem")} depois de ${dm(lim)} e ${dep === 1 ? "está" : "estão"} só na lista.` : ""}</p>`,
    move: meu && (async (c, k) => { if (k === "ok" || c.col === "ok") return toast("Esta coluna só muda com a baixa no G-Click"); const id = c.id.slice(0, 400); if (k === "esp") return taTrava(id, c.t, re); if (await taMarca(id, { and: "run", bx: "ok", faz: "" }[k])) re(); }), abre: (c) => taAbre({ n: c.t, l: c.g.l }) });
}
Object.assign(I, { minhas: I.lista }); Object.assign(MODS, { minhas: telaTarefas });
