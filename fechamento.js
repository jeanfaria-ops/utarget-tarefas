// Cockpit Utarget — Fechamento contábil (nova Central) e POPs.
// Mesma regra dos outros módulos: a tela só mostra o que a RPC devolve; quem decide acesso e aprovação é o banco.
// RPCs: app_fech_painel, app_fech_areas, app_fech_propostas, app_fech_pedidos, app_fech_decidir, app_fech_responder, app_fech_cobranca_enviada, app_pops, app_pop, app_pop_opinar, app_pop_decidir.
const FE = { aba: "fila", cli: null, ag: "", ped: null, quem: "", abertos: {}, linhas: {}, sel: new Map(), resp: {}, nPed: 25 };
const FE_ESTADO = { pronto: ["Pronto para fechar", "ok"], novidades: ["Documento novo", "neu"], aguarda_rt: ["Aguarda a RT", "risco"], aguarda_cliente: ["Aguarda o cliente", "risco"], em_dia: ["Sem movimento", "neu"] };
const FE_AREA = { fornecedores: "Fornecedores e notas", folhas: "Folha de pagamento", provisoes: "Provisões da folha", bancos: "Contas bancárias", encargos: "Encargos e guias", alugueis: "Aluguéis", parcerias: "Parcerias", imobilizado: "Imobilizado", encerramento: "Encerramento", parcelamentos: "Parcelamentos" };
const FE_TIPO = { lancamento: "Lançamento", alterar_lote: "Alterar lote", excluir_lote: "Excluir lote", cadastro_conta: "Cadastro" };
const FE_AGENTES = ["thoth", "iris", "cardea", "mnemosine", "hermes", "seshat", "moneta", "nabu", "nisaba", "concordia", "maat", "hefesto", "jano", "temis"];
const fe2 = (v) => Number(v || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const feComp = (c, e) => (c ? String(c).padStart(2, "0") + "/" + e : "sem competência");
const feNome = (s) => { s = String(s || "sem agente"); return s.charAt(0).toUpperCase() + s.slice(1); };
const feHa = (t) => { if (!t) return "—"; const d = Math.floor((Date.now() - new Date(t)) / 864e5); return d < 1 ? "hoje" : d === 1 ? "ontem" : d < 30 ? `há ${d} dias` : dmy(String(t).slice(0, 10)); };
const feMarca = (m) => { m = String(m || "").toLowerCase(); return m.includes("ressalva") ? ["Com ressalva", "risco"] : m.startsWith("pronta") ? ["Pronta", "ok"] : m.startsWith("depende") ? ["Depende de algo", "atr"] : m.startsWith("recusar") ? ["Sugere recusar", "neu"] : ["Sem parecer", "neu"]; };
const feErro = (el, e) => { if (el) el.innerHTML = `<div class="vazio-g">Não carregou: ${esc(e.message || e)}</div>`; };

function feProximo(f) {
  if (f.pronto) return "Rodar o fechamento completo";
  if (f.docs_novos_7d > 0) return "Arquivar e conferir os documentos novos";
  if (f.propostas_a_importar > 0) return "Importar no Domínio o que foi aprovado";
  if (f.propostas_a_retestar > 0) return "Retestar o que foi importado";
  if (f.propostas_a_aprovar > 0) return "RT decidir as propostas";
  if (f.pend_cliente > 0) return "Enviar a cobrança ao cliente";
  if (f.pend_equipe > 0) return "Equipe resolver os pedidos";
  return "Aguardar a próxima captura";
}
// Separa o texto do agente em: o que fazer, onde e histórico.
function fePartes(t) {
  const segs = String(t || "").trim().split(/\s\|\s/); let o = segs.shift(), onde = null;
  const m = o.match(/^([A-Za-zÀ-ú]+) (\d\d\/\d\d\/\d{4})[^:]{0,24}:\s+/);
  if (m && FE_AGENTES.includes(m[1].toLowerCase())) o = o.slice(m[0].length);
  const k = o.search(/\s*→\s*Onde:\s*/);
  if (k >= 0) { onde = o.slice(k).replace(/^\s*→\s*Onde:\s*/, ""); o = o.slice(0, k); }
  return { o: o.charAt(0).toUpperCase() + o.slice(1), onde, hist: segs };
}
function feCobranca(c) {
  const g = {}; (c.itens || []).forEach((i) => (g[FE_AREA[i.a] || "Outros"] ||= []).push(i));
  const corpo = Object.keys(g).map((a) => a + ":\n" + g[a].map((i) => "  • " + fePartes(i.t).o + (i.v ? ` (R$ ${fe2(i.v)})` : "")).join("\n")).join("\n\n");
  return `Olá, ${c.ponto_focal || "equipe"}! Tudo bem?\n\nPara concluirmos o fechamento contábil da ${c.razao_social}, ainda precisamos dos itens abaixo:\n\n${corpo}\n\nPode enviar pelo e-mail contabil@utarget.com.br ou pelo Onvio, de preferência o arquivo gerado pelo sistema (PDF ou OFX), não foto.\n\nQualquer dúvida, estamos à disposição no WhatsApp (11) 2642-8636.\n\nObrigada!\nEquipe Utarget`;
}

async function telaFechamento2() {
  cabecalho("Fechamento contábil", "Fila, aprovações, pedidos e cobranças");
  carregandoView();
  let d; try { d = await rpcMod("app_fech_painel"); } catch (e) { return erroView(e); }
  if (st.view !== "fechamento") return;
  FE.d = d;
  const abas = [["fila", "Fila"], ["aprovar", "Aprovar"], ["pedidos", "Pedidos à equipe"], ["cobrar", "Cobranças"]].filter((a) => d.abas.includes(a[0]));
  if (!abas.some((a) => a[0] === FE.aba)) FE.aba = abas[0][0];
  const soma = (k) => d.fila.reduce((a, f) => a + (+f[k] || 0), 0);
  const nPed = d.pedidos.reduce((a, p) => a + p.n, 0);
  $("#view").innerHTML = `
    ${d.abas.includes("fila") ? `<div class="kpis fe-k">
      <button class="kpi" data-aba="fila"><div class="r"><i style="background:var(--c-ok)"></i>Prontos para fechar</div><div class="v">${n0(d.fila.filter((f) => f.pronto).length)}</div><div class="s">de ${d.fila.length} clientes</div></button>
      <button class="kpi" data-aba="fila"><div class="r"><i style="background:var(--c-ok)"></i>Com documento novo</div><div class="v">${n0(d.fila.filter((f) => f.docs_novos_7d > 0).length)}</div><div class="s">nos últimos 7 dias</div></button>
      <button class="kpi" data-aba="aprovar"><div class="r"><i style="background:var(--c-risco)"></i>Propostas a decidir</div><div class="v">${n0(soma("propostas_a_aprovar"))}</div><div class="s">${d.ajustar ? `${n0(d.ajustar)} voltaram para ajuste` : "esperando a RT"}</div></button>
      <button class="kpi" data-aba="pedidos"><div class="r"><i style="background:var(--c-risco)"></i>Pedidos à equipe</div><div class="v">${n0(nPed)}</div><div class="s">em ${new Set(d.pedidos.map((p) => p.sigla)).size} clientes</div></button>
      <button class="kpi" data-aba="cobrar"><div class="r"><i style="background:var(--c-risco)"></i>Clientes a cobrar</div><div class="v">${n0(d.cobrar.length)}</div><div class="s">mensagem pronta</div></button>
    </div>` : ""}
    <div class="fe-abas" role="tablist">${abas.map(([k, n]) => `<button role="tab" data-aba="${k}" aria-selected="${FE.aba === k}">${n}</button>`).join("")}</div>
    <div id="fe-c"></div>`;
  $$("[data-aba]").forEach((b) => (b.onclick = () => { if (!d.abas.includes(b.dataset.aba)) return; FE.aba = b.dataset.aba; $$(".fe-abas [data-aba]").forEach((x) => x.setAttribute("aria-selected", x.dataset.aba === FE.aba)); feAba(); }));
  feAba();
}
function feAba() { ({ fila: feFila, aprovar: feAprovar, pedidos: fePedidos, cobrar: feCobrar })[FE.aba](); }

// ---------- fila
function feFila() {
  const d = FE.d, fs = d.fila.filter((f) => casa(f, ["sigla", "razao_social", "codigo"]));
  $("#fe-c").innerHTML = `<section class="card"><div class="sec-h"><div><h2>Por onde começar</h2><p>Na ordem em que a rotina atende: pronto para fechar, documento novo, propostas paradas. Clique no cliente para ver o detalhe.</p></div></div>
    ${tabela([["Cliente"], ["Situação"], ["Próximo passo", "hm"], ["Docs novos", "n hm"], ["A decidir", "n"], ["Importar / retestar", "n hm"], ["Cliente", "n hm"], ["Equipe", "n hm"], ["Atividade", "hm"]],
      fs.map((f) => { const e = FE_ESTADO[f.estado] || [f.estado, "neu"]; return `<tr data-fc="${esc(f.cliente_id)}" tabindex="0"><td class="forte">${esc(f.sigla)}${f.situacao === "em_saida" ? ' <span class="fe-tag">em saída</span>' : ""}<div class="fe-sub">${esc(f.razao_social)}</div></td>
        <td><span class="pill ${e[1]}">${esc(e[0])}</span>${f.prontidao_percentual != null ? `<div class="fe-sub">${esc(f.prontidao_percentual)}% dos documentos de ${esc(f.prontidao_competencia || "")}</div>` : ""}</td>
        <td class="hm fe-wrap">${feProximo(f)}</td><td class="n hm">${n0(f.docs_novos_7d)}</td><td class="n">${n0(f.propostas_a_aprovar)}</td><td class="n hm">${n0(f.propostas_a_importar)} / ${n0(f.propostas_a_retestar)}</td><td class="n hm">${n0(f.pend_cliente)}</td><td class="n hm">${n0(f.pend_equipe)}</td><td class="hm">${feHa(f.ultima_atividade || f.ultimo_doc)}</td></tr>`; }), "Nenhum cliente com este filtro.")}</section>`;
  $$("[data-fc]").forEach((r) => { const ir = () => feCliente(r.dataset.fc); r.onclick = ir; r.onkeydown = (e) => { if (e.key === "Enter") ir(); }; });
}
async function feCliente(id) {
  const d = FE.d, f = d.fila.find((x) => x.cliente_id === id), url = (d.paineis.find((p) => p.cliente_id === id) || {}).url;
  const g = gaveta(`<div class="gh"><button class="ib gx" aria-label="Fechar">${I.x}</button><div class="ey">Fechamento 2026</div><h3>${esc(f.sigla)}</h3><div class="gc">${esc(f.razao_social)}</div><div class="gp"><span class="pill ${(FE_ESTADO[f.estado] || ["", "neu"])[1]}">${esc((FE_ESTADO[f.estado] || [f.estado])[0])}</span></div></div>
    <div class="gb"><p class="fe-passo"><b>Próximo passo:</b> ${feProximo(f)}</p><div id="fe-ar"><div class="sk" style="height:180px"></div></div></div>
    <div class="gf">${d.abas.includes("aprovar") && f.propostas_a_aprovar ? `<button class="btn p" data-ir2="aprovar">Ver ${n0(f.propostas_a_aprovar)} propostas</button>` : ""}${f.pend_equipe ? `<button class="btn s" data-ir2="pedidos">Ver ${n0(f.pend_equipe)} pedidos</button>` : ""}${url && /^https:\/\/claude\.ai\//.test(url) ? `<a class="btn s" href="${esc(url)}" target="_blank" rel="noopener">Painel completo</a>` : ""}</div>`);
  $$("[data-ir2]", g).forEach((b) => (b.onclick = () => { FE.aba = b.dataset.ir2; if (FE.aba === "aprovar") { FE.cli = id; FE.ag = ""; } else { FE.ped = id; FE.quem = ""; } fecharGaveta(); telaFechamento2(); }));
  try {
    const as = await rpcMod("app_fech_areas", { p_cliente: id }), el = g.querySelector("#fe-ar");
    const tot = as.reduce((s, a) => s + a.total - a.na, 0), ok = as.reduce((s, a) => s + a.feito, 0);
    el.innerHTML = as.length ? `<p class="fe-sub" style="margin:0 0 12px"><b>${ok} de ${tot}</b> frentes fechadas (unidade × área)</p>${as.map((a) => `<div class="fe-ar"><span>${esc(a.area)}</span><span class="fe-bar" title="${a.feito} fechadas, ${a.andamento} em andamento, ${a.pendente} pendentes"><i style="width:${100 * a.feito / Math.max(a.total - a.na, 1)}%;background:var(--ok-ink)"></i><i style="width:${100 * a.andamento / Math.max(a.total - a.na, 1)}%;background:var(--c-risco)"></i></span><span class="num">${a.feito}/${a.total - a.na}</span><span class="fe-sub">${a.pend ? n0(a.pend) + " pend." : ""}</span></div>`).join("")}<p class="fe-sub" style="margin-top:12px">Verde: fechada. Laranja: em andamento.</p>` : '<div class="vazio-g">Ainda não há cartões de fechamento deste cliente.</div>';
  } catch (e) { feErro(g.querySelector("#fe-ar"), e); }
}

// ---------- aprovar
const feChave = (x) => [FE.cli, x.comp, x.exercicio, FE.ag].join("|");
function feAprovar() {
  const d = FE.d, por = {}; d.propostas.forEach((p) => ((por[p.cliente_id] ||= { sigla: p.sigla, n: 0 }).n += p.n));
  const cs = Object.entries(por).sort((a, b) => b[1].n - a[1].n);
  if (!cs.length) return ($("#fe-c").innerHTML = '<div class="vazio"><h3>Nada para decidir</h3><div>As propostas dos agentes aparecem aqui.</div></div>');
  if (!por[FE.cli]) { FE.cli = cs[0][0]; FE.sel.clear(); }
  const doCli = d.propostas.filter((p) => p.cliente_id === FE.cli), ags = {}; doCli.forEach((p) => (ags[p.ag] = (ags[p.ag] || 0) + p.n));
  if (FE.ag && !ags[FE.ag]) FE.ag = "";
  const meses = {}; doCli.filter((p) => !FE.ag || p.ag === FE.ag).forEach((p) => { const m = (meses[feComp(p.comp, p.exercicio)] ||= { comp: p.comp, exercicio: p.exercicio, n: 0, v: 0, ags: new Set() }); m.n += p.n; m.v += +p.valor || 0; m.ags.add(feNome(p.ag)); });
  const prim = Object.values(meses).sort((a, b) => a.exercicio - b.exercicio || (a.comp || 99) - (b.comp || 99));
  $("#fe-c").innerHTML = `<section class="card"><div class="sec-h"><div><h2>Propostas dos agentes</h2><p>${d.rt ? "Só entra no arquivo de importação o que você aprovar aqui." : "Consulta. Só a responsável técnica aprova, recusa ou pede ajuste."}</p></div></div>
    <div class="fe-ch">${cs.map(([id, c]) => `<button class="chip" data-pc="${esc(id)}" aria-pressed="${FE.cli === id}">${esc(c.sigla)} <b>${n0(c.n)}</b></button>`).join("")}</div>
    ${Object.keys(ags).length > 1 ? `<label class="fe-f">Agente <select class="inp" id="fe-ag"><option value="">Todos</option>${Object.keys(ags).sort().map((a) => `<option value="${esc(a)}" ${FE.ag === a ? "selected" : ""}>${esc(feNome(a))} (${n0(ags[a])})</option>`).join("")}</select></label>` : ""}
    <div>${prim.map((m) => `<div class="fe-mes" data-mes="${esc(feChave(m))}"><button class="fe-mh" aria-expanded="${!!FE.abertos[feChave(m)]}" data-comp="${m.comp ?? ""}" data-ex="${m.exercicio}"><span class="fe-mt">${feComp(m.comp, m.exercicio)}</span><span class="num">${n0(m.n)}</span><span class="fe-sub">${m.n === 1 ? "proposta" : "propostas"} de ${esc([...m.ags].join(", "))}</span><span class="num fe-mv">R$ ${fe2(m.v)}</span></button><div class="fe-ml"></div></div>`).join("")}</div>
    </section><div id="fe-lote"></div>`;
  $$("[data-pc]").forEach((b) => (b.onclick = () => { FE.cli = b.dataset.pc; FE.ag = ""; FE.sel.clear(); feAprovar(); }));
  if ($("#fe-ag")) $("#fe-ag").onchange = (e) => { FE.ag = e.target.value; FE.sel.clear(); feAprovar(); };
  $$(".fe-mh").forEach((b) => { const m = { comp: b.dataset.comp ? +b.dataset.comp : null, exercicio: +b.dataset.ex }, k = feChave(m);
    b.onclick = () => { FE.abertos[k] = !FE.abertos[k]; b.setAttribute("aria-expanded", FE.abertos[k]); feLinhas(m, b.nextElementSibling); };
    if (FE.abertos[k]) feLinhas(m, b.nextElementSibling); });
  feLote();
}
async function feLinhas(m, el, mais) {
  const k = feChave(m), total = FE.d.propostas.filter((p) => p.cliente_id === FE.cli && p.comp === m.comp && p.exercicio === m.exercicio && (!FE.ag || p.ag === FE.ag)).reduce((a, p) => a + p.n, 0);
  if (!FE.abertos[k]) return (el.innerHTML = "");
  if (!FE.linhas[k] || mais) {
    if (!mais) el.innerHTML = '<div class="sk" style="height:120px"></div>';
    try { const r = await rpcMod("app_fech_propostas", { p_cliente: FE.cli, p_comp: m.comp, p_exercicio: m.exercicio, p_agente: FE.ag || null, p_offset: (FE.linhas[k] || []).length }); FE.linhas[k] = [...(FE.linhas[k] || []), ...r]; } catch (e) { return feErro(el, e); }
    if (k !== feChave(m)) return;
  }
  const ls = FE.linhas[k], rt = FE.d.rt;
  el.innerHTML = `${rt ? `<button class="fe-lk" data-todas>${ls.every((p) => FE.sel.has(p.id)) ? "Desmarcar" : "Marcar"} as ${ls.length} carregadas</button>` : ""}
    ${ls.map((p) => { const mk = feMarca(p.marcador); return `<div class="fe-p">${rt ? `<input type="checkbox" data-s="${esc(p.id)}" ${FE.sel.has(p.id) ? "checked" : ""} aria-label="Selecionar proposta">` : "<span></span>"}
      <div><div class="fe-ph">${esc(p.historico || FE_TIPO[p.tipo] || p.tipo)}</div>
      <div class="fe-pl"><span class="pill ${mk[1]}">${mk[0]}</span><span>${dmy(p.data)}</span><span>filial ${esc(p.filial || "—")}</span><span>${esc(FE_TIPO[p.tipo] || p.tipo)}${p.lote ? " " + esc(p.lote) : ""}</span><span class="num">D ${esc(p.conta_debito || "—")} / C ${esc(p.conta_credito || "—")}</span></div>
      <details><summary>Motivo</summary><p>${esc(p.motivo || "")}${p.obs ? `<br><b>Maat:</b> ${esc(p.obs)}` : ""}<br><span class="fe-sub">${esc(p.proposto_por || "")} · ${esc(String(p.id).slice(0, 8))}</span></p></details></div>
      <div class="num fe-pv">${fe2(p.valor)}</div></div>`; }).join("")}
    ${ls.length < total ? `<button class="mais" data-mais>Mostrar mais (${n0(total - ls.length)} restantes)</button>` : ""}`;
  el.querySelectorAll("[data-s]").forEach((c) => (c.onchange = () => { const p = ls.find((x) => x.id === c.dataset.s); c.checked ? FE.sel.set(p.id, p) : FE.sel.delete(p.id); feLote(); }));
  const t = el.querySelector("[data-todas]"); if (t) t.onclick = () => { const on = !ls.every((p) => FE.sel.has(p.id)); ls.forEach((p) => (on ? FE.sel.set(p.id, p) : FE.sel.delete(p.id))); feLinhas(m, el); feLote(); };
  const mb = el.querySelector("[data-mais]"); if (mb) mb.onclick = () => { mb.textContent = "Carregando…"; feLinhas(m, el, true); };
}
function feLote(acao) {
  const el = $("#fe-lote"); if (!el) return; const ps = [...FE.sel.values()];
  if (!ps.length || !FE.d.rt) return (el.innerHTML = "");
  const dep = ps.filter((p) => ["Depende de algo", "Com ressalva", "Sugere recusar"].includes(feMarca(p.marcador)[0])).length;
  const nome = { aprovar: "Aprovar", ajustar: "Pedir ajuste", recusar: "Recusar" };
  el.innerHTML = `<div class="fe-lote"><div><b>${plural(ps.length, "proposta", "propostas")}</b> · R$ ${fe2(ps.reduce((a, p) => a + +(p.valor || 0), 0))}${dep ? ` · <span class="fe-av">${dep} com aviso da Maat</span>` : ""}</div>
    ${acao ? `${acao !== "aprovar" ? `<textarea class="inp" id="fe-mot" aria-label="Motivo" placeholder="${acao === "recusar" ? "Por que recusa? O agente não repete." : "O que deve mudar? Ex.: usar outra conta de débito."}"></textarea>` : ""}<div class="fe-bt"><button class="btn p" id="fe-ok">${nome[acao]} ${ps.length}</button><button class="btn s" id="fe-cx">Cancelar</button></div>`
      : `<div class="fe-bt"><button class="btn p" data-ac="aprovar">Aprovar</button><button class="btn s" data-ac="ajustar">Pedir ajuste</button><button class="btn s" data-ac="recusar">Recusar</button><button class="btn s" id="fe-lp">Limpar</button></div>`}</div>`;
  $$("[data-ac]", el).forEach((b) => (b.onclick = () => feLote(b.dataset.ac)));
  if ($("#fe-lp")) $("#fe-lp").onclick = () => { FE.sel.clear(); feAprovar(); };
  if ($("#fe-cx")) $("#fe-cx").onclick = () => feLote();
  if ($("#fe-ok")) $("#fe-ok").onclick = async () => {
    const mot = $("#fe-mot")?.value.trim(); if (acao !== "aprovar" && !mot) return $("#fe-mot").focus();
    await feGrava("app_fech_decidir", { p_ids: ps.map((p) => p.id), p_acao: acao, p_motivo: mot || null }, `${nome[acao]}: ${plural(ps.length, "proposta", "propostas")}`, () => { FE.sel.clear(); FE.linhas = {}; });
  };
}
async function feGrava(fn, args, txt, depois) {
  const { data, error } = await sb.rpc(fn, args);
  if (error) return toast("Não gravou: " + error.message);
  if (data?.previa) return toast("Prévia: nada foi gravado. No Cockpit, isso faria: " + txt);
  depois?.(); limpaCacheMod(); toast(data?.pedidas > data?.n ? `${txt}. ${plural(data.pedidas - data.n, "já tinha sido decidida", "já tinham sido decididas")}.` : txt); telaFechamento2();
}

// ---------- pedidos
async function fePedidos() {
  const d = FE.d, por = {}; d.pedidos.forEach((p) => ((por[p.cliente_id] ||= { sigla: p.sigla, n: 0, r: {} }).n += p.n, (por[p.cliente_id].r[p.responsavel] = (por[p.cliente_id].r[p.responsavel] || 0) + p.n)));
  const cs = Object.entries(por).sort((a, b) => b[1].n - a[1].n), el = $("#fe-c");
  if (!cs.length) return (el.innerHTML = '<div class="vazio"><h3>Nenhum pedido aberto</h3><div>O que os agentes pedirem à equipe aparece aqui.</div></div>');
  if (!por[FE.ped]) { FE.ped = cs[0][0]; FE.quem = ""; } const c = por[FE.ped]; if (FE.quem && !c.r[FE.quem]) FE.quem = "";
  el.innerHTML = `<section class="card"><div class="sec-h"><div><h2>Pedidos à equipe</h2><p>O que só uma pessoa resolve. O agente lê a resposta na próxima rodada.</p></div></div>
    <div class="fe-ch">${cs.map(([id, x]) => `<button class="chip" data-ec="${esc(id)}" aria-pressed="${FE.ped === id}">${esc(x.sigla)} <b>${n0(x.n)}</b></button>`).join("")}</div>
    ${Object.keys(c.r).length > 1 ? `<label class="fe-f">Quem resolve <select class="inp" id="fe-q"><option value="">Todos</option>${Object.entries(c.r).sort((a, b) => b[1] - a[1]).map(([r, n]) => `<option value="${esc(r)}" ${FE.quem === r ? "selected" : ""}>${esc(r)} (${n})</option>`).join("")}</select></label>` : ""}
    <div id="fe-pl"><div class="sk" style="height:240px"></div></div></section>`;
  $$("[data-ec]").forEach((b) => (b.onclick = () => { FE.ped = b.dataset.ec; FE.quem = ""; FE.nPed = 25; fePedidos(); }));
  if ($("#fe-q")) $("#fe-q").onchange = (e) => { FE.quem = e.target.value; FE.nPed = 25; fePedidos(); };
  const id = FE.ped, quem = FE.quem; let ps; try { ps = await rpcMod("app_fech_pedidos", { p_cliente: id }); } catch (e) { return feErro($("#fe-pl"), e); }
  if (FE.ped !== id || FE.quem !== quem || FE.aba !== "pedidos" || !$("#fe-pl")) return;
  // mesmo pedido em várias unidades vira um só
  const gs = {}; ps.filter((p) => !quem || p.responsavel === quem).forEach((p) => { const x = fePartes(p.texto), k = [p.area_id, p.responsavel, x.o.toLowerCase(), p.resposta].join("|"); const g = (gs[k] ||= { ...p, x, ids: [], locais: new Set() }); g.ids.push(p.id); if (p.unidade) g.locais.add(p.unidade); });
  const ls = Object.values(gs).sort((a, b) => !!a.resposta - !!b.resposta);
  $("#fe-pl").innerHTML = ls.slice(0, FE.nPed).map((g) => `<article class="fe-pd" data-g="${esc(g.ids[0])}"><div class="fe-pt"><span>${esc(FE_AREA[g.area_id] || "Geral")}</span><span>${esc(g.responsavel)}</span><span>aberto ${feHa(g.criado_em)}</span>${g.valor ? `<span class="num">R$ ${fe2(g.valor)}</span>` : ""}</div>
      <p class="fe-po">${esc(g.x.o)}</p>${g.locais.size ? `<p class="fe-sub">${esc([...g.locais].join(", "))}</p>` : ""}${g.x.onde ? `<p class="fe-on"><b>Onde:</b> ${esc(g.x.onde)}</p>` : ""}
      ${g.x.hist.length ? `<details><summary>Histórico (${g.x.hist.length})</summary>${g.x.hist.map((h) => `<p>${esc(h)}</p>`).join("")}</details>` : ""}
      ${g.resposta ? `<p class="fe-rs"><b>Respondido:</b> ${esc(g.resposta)}</p>` : ""}
      <div class="fe-ra">${`<button class="btn-m" data-rp>${g.resposta ? "Completar resposta" : "Responder"}</button>`}</div></article>`).join("") + (ls.length > FE.nPed ? `<button class="mais" id="fe-pm">Mostrar mais (${n0(ls.length - FE.nPed)} restantes)</button>` : "");
  if ($("#fe-pm")) $("#fe-pm").onclick = () => { FE.nPed += 25; fePedidos(); };
  $$("[data-rp]").forEach((b) => (b.onclick = () => { const a = b.closest("[data-g]"), g = ls.find((x) => x.ids[0] === a.dataset.g);
    a.querySelector(".fe-ra").innerHTML = `<textarea class="inp" aria-label="Resposta" placeholder="${g.ids.length > 1 ? `Vale para os ${g.ids.length} locais` : "Escreva a resposta"}">${esc(FE.resp[g.ids[0]] || "")}</textarea><div class="fe-bt"><button class="btn p" data-ok="0">Salvar</button><button class="btn s" data-ok="1">Salvar e resolver</button></div>`;
    const t = a.querySelector("textarea"); t.focus(); t.oninput = () => (FE.resp[g.ids[0]] = t.value);
    a.querySelectorAll("[data-ok]").forEach((o) => (o.onclick = () => { if (!t.value.trim()) return t.focus(); feGrava("app_fech_responder", { p_ids: g.ids, p_resposta: t.value.trim(), p_resolver: o.dataset.ok === "1" }, "resposta salva", () => delete FE.resp[g.ids[0]]); })); }));
}

// ---------- cobranças
function feCobrar() {
  const d = FE.d, cs = d.cobrar.filter((c) => casa(c, ["sigla", "razao_social"]));
  $("#fe-c").innerHTML = `<section class="card"><div class="sec-h"><div><h2>Cobranças prontas</h2><p>Os agentes não enviam nada. Revise, copie, envie e marque como enviada.</p></div></div>
    ${tabela([["Cliente"], ["Itens", "n"], ["Falar com", "hm"], ["Última cobrança"], [""]], cs.map((c) => { const f = d.fila.find((x) => x.cliente_id === c.cliente_id) || {}; return `<tr style="cursor:default"><td class="forte">${esc(c.sigla)}<div class="fe-sub">${esc(c.razao_social)}</div></td><td class="n">${c.itens.length}</td><td class="hm fe-wrap">${esc(c.ponto_focal || "a confirmar")}</td><td>${f.ultima_cobranca ? feHa(f.ultima_cobranca) : "Nenhuma"}</td><td class="n"><button class="btn-m" data-cb="${esc(c.cliente_id)}">Ver mensagem</button></td></tr>`; }), "Nenhum cliente a cobrar.")}</section>`;
  $$("[data-cb]").forEach((b) => (b.onclick = () => { const c = cs.find((x) => x.cliente_id === b.dataset.cb);
    const g = gaveta(`<div class="gh"><button class="ib gx" aria-label="Fechar">${I.x}</button><div class="ey">Cobrança de documentos</div><h3>${esc(c.sigla)}</h3><div class="gc">${plural(c.itens.length, "item", "itens")} · ${esc(c.ponto_focal || "contato a confirmar")}</div></div><div class="gb"><textarea class="inp fe-msg" aria-label="Mensagem">${esc(feCobranca(c))}</textarea></div><div class="gf"><button class="btn p" id="fe-cp">Copiar mensagem</button><button class="btn s" id="fe-en">Marcar como enviada</button></div>`);
    g.querySelector("#fe-cp").onclick = async () => { const t = g.querySelector("textarea"); try { await navigator.clipboard.writeText(t.value); toast("Mensagem copiada"); } catch { t.select(); toast("Selecionei o texto: use Ctrl+C"); } };
    g.querySelector("#fe-en").onclick = () => feGrava("app_fech_cobranca_enviada", { p_cliente: c.cliente_id }, "cobrança marcada como enviada", () => fecharGaveta(true)); }));
}

// ---------------------------------------------------------------- POPs por área
const PO = { dep: "", est: "", cod: null };
const PO_EST = { publicado: ["Aprovado", "ok"], validacao: ["Em análise pela equipe", "risco"], revisao: ["Em revisão", "risco"], redigir: ["A redigir", "neu"], rt: ["Procedimento da RT", "ok"] };
async function telaPops() {
  cabecalho("POPs", "Como fazemos cada rotina da sua área");
  carregandoView(); let ps; try { ps = await rpcMod("app_pops"); } catch (e) { return erroView(e); }
  if (st.view !== "pops") return;
  const deps = {}; ps.forEach((p) => ((deps[p.dep] ||= { n: p.depn, q: 0 }).q++)); if (PO.dep && !deps[PO.dep]) PO.dep = "";
  const naArea = ps.filter((p) => !PO.dep || p.dep === PO.dep), ests = {}; naArea.forEach((p) => (ests[p.estado] = (ests[p.estado] || 0) + 1)); if (PO.est && !ests[PO.est]) PO.est = "";
  const ls = naArea.filter((p) => (!PO.est || p.estado === PO.est) && casa(p, ["cod", "titulo", "depn"]));
  $("#view").innerHTML = `<section class="card"><div class="sec-h"><div><h2>${plural(ls.length, "procedimento", "procedimentos")}</h2><p>Você vê os da sua área. Leia, diga se está bom ou o que precisa mudar. A aprovação final é da RT.</p></div></div>
    ${Object.keys(deps).length > 1 ? `<div class="fe-ch"><button class="chip" data-pd="" aria-pressed="${!PO.dep}">Todas <b>${ps.length}</b></button>${Object.entries(deps).map(([k, x]) => `<button class="chip" data-pd="${esc(k)}" aria-pressed="${PO.dep === k}">${esc(x.n)} <b>${x.q}</b></button>`).join("")}</div>` : ""}
    <label class="fe-f">Situação <select class="inp" id="po-est"><option value="">Todas (${naArea.length})</option>${Object.entries(ests).map(([k, n]) => `<option value="${esc(k)}" ${PO.est === k ? "selected" : ""}>${esc((PO_EST[k] || [k])[0])} (${n})</option>`).join("")}</select></label>
    ${tabela([["Procedimento"], ["Área", "hm"], ["Situação"]], ls.map((p) => { const e = PO_EST[p.estado] || [p.estado, "neu"]; return `<tr data-po="${p.id}" tabindex="0"><td class="forte fe-wrap">${esc(p.titulo)}<div class="fe-sub">${esc(p.cod)}${+p.analises ? ` · ${plural(+p.analises, "análise", "análises")}` : ""}</div></td><td class="hm">${esc(p.depn)}</td><td><span class="pill ${e[1]}">${esc(e[0])}</span></td></tr>`; }), "Nenhum POP com este filtro.")}</section>`;
  $("#po-est").onchange = (e) => { PO.est = e.target.value; telaPops(); };
  $$("[data-pd]").forEach((b) => (b.onclick = () => { PO.dep = b.dataset.pd; telaPops(); }));
  $$("[data-po]").forEach((r) => { const ir = async () => { let p; try { p = await rpcMod("app_pop", { p_id: +r.dataset.po }, true); } catch (er) { return toast("Não abriu: " + er.message); } const e = PO_EST[p.estado] || [p.estado, "neu"];
    const g = gaveta(`<div class="gh"><button class="ib gx" aria-label="Fechar">${I.x}</button><div class="ey">${esc(p.cod)} · ${esc(p.depn)}</div><h3>${esc(p.titulo)}</h3><div class="gp"><span class="pill ${e[1]}">${esc(e[0])}</span></div></div><div class="gb fe-pop">${p.html || '<div class="vazio-g">Este POP ainda não foi escrito.</div>'}${poOpina(p)}</div>`); g.classList.add("fe-larga"); poLiga(g, p); };
    r.onclick = ir; r.onkeydown = (ev) => { if (ev.key === "Enter") ir(); }; });
}
// Todos da área analisam; só a RT aprova. RPCs: app_pop_opinar, app_pop_decidir.
function poOpina(p) {
  if (p.estado === "rt" || p.estado === "publicado") return "";
  // o texto do POP vem de brain.pops, gravado só pela Utarget
  const ops = p.opinioes || [], rt = !!p.rt, novo = p.estado === "redigir";
  return `<section class="po-op"><h4>${novo ? "Ajude a escrever" : "Sua análise"}</h4>
    ${ops.length ? ops.map((o) => `<p class="fe-rs"><b>${esc(o.quem)}</b> · ${{ bom: "está bom", mudar: "precisa mudar", aprovar: "aprovou", devolver: "devolveu para ajuste" }[o.acao] || ""} · ${feHa(o.em)}<br>${esc(o.texto || "")}</p>`).join("") : '<p class="fe-sub" style="margin:0">Ninguém da equipe analisou ainda.</p>'}
    <textarea class="inp" id="po-tx" aria-label="Comentário" placeholder="${novo ? "Conte como você faz essa rotina hoje, passo a passo." : "O que precisa mudar? Diga o passo e como você faz hoje."}"></textarea>
    <div class="fe-bt">${novo ? '<button class="btn p" data-op="mudar">Enviar</button>' : `${rt ? '<button class="btn p" data-op="aprovar">Aprovar o POP</button><button class="btn s" data-op="devolver">Devolver para ajuste</button>' : '<button class="btn p" data-op="bom">Está bom</button><button class="btn s" data-op="mudar">Precisa mudar</button>'}`}</div></section>`;
}
function poLiga(g, p) {
  g.querySelectorAll("[data-op]").forEach((b) => (b.onclick = async () => {
    const t = g.querySelector("#po-tx"), a = b.dataset.op, v = t.value.trim(); if (["mudar", "devolver"].includes(a) && !v) { toast("Escreva o que precisa mudar"); return t.focus(); }
    const rt = a === "aprovar" || a === "devolver";
    const { data, error } = await sb.rpc(rt ? "app_pop_decidir" : "app_pop_opinar", { p_id: p.id, p_acao: a, p_texto: v || null });
    if (error) return toast("Não gravou: " + error.message);
    const txt = { bom: "análise registrada: está bom", mudar: "comentário enviado para a RT", aprovar: "POP aprovado", devolver: "POP devolvido para ajuste" }[a];
    if (data?.previa) return toast("Prévia: nada foi gravado. No Cockpit, isso faria: " + txt);
    limpaCacheMod(); fecharGaveta(true); toast(txt); telaPops();
  }));
}
Object.assign(I, { pops: I.lista });
Object.assign(MODS, { fechamento: telaFechamento2, pops: telaPops });
