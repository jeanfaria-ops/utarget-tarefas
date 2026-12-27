// Cockpit Utarget — complementos de Financeiro e Carteira e o Planejamento tributário. Só diretoria.
// RPCs: app_fin_gestao, app_cart_resultado, app_plan_tributario. Nenhum valor fica escrito neste arquivo.
const pc1 = (v) => (v == null || !isFinite(v) ? "—" : n1(v * 100) + "%");
const neg = (v) => (+v < 0 ? "color:var(--atr-ink)" : "");
const card = (tit, sub, html) => `<section class="card" style="margin-bottom:16px"><div class="sec-h"><div><h2>${tit}</h2><p>${sub}</p></div></div>${html}</section>`;
const linFixa = '<tr style="cursor:default">';

// ---------------------------------------------------------------- Financeiro: o que a Gestão tem e o Cockpit ainda não
async function telaFinanceiro2() {
  cabecalho("Financeiro", "Saúde do escritório, do faturamento ao resultado");
  carregandoView(); let d; try { d = await rpcMod("app_fin_gestao"); } catch (e) { return erroView(e); }
  if (st.view !== "financeiro") return;
  const serie = (d.mensal || []).filter((x) => x.dre && (+x.faturado || +x.recebido || m10(x.mes) === mesAtual())), meses = serie.map((x) => m10(x.mes)), sel = meses.includes(st.finMes) ? st.finMes : meses[meses.length - 1];
  const at = serie.find((x) => m10(x.mes) === sel) || {}, u = at.dre || {}, aberto = sel === mesAtual(), pe = d.pe || {}, meta = +d.meta || 0, rec = d.receber || [];
  const inad = (d.inad || []).reduce((a, x) => a + +x.valor, 0), ant = (d.inad || []).filter((x) => x.ordem > 1).reduce((a, x) => a + +x.valor, 0);
  const sit = (ok, meio) => (ok ? ["Bom", "ok"] : meio ? ["Atenção", "risco"] : ["Ruim", "atr"]);
  const ml = u.resultado_liquido / u.receita_bruta, mo = u.resultado_operacional / u.receita_bruta, mc = u.margem_contribuicao / u.receita_bruta;
  const tkMeta = pe.custo_fixo_medio / Math.max(pe.mc_percentual - meta, 0.01) / Math.max(u.clientes_faturados, 1);
  const semNota = rec.map((x) => ({ mes: x.mes, f: +x.faturado, n: +x.nf_emitidas, d: +x.faturado - +x.nf_emitidas }));
  const saude = [
    ["Margem de contribuição", pc1(mc), "o que sobra depois de imposto e custo variável", sit(mc >= .7, mc >= .5)],
    ["Margem operacional", pc1(mo), "depois dos custos fixos", sit(mo >= .2, mo >= .05)],
    ["Margem líquida", pc1(ml), `meta para 2027: ${pc1(meta)}`, sit(ml >= meta, ml >= .1)],
    ["Folga sobre o equilíbrio", pc1(pe.margem_seguranca), `empata em ${brl(pe.ponto_equilibrio_receita)} por mês`, sit(pe.margem_seguranca >= .15, pe.margem_seguranca >= 0)],
    ["Vencido há mais de 30 dias", brl(ant), `de ${brl(inad)} vencidos no total`, sit(ant < u.receita_bruta * .03, ant < u.receita_bruta * .1)],
  ];
  $("#view").innerHTML = `${barraMes(meses, sel, aberto ? "Mês atual, ainda aberto: resultado e margens são parciais." : "Mês fechado, pela cópia do Conta Azul.")}<div class="kpis">
      ${kpiM("Faturado no mês", brl(at.faturado), `${n0(at.clientes_faturados)} clientes`)}
      ${kpiM("Recebido no mês", brl(at.recebido), `${brl(at.recebido_atrasados)} eram atrasados`, "ok")}
      ${kpiM("Ticket médio", brl(pe.ticket_medio), `para a meta: ${brl(tkMeta)} por cliente`, "risco")}
      ${kpiM((aberto ? "Resultado parcial de " : "Resultado de ") + comp(sel), brl(u.resultado_liquido), `margem líquida ${pc1(ml)}`, +u.resultado_liquido < 0 ? "atr" : "ok")}
    </div>
    ${card("Saúde do escritório", `Semáforo de ${comp(sel)}${aberto ? ", parcial" : ""}. As faixas são sugestão; ajuste com a diretoria.`, tabela([["Indicador"], ["Valor", "n"], ["O que mostra", "hm"], ["Situação"]], saude.map((s) => `${linFixa}<td class="forte">${s[0]}</td><td class="n">${s[1]}</td><td class="hm fe-wrap">${s[2]}</td><td><span class="pill ${s[3][1]}">${s[3][0]}</span></td></tr>`)))}
    ${card("Faturado e nota fiscal", "Diferença entre o que foi cobrado no Conta Azul e as notas emitidas na competência.", tabela([["Mês"], ["Faturado", "n"], ["Com nota", "n"], ["Sem nota", "n"]], semNota.map((x) => `${linFixa}<td class="forte">${comp(x.mes)}</td><td class="n">${brl(x.f)}</td><td class="n">${brl(x.n)}</td><td class="n" style="${x.d > 0 ? "color:var(--risco-ink)" : ""}">${brl(x.d)}</td></tr>`)))}
    <div class="grade b">${card("Vencido por faixa", "Quanto mais antigo, mais difícil receber.", tabela([["Faixa"], ["Clientes", "n"], ["Valor", "n"]], (d.inad || []).map((x) => `${linFixa}<td class="forte">${esc(x.faixa)}</td><td class="n">${x.clientes}</td><td class="n">${brl(x.valor)}</td></tr>`), "Nada vencido."))}
    ${card("Próximos meses", "A receber já lançado, da projeção de 90 dias. As contas a pagar futuras quase não estão lançadas.", tabela([["Mês"], ["A receber", "n"], ["A pagar", "n"]], (d.proj || []).map((x) => `${linFixa}<td class="forte">${comp(x.mes)}</td><td class="n">${brl(x.a_receber)}</td><td class="n">${x.a_pagar == null ? "não lançado" : brl(x.a_pagar)}</td></tr>`)))}</div>`;
  ligaMes(meses, sel, (m) => { st.finMes = m === mesAtual() ? null : m; MODS.financeiro(); });
}

// ---------------------------------------------------------------- Carteira: resultado por cliente
const CT = { faixa: "" };
async function telaCarteira2() {
  cabecalho("Carteira", "Quanto cada cliente paga, consome e deixa");
  carregandoView(); let d; try { d = await rpcMod("app_cart_resultado"); } catch (e) { return erroView(e); }
  if (st.view !== "carteira") return;
  const ps = d.placar || [], fx = {}; ps.forEach((p) => { const k = p.faixa || "Sem faixa"; fx[k] = (fx[k] || 0) + 1; }); if (CT.faixa && !fx[CT.faixa]) CT.faixa = "";
  const ls = ps.filter((p) => (!CT.faixa || (p.faixa || "Sem faixa") === CT.faixa) && casa(p, ["entidade", "situacao"]));
  const pz = ps.filter((p) => +p.resultado < 0), sem = ps.filter((p) => !(+p.faturado > 0) && +p.horas_mes > 0);
  const cor = { Desligar: "atr", Reajustar: "risco", Manter: "ok" };
  $("#view").innerHTML = `<div class="kpis">
      ${kpiM("Clientes com prejuízo", n0(pz.length), `somam ${brl(pz.reduce((a, p) => a + +p.resultado, 0))} no período`, pz.length ? "atr" : "ok")}
      ${kpiM("Horas sem cobrança", n1(sem.reduce((a, p) => a + +p.horas_mes, 0)) + " h/mês", `em ${n0(sem.length)} entidades`, sem.length ? "risco" : "ok")}
      ${kpiM("Vencido há mais de 30 dias", brl(ps.reduce((a, p) => a + (+p.vencido_30 || 0), 0)), `${n0(ps.filter((p) => +p.vencido_30 > 0).length)} clientes`, "risco")}
    </div>
    ${card("Resultado por cliente", `Período de ${dmy(d.periodo?.inicio)} a ${dmy(d.periodo?.fim)}, do pior para o melhor. Reajuste ou desligamento é decisão da diretoria.`, `<div class="fe-ch"><button class="chip" data-fx="" aria-pressed="${!CT.faixa}">Todos <b>${ps.length}</b></button>${Object.entries(fx).map(([k, n]) => `<button class="chip" data-fx="${esc(k)}" aria-pressed="${CT.faixa === k}">${esc(k)} <b>${n}</b></button>`).join("")}</div>
      ${tabela([["Cliente"], ["Indicação"], ["Honorário", "n hm"], ["Horas/mês", "n hm"], ["R$/hora", "n hm"], ["Empata em", "n hm"], ["Resultado", "n"], ["Fechamento", "hm"]], ls.map((p) => `<tr data-ct="${esc(p.entidade)}" tabindex="0"><td class="forte fe-wrap">${esc(p.entidade)}${+p.vencido_30 > 0 ? `<div class="fe-sub" style="color:var(--atr-ink)">${brl(p.vencido_30)} vencidos</div>` : ""}</td><td>${p.faixa ? `<span class="pill ${cor[p.faixa] || "neu"}">${esc(p.faixa)}</span>` : "—"}</td><td class="n hm">${brl(p.honorario_mensal)}</td><td class="n hm">${n1(p.horas_mes)}</td><td class="n hm">${brl(p.faturado_hora)}</td><td class="n hm">${brl(p.faturado_hora_empate)}</td><td class="n" style="${neg(p.resultado)}">${brl(p.resultado)}</td><td class="hm">${p.estado ? esc((FE_ESTADO[p.estado] || [p.estado])[0]) : "—"}</td></tr>`), "Nenhum cliente com este filtro.")}`)}`;
  $$("[data-fx]").forEach((b) => (b.onclick = () => { CT.faixa = b.dataset.fx; MODS.carteira(); }));
  $$("[data-ct]").forEach((r) => { const ir = () => { const p = ps.find((x) => x.entidade === r.dataset.ct), ms = (d.meses || []).filter((m) => m.entidade === p.entidade);
    gaveta(`<div class="gh"><button class="ib gx" aria-label="Fechar">${I.x}</button><div class="ey">Resultado do cliente</div><h3>${esc(p.entidade)}</h3><div class="gc">${esc(rotulo(p.situacao || ""))}</div></div><div class="gb">
      ${p.observacao ? `<p class="fe-passo">${esc(p.observacao)}</p>` : ""}<p class="fe-passo"><b>Honorário hoje:</b> ${brl(p.honorario_mensal)}<br><b>Honorário para a meta:</b> ${brl(p.honorario_meta)}${p.reajuste_meta > 0 ? ` (reajuste de ${pc1(p.reajuste_meta)})` : ""}</p>
      ${tabela([["Mês"], ["Horas", "n"], ["Além do padrão", "n"], ["Faturado", "n"], ["Resultado", "n"]], ms.map((m) => `${linFixa}<td>${comp(m.mes)}</td><td class="n">${n1(m.horas)}</td><td class="n">${n1(m.horas_excesso)}</td><td class="n">${brl(m.faturado)}</td><td class="n" style="${neg(m.resultado_real)}">${brl(m.resultado_real)}</td></tr>`), "Sem horas no período.")}
      ${p.estado ? `<p class="fe-passo" style="margin-top:18px"><b>Fechamento:</b> ${n0(p.propostas_a_aprovar)} propostas a decidir, ${n0(p.pend_cliente)} itens com o cliente, ${n0(p.pend_equipe)} com a equipe.</p>` : ""}</div>`); };
    r.onclick = ir; r.onkeydown = (e) => { if (e.key === "Enter") ir(); }; });
}

// ---------------------------------------------------------------- Planejamento tributário 2027
// Regras: Simples Anexo III (faixas iguais em 2027/2028); CBS 10,4% + IBS 0,1% em 2027 (Res. SF 61/2026 e LC 214/2025), por fora do preço e sem ISS na base;
// redução de 30% do art. 127 da LC 214/2025 só se a sociedade cumprir os requisitos; ISS de SP 5% fora do Simples.
const PT_FX = [[180000, .06, 0], [360000, .112, 9360], [720000, .135, 17640], [1800000, .16, 35640], [3600000, .21, 125640], [4800000, .33, 648000]];
const PT = { v: null, red: false };
function ptCalc(v, red) {
  const rbt = v.rec * 12, f = PT_FX.find((x) => rbt <= x[0]) || PT_FX[5], al = rbt ? (rbt * f[1] - f[2]) / rbt : 0, das = v.rec * al;
  const cheia = v.cbs / 100, t = cheia * (red ? .7 : 1), iss = v.rec * v.iss / 100, iva = (v.rec - iss) * t / (1 + t), cred = Math.min(v.cred * cheia / (1 + cheia), iva), ivaL = iva - cred;
  const inss = v.clt * 1.1944 * v.cpp / 100 + v.prol * .2, bp = (v.rec - iva) * .32, irP = bp * .15 + Math.max(bp - 20000, 0) * .1, csP = bp * .09;
  const L = v.lucro - iss - ivaL - inss, irR = Math.max(L, 0) * .15 + Math.max(L - 20000, 0) * .1, csR = Math.max(L, 0) * .09;
  const x = (n, l, o) => ({ n, l, o, tot: l.reduce((a, i) => a + i[1], 0) });
  return { al, r: [
    x("Simples, tudo na guia", [["Guia do Simples (" + pc1(al) + ")", das]], "Regime de hoje."),
    x("Simples com CBS e IBS por fora", [["Guia do Simples sem CBS e IBS", das * (1 - .166)], ["CBS e IBS", ivaL]], "Só ajuda quem vende para empresa que aproveita o crédito."),
    x("Lucro Presumido", [["CBS e IBS", ivaL], ["ISS", iss], ["IRPJ e CSLL", irP + csP], ["INSS patronal", inss]], "Imposto sobre lucro presumido de 32%, mesmo com prejuízo."),
    x("Lucro Real", [["CBS e IBS", ivaL], ["ISS", iss], ["IRPJ e CSLL", irR + csR], ["INSS patronal", inss]], "Sem lucro, não paga IRPJ e CSLL. Exige contabilidade completa todo mês."),
  ] };
}
async function telaPlan() {
  cabecalho("Planejamento tributário", "Qual regime pesa menos para a Utarget em 2027");
  carregandoView(); let d; try { d = await rpcMod("app_plan_tributario"); } catch (e) { return erroView(e); }
  if (st.view !== "planejamento") return;
  const b = d.base; ["rec", "lucro", "clt", "prol"].forEach((k) => (b[k] = +b[k] || 0)); PT.v ||= { rec: Math.round(b.rec), lucro: Math.round(b.lucro), clt: Math.round(b.clt), prol: Math.round(b.prol), cred: 0, iss: 5, cpp: 27.8, cbs: 10.5 };
  const cp = (k, r, s) => `<label class="pt-c"><span>${r}</span><input class="inp" type="number" inputmode="decimal" step="${s}" data-pt="${k}" value="${PT.v[k]}"></label>`;
  const s = d.fiscal && +d.fiscal.periodos ? d.fiscal : null, rg = d.regime, tx = (k) => ((d.textos || []).find((t) => t.tipo === k) || {}).texto || "", pontos = (d.textos || []).filter((t) => t.tipo === "ponto");
  $("#view").innerHTML = `
    ${s || rg ? `<section class="card pt-al">${rg ? `<h2>${rg.ano}: ${esc(rg.regime)}</h2><p>Confirmado pela RT em ${dmy(rg.confirmado_em)}. ${esc(rg.observacao || "")}</p>` : ""}${s ? `<p>Pela posição da Receita de ${dmy(s.data)}, há <b>${s.periodos} guias do Simples em aberto</b>, ${brl(s.principal)} de principal e ${brl(s.atualizado)} com multa e juros. ${esc(tx("aviso_divida"))}</p>` : ""}</section>` : ""}
    <section class="card" style="margin-bottom:16px"><div class="sec-h"><div><h2>Imposto por mês em cada regime</h2><p id="pt-res"></p></div></div><div id="pt-r" class="pt-g"></div></section>
    <section class="card" style="margin-bottom:16px"><div class="sec-h"><div><h2>Mude os números</h2><p>Partem da média de ${comp(b.mes_ini)} a ${comp(b.mes_fim)}, com a folha de ${comp(b.folha_mes)}. Valores por mês.</p></div><button class="btn s" id="pt-z">Voltar à média</button></div>
      <div class="pt-f">${cp("rec", "Receita (R$)", 1000)}${cp("lucro", "Lucro antes dos impostos (R$)", 1000)}${cp("clt", "Salários CLT (R$)", 500)}${cp("prol", "Pró-labore (R$)", 500)}${cp("cred", "Compras que dão crédito (R$)", 500)}${cp("iss", "ISS fora do Simples (%)", .5)}${cp("cpp", "INSS patronal sobre salários (%)", .1)}${cp("cbs", "CBS + IBS (%)", .1)}</div>
      <label class="pt-ck"><input type="checkbox" id="pt-rd" ${PT.red ? "checked" : ""}> Aplicar a redução de 30% das profissões regulamentadas</label>
      <p class="fe-sub">${esc(tx("nota_reducao"))}</p></section>
    ${s && s.guias.length ? card("Guias do Simples em aberto", `Posição de ${dmy(s.data)}. A guia mais nova entra pelo extrato, ainda sem multa e juros.`, tabela([["Mês"], ["Vencimento", "hm"], ["Principal", "n"], ["Multa e juros", "n hm"], ["Total", "n"]], s.guias.map((g) => `${linFixa}<td class="forte">${comp(g.pa)}</td><td class="hm">${g.vencimento ? dmy(g.vencimento) : "ver extrato"}</td><td class="n">R$ ${fe2(g.principal)}</td><td class="n hm">R$ ${fe2(g.total - g.principal)}</td><td class="n">R$ ${fe2(g.total)}</td></tr>`))) : ""}
    ${card("O que muda até 2033", "A conta acima vale para 2027. Os anos seguintes dependem de alíquotas ainda não fixadas.", tabela([["Ano"], ["O que acontece"], ["Efeito na Utarget"]], [["2027", "CBS substitui PIS e Cofins. IBS de 0,1%.", "No Simples, a guia não muda de valor nesta faixa."], ["2029 a 2032", "ISS diminui aos poucos e o IBS sobe.", "Fora do Simples, o imposto sobre a receita tende a subir. Alíquota a confirmar."], ["2033", "ISS acaba. Ficam CBS e IBS.", "Refazer a conta com as alíquotas publicadas."]].map((r) => `${linFixa}<td class="forte">${r[0]}</td><td class="fe-wrap">${r[1]}</td><td class="fe-wrap">${r[2]}</td></tr>`)))}
    ${pontos.length ? card("O que a RT precisa confirmar", "Cada resposta pode mudar o resultado.", tabela([["Ponto"], ["Por que importa"]], pontos.map((t) => `${linFixa}<td class="forte fe-wrap">${esc(t.titulo)}</td><td class="fe-wrap">${esc(t.texto)}</td></tr>`))) : ""}`;
  const pinta = () => {
    const c = ptCalc(PT.v, PT.red), o = [...c.r].sort((a, z) => a.tot - z.tot), max = o[3].tot || 1, fora = [c.r[2], c.r[3]].sort((a, z) => a.tot - z.tot);
    $("#pt-res").innerHTML = `<b>${esc(o[0].n)}</b> é o menor: ${brl(o[0].tot)} por mês. Fora do Simples, o menor é ${esc(fora[0].n)}, com ${brl(fora[0].tot)}: ${brl((fora[0].tot - o[0].tot) * 12)} a mais por ano.`;
    $("#pt-r").innerHTML = o.map((x) => `<div class="pt-l"><div><b>${x.n}</b><div class="fe-sub">${x.o}</div></div><div class="pt-b"><i style="width:${100 * x.tot / max}%;background:var(${x === o[0] ? "--c-ok" : "--ink3"})"></i></div><div class="num pt-t"><b>${brl(x.tot)}</b><div class="fe-sub">${pc1(x.tot / PT.v.rec)} da receita</div></div><div class="pt-d">${x.l.map((i) => `<span>${i[0]} <b class="num">${brl(i[1])}</b></span>`).join("")}</div></div>`).join("");
  };
  $$("[data-pt]").forEach((i) => (i.oninput = () => { PT.v[i.dataset.pt] = +i.value || 0; pinta(); }));
  $("#pt-rd").onchange = (e) => { PT.red = e.target.checked; pinta(); };
  $("#pt-z").onclick = () => { PT.v = null; PT.red = false; telaPlan(); };
  pinta();
}
Object.assign(I, { planejamento: I.financeiro || I.lista });
Object.assign(MODS, { planejamento: telaPlan });

// Diretoria: Carteira e Financeiro ganham uma segunda aba. Os outros perfis continuam vendo a tela de sempre.
const GA = { carteira: "a", financeiro: "a" };
function abasGestao(mod, nomes) {
  if (st.eu?.papel !== "admin" || st.view !== mod) return;
  $("#view").insertAdjacentHTML("afterbegin", `<div class="fe-abas" role="tablist">${nomes.map((n, i) => `<button role="tab" data-ga="${"ab"[i]}" aria-selected="${GA[mod] === "ab"[i]}">${n}</button>`).join("")}</div>`);
  $$("[data-ga]").forEach((b) => (b.onclick = () => { GA[mod] = b.dataset.ga; MODS[mod](); }));
}
{
  const cart = MODS.carteira, fin = MODS.financeiro, dir = (m) => st.eu?.papel === "admin" && GA[m] === "b";
  const nomes = { carteira: ["Situação", "Resultado por cliente"], financeiro: ["Caixa e contas", "Saúde do escritório"] };
  MODS.carteira = async () => { if (!dir("carteira")) return cart(); await telaCarteira2(); abasGestao("carteira", nomes.carteira); };
  MODS.financeiro = async () => { if (!dir("financeiro")) { await fin(); } else { await telaFinanceiro2(); } abasGestao("financeiro", nomes.financeiro); };
}
