// Cockpit Utarget — módulos por perfil (19/11/2026).
// Cada módulo lê uma RPC security definer no utarget-dados (app_mod_*), que confere o acesso no banco (app_pode).
// O menu vem de app_meus_modulos(): o que aparece aqui é o que o banco libera, não o que a tela esconde.

const MODS = {}; // codigo -> { nome, ico, render }
const cacheMod = {};
const brl = (v) => (v == null ? "—" : Number(v).toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }));
const n0 = (v) => (v == null ? "—" : Number(v).toLocaleString("pt-BR", { maximumFractionDigits: 0 }));
const n1 = (v) => (v == null ? "—" : Number(v).toLocaleString("pt-BR", { maximumFractionDigits: 1 }));
const dmy = (iso) => (iso ? String(iso).slice(8, 10) + "/" + String(iso).slice(5, 7) + "/" + String(iso).slice(0, 4) : "—");
const quando = (ts) => (ts ? new Date(ts).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : "—");
const ROT = { atencao: "Atenção", critico: "Crítico", vencido: "Vencido", vigente: "Vigente", ok: "OK", vermelho: "Vermelho", amarelo: "Amarelo", verde: "Verde",
  reconsultar: "Reconsultar", consta: "Consta", nada_consta: "Nada consta", validade_a_confirmar: "Validade a confirmar", prazo_a_confirmar: "Prazo a confirmar",
  sem_diretoria_registrada: "Sem diretoria registrada", vence_90d: "Vence em 90 dias", vence_180d: "Vence em 180 dias", em_disputa: "Em disputa", a_confirmar: "A confirmar",
  confirmado: "Confirmado", mandato_vencido: "mandato vencido", mandato_nao_comprovado: "mandato não comprovado", mandato_em_disputa: "mandato em disputa",
  certificacao_ausente: "certificação ausente", cnae_incompativel: "CNAE incompatível", omissao_receita: "omissão na Receita", divida_ativa: "dívida ativa",
  parcelamento: "parcelamento", outro: "outro", sem_apontamento: "Sem apontamento", bloqueado: "Bloqueado", alto: "Alto", medio: "Médio", baixo: "Baixo",
  sem_encaixe: "Sem encaixe", proposta_enviada: "Proposta enviada", aprovada: "Aprovada", cliente: "Cliente", suspenso: "Suspenso", busca_organica: "Busca orgânica",
  indicacao: "Indicação", ok_sem_prazo: "OK (sem prazo)", whatsapp: "WhatsApp", site: "Site", atencao_: "Atenção" };
const rotulo = (s) => (s == null ? "—" : ROT[s] ? ROT[s].replace(/^\p{Ll}/u, (c) => c.toUpperCase()) : String(s).replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase()));
const humano = (txt) => String(txt ?? "").replace(/\b[a-z]+(?:_[a-z0-9]+)+\b/g, (k) => ROT[k] || k.replace(/_/g, " ")).replace(/,(?=\S)/g, ", ");
const SEMAF = {
  atr: ["vencido", "vermelho", "consta", "critico", "em_disputa", "bloqueado", "crítico"],
  risco: ["atencao", "amarelo", "reconsultar", "vence_90d", "validade_a_confirmar", "prazo_a_confirmar", "sem_diretoria_registrada", "vence_180d", "atenção", "sem_apontamento"],
  ok: ["ok", "verde", "vigente", "ok_sem_prazo", "nada_consta"],
};
const clsSem = (s) => (SEMAF.atr.includes(s) ? "atr" : SEMAF.risco.includes(s) ? "risco" : SEMAF.ok.includes(s) ? "ok" : "neu");
const pillSem = (s, txt) => (s ? `<span class="pill ${clsSem(s)}">${esc(txt || rotulo(s))}</span>` : '<span class="pill neu">—</span>');
const temMod = (c) => (st.mods || []).some((m) => m.codigo === c);
// Linha que fecha cada tela com a ação do momento (posição serial e pico-final)
const linhaAgora = (html) => (html ? `<div class="agora"><span class="ag-r">Agora</span><span>${html}</span></div>` : "");
const nivelMod = (c) => (st.mods || []).find((m) => m.codigo === c)?.nivel;
const qMod = () => (st.f.q || "").trim().toLowerCase();
const casa = (o, campos) => !qMod() || campos.some((k) => String(o[k] ?? "").toLowerCase().includes(qMod()));

async function rpcMod(nome, args, forcar) {
  const k = nome + JSON.stringify(args || {});
  if (!forcar && cacheMod[k] && Date.now() - cacheMod[k].em < 60000) return cacheMod[k].d;
  const { data, error } = await sb.rpc(nome, args || {});
  if (error) throw new Error(error.message);
  cacheMod[k] = { d: data, em: Date.now() };
  return data;
}
function limpaCacheMod() { Object.keys(cacheMod).forEach((k) => delete cacheMod[k]); }
function erroView(e) { if (st.quieto) return; $("#view").innerHTML = `<div class="vazio"><h3>Não carregou</h3><div>${esc(e.message || e)}</div></div>`; }
function carregandoView() { if (st.quieto) return; $("#view").innerHTML = `<div class="kpis">${'<div class="sk" style="height:104px"></div>'.repeat(4)}</div><div class="sk" style="height:360px"></div>`; }
const kpiM = (rot, v, sub, c, alvo) => `<button class="kpi" ${alvo ? `data-ir="${alvo}"` : 'tabindex="-1" style="cursor:default"'}><div class="r">${c ? `<i style="background:var(--c-${c})"></i>` : ""}${rot}</div><div class="v">${v}</div><div class="s">${sub || "&nbsp;"}</div>${alvo ? `<span class="seta">${I.seta}</span>` : ""}</button>`;
// Seletor de mês (26/12/2026): sem escolha, a tela acompanha o mês corrente; a escolha vale até sair do app.
const mesAtual = () => hojeISO().slice(0, 7) + "-01";
const m10 = (x) => String(x || "").slice(0, 10);
const barraMes = (meses, sel, nota = "", sem = []) => { const i = meses.indexOf(sel); return `<div class="mes-b"><div class="mes-n"><button class="ib" data-mv="-1" aria-label="Mês anterior" ${i <= 0 ? "disabled" : ""}>‹</button>
  <select class="inp" id="mes-s" aria-label="Mês exibido">${sem.concat([...meses].reverse()).map((m) => `<option value="${m}" ${m === sel ? "selected" : ""} ${sem.includes(m) ? "disabled" : ""}>${comp(m)}${sem.includes(m) ? " (sem horas ainda)" : m === mesAtual() ? " (mês atual)" : ""}</option>`).join("")}</select>
  <button class="ib" data-mv="1" aria-label="Próximo mês" ${i >= meses.length - 1 ? "disabled" : ""}>›</button></div><span class="mes-t">${nota}</span></div>`; };
function ligaMes(meses, sel, troca) {
  const s = $("#mes-s"); if (!s) return; s.onchange = () => troca(s.value);
  $$("[data-mv]").forEach((b) => (b.onclick = () => { const m = meses[meses.indexOf(sel) + +b.dataset.mv]; if (m) troca(m); }));
}
// Margem e Financeiro se atualizam sozinhas ao voltar para a aba e a cada 10 minutos, sem piscar nem perder a rolagem
async function atualizaQuieto() {
  if (!["margem", "financeiro"].includes(st.view) || st.quieto || $(".gav") || document.activeElement?.id === "mes-s" || !MODS[st.view]) return;
  st.quieto = true; const y = window.scrollY; limpaCacheMod();
  try { await MODS[st.view](); window.scrollTo(0, y); } finally { st.quieto = false; }
}
function ligaIr(r = document) { $$("[data-ir]", r).forEach((b) => (b.onclick = () => irPara(b.dataset.ir))); $$("[data-ent]", r).forEach((b) => (b.onclick = (e) => { e.stopPropagation(); fichaEntidade(b.dataset.ent); })); }
const segV = (id, ops, atual) => `<div class="mini-seg" role="group">${ops.map(([k, n]) => `<button data-seg="${id}" data-k="${k}" aria-pressed="${atual === k}">${n}</button>`).join("")}</div>`;
const tabela = (cab, linhas, vazio = "Nada por aqui.") => linhas.length
  ? `<div class="tbw"><table class="tb"><thead><tr>${cab.map((c) => `<th class="${c[1] || ""}">${c[0]}</th>`).join("")}</tr></thead><tbody>${linhas.join("")}</tbody></table></div>`
  : `<div class="vazio-g">${vazio}</div>`;

// ---------------------------------------------------------------- ícones dos módulos
Object.assign(I, {
  inicio: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>',
  carteira: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18"/></svg>',
  legalizacao: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/></svg>',
  captacao: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/></svg>',
  comercial: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 5h18l-7 8v6l-4 2v-8z"/></svg>',
  atendimento: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8.5 8.5 0 0 1-12.6 7.4L3 21l1.6-5.2A8.5 8.5 0 1 1 21 12z"/></svg>',
  financeiro: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v20M17 6.5c-.8-1.3-2.6-2-5-2-3 0-4.5 1.4-4.5 3.2 0 4.3 9.5 2.3 9.5 6.8 0 2-1.7 3.5-5 3.5-2.6 0-4.4-.9-5.2-2.3"/></svg>',
  margem: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 20h18M6 16l4-5 3 3 5-7"/><path d="M15 7h3v3"/></svg>',
  equipe: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.2c2.8.3 5 2.6 5 5.8"/></svg>',
  fechamento: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="18" rx="1"/><path d="M8 8h8M8 12h8M8 16h5"/><path d="M15 16l1.5 1.5L19 15"/></svg>',
  acessos: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.5 3.3-5.5 6.5-5.5s5.9 2 6.5 5.5"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18.5 14.8c1.7.8 2.8 2.6 3 5.2"/></svg>',
  menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
});


// ---------------------------------------------------------------- camada de BI: gráficos em SVG/HTML (paleta validada, tooltips)
const DEPS = ["Contábil", "DP", "BPO", "Legalização", "Fiscal"];
const DEPC = { "Contábil": "var(--s1)", "DP": "var(--s2)", "BPO": "var(--s3)", "Legalização": "var(--s4)", "Fiscal": "var(--s5)" };
const STC = { critico: "var(--c-atr)", atencao: "var(--c-risco)", ok: "var(--ok-ink)", sem_apontamento: "var(--s-neu)" };
const kbrl = (v) => { const a = Math.abs(+v || 0), sg = v < 0 ? "−" : ""; return a >= 1000 ? `${sg}R$ ${(a / 1000).toLocaleString("pt-BR", { maximumFractionDigits: a >= 10000 ? 0 : 1 })} mil` : `${sg}R$ ${a.toLocaleString("pt-BR", { maximumFractionDigits: 0 })}`; };
const legenda = (itens) => `<div class="leg2">${itens.map(([r, c, t]) => `<span>${t === "ln" ? `<i class="ln" style="border-color:${c}"></i>` : `<i style="background:${c}"></i>`}${esc(r)}</span>`).join("")}</div>`;
const tipAttr = (html) => `data-tip="${esc(html)}"`;
function ligaTips(root = document) { $$("[data-tip]", root).forEach((el) => { el.onmousemove = (e) => dica(e, el.dataset.tip); el.onmouseleave = () => dica(); }); }

// cascata: [{rot, v (positivo = soma, negativo = subtrai), cor, total:true}]
function vizCascata(passos, H = 250) {
  const W = 680, pl = 8, pr = 8, pt = 26, pb = 40, n = passos.length, bw = (W - pl - pr) / n;
  let acc = 0; const barras = passos.map((p) => { let y0, y1; if (p.total) { y0 = 0; y1 = p.v; acc = p.v; } else { y0 = acc; y1 = acc + p.v; acc = y1; } return { ...p, y0, y1 }; });
  const mx = Math.max(...barras.map((b) => Math.max(b.y0, b.y1))), mn = Math.min(0, ...barras.map((b) => Math.min(b.y0, b.y1)));
  const Y = (v) => pt + (H - pt - pb) * (1 - (v - mn) / (mx - mn || 1));
  return `<svg class="viz" viewBox="0 0 ${W} ${H}" role="img" aria-label="Cascata de resultado">
    <line class="ax" x1="${pl}" x2="${W - pr}" y1="${Y(0)}" y2="${Y(0)}"/>
    ${(() => { let pvy = -99; return barras.map((b, i) => { const x = pl + i * bw + bw * 0.16, w = bw * 0.68, ya = Y(Math.max(b.y0, b.y1)), yb = Y(Math.min(b.y0, b.y1)), h = Math.max(2, yb - ya);
      const vy = !b.total && Math.abs(ya - 7 - pvy) < 12 && yb + 14 < H - pb ? yb + 14 : ya - 7; pvy = vy;
      const lig = i < n - 1 ? `<line x1="${x + w}" x2="${x + bw}" y1="${Y(b.y1)}" y2="${Y(b.y1)}" stroke="var(--ink3)" stroke-width="1" stroke-dasharray="2 3"/>` : "";
      return `<g ${tipAttr(`<div class="tt">${esc(b.rot)}</div>${tipLinha(b.cor, b.total ? "Valor" : b.v < 0 ? "Custo" : "Soma", brl(Math.abs(b.v)))}${b.sub ? `<div style="font-size:11.5px;color:var(--ink3);margin-top:4px">${esc(b.sub)}</div>` : ""}`)}>
        <rect x="${x}" y="${ya}" width="${w}" height="${h}" rx="4" fill="${b.cor}"/>${lig}
        <text class="vl" x="${x + w / 2}" y="${vy}" text-anchor="middle">${kbrl(b.v)}</text>
        <text x="${x + w / 2}" y="${H - pb + 16}" text-anchor="middle">${esc(b.rot)}</text>
        ${b.rot2 ? `<text x="${x + w / 2}" y="${H - pb + 30}" text-anchor="middle">${esc(b.rot2)}</text>` : ""}
        <rect class="hit" x="${pl + i * bw}" y="${pt - 20}" width="${bw}" height="${H - pt - pb + 40}"/></g>`; }).join(""); })()}
  </svg>`;
}

// dispersão log × log com linhas de referência
function vizDispersao(pts, { das = 11, alvo = 40, H = 330 } = {}) {
  const W = 680, pl = 58, pr = 14, pt = 14, pb = 40;
  const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
  const lo = Math.pow(10, Math.floor(Math.log10(Math.max(50, Math.min(...xs, ...ys) * 0.8)))), hi = Math.pow(10, Math.ceil(Math.log10(Math.max(...xs, ...ys) * 1.15)));
  const L = (v) => Math.log10(Math.max(v, lo)), X = (v) => pl + (W - pl - pr) * (L(v) - L(lo)) / (L(hi) - L(lo)), Y = (v) => pt + (H - pt - pb) * (1 - (L(v) - L(lo)) / (L(hi) - L(lo)));
  const ticks = []; for (let t = lo; t <= hi; t *= 10) ticks.push(t);
  const k1 = 1 - das / 100, k2 = 1 - das / 100 - alvo / 100; // tributos no custo: alvo medido sobre o honorário cheio
  const linha = (k, cor, rot) => { const x1 = lo, x2 = hi; const y1 = x1 * k, y2 = x2 * k; return `<line class="ref" x1="${X(x1)}" y1="${Y(y1)}" x2="${X(x2)}" y2="${Y(y2)}" stroke="${cor}"/><text x="${X(x2) - 4}" y="${Y(y2) + 14}" text-anchor="end" style="fill:${cor};font-weight:700">${rot}</text>`; };
  const rmax = Math.max(...pts.map((p) => p.r || 1));
  const ord = [...pts].sort((a, b) => (b.r || 0) - (a.r || 0));
  const rot = new Set(ord.filter((p) => p.st === "critico").map((p) => p.id).concat([...pts].sort((a, b) => b.x - a.x).slice(0, 4).map((p) => p.id)));
  return `<svg class="viz" viewBox="0 0 ${W} ${H}" role="img" aria-label="Honorário por custo de servir">
    ${ticks.map((t) => `<line class="gr" x1="${X(t)}" x2="${X(t)}" y1="${pt}" y2="${H - pb}"/><line class="gr" x1="${pl}" x2="${W - pr}" y1="${Y(t)}" y2="${Y(t)}"/><text x="${X(t)}" y="${H - pb + 16}" text-anchor="middle">${kbrl(t)}</text><text x="${pl - 8}" y="${Y(t) + 4}" text-anchor="end">${kbrl(t)}</text>`).join("")}
    <text x="${(W + pl) / 2}" y="${H - 4}" text-anchor="middle" style="font-weight:600">Honorário mensal (escala log)</text>
    <text transform="translate(12 ${(H - pb + pt) / 2}) rotate(-90)" text-anchor="middle" style="font-weight:600">Custo de servir</text>
    ${linha(k1, "var(--c-atr)", "empate")}${linha(k2, "var(--ok-ink)", `margem ${alvo}%`)}
    ${ord.map((p) => { const r = 4 + 12 * Math.sqrt((p.r || 0) / rmax); return `<g ${tipAttr(p.tip)} data-pt="${esc(p.id)}" style="cursor:pointer"><circle cx="${X(p.x)}" cy="${Y(p.y)}" r="${r}" fill="${STC[p.st] || "var(--s-neu)"}" fill-opacity=".78" stroke="var(--sup)" stroke-width="2"/><circle class="hit" cx="${X(p.x)}" cy="${Y(p.y)}" r="${Math.max(r, 10)}"/>${rot.has(p.id) ? `<text class="vl" x="${X(p.x) + r + 4}" y="${Y(p.y) + 4}">${esc(p.id)}</text>` : ""}</g>`; }).join("")}
  </svg>`;
}

// barras empilhadas horizontais com marcador
function vizEmpilhadas(linhas, chaves, cores, { marcador = "marcador", fmt = kbrl } = {}) {
  const mx = Math.max(1, ...linhas.map((l) => Math.max(l.total, l[marcador] || 0)));
  return `<div class="sb">${linhas.map((l) => `<div class="sb-r" ${l.attr || ""}>
      <span class="nm" title="${esc(l.rot)}">${esc(l.rot)}</span>
      <span class="tr2">${chaves.filter((k) => l.partes[k] > 0).map((k) => `<i style="width:${(100 * l.partes[k]) / mx}%;background:${cores[k]}" ${tipAttr(`<div class="tt">${esc(l.rot)} · ${esc(k)}</div>${tipLinha(cores[k], k, brl(l.partes[k]))}${l.extra?.[k] ? `<div style="font-size:11.5px;color:var(--ink3);margin-top:4px">${esc(l.extra[k])}</div>` : ""}`)}></i>`).join("")}
        ${l[marcador] ? `<span class="mk" style="left:${(100 * l[marcador]) / mx}%" ${tipAttr(`<div class="tt">${esc(l.rot)}</div>${tipLinha("var(--ink)", "Receita líquida", brl(l[marcador]))}`)}></span>` : ""}</span>
      <span class="vv">${l.valor}<small>${l.valor2 || ""}</small></span></div>`).join("")}</div>`;
}

// barras horizontais simples ou em duas partes
function vizBarras(linhas, { fmt = (v) => n0(v), max } = {}) {
  const mx = max || Math.max(1, ...linhas.map((l) => (l.partes || [{ v: l.v }]).reduce((a, p) => a + p.v, 0)));
  return `<div class="hb">${linhas.map((l) => { const ps = l.partes || [{ v: l.v, cor: l.cor || "var(--s1)", rot: l.rot }];
    return `<div class="hb-r" ${l.attr || ""}><span class="nm" title="${esc(l.rot)}">${esc(l.rot)}</span><span class="tr2">${ps.filter((x) => x.v > 0).map((x) => `<i style="width:${(100 * x.v) / mx}%;background:${x.cor}" ${tipAttr(`<div class="tt">${esc(l.rot)}</div>${tipLinha(x.cor, x.rot || l.rot, fmt(x.v))}`)}></i>`).join("")}</span><span class="vv">${l.valor ?? fmt(ps.reduce((a, x) => a + x.v, 0))}</span></div>`; }).join("")}</div>`;
}


// colunas empilhadas (categorias no eixo x)
function vizColunas(cols, chaves, cores, { H = 210, destaque, W = 680 } = {}) {
  const pl = 30, pr = 6, pt = 18, pb = 34, n = cols.length, bw = (W - pl - pr) / n;
  const mx = Math.max(1, ...cols.map((c) => chaves.reduce((a, k) => a + (c.partes[k] || 0), 0)));
  const Y = (v) => pt + (H - pt - pb) * (1 - v / mx), step = Math.max(1, Math.ceil(mx / 4));
  const ticks = []; for (let t = 0; t <= mx; t += step) ticks.push(t);
  return `<svg class="viz" viewBox="0 0 ${W} ${H}" role="img">
    ${ticks.map((t) => `<line class="gr" x1="${pl}" x2="${W - pr}" y1="${Y(t)}" y2="${Y(t)}"/><text x="${pl - 6}" y="${Y(t) + 4}" text-anchor="end">${t}</text>`).join("")}
    ${cols.map((c, i) => { let acc = 0; const x = pl + i * bw + bw * 0.18, w = bw * 0.64, tot = chaves.reduce((a, k) => a + (c.partes[k] || 0), 0);
      const segs = chaves.filter((k) => c.partes[k] > 0).map((k, j, arr) => { const y1 = Y(acc + c.partes[k]), y0 = Y(acc); acc += c.partes[k]; const top = j === arr.length - 1;
        return `<rect x="${x}" y="${y1}" width="${w}" height="${Math.max(1, y0 - y1 - (j ? 2 : 0))}" ${top ? 'rx="4"' : ""} fill="${cores[k]}"/>${top ? `<rect x="${x}" y="${y1 + 4}" width="${w}" height="${Math.max(0, y0 - y1 - 4 - (j ? 2 : 0))}" fill="${cores[k]}"/>` : ""}`; }).join("");
      return `<g ${tipAttr(`<div class="tt">${esc(c.tit || c.rot)}</div>${chaves.filter((k) => c.partes[k]).map((k) => tipLinha(cores[k], k, n0(c.partes[k]))).join("")}${c.lista ? `<div style="font-size:11.5px;color:var(--ink3);margin-top:4px;max-width:260px">${esc(c.lista)}</div>` : ""}`)}>${segs}
        ${tot ? `<text class="vl" x="${x + w / 2}" y="${Y(tot) - 6}" text-anchor="middle">${tot}</text>` : ""}
        <text x="${x + w / 2}" y="${H - pb + 16}" text-anchor="middle" style="${c.rot === destaque ? "font-weight:700;fill:var(--c-atr)" : ""}">${esc(c.rot)}</text>
        <rect class="hit" x="${pl + i * bw}" y="${pt}" width="${bw}" height="${H - pt - pb}"/></g>`; }).join("")}
  </svg>`;
}

// ---------------------------------------------------------------- INÍCIO: "Precisa de você" + pulso por módulo
async function telaInicio() {
  const hoje = hojeISO();
  const h = +new Date().toLocaleString("en-US", { timeZone: "America/Sao_Paulo", hour: "numeric", hour12: false });
  cabecalho("Início", extenso(hoje));
  const outros = (st.mods || []).filter((x) => !["tarefas", "acessos", "portal"].includes(x.codigo));
  $("#view").innerHTML = `
    <div class="ini-h"><div><h2>${h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite"}, ${esc(limpa(st.eu.nome).split(" ")[0])}.</h2><p id="ini-frase">Juntando o que pede atenção nas suas áreas…</p></div>
      <button class="btn p" id="ini-go" hidden>Resolver o mais grave</button></div>
    <div class="ini">
      <section class="card ini-f"><div class="sec-h"><div><h2>Precisa de você</h2><p>Do mais grave ao menos grave. Clique para ir direto ao item.</p></div></div>
        <div id="feed"><div class="sk" style="height:260px"></div></div></section>
      <aside class="ini-p"><div class="ini-pt">Pulso</div><div id="pulso">
        ${temMod("tarefas") ? `<button class="pl" data-ir="gclick" id="pl-gclick"><span class="pn"><i class="sk" style="display:block;width:34px;height:24px"></i></span><span class="pr"><b>Atrasadas só minhas</b><small>carregando do G-Click…</small></span></button>` : ""}
        ${outros.map((x) => `<button class="pl" data-ir="${x.codigo}" id="pl-${x.codigo}"><span class="pn"><i class="sk" style="display:block;width:34px;height:24px"></i></span><span class="pr"><b>${esc(x.nome)}</b><small>carregando…</small></span></button>`).join("")}
      </div></aside>
    </div>`;
  ligaIr();
  let itens = [];
  const gSem = { feitas: null, multa: null }; // progresso da semana no G-Click (efeito Zeigarnik)
  const pulso = (cod, n, sub, cls) => { const b = $(`#pl-${cod}`); if (b) { $(".pn", b).className = "pn " + (cls ? "t-" + cls : ""); $(".pn", b).textContent = n; $("small", b).textContent = sub; b.classList.toggle("pl-zero", !cls && (n === 0 || n === "—")); } };
  const fontes = {
    // Gestão: alertas do G-Click que ninguém pegou (Jean, 26/12/2026). Vai sempre no topo; o detalhe fica em Meu painel, aba Equipe.
    ...(alVe() ? { minhas: async () => { const d = await rpcMod("app_alertas_parados"), n = d.l.filter((x) => alSem(x) || (d.decide && x.s === "cancelar")).length;
      pulso("minhas", n, `${plural(n, "alerta parado pede", "alertas parados pedem")} decisão`, n ? "atr" : "");
      if (n) itens.push({ topo: 1, sev: 0, mod: "Alertas", tit: `${plural(n, "alerta parado", "alertas parados")} no G-Click`, ctx: "Definir quem cuida e o prazo, ou pedir cancelamento", acao: () => { TA.g = ""; irPara("minhas"); } }); } } : {}),
    gclick: async () => { const d = await rpcMod("app_mod_gclick"); const ab = d.tarefas.filter((t) => t.ab && t.minha);
      const atr = ab.filter((t) => t.venc && t.venc < hoje), v7 = ab.filter((t) => t.venc && t.venc >= hoje && diff(t.venc, hoje) <= 7);
      const vai = (chip) => () => { st.escopo = "minhas"; ls.set("escopo", "minhas"); st.fg = { ...(st.fg || { dep: "", resp: "", cli: "", cat: "todas", lim: 40 }), chip, dep: "", resp: "", cli: "" }; casca(); irPara("gclick"); };
      const multa = [...atr, ...v7].filter((t) => t.multa);
      const soMinhas = atr.filter((t) => (t.resp_ativos || []).length <= 1); // Lei de Tesler: separa o que divide com a equipe
      pulso("gclick", soMinhas.length, `${atr.length - soMinhas.length} atrasadas divididas com a equipe · ${ab.length} abertas no G-Click`, multa.length ? "atr" : soMinhas.length ? "risco" : "");
      const baseE = st.escopo === "minhas" ? d.tarefas.filter((t) => t.minha) : d.tarefas;
      const dow = new Date(hoje + "T12:00:00Z").getUTCDay(), segunda = addD(hoje, -((dow + 6) % 7));
      gSem.feitas = baseE.filter((t) => !t.ab && t.conc && t.conc >= segunda && ["Concluída", "Finalizada", "Retificada"].includes(t.st)).length;
      gSem.multa = baseE.filter((t) => t.ab && t.multa && t.venc && t.venc <= addD(hoje, 7)).length;
      multa.slice(0, 4).forEach((t) => itens.push({ sev: 0, mod: "Prazos", tit: `${t.nome} · ${t.cli || "sem cliente"}`, ctx: t.venc < hoje ? `venceu ${dm(t.venc)} · gera multa` : `vence ${dm(t.venc)} · gera multa`, acao: vai("multa") }));
      const recentes = atr.filter((t) => !t.multa && diff(hoje, t.venc) <= 30);
      if (recentes.length) itens.push({ sev: 1, mod: "Prazos", tit: `${plural(recentes.length, "tarefa sua atrasou", "tarefas suas atrasaram")} nos últimos 30 dias`, ctx: topN(recentes, (t) => t.nome, 3).map((o) => `${o.k} (${o.n})`).join(" · "), acao: vai("atr") });
      const velhas = atr.length - recentes.length - atr.filter((t) => t.multa && diff(hoje, t.venc) <= 30).length;
      if (velhas > 0) itens.push({ sev: 2, mod: "Prazos", tit: `${plural(velhas, "tarefa vencida", "tarefas vencidas")} há mais de 30 dias`, ctx: "Conferir se foram entregues e ficaram sem baixa no G-Click", acao: vai("atr") }); },
    carteira: async () => { const d = (await rpcMod("app_mod_carteira")).filter((x) => x.segmento === "osc");
      const atr = d.filter((x) => x.atr > 0), verm = d.filter((x) => x.semaforo === "vermelho");
      pulso("carteira", verm.length, `OSCs com trilha vermelha de ${d.length}`, verm.length ? "atr" : "");
      if (atr.length) itens.push({ sev: 2, mod: "Carteira", tit: `${plural(atr.length, "cliente com tarefa atrasada", "clientes com tarefa atrasada")}`, ctx: atr.slice(0, 5).map((x) => x.sigla).join(", ") + (atr.length > 5 ? "…" : ""), acao: () => { st.fc = { chip: "atr", seg: "osc" }; irPara("carteira"); } }); },
    legalizacao: async () => { const d = await rpcMod("app_mod_legalizacao");
      const cv = d.certificacoes.filter((c) => ["vencido", "critico"].includes(c.semaforo)), mv = d.mandatos.filter((c) => ["vencido", "em_disputa", "vence_90d"].includes(c.situacao));
      pulso("legalizacao", cv.length + mv.length, `${plural(cv.length, "certificação", "certificações")} · ${plural(mv.length, "mandato", "mandatos")} em alerta`, cv.length + mv.length ? "atr" : "");
      cv.forEach((c) => itens.push({ sev: c.semaforo === "vencido" ? 0 : 1, mod: "Legalização", tit: `${c.tipo} ${c.semaforo === "vencido" ? "vencida" : "vence em " + c.dias + " dias"}`, ctx: `${c.sigla} · validade ${dmy(c.validade)}`, acao: () => fichaEntidade(c.entidade_id) }));
      mv.forEach((x) => itens.push({ sev: x.situacao === "vence_90d" ? 2 : 0, mod: "Legalização", tit: `Mandato ${x.situacao === "vence_90d" ? "vence em até 90 dias" : x.situacao === "em_disputa" ? "em disputa" : "vencido"}`, ctx: `${x.sigla}${x.fim ? " · fim " + dmy(x.fim) : ""}`, acao: () => fichaEntidade(x.entidade_id) })); },
    captacao: async () => { const d = await rpcMod("app_mod_captacao");
      const ad = d.janelas.map((j) => ({ ...j, bons: j.oscs.filter((o) => ["alto", "medio"].includes(o.encaixe)) })).filter((j) => j.bons.length);
      const q = ad.filter((j) => j.dias_para_fechar != null && j.dias_para_fechar <= 15);
      pulso("captacao", q.length, `editais com OSC aderente fecham em 15 dias`, q.length ? "risco" : "");
      q.forEach((j) => itens.push({ sev: j.dias_para_fechar <= 7 ? 1 : 2, mod: "Captação", tit: j.titulo.replace(/\s*—\s*objeto a confirmar/, ""), ctx: `fecha ${dm(j.fecha)} (${j.dias_para_fechar}d) · ${j.bons.slice(0, 4).map((o) => o.sigla).join(", ")}${j.bons.length > 4 ? " +" + (j.bons.length - 4) : ""}`, acao: () => irPara("captacao") })); },
    comercial: async () => { const d = await rpcMod("app_mod_comercial"); const ab = d.deals.filter((x) => !x.contrato_em && !x.perdido_em);
      const parados = ab.filter((x) => x.ultimo_evento && diff(hoje, x.ultimo_evento) > 14);
      pulso("comercial", ab.length, `negócios em aberto · ${parados.length} sem movimento há 14 dias`, "");
      if (parados.length) itens.push({ sev: 2, mod: "Comercial", tit: `${plural(parados.length, "proposta parada", "propostas paradas")} há mais de 14 dias`, ctx: parados.slice(0, 5).map((x) => x.deal).join(", "), acao: () => irPara("comercial") }); },
    atendimento: async () => { const d = await rpcMod("app_mod_atendimento"); const par = d.setores.reduce((a, s) => a + s.parados_24h, 0);
      pulso("atendimento", par, `conversas paradas há mais de 24h úteis`, par ? "risco" : "");
      d.setores.filter((s) => s.parados_24h > 0).forEach((s) => itens.push({ sev: s.parados_24h > 10 ? 1 : 2, mod: "Atendimento", tit: `${s.parados_24h} conversas paradas há mais de 24h úteis`, ctx: nomeSetor(s.setor), acao: () => irPara("atendimento") })); },
    financeiro: async () => { const d = await rpcMod("app_mod_financeiro"); const i = d.indicadores || {};
      pulso("financeiro", i.folego_meses == null ? "—" : n1(i.folego_meses), `meses de fôlego de caixa · MRR ${brl(i.mrr)}`, i.folego_meses < 1 ? "atr" : "");
      if (i.folego_meses != null && i.folego_meses < 1) itens.push({ sev: 1, mod: "Financeiro", tit: `Caixa cobre ${n1(i.folego_meses)} mês de despesa`, ctx: `saldo ${brl(i.saldo_bancos)} · despesa média ${brl(i.despesa_media_3m)}`, acao: () => irPara("financeiro") });
      (d.inadimplencia || []).forEach((x) => itens.push({ sev: x.dias > 30 ? 1 : 2, mod: "Financeiro", tit: `${x.cliente} em atraso`, ctx: `${brl(x.em_aberto)} · ${x.dias} dias`, acao: () => irPara("financeiro") })); },
    margem: async () => { const d = await rpcMod("app_mod_margem"); const cr = (d.grupos || []).filter((x) => x.resultado != null && x.resultado < 0);
      pulso("margem", cr.length, `grupos econômicos no prejuízo`, cr.length ? "atr" : "");
      cr.forEach((x) => itens.push({ sev: 0, mod: "Margem", tit: `${x.grupo} dá prejuízo de ${brl(-x.resultado)} por mês`, ctx: `margem ${n1(x.margem_pct)}% · mais pesa: ${x.deptos?.[0]?.departamento || "—"}${x.cnpjs > 1 ? " · " + x.cnpjs + " CNPJs" : ""}`, acao: () => irPara("margem") })); },
  };
  // Rotinas automáticas (coletores, backups, integrações): só a gestão (módulo Acessos) vê. Fonte: utarget-dados, v_saude.
  const rotinas = async () => { const d = await rpcMod("app_saude_rotinas");
    const ROT = { falha: "falhou", parada: "está parada", atencao: "pede atenção" };
    d.forEach((r) => itens.push({ sev: r.problema === "falha" ? 1 : 2, mod: "Rotinas", tit: `Rotina ${r.nome} ${ROT[r.problema] || "com problema"}`,
      ctx: `${r.ultima ? "última execução " + dmy(String(r.ultima).slice(0, 10)) : "nunca executou"} · ${String(r.resultado || "").slice(0, 90)}`, acao: () => irPara("acessos") })); };
  await Promise.all((temMod("tarefas") ? [{ codigo: "gclick" }] : []).concat(outros).map((x) => (fontes[x.codigo] ? fontes[x.codigo]().catch((e) => pulso(x.codigo, "!", e.message, "atr")) : null))
    .concat(temMod("acessos") ? [rotinas().catch(() => null)] : []));
  if (st.view !== "inicio") return;
  // Lei de Miller/Hick: itens iguais viram um só (ex.: 6 mandatos vencidos), com os clientes no contexto
  const MODV = { "Legalização": "legalizacao", "Atendimento": "atendimento", "Carteira": "carteira", "Margem": "margem" };
  const grupos = new Map(); itens.forEach((it, i) => { const k = it.mod === "Atendimento" ? "u" + i : it.mod + "|" + it.tit; (grupos.get(k) || grupos.set(k, []).get(k)).push(it); });
  itens = [...grupos.values()].map((g) => g.length === 1 ? g[0] : { sev: Math.min(...g.map((x) => x.sev)), mod: g[0].mod, tit: `${g[0].tit} · ${g.length} casos`,
    ctx: [...new Set(g.map((x) => String(x.ctx || "").split(" · ")[0]))].join(", "), acao: MODV[g[0].mod] ? () => irPara(MODV[g[0].mod]) : g[0].acao });
  itens.sort((a, b) => (b.topo || 0) - (a.topo || 0) || a.sev - b.sev);
  const graves = itens.filter((i) => i.sev <= 1).length;
  $("#ini-frase").innerHTML = (gSem.multa ? `<b style="color:var(--atr-ink)">${plural(gSem.multa, "tarefa gera", "tarefas geram")} multa</b> se ficarem paradas esta semana. ` : "")
    + (itens.length ? `<b>${plural(itens.length, "ponto pede", "pontos pedem")}</b> sua atenção${graves ? `, <b>${graves}</b> ${graves === 1 ? "grave" : "graves"}` : ""}.` : "Nada pedindo atenção agora.")
    + (gSem.feitas != null ? ` <span style="color:var(--ink3)">${n0(gSem.feitas)} baixadas no G-Click desde segunda.</span>` : "");
  const go = $("#ini-go"); if (go && itens.length) { go.hidden = false; go.onclick = () => itens[0].acao(); }
  let lim = 3; // Lei de Hick: os 3 mais graves; o resto sob demanda
  const pinta = () => {
    $("#feed").innerHTML = itens.length ? `<div class="fd">${itens.slice(0, lim).map((it, k) => `<button class="fi s${it.sev}" data-k="${k}"><span class="fb"></span><span class="ft"><b>${esc(it.tit)}</b><small>${esc(it.ctx || "")}</small></span><span class="fm">${esc(it.mod)}</span>${I.seta}</button>`).join("")}</div>
      ${itens.length > lim ? `<button class="mais" id="fd-mais">Ver os outros ${itens.length - lim}</button>` : ""}` : `<div class="vazio">${I.festa}<h3>Tudo em ordem</h3><div>Nenhum ponto de atenção nas suas áreas.</div></div>`;
    $$(".fi").forEach((b) => (b.onclick = () => itens[+b.dataset.k].acao()));
    if ($("#fd-mais")) $("#fd-mais").onclick = () => { lim = itens.length; pinta(); };
  };
  pinta();
}

// ---------------------------------------------------------------- CARTEIRA
async function telaCarteira() {
  cabecalho("Carteira", st.eu.papel !== "admin" && st.eu.papel !== "lider" ? "Clientes em que você é dono ou substituto" : "Todos os clientes ativos");
  carregandoView();
  let d; try { d = await rpcMod("app_mod_carteira"); } catch (e) { return erroView(e); }
  const f = st.fc || (st.fc = { chip: "todas", seg: "osc" });
  if (!f.seg) f.seg = "osc";
  const verFin = d.some((x) => x.honorario != null);
  const peso = (x) => (x.semaforo === "vermelho" ? 4 : 0) + x.atr * 2 + x.bloqueios * 2 + (["vencido", "em_disputa"].includes(x.mandato) ? 3 : 0) + x.cert_alerta;
  const filtros = { todas: () => true, atr: (x) => x.atr > 0, bloq: (x) => x.bloqueios > 0, cert: (x) => x.cert_alerta > 0, mand: (x) => x.mandato && x.mandato !== "vigente", verm: (x) => x.semaforo === "vermelho" };
  const pinta = () => {
    const seg = d.filter((x) => (f.seg === "osc" ? x.segmento === "osc" : x.segmento !== "osc"));
    const l = seg.filter(filtros[f.chip]).filter((x) => casa(x, ["sigla", "razao_social", "municipio", "meus_deptos"])).sort((a, b) => peso(b) - peso(a) || a.sigla.localeCompare(b.sigla));
    const chip = (k, rot, c) => `<button class="chip" data-fc="${k}" aria-pressed="${f.chip === k}">${c ? `<i style="background:var(--c-${c})"></i>` : ""}${rot} <b>${seg.filter(filtros[k]).length}</b></button>`;
    const nOsc = d.filter((x) => x.segmento === "osc").length;
    $("#view").innerHTML = `
      <div class="sec-h" style="margin-bottom:12px"><div></div>${segV("cseg", [["osc", `OSCs · ${nOsc}`], ["outros", `Empresas e internos · ${d.length - nOsc}`]], f.seg)}</div>
      <div class="filtros">${chip("todas", "Todos")}${chip("verm", "Trilha vermelha", "atr")}${chip("atr", "Com tarefa atrasada", "atr")}${chip("bloq", "Com bloqueio", "risco")}${chip("mand", "Mandato com alerta", "risco")}${chip("cert", "Certificação a vencer", "risco")}</div>
      <div class="card" style="padding:4px 8px">${tabela(
        [["Cliente"], ["Situação"], ["Tarefas", "n"], ["Mandato", "hm"], ["WhatsApp 30d", "n hm"]].concat(verFin ? [["Honorário", "n hm"], ["Horas", "hm"]] : []),
        l.map((x) => `<tr data-ent="${x.id}"><td class="cl-c"><b>${esc(x.sigla)}</b>${x.sai_em ? ` <span class="pill atr" title="Saída confirmada">Sai após ${mesAno(x.sai_em)}</span>` : ""}<small>${esc(x.razao_social || "")}</small></td>
          <td class="si-c">${x.semaforo ? pillSem(x.semaforo) : '<span class="pill neu">Sem trilha</span>'}${x.bloqueios ? ` <span class="pill risco">${plural(x.bloqueios, "bloqueio", "bloqueios")}</span>` : ""}${x.proximo_passo ? `<small>${esc(humano(x.proximo_passo))}</small>` : ""}</td>
          <td class="n">${x.abertas}${x.atr ? ` <span class="pill atr">${x.atr} atras.</span>` : ""}</td>
          <td class="hm">${x.mandato ? pillSem(x.mandato) : '<span style="color:var(--ink3)">—</span>'}</td><td class="n hm">${x.tickets_30d || '<span style="color:var(--ink3)">0</span>'}</td>
          ${verFin ? `<td class="n hm">${brl(x.honorario)}</td><td class="hm">${x.margem_status ? pillSem(x.margem_status) : '<span style="color:var(--ink3)">—</span>'}</td>` : ""}</tr>`),
        "Nenhum cliente com esse filtro.")}</div>
      <div style="color:var(--ink3);font-size:12.5px;margin:10px 4px">${plural(l.length, "cliente", "clientes")}, os que pedem mais atenção primeiro. Clique para abrir a ficha.</div>
      ${linhaAgora((() => { const cb = seg.filter((x) => x.bloqueios > 0), cm = seg.filter((x) => ["vencido", "em_disputa"].includes(x.mandato));
        return cb.length || cm.length ? `Destravar <b>${cb.length}</b> ${cb.length === 1 ? "cliente com bloqueio" : "clientes com bloqueio"} e regularizar <b>${cm.length}</b> ${cm.length === 1 ? "mandato vencido ou em disputa" : "mandatos vencidos ou em disputa"} — começar por <b>${esc((cb[0] || cm[0]).sigla)}</b>.` : "Nenhum bloqueio aberto neste grupo de clientes."; })())}`;
    $$("[data-fc]").forEach((b) => (b.onclick = () => { f.chip = b.dataset.fc; pinta(); }));
    $$("[data-seg=cseg]").forEach((b) => (b.onclick = () => { f.seg = b.dataset.k; f.chip = "todas"; pinta(); }));
    ligaIr($("#view"));
    abasGestao("carteira", ["Situação", "Resultado por cliente"]); // só diretoria (gestao.js)
  };
  pinta();
}

async function fichaEntidade(id) {
  const g = gaveta(`<div class="gh"><button class="ib gx" aria-label="Fechar">${I.x}</button><div class="ey">Ficha da entidade</div><h3>Carregando…</h3></div><div class="gb"><div class="sk" style="height:400px"></div></div>`);
  let d; try { d = await rpcMod("app_mod_entidade", { p_id: id }, true); } catch (e) { $(".gb", g).innerHTML = `<div class="vazio-g">${esc(e.message)}</div>`; return; }
  const e = d.entidade || {};
  const bloco = (tit, html) => `<div class="bloco"><h4>${tit}</h4>${html}</div>`;
  const mini = (cab, linhas, vazio) => linhas.length ? `<div class="tbw"><table class="tb mini">${cab ? `<thead><tr>${cab.map((c) => `<th class="${c[1] || ""}">${c[0]}</th>`).join("")}</tr></thead>` : ""}<tbody>${linhas.join("")}</tbody></table></div>` : `<div style="color:var(--ink3);font-size:13px">${vazio}</div>`;
  $(".gh", g).innerHTML = `<button class="ib gx" aria-label="Fechar">${I.x}</button>
    <div class="ey">${esc(rotulo(e.status))}${e.municipio ? " · " + esc(e.municipio) + "/" + esc(e.uf || "") : ""}</div><h3>${esc(e.sigla)}</h3>
    <div class="gc">${esc(e.razao_social || "")}${e.cnpj ? " · CNPJ " + esc(e.cnpj) : ""}</div>
    <div class="gp">${e.situacao_receita ? `<span class="pill ${e.situacao_receita === "ATIVA" ? "ok" : "atr"}">Receita: ${esc(e.situacao_receita)}</span>` : ""}${d.bloqueios.length ? `<span class="pill atr">${plural(d.bloqueios.length, "bloqueio", "bloqueios")}</span>` : ""}${d.mandato ? pillSem(d.mandato.situacao, "Mandato: " + rotulo(d.mandato.situacao)) : ""}${st.eu?.papel !== "cliente" ? `<button class="btn-m" id="f-prev" title="Abrir o portal exatamente como esta OSC vê">Ver como o cliente</button>` : ""}</div>`;
  $(".gx", g).onclick = () => fecharGaveta();
  const fp = $("#f-prev", g); if (fp) fp.onclick = () => { const u = location.origin + location.pathname + "#portal=" + id; const w = window.open(u, "_blank"); if (!w) { fecharGaveta(); st.portalPrev = { id, sigla: e.sigla }; irPara("portal"); } };
  $(".gb", g).innerHTML =
    bloco("Trilha de conformidade", mini(null, d.trilha.map((t) => `<tr style="cursor:default"><td class="forte">${t.ordem}. ${esc(t.etapa)}</td><td>${pillSem(t.status)}</td><td style="font-size:12.5px;color:var(--ink2)">${esc(humano(t.proximo_passo || ""))}</td></tr>`), "Trilha ainda não medida.")) +
    (d.bloqueios.length ? bloco("Bloqueios abertos", mini(null, d.bloqueios.map((b) => `<tr style="cursor:default"><td class="forte">${esc(rotulo(b.motivo))}</td><td style="font-size:12.5px">${esc(b.detalhe || "")}</td><td class="n">${dmy(b.desde)}</td></tr>`))) : "") +
    bloco("Tarefas abertas", mini(null, d.tarefas.map((t) => `<tr data-tid="${t.id}"><td><div class="forte" style="font-size:13px">${esc(limpa(t.titulo))}</div><div style="font-size:12px;color:var(--ink3)">${esc(t.departamento || "")} · ${esc(curto(t.responsavel))}</div></td><td class="n"><span class="pill ${t.vencimento && t.vencimento < hojeISO() ? "atr" : "neu"}">${t.vencimento ? dm(t.vencimento) : "sem prazo"}</span>${t.gera_multa ? ' <span class="pill multa">Multa</span>' : ""}</td></tr>`), "Nenhuma tarefa aberta que você possa ver.")) +
    bloco("Responsáveis na Utarget", mini(null, d.responsaveis.map((r) => `<tr style="cursor:default"><td class="forte">${esc(r.departamento)}</td><td>${esc(curto(r.responsavel))}</td><td style="color:var(--ink3);font-size:12px">${r.substituto ? "subst. " + esc(curto(r.substituto)) : ""}</td></tr>`), "Carteira sem dono definido.")) +
    bloco("Certificações", mini([["Tipo"], ["Validade", "n"], ["Situação"]], d.certificacoes.map((c) => `<tr style="cursor:default"><td><div class="forte">${esc(c.tipo)}</div><div style="font-size:11.5px;color:var(--ink3)">${esc(c.numero || "")}</div></td><td class="n">${dmy(c.validade)}</td><td>${pillSem(c.semaforo)}</td></tr>`), "Nenhuma certificação registrada.")) +
    bloco("Certidões", mini([["Certidão"], ["Verificada", "n"], ["Situação"]], d.certidoes.map((c) => `<tr style="cursor:default"><td><div class="forte" style="font-size:12.5px">${esc(c.tipo)}</div><div style="font-size:11.5px;color:var(--ink3)">${esc(c.orgao_emissor || "")}</div></td><td class="n">${dmy(c.verificado_em)}</td><td>${pillSem(c.semaforo)}</td></tr>`), "Nenhuma certidão no banco.")) +
    (d.divergencias.length ? bloco("Divergências de cadastro", mini([["Campo"], ["No banco"], ["Na origem"]], d.divergencias.map((x) => `<tr style="cursor:default"><td class="forte">${esc(x.campo)}</td><td>${esc(x.banco || "")}</td><td>${esc(x.origem || "")} <span style="color:var(--ink3);font-size:11px">(${esc(x.fonte)})</span></td></tr>`))) : "") +
    bloco("Atendimento WhatsApp", mini([["Mês"], ["Atend.", "n"], ["Msgs", "n"], ["1ª resposta", "n"]], d.atendimento.map((z) => `<tr style="cursor:default"><td>${comp(z.mes)}</td><td class="n">${z.tickets}</td><td class="n">${z.mensagens}</td><td class="n">${z.mediana_1a_resposta_min == null ? "—" : n0(z.mediana_1a_resposta_min) + " min"}</td></tr>`), "Sem atendimentos vinculados.")) +
    (d.captacao.length ? bloco("Janelas de captação com aderência", mini(null, d.captacao.map((r) => `<tr style="cursor:default"><td><a href="${esc(r.url)}" target="_blank" rel="noopener" class="link" style="white-space:normal">${esc(r.titulo)}</a><div style="font-size:11.5px;color:var(--ink3)">${esc(r.motivo || "")}</div></td><td class="n">${r.fecha ? dm(r.fecha) : "—"}</td><td>${pillSem(r.encaixe === "alto" ? "ok" : r.encaixe === "medio" ? "atencao" : "neu", rotulo(r.encaixe))}</td></tr>`))) : "") +
    (d.financeiro ? bloco("Contrato e margem (diretoria)", mini([["Honorário", "n"], ["Horas sup.", "n"], ["Horas reais", "n"], ["Situação"]], d.financeiro.map((m) => `<tr style="cursor:default"><td class="n">${brl(m.honorario)}</td><td class="n">${n1(m.horas_suportadas)}</td><td class="n">${n1(m.horas_reais)}</td><td>${pillSem(m.status)}</td></tr>`), "Sem contrato vinculado a esta entidade.")) : "");
  $$("[data-tid]", g).forEach((r) => (r.onclick = () => { if (st.base.find((t) => t.id === r.dataset.tid)) abrir(r.dataset.tid); }));
}

// ---------------------------------------------------------------- LEGALIZAÇÃO
function calLeg(d) {
  const hoje = new Date(hojeISO() + "T12:00:00"), cols = [{ rot: "Vencidos", partes: {}, l: [] }];
  for (let i = 0; i < 12; i++) { const m = new Date(hoje.getFullYear(), hoje.getMonth() + i, 1); cols.push({ rot: MES[m.getMonth()] + (m.getMonth() === 0 || i === 0 ? "/" + String(m.getFullYear()).slice(2) : ""), ym: m.getFullYear() * 12 + m.getMonth(), partes: {}, l: [] }); }
  const pos = (iso) => { if (!iso) return null; const t = new Date(iso + "T12:00:00"); if (iso < hojeISO()) return 0; const ym = t.getFullYear() * 12 + t.getMonth(); return cols.findIndex((c) => c.ym === ym); };
  const add = (i, k, txt) => { if (i == null || i < 0) return; cols[i].partes[k] = (cols[i].partes[k] || 0) + 1; cols[i].l.push(txt); };
  d.certificacoes.forEach((c) => add(pos(c.validade), "Certificação", `${c.sigla} ${c.tipo}`));
  d.mandatos.forEach((m) => add(pos(m.fim), "Mandato", `${m.sigla} mandato`));
  return cols.map((c) => ({ ...c, tit: c.rot === "Vencidos" ? "Já vencidos" : c.rot, lista: c.l.slice(0, 12).join(" · ") + (c.l.length > 12 ? ` +${c.l.length - 12}` : "") }));
}

async function telaLegalizacao() {
  cabecalho("Legalização", "Mandatos, certificações, certidões e bloqueios da carteira");
  carregandoView();
  let d; try { d = await rpcMod("app_mod_legalizacao"); } catch (e) { return erroView(e); }
  const aba = st.abaLeg || (st.abaLeg = "cert");
  let envios = []; try { envios = (await rpcMod("app_portal_envios", {}, aba === "env")) || []; } catch { envios = []; }
  const cv = d.certificacoes.filter((c) => ["vencido", "critico"].includes(c.semaforo));
  const mv = d.mandatos.filter((m) => ["vencido", "vence_90d", "em_disputa"].includes(m.situacao));
  const ce = d.certidoes.filter((c) => c.consta > 0);
  const corpo = {
    cert: () => tabela([["Entidade"], ["Certificação"], ["Validade", "n"], ["Dias", "n"], ["Situação"]],
      d.certificacoes.filter((c) => casa(c, ["sigla", "tipo", "numero"])).map((c) => `<tr data-ent="${c.entidade_id}"><td class="forte">${esc(c.sigla)}</td><td><div>${esc(c.tipo)}</div><div style="font-size:11.5px;color:var(--ink3)">${esc(c.numero || "")}</div></td><td class="n">${dmy(c.validade)}</td><td class="n">${c.dias ?? "—"}</td><td>${pillSem(c.semaforo)}</td></tr>`)),
    mand: () => tabela([["Entidade"], ["Fim do mandato", "n"], ["Dado"], ["Situação"]],
      d.mandatos.filter((m) => casa(m, ["sigla"])).map((m) => `<tr data-ent="${m.entidade_id}"><td class="forte">${esc(m.sigla)}</td><td class="n">${dmy(m.fim)}</td><td>${pillSem(m.status_dado === "confirmado" ? "ok" : "atencao", rotulo(m.status_dado))}</td><td>${pillSem(m.situacao)}</td></tr>`)),
    cdao: () => tabela([["Entidade"], ["Positivas (consta)"], ["Reconsultar", "n"], ["OK", "n"], ["Última verificação", "n"]],
      d.certidoes.filter((c) => casa(c, ["sigla", "tipos_consta"])).map((c) => `<tr data-ent="${c.entidade_id}"><td class="forte">${esc(c.sigla)}</td><td>${c.consta ? `<span class="pill atr">${c.consta}</span> <span style="font-size:12px">${esc(c.tipos_consta || "")}</span>` : "0"}</td><td class="n">${c.reconsultar ? `<span class="pill risco">${c.reconsultar}</span>` : "0"}</td><td class="n">${c.ok}</td><td class="n">${dmy(c.ultima)}</td></tr>`)),
    bloq: () => `<h4 style="margin:6px 4px 8px;font-size:13px">Bloqueios abertos</h4>` + tabela([["Entidade"], ["Motivo"], ["Detalhe"], ["Desde", "n"]],
      d.bloqueios.filter((b) => casa(b, ["sigla", "motivo", "detalhe"])).map((b) => `<tr data-ent="${b.entidade_id}"><td class="forte">${esc(b.sigla)}</td><td>${pillSem("vencido", rotulo(b.motivo))}</td><td style="font-size:12.5px">${esc(b.detalhe || "")}</td><td class="n">${dmy(b.desde)}</td></tr>`), "Nenhum bloqueio aberto.") +
      `<h4 style="margin:18px 4px 8px;font-size:13px">Divergências de cadastro</h4>` + tabela([["Entidade"], ["Campo"], ["No banco"], ["Na origem"], ["Desde", "n"]],
      d.divergencias.map((x) => `<tr style="cursor:default"><td class="forte">${esc(x.sigla)}</td><td>${esc(x.campo)}</td><td>${esc(x.valor_banco || "")}</td><td>${esc(x.valor_origem || "")}</td><td class="n">${dmy(String(x.detectado_em).slice(0, 10))}</td></tr>`), "Nenhuma divergência aberta."),
    fila: () => tabela([["Entidade"], ["Certidão"], ["Titular"], ["Motivo"], ["Portal"]],
      d.fila.map((f) => `<tr style="cursor:default"><td class="forte">${esc(f.sigla)}</td><td>${esc(f.tipo)}</td><td>${esc(f.nome || "")}</td><td style="font-size:12.5px">${esc(f.motivo || "")}</td><td>${f.portal_url ? `<a class="link" target="_blank" rel="noopener" href="${esc(f.portal_url)}">abrir</a>` : ""}</td></tr>`), "Fila de emissão vazia."),
    env: () => tabela([["Entidade"], ["Tipo"], ["Arquivo"], ["Leitura automática"], ["Enviado por"], ["", "n"]],
      envios.map((v) => { const dd = v.dados || {}; const chk = dd.cnpj_confere === false ? `<span class="pill atr">CNPJ difere</span> ` : dd.cnpj_confere ? `<span class="pill ok">CNPJ confere</span> ` : "";
        return `<tr style="cursor:default"><td class="forte">${esc(v.sigla)}</td><td>${rotulo(v.tipo)}${dd.tipo_codigo ? `<div style="font-size:11.5px;color:var(--ink3)">${esc(dd.tipo_codigo)}</div>` : ""}</td><td style="font-size:12.5px">${esc(v.nome_arquivo)}<div style="font-size:11px;color:var(--ink3)">${quando(v.criado_em)}</div></td><td style="font-size:12px">${chk}${dd.validade ? `validade ${dmy(dd.validade)}` : ""}${dd.resumo ? `<div style="color:var(--ink3);max-width:260px">${esc(String(dd.resumo).slice(0, 140))}</div>` : ""}</td><td style="font-size:12px">${esc(v.enviado_por)}</td><td class="n" style="white-space:nowrap"><button class="btn-m" data-vpe="${v.id}">Ver arquivo</button> <button class="btn-m" data-ape="${v.id}">Aceitar</button> <button class="btn-m" data-rpe="${v.id}">Recusar</button></td></tr>`; }),
      "Nenhum envio do portal aguardando conferência."),
  };
  $("#view").innerHTML = `
    <div class="kpis k4">
      ${kpiM("Certificações vencidas ou críticas", cv.length, `de ${d.certificacoes.length} acompanhadas`, cv.length ? "atr" : "ok")}
      ${kpiM("Mandatos com alerta", mv.length, `vencidos, em disputa ou em 90 dias`, mv.length ? "atr" : "ok")}
      ${kpiM("Entidades com certidão positiva", ce.length, `${d.certidoes.reduce((a, c) => a + c.reconsultar, 0)} certidões a reconsultar`, ce.length ? "atr" : "ok")}
      ${kpiM("Bloqueios abertos", d.bloqueios.length, `${d.divergencias.length} divergências de cadastro`, d.bloqueios.length ? "risco" : "ok")}
    </div>
    <section class="card" style="margin-bottom:16px"><div class="sec-h"><div><h2>Calendário de vencimentos</h2><p>Certificações e mandatos de diretoria por mês de vencimento, nos próximos 12 meses.</p></div></div>
      ${legenda([["Certificação", "var(--s1)"], ["Mandato", "var(--s2)"]])}${vizColunas(calLeg(d), ["Certificação", "Mandato"], { "Certificação": "var(--s1)", "Mandato": "var(--s2)" }, { destaque: "Vencidos" })}</section>
    <div class="card"><div class="sec-h"><div><h2>${{ cert: "Certificações", mand: "Mandatos de diretoria", cdao: "Certidões por entidade", bloq: "Bloqueios e divergências", fila: "Fila de emissão de certidões", env: "Envios do portal do cliente" }[aba]}</h2><p>Ordenado pelo que vence primeiro. Clique na linha para abrir a ficha.</p></div>
      ${segV("leg", [["cert", "Certificações"], ["mand", "Mandatos"], ["cdao", "Certidões"], ["bloq", "Bloqueios"], ["fila", `Fila (${d.fila.length})`], ["env", `Portal (${envios.length})`]], aba)}</div>${corpo[aba]()}</div>
    ${linhaAgora(cv.length || mv.length ? `Renovar as <b>${cv.length}</b> certificações vencidas ou críticas e regularizar os <b>${mv.length}</b> mandatos em alerta — cada caso está na aba correspondente.` : "Certificações e mandatos em dia.")}`;
  $$("[data-seg=leg]").forEach((b) => (b.onclick = () => { st.abaLeg = b.dataset.k; telaLegalizacao(); }));
  $$("[data-vpe]").forEach((b) => (b.onclick = async () => { const v = envios.find((x) => x.id === b.dataset.vpe); const { data } = await sb.storage.from("portal").createSignedUrl(v.storage_path, 600); if (data?.signedUrl) window.open(data.signedUrl, "_blank"); }));
  const decidirEnvio = async (id, acao) => {
    const quem = st.eu?.nome || "";
    let motivo = null;
    if (acao === "recusar") { motivo = prompt("Motivo da recusa (o cliente vai ler):"); if (!motivo || motivo.trim().length < 5) return; }
    const { error } = await sb.rpc("app_portal_envio_decidir", { p_id: id, p_acao: acao, p_motivo: motivo, p_quem: quem });
    if (error) return alert("Falhou: " + error.message);
    limpaCacheMod(); telaLegalizacao();
  };
  $$("[data-ape]").forEach((b) => (b.onclick = () => decidirEnvio(b.dataset.ape, "aceitar")));
  $$("[data-rpe]").forEach((b) => (b.onclick = () => decidirEnvio(b.dataset.rpe, "recusar")));
  ligaIr($("#view"));
  ligaTips($("#view"));
}

// ---------------------------------------------------------------- CAPTAÇÃO
// Lei de Miller: encaixe alto aparece inteiro; encaixe médio vira uma linha por motivo, só com as siglas
function capBons(bons, chipO) {
  const alto = bons.filter((o) => o.encaixe === "alto"), med = bons.filter((o) => o.encaixe !== "alto");
  const porMot = new Map(); med.forEach((o) => { const k = humano(o.motivo || "sem motivo informado"); (porMot.get(k) || porMot.set(k, []).get(k)).push(o); });
  return (alto.length ? `<div class="cap-o">${alto.map(chipO).join("")}</div>` : "") +
    [...porMot].map(([mot, l]) => `<div class="cap-m"><span>${plural(l.length, "com encaixe médio", "com encaixe médio")} · ${esc(mot)}</span><div>${l.map((o) => `<button class="sg" data-ent="${o.entidade_id}">${esc(o.sigla)}</button>`).join("")}</div></div>`).join("");
}
async function telaCaptacao() {
  cabecalho("Captação", "Editais abertos com OSCs da carteira que se encaixam");
  carregandoView();
  let d; try { d = await rpcMod("app_mod_captacao"); } catch (e) { return erroView(e); }
  const todas = d.janelas.map((j) => ({ ...j, titulo: j.titulo.replace(/\s*—\s*objeto a confirmar/, " (objeto a confirmar)"), bons: j.oscs.filter((o) => ["alto", "medio"].includes(o.encaixe)), resto: j.oscs.filter((o) => !["alto", "medio"].includes(o.encaixe)) }))
    .filter((j) => casa(j, ["titulo"]) || j.oscs.some((o) => String(o.sigla).toLowerCase().includes(qMod())));
  const com = todas.filter((j) => j.bons.length).sort((a, b) => (a.dias_para_fechar ?? 999) - (b.dias_para_fechar ?? 999) || b.bons.length - a.bons.length);
  const sem = todas.filter((j) => !j.bons.length);
  const q15 = com.filter((x) => x.dias_para_fechar != null && x.dias_para_fechar <= 15);
  const chipO = (o) => `<button class="osc ${o.encaixe}" data-ent="${o.entidade_id}" title="${esc(humano(o.motivo || ""))}"><b>${esc(o.sigla)}</b><span>${esc(rotulo(o.encaixe))}${o.motivo ? " · " + esc(humano(o.motivo)) : ""}</span></button>`;
  const card = (x) => `<div class="card cap">
      <div class="cap-h"><a class="cap-t" href="${esc(x.url || "#")}" target="_blank" rel="noopener">${esc(x.titulo)}</a>
        <span class="pill ${x.dias_para_fechar == null ? "neu" : x.dias_para_fechar <= 7 ? "atr" : x.dias_para_fechar <= 15 ? "risco" : "ok"}">${x.fecha ? "Fecha " + dm(x.fecha) + (x.dias_para_fechar != null ? ` · ${x.dias_para_fechar} dias` : "") : "Prazo a confirmar"}</span></div>
      ${x.bons.length ? `<div class="cap-r">${plural(x.bons.length, "OSC se encaixa", "OSCs se encaixam")}</div>${capBons(x.bons, chipO)}` : ""}
      ${x.resto.length ? `<details class="cap-d"><summary>${plural(x.resto.length, "OSC sem encaixe ou bloqueada", "OSCs sem encaixe ou bloqueadas")}</summary><div class="cap-o">${x.resto.map(chipO).join("")}</div></details>` : ""}
    </div>`;
  $("#view").innerHTML = `
    <div class="kpis k4">
      ${kpiM("Editais com OSC aderente", com.length, `de ${d.janelas.length} abertos no radar`)}
      ${kpiM("Fecham em até 15 dias", q15.length, "decidir agora se concorre", q15.length ? "risco" : "")}
      ${kpiM("OSCs com encaixe alto", new Set(com.flatMap((j) => j.bons.filter((o) => o.encaixe === "alto").map((o) => o.sigla))).size, "perfil e certificações batem", "ok")}
      ${kpiM("Editais a confirmar", d.a_confirmar ?? "—", `última coleta ${quando(d.coleta)}`)}
    </div>
    <div class="cap-l">${com.map(card).join("") || '<div class="vazio"><h3>Nenhum edital com OSC aderente</h3><div>O radar não achou encaixe na carteira agora.</div></div>'}</div>
    ${sem.length ? `<details class="cap-sem"><summary>${plural(sem.length, "edital aberto sem OSC aderente", "editais abertos sem OSC aderente")}</summary><div class="cap-l">${sem.map(card).join("")}</div></details>` : ""}
    <div style="color:var(--ink3);font-size:12.5px;margin:12px 4px">O encaixe é leitura do radar. A elegibilidade só se confirma no edital ou TR oficial aberto.</div>
    ${linhaAgora(q15.length ? `Decidir com os dirigentes em quais dos <b>${q15.length}</b> editais que fecham em 15 dias as OSCs entram — elegibilidade se confirma no edital oficial.` : "Nenhum edital aderente fechando em 15 dias.")}`;
  ligaIr($("#view"));
}
// ---------------------------------------------------------------- COMERCIAL
const ETAPAS = ["proposta_enviada", "aprovada", "minuta", "assinatura", "contrato", "perdido"];
const mesAno = (iso) => { if (!iso) return "—"; const [y, m] = String(iso).slice(0, 7).split("-"); return ["jan","fev","mar","abr","mai","jun","jul","ago","set","out","nov","dez"][+m - 1] + "/" + y.slice(2); };
async function telaComercial() {
  cabecalho("Comercial", "Propostas e contratos (espelho do funil)");
  carregandoView();
  let d; try { d = await rpcMod("app_mod_comercial"); } catch (e) { return erroView(e); }
  const t = d.ganho.find((g) => g.origem === "TOTAL") || {};
  const abertos = d.deals.filter((x) => !x.contrato_em && !x.perdido_em);
  const porEtapa = new Map(); d.deals.forEach((x) => porEtapa.set(x.etapa || "—", (porEtapa.get(x.etapa || "—") || 0) + 1));
  const l = d.deals.filter((x) => casa(x, ["deal", "etapa", "origem"]));
  $("#view").innerHTML = `
    <div class="kpis k4">
      ${kpiM("Negócios em aberto", abertos.length, `${t.propostas ?? "—"} propostas no ano`)}
      ${kpiM("Aprovação", t.pct_aprovacao == null ? "—" : t.pct_aprovacao + "<small>%</small>", `${t.aprovadas ?? 0} aprovadas · ${t.perdidos ?? 0} perdidas`, "ok")}
      ${kpiM("Valor em aberto (ano)", brl(t.valor_em_aberto_ano), `${t.sem_valor ?? 0} sem valor confirmado`, "risco")}
      ${kpiM("Contratado (ano)", brl(t.valor_contratado_ano), `${t.contratos ?? 0} contratos`, "ok")}
    </div>
    ${(() => { const mv = d.movimento || []; if (!mv.length) return "";
      const en = mv.filter((x) => x.tipo === "entra"), sa = mv.filter((x) => x.tipo === "sai");
      const sEn = en.reduce((a, x) => a + (+x.mensal || 0), 0), sSa = sa.reduce((a, x) => a + (+x.mensal || 0), 0), liq = sEn - sSa;
      const li = (x, sinal) => `<tr ${x.tipo === "entra" ? "" : 'title="' + esc(x.nota || "") + '"'} style="cursor:default"><td class="forte">${esc(x.nome)}<div style="font-size:11.5px;color:var(--ink3);font-weight:500">${x.tipo === "entra" ? "Assinado em " + dm(x.data) : "Último mês " + mesAno(x.data)}</div></td><td class="n" style="color:${sinal > 0 ? "var(--ok-ink)" : "var(--atr-ink, var(--ink))"}">${sinal > 0 ? "+" : "−"} ${brl(x.mensal)}</td></tr>`;
      return `<section class="card" style="margin-bottom:16px"><div class="sec-h"><div><h2>Carteira: quem entra e quem sai</h2><p>Contratos assinados nos últimos 90 dias e saídas confirmadas. Recorrente mensal.</p></div>
        <div style="text-align:right"><div style="font-size:12px;color:var(--ink3)">Saldo mensal</div><b style="font-size:20px;color:${liq >= 0 ? "var(--ok-ink)" : "var(--atr-ink, var(--ink))"}">${liq >= 0 ? "+" : "−"} ${brl(Math.abs(liq))}</b></div></div>
        <div class="grade b"><div><h4 style="margin:0 0 6px">Entram · ${brl(sEn)}</h4>${tabela([["Cliente"], ["Mensal", "n"]], en.map((x) => li(x, 1)), "Nenhum contrato novo.")}</div>
        <div><h4 style="margin:0 0 6px">Saem · ${brl(sSa)}</h4>${tabela([["Cliente"], ["Mensal", "n"]], sa.map((x) => li(x, -1)), "Nenhuma saída.")}</div></div></section>`; })()}
    <div class="grade b">
      <section class="card"><div class="sec-h"><div><h2>Negócios</h2><p>Mais recentes primeiro.</p></div></div>${tabela([["Negócio"], ["Etapa"], ["Proposta", "n"], ["Mensal", "n"], ["Anual", "n hm"]],
        l.map((x) => `<tr ${x.entidade_id ? `data-ent="${x.entidade_id}"` : 'style="cursor:default"'}><td class="forte">${esc(x.deal)}<div style="font-size:11.5px;color:var(--ink3);font-weight:500">${esc(rotulo(x.origem))}</div></td><td>${pillSem(x.perdido_em ? "vencido" : x.contrato_em ? "ok" : x.aprovada_em ? "atencao" : "neu", rotulo(x.etapa))}</td><td class="n">${x.proposta_em ? dm(x.proposta_em) : "—"}</td><td class="n">${brl(x.valor_mensal)}</td><td class="n hm">${brl(x.valor_anual)}</td></tr>`))}</section>
      <section class="card"><div class="sec-h"><div><h2>Por origem</h2><p>Conversão por canal no ano.</p></div></div>${tabela([["Origem"], ["Propostas", "n"], ["Aprov.", "n"], ["Contratos", "n"], ["Aprovado/ano", "n hm"]],
        d.ganho.filter((g) => g.origem !== "TOTAL").map((g) => `<tr style="cursor:default"><td class="forte">${esc(rotulo(g.origem))}</td><td class="n">${g.propostas}</td><td class="n">${g.aprovadas}</td><td class="n">${g.contratos}</td><td class="n hm">${brl(g.valor_aprovado_ano)}</td></tr>`))}
        <div class="sec-h" style="margin-top:18px"><div><h2>Funil por etapa</h2><p>Negócios e valor anual em cada etapa.</p></div></div>
        ${vizBarras([...porEtapa.entries()].sort((a, b) => b[1] - a[1]).map(([k, v]) => ({ rot: rotulo(k), v, cor: k === "perdido" ? "var(--s-neu)" : k === "contrato" || k === "contratado" ? "var(--ok-ink)" : "var(--s1)",
          valor: `${v} · ${kbrl(d.deals.filter((x) => (x.etapa || "—") === k).reduce((a, x) => a + (+x.valor_anual || 0), 0))}` })))}</section>
    </div>
    <div style="color:var(--ink3);font-size:12.5px;margin:4px">Lead e contato vivem no Brevo; aqui só o espelho para acompanhar. Atividades de pré-venda viram tarefa do departamento Comercial.</div>
    ${linhaAgora((() => { const p14 = abertos.filter((x) => x.ultimo_evento && diff(hojeISO(), x.ultimo_evento) > 14).sort((a, b) => (a.ultimo_evento || "").localeCompare(b.ultimo_evento || ""));
      return p14.length ? `Retomar <b>${p14.length}</b> ${p14.length === 1 ? "proposta parada" : "propostas paradas"} há mais de 14 dias — a mais antiga é <b>${esc(p14[0].deal)}</b>, sem movimento desde ${dm(p14[0].ultimo_evento)}.` : "Nenhuma proposta parada há mais de 14 dias."; })())}`;
  ligaIr($("#view"));
  ligaTips($("#view"));
}

// ---------------------------------------------------------------- ATENDIMENTO
function idadeFila(ab) { // em horas úteis: sábado, domingo e feriado não contam
  const b = [["< 4h", 4], ["4–24h", 24], ["1–3 dias", 72], ["3–7 dias", 168], ["7–30 dias", 720], ["> 30 dias", 1e9]].map(([rot, lim]) => ({ rot, lim, partes: { Atendimentos: 0 } }));
  ab.forEach((x) => { const h = x.horas_uteis != null ? +x.horas_uteis : x.ultima_msg_em ? (Date.now() - new Date(x.ultima_msg_em)) / 36e5 : 1e8; b.find((k) => h < k.lim).partes.Atendimentos++; });
  return b;
}

const nomeSetor = (s) => (s ? String(s).replace(/^(?:\d\uFE0F?\u20E3|[^\p{L}\p{N}])+/u, "").trim() || "Sem setor" : "Sem setor");
async function telaAtendimento() {
  cabecalho("Atendimento", "WhatsApp da Utarget (ZapContábil)");
  carregandoView();
  let d; try { d = await rpcMod("app_mod_atendimento"); } catch (e) { return erroView(e); }
  cabecalho("Atendimento", `WhatsApp da Utarget (ZapContábil) · espelho de ${quando(d.coletado_em)}`);
  const ab = d.setores.reduce((a, s) => a + s.abertos, 0), par = d.setores.reduce((a, s) => a + s.parados_24h, 0), t30 = d.setores.reduce((a, s) => a + s.tickets_30d, 0);
  const agora = Date.now(), horas = (ts) => (ts ? Math.round((agora - new Date(ts)) / 36e5) : null);
  const maisParado = d.abertos.filter((x) => x.horas_uteis != null).sort((a, b) => +b.horas_uteis - +a.horas_uteis)[0];
  const hMax = maisParado ? Math.round(+maisParado.horas_uteis) : null;
  const piorS = d.setores.filter((s) => s.parados_24h > 0).sort((a, b) => b.parados_24h - a.parados_24h)[0];
  const l = d.abertos.filter((x) => casa(x, ["setor", "atendente", "sigla"]));
  $("#view").innerHTML = `
    <div class="kpis k4">
      ${kpiM("Abertos agora", ab, "abertos ou pendentes")}
      ${kpiM("Parados há mais de 24h úteis", par, "sábados, domingos e feriados não contam", par ? "atr" : "ok")}
      ${kpiM("Atendimentos em 30 dias", t30, "todos os setores")}
      ${kpiM("Parado há mais tempo", hMax == null ? "—" : hMax >= 48 ? Math.round(hMax / 24) + "<small>d úteis</small>" : hMax + "<small>h úteis</small>", maisParado ? `#${esc(String(maisParado.ticket_id))} · ${esc(nomeSetor(maisParado.setor))}` : "fila vazia", hMax > 72 ? "atr" : "")}
    </div>
    <div class="bi-r c2b">
      <section class="card"><div class="sec-h"><div><h2>Fila por setor</h2><p>Abertos agora; em vermelho, os parados há mais de 24h úteis.</p></div></div>
        ${legenda([["Parado há mais de 24h úteis", "var(--c-atr)"], ["Movimentado", "var(--s1)"]])}
        ${vizBarras(d.setores.filter((x) => x.abertos).map((x) => ({ rot: nomeSetor(x.setor), valor: x.abertos, partes: [{ v: x.parados_24h, cor: "var(--c-atr)", rot: "Parados > 24h" }, { v: x.abertos - x.parados_24h, cor: "var(--s1)", rot: "Recentes" }] })))}</section>
      <section class="card"><div class="sec-h"><div><h2>Há quanto tempo a conversa está parada</h2><p>Idade útil da última mensagem: sábado, domingo e feriado não contam.</p></div></div>
        ${vizColunas(idadeFila(d.abertos), ["Atendimentos"], { "Atendimentos": "var(--s1)" }, { H: 200 })}</section>
    </div>
    <div class="grade">
      <section class="card"><div class="sec-h"><div><h2>Abertos, do mais parado ao mais recente</h2><p>Responder e transferir continua no ZapContábil.</p></div></div>${tabela([["Ticket"], ["Setor"], ["Cliente"], ["Atendente", "hm"], ["Parado (úteis)", "n"]],
        l.map((x) => { const h = x.horas_uteis != null ? Math.round(+x.horas_uteis) : horas(x.ultima_msg_em); return `<tr ${x.entidade_id ? `data-ent="${x.entidade_id}"` : 'style="cursor:default"'}><td class="forte">#${esc(x.ticket_id)}</td><td style="font-size:12.5px">${esc(nomeSetor(x.setor))}</td><td>${esc(x.sigla || "—")}</td><td class="hm">${esc(curto(x.atendente || "—"))}</td><td class="n">${h == null ? "—" : `<span class="pill ${h > 24 ? "atr" : h > 4 ? "risco" : "ok"}">${h < 48 ? h + "h úteis" : Math.round(h / 24) + "d úteis"}</span>`}</td></tr>`; }), "Nenhum atendimento aberto.")}</section>
      <div style="display:grid;gap:16px;align-content:start">
        <section class="card"><div class="sec-h"><div><h2>Setores</h2><p>Mediana da 1ª resposta nos últimos 30 dias.</p></div></div>${tabela([["Setor"], ["Abertos", "n"], ["> 24h", "n"], ["1ª resp.", "n"]],
          d.setores.map((s) => `<tr style="cursor:default"><td style="font-size:12.5px" class="forte">${esc(nomeSetor(s.setor))}</td><td class="n">${s.abertos}</td><td class="n">${s.parados_24h ? `<span class="pill atr">${s.parados_24h}</span>` : "0"}</td><td class="n">${s.mediana_resp_min == null ? "—" : n0(s.mediana_resp_min) + " min"}</td></tr>`))}</section>
        <section class="card"><div class="sec-h"><div><h2>Clientes que mais chamaram</h2><p>Últimos 30 dias.</p></div></div>${tabela([["Cliente"], ["Atend.", "n"], ["Msgs do cliente", "n"]],
          d.clientes.map((c) => `<tr data-ent="${c.entidade_id}"><td class="forte">${esc(c.sigla)}</td><td class="n">${c.tickets}</td><td class="n">${c.msgs_cliente ?? "—"}</td></tr>`))}</section>
      </div>
    </div>
    ${linhaAgora(par ? `Zerar as <b>${par}</b> conversas paradas há mais de 24h úteis — começar por <b>${esc(nomeSetor(piorS.setor))}</b> (${piorS.parados_24h}). Responder e transferir é no ZapContábil.` : "Nenhuma conversa parada há mais de 24h úteis.")}`;
  ligaIr($("#view"));
  ligaTips($("#view"));
}

// ---------------------------------------------------------------- FINANCEIRO

// Saldo em conta dia a dia (degraus) + previsto da planilha (tracejado). Desde 24/11/2026.
const brlK = (v) => (v == null ? "—" : Math.abs(v) >= 1000 ? "R$ " + (v / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 }) + " mil" : brl(v));
function saldoSvg(saldos, prev) {
  if (!saldos || !saldos.length) return `<div class="vazio"><h3>Sem saldo registrado.</h3></div>`;
  const D = (x) => new Date(String(x).slice(0, 10) + "T12:00:00"), iso = (d) => d.toLocaleDateString("sv-SE");
  const d0 = D(saldos[0][0]), last = String(saldos[saldos.length - 1][0]).slice(0, 10);
  let v = +saldos[saldos.length - 1][1]; const pr = [[last, v]];
  (prev || []).forEach(([d, x]) => { if (String(d).slice(0, 10) > last) { v += +x; pr.push([String(d).slice(0, 10), v]); } });
  const lp = D(pr[pr.length - 1][0]); let dEnd = new Date(lp.getFullYear(), lp.getMonth() + 1, 0, 12);
  const hj = D(hojeISO()); if (dEnd < hj) dEnd = new Date(hj.getTime() + 7 * 864e5);
  pr.push([iso(dEnd), v]);
  const vals = saldos.map((x) => +x[1]).concat(pr.map((x) => +x[1])), top = Math.max(...vals), bot = Math.min(0, ...vals);
  const step = [10000, 25000, 50000, 100000, 200000].find((st) => (top - bot) / st <= 5) || 500000;
  const ymax = Math.max(step, Math.ceil((top * 1.06) / step) * step), ymin = Math.floor(bot / step) * step;
  const W = 1000, H = 300, PL = 8, PR = 8, PT = 26, PB = 30, span = Math.max(1, (dEnd - d0) / 864e5);
  const X = (d) => PL + ((W - PL - PR) * ((D(d) - d0) / 864e5)) / span, Y = (y) => PT + ((H - PT - PB) * (ymax - y)) / (ymax - ymin);
  const steps = (pts) => pts.map((q, i) => (i ? `H${X(q[0]).toFixed(1)}V${Y(+q[1]).toFixed(1)}` : `M${X(q[0]).toFixed(1)},${Y(+q[1]).toFixed(1)}`)).join("");
  const real = steps(saldos), yb = Y(Math.max(0, ymin)), g = [];
  for (let y = ymin; y <= ymax; y += step) if (y > 0) g.push(`<line x1="${PL}" x2="${W - PR}" y1="${Y(y).toFixed(1)}" y2="${Y(y).toFixed(1)}" class="grade"/><text x="${W - PR}" y="${(Y(y) - 5).toFixed(1)}" class="eixo" text-anchor="end">${(y / 1000).toLocaleString("pt-BR")} mil</text>`);
  for (let m = new Date(d0.getFullYear(), d0.getMonth() + 1, 1, 12); m <= dEnd; m = new Date(m.getFullYear(), m.getMonth() + 1, 1, 12)) { const x = X(iso(m)); g.push(`<line x1="${x.toFixed(1)}" x2="${x.toFixed(1)}" y1="${PT}" y2="${yb.toFixed(1)}" class="grade"/><text x="${(x + 4).toFixed(1)}" y="${H - 10}" class="eixo">${MES[m.getMonth()]}</text>`); }
  const minR = saldos.reduce((a, b) => (+b[1] < +a[1] ? b : a)), po = pr.slice(1, -1), minP = po.length ? po.reduce((a, b) => (b[1] < a[1] ? b : a)) : null;
  const ann = (q, t, below) => { const x = X(q[0]), y = Y(+q[1]), r = x < W * 0.7; return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5" class="ponto"/><text x="${(r ? x + 8 : x - 8).toFixed(1)}" y="${(below ? y + 18 : y - 10).toFixed(1)}" class="rot" text-anchor="${r ? "start" : "end"}">${esc(t)}</text>`; };
  const hx = X(hojeISO());
  return `<svg viewBox="0 0 ${W} ${H}" class="saldo-svg" role="img" aria-label="Saldo em conta dia a dia e previsto">${g.join("")}<line x1="${PL}" x2="${W - PR}" y1="${Y(0).toFixed(1)}" y2="${Y(0).toFixed(1)}" class="zero"/>
    <path d="${real}V${yb.toFixed(1)}H${X(saldos[0][0]).toFixed(1)}Z" class="area"/><path d="${real}" class="real"/>${pr.length > 2 ? `<path d="${steps(pr)}" class="prev"/>` : ""}
    ${hx > PL && hx < W - PR ? `<line x1="${hx.toFixed(1)}" x2="${hx.toFixed(1)}" y1="${PT - 14}" y2="${yb.toFixed(1)}" class="hoje"/><text x="${(hx + 6).toFixed(1)}" y="${PT - 4}" class="rot">hoje</text>` : ""}
    ${ann(minR, `${dm(String(minR[0]))}: ${brlK(+minR[1])}`, false)}${minP && minP[1] < +saldos[saldos.length - 1][1] ? ann(minP, `${dm(String(minP[0]))}: ${brlK(minP[1])} previsto`, true) : ""}</svg>
    <div class="leg"><span><i class="ln"></i>saldo em conta (até ${dm(last)})</span>${pr.length > 2 ? `<span><i class="ln tr"></i>previsto na planilha</span>` : ""}<span><i class="hj"></i>hoje</span></div>`;
}

async function telaFinanceiro() {
  cabecalho("Financeiro", "Caixa e recebimentos da Utarget");
  carregandoView();
  let d, cob; try { [d, cob] = await Promise.all([rpcMod("app_mod_financeiro"), rpcMod("app_fin_cobertura").catch(() => ({}))]); } catch (e) { return erroView(e); }
  if (st.view !== "financeiro") return;
  const i = d.indicadores || {}; const hoje = hojeISO();
  const serie = (d.ca?.mensal || []).filter((x) => +x.faturado || +x.recebido || +x.pago || m10(x.mes) === mesAtual()), meses = serie.map((x) => m10(x.mes));
  const sel = meses.includes(st.finMes) ? st.finMes : meses[meses.length - 1], atual = sel === mesAtual(), quandoMes = atual ? "no mês, até agora" : `em ${comp(sel)}`;
  const vencido = (d.ca?.inad_faixa || []).reduce((a, x) => a + (+x.valor || 0), 0), devem = (d.ca?.quem_deve || []).length;
  const semInad = cob && cob.receber_por_cliente === false; // fluxo de caixa não tem contas a receber por cliente: R$ 0 seria falso
  const mes = serie.find((x) => m10(x.mes) === sel) || {}, dreMes = mes.dre || {};
  const ms = serie;
  const top2 = (i.concentracao || []).slice(0, 2), pct2 = top2.reduce((s, c) => s + (+c.pct || 0), 0);
  const troca = (m) => { st.finMes = m === mesAtual() ? null : m; MODS.financeiro(); };
  const max = Math.max(1, ...ms.map((x) => Math.max(+x.faturado || 0, +x.recebido || 0, +x.pago || 0)));
  $("#view").innerHTML = `
    ${barraMes(meses, sel, `Conta Azul sincronizado em ${quando(d.ca?.sync)} · saldo da planilha de ${dm(m10(i.saldo_em))}`)}
    <div class="kpis">
      ${kpiM("Faturado", brl(mes.faturado), `${quandoMes} · ${n0(mes.clientes_faturados)} clientes`)}
      ${kpiM("Recebido", brl(mes.recebido), `${quandoMes} · ${brl(mes.recebido_atrasados)} eram atrasados`, "ok")}
      ${kpiM("Pago", brl(mes.pago), `${quandoMes} · saldo ${brl(mes.recebido - mes.pago)}`, mes.recebido - mes.pago < 0 ? "atr" : "")}
      ${kpiM("Falta receber", brl(+mes.a_vencer + +mes.vencido_aberto), `do que vence em ${comp(sel)} · ${brl(mes.vencido_aberto)} já vencidos`, mes.vencido_aberto > 0 ? "risco" : "ok")}
      ${kpiM(atual ? "Resultado parcial" : "Resultado", brl(dreMes.resultado_liquido), `${quandoMes}${atual ? " · mês ainda aberto" : ""}`, +dreMes.resultado_liquido < 0 ? "atr" : "ok")}
    </div>
    <h2 class="mes-h">Hoje, em qualquer mês escolhido</h2>
    <div class="kpis">
      ${kpiM("Recorrente (MRR)", brl(i.mrr), `${i.contratos_ativos ?? "—"} contratos, da lista de ${dm(m10(d.contratos_em))} · ticket ${brl(i.ticket_medio)}`)}
      ${kpiM("Vencido em aberto", brl(vencido), `${devem >= 10 ? "10 ou mais" : devem} clientes`, vencido > 0 ? "atr" : "ok")}
      ${kpiM("Caixa total", brl(i.saldo_bancos), `em ${dm(m10(i.saldo_em))} · ${brl(i.saldo_conta_corrente)} em conta + ${brl(i.reserva_aplicada)} de reserva · fôlego ${n1(i.folego_meses)} meses (${n1(i.folego_sem_reserva)} sem a reserva)`, i.folego_meses < 1 ? "atr" : "")}
    </div>
    <section class="card" style="margin-bottom:16px"><div class="sec-h"><div><h2>Saldo em conta</h2><p>Dia a dia e o que a planilha do financeiro prevê. A reserva aplicada no BB fica à parte e entra no fôlego.</p></div></div>
      ${saldoSvg(d.saldos, d.previsto)}</section>
    <div class="grade">
      <section class="card"><div class="sec-h"><div><h2>Mês a mês</h2><p>Faturado, recebido e pago no Conta Azul${ms.length ? ` desde ${comp(ms[0].mes)}` : ""}. Toque num mês para abrir.</p></div></div>
        <div class="leg"><span><i style="background:var(--c-ok)"></i>Faturado</span><span><i style="background:var(--ok-ink)"></i>Recebido</span><span><i style="background:var(--c-risco)"></i>Pago</span></div>
        <div class="barras">${ms.map((x) => `<div class="bc${m10(x.mes) === sel ? " sel" : ""}" data-mes="${m10(x.mes)}" data-tipm="${esc(comp(x.mes))}|${brl(x.faturado)}|${brl(x.recebido)}|${brl(x.pago)}"><div class="bb">
          <i style="height:${(+x.faturado / max) * 100}%;background:var(--c-ok)"></i><i style="height:${(+x.recebido / max) * 100}%;background:var(--ok-ink)"></i><i style="height:${(+x.pago / max) * 100}%;background:var(--c-risco)"></i></div><span>${MES[+String(x.mes).slice(5, 7) - 1]}</span></div>`).join("")}</div></section>
      <div style="display:grid;gap:16px;align-content:start">
        <section class="card"><div class="sec-h"><div><h2>Concentração</h2><p>${pct2 >= 50 ? `<b style="color:var(--atr-ink)">${top2.map((c) => esc(c.cliente)).join(" e ")} somam ${n1(pct2)}% do recorrente.</b> Perder um deles muda o caixa.` : "Maiores contratos no recorrente."}</p></div></div>
          ${(i.concentracao || []).map((c) => `<div class="pct" style="display:grid;grid-template-columns:110px 1fr 70px;gap:10px;align-items:center;margin:6px 0"><span class="forte" style="font-weight:700">${esc(c.cliente)}</span><span class="tr"><i style="width:${c.pct}%"></i></span><span class="num" style="text-align:right">${n1(c.pct)}%</span></div>`).join("")}</section>
        ${devem ? "" : `<section class="card"><div class="sec-h"><div><h2>Inadimplência</h2><p>Parcelas vencidas em aberto.</p></div></div>${tabela([["Cliente"], ["Parcelas", "n"], ["Em aberto", "n"], ["Dias", "n"]],
          d.inadimplencia.map((x) => `<tr ${x.entidade_id ? `data-ent="${x.entidade_id}"` : 'style="cursor:default"'}><td class="forte">${esc(x.cliente)}</td><td class="n">${x.parcelas}</td><td class="n">${brl(x.em_aberto)}</td><td class="n"><span class="pill ${x.dias > 30 ? "atr" : "risco"}">${x.dias}</span></td></tr>`), semInad ? "Ainda não medida: a planilha de fluxo de caixa registra as entradas por banco, não por cliente. Entra com a carga do Conta Azul (contas a receber por cliente)." : "Nenhuma parcela vencida em aberto.")}</section>`}
      </div>
    </div>
    ${blocoContaAzul(d.ca, sel)}
    <div style="color:var(--ink3);font-size:12.5px;margin:4px">Última importação da planilha: ${quando(i.ultima_importacao)}.</div>
    ${linhaAgora([d.ca && d.ca.das_aberto && d.ca.das_aberto.periodos_em_aberto ? `<b>${d.ca.das_aberto.periodos_em_aberto} DAS da própria Utarget em aberto</b> (${brl(d.ca.das_aberto.principal_em_aberto)} de principal, de ${comp(d.ca.das_aberto.primeiro_pa)} a ${comp(d.ca.das_aberto.ultimo_pa)}): confirmar com o Izaac se foram pagos ou parcelados.` : "", d.ca && (d.ca.dre || []).length && +d.ca.dre[d.ca.dre.length - 1].resultado_liquido < 0 ? `Resultado líquido de <b>${comp(d.ca.dre[d.ca.dre.length - 1].mes)}</b> no Conta Azul foi <b>${brl(d.ca.dre[d.ca.dre.length - 1].resultado_liquido)}</b>.` : "", i.folego_meses != null && i.folego_meses < 1 ? `O caixa cobre <b>${n1(i.folego_meses)}</b> mês de despesa: confirmar os recebimentos do mês antes de qualquer compra.` : "", pct2 >= 50 ? `<b>${esc(top2.map((c) => c.cliente).join(" e "))}</b> somam ${n1(pct2)}% do recorrente: fechar novos contratos dilui o risco.` : "", semInad ? "A inadimplência passa a ser medida quando o contas a receber do Conta Azul entrar na fase 1." : ""].filter(Boolean).join(" ") || "Caixa e recebimentos em ordem.")}`;
  $$(".bc").forEach((b) => { const [m, f, r, p] = b.dataset.tipm.split("|"); b.onmousemove = (e) => dica(e, `<div class="tt">${m}</div>${tipLinha("var(--c-ok)", "Faturado", f)}${tipLinha("var(--ok-ink)", "Recebido", r)}${tipLinha("var(--c-risco)", "Pago", p)}`); b.onmouseleave = () => dica(); b.onclick = () => troca(b.dataset.mes); });
  ligaIr($("#view")); ligaMes(meses, sel, troca);
}


// ---------------------------------------------------------------- Conta Azul (cópia sincronizada, vinda do Utarget Brain em 24/11/2026)
function blocoContaAzul(ca, sel) {
  if (!ca || !(ca.dre || []).length) return "";
  const dre = (ca.mensal || []).map((x) => x.dre).filter((x) => x && (+x.receita_bruta || +x.custos_fixos)), ult = dre.find((x) => m10(x.mes) === sel) || {}, aberto = (m) => m10(m) === mesAtual(), rec = (ca.receber || []), pe = ca.equilibrio || {}, das = ca.das_aberto || {};
  const somaInad = (ca.inad_faixa || []).reduce((a, x) => a + (+x.valor || 0), 0);
  const linhaDre = (rot, k, forte) => `<tr><td class="${forte ? "forte" : ""}">${rot}</td>${dre.map((m) => `<td class="n ${forte ? "forte" : ""} ${m10(m.mes) === sel ? "mes-c" : ""}" style="${+m[k] < 0 ? "color:var(--atr-ink)" : ""}">${brlK(+m[k])}</td>`).join("")}</tr>`;
  return `
    <h2 class="h-sec" style="margin:28px 0 4px;font-size:22px;font-weight:800">Conta Azul</h2>
    <p style="margin:0 0 12px;color:var(--ink2)">Cópia sincronizada do Conta Azul, com a classificação de DRE feita pela Cristina. Última cópia: ${quando(ca.sync)}.</p>
    <div class="kpis">
      ${kpiM("Resultado líquido", brl(ult.resultado_liquido), `${comp(sel)}${aberto(sel) ? ", parcial" : ""} · receita bruta ${brl(ult.receita_bruta)}`, +ult.resultado_liquido < 0 ? "atr" : "ok")}
      ${kpiM("Ponto de equilíbrio", brl(pe.ponto_equilibrio_receita), `${n1(pe.ponto_equilibrio_clientes)} clientes de ticket médio · margem de segurança ${pe.margem_seguranca == null ? "—" : n1(pe.margem_seguranca * 100) + "%"}`)}
      ${kpiM("Vencido no Conta Azul", brl(somaInad), `${(ca.quem_deve || []).length} clientes com valor vencido`, somaInad > 0 ? "atr" : "ok")}
      ${kpiM("DAS em aberto", das.periodos_em_aberto ? brl(das.principal_em_aberto) : "Nenhum", das.periodos_em_aberto ? `${das.periodos_em_aberto} períodos · de ${comp(das.primeiro_pa)} a ${comp(das.ultimo_pa)}` : "Simples Nacional em dia", das.periodos_em_aberto ? "atr" : "ok")}
    </div>
    <section class="card" style="margin-bottom:16px"><div class="sec-h"><div><h2>Resultado por mês</h2><p>DRE mês a mês, com o mês atual ainda parcial, das fórmulas sobre a cópia do Conta Azul. "A classificar" é lançamento sem categoria de DRE.</p></div></div>
      <div class="tbw"><table class="tb"><thead><tr><th></th>${dre.map((m) => `<th class="n ${m10(m.mes) === sel ? "mes-c" : ""}">${esc(comp(m.mes))}${aberto(m.mes) ? " (parcial)" : ""}</th>`).join("")}</tr></thead><tbody>
        ${linhaDre("Receita bruta", "receita_bruta", true)}${linhaDre("Impostos", "impostos")}${linhaDre("Receita líquida", "receita_liquida")}${linhaDre("Custos variáveis", "custos_variaveis")}${linhaDre("Margem de contribuição", "margem_contribuicao", true)}${linhaDre("Custos fixos", "custos_fixos")}${linhaDre("Resultado operacional", "resultado_operacional", true)}${linhaDre("Não operacional", "nao_operacional")}${linhaDre("Resultado líquido", "resultado_liquido", true)}${linhaDre("A classificar", "pendente_classificar")}
      </tbody></table></div></section>
    <div class="grade">
      <section class="card"><div class="sec-h"><div><h2>A receber por mês</h2><p>Faturado na competência, esperado, recebido e em aberto.</p></div></div>
        ${tabela([["Mês"], ["Faturado", "n"], ["Recebido", "n"], ["Vencido em aberto", "n"], ["A vencer", "n hm"], ["NF emitidas", "n hm"]],
          rec.map((x) => `<tr style="cursor:default"><td class="forte">${esc(comp(x.mes))}</td><td class="n">${brl(x.faturado)}</td><td class="n">${brl(x.recebido_do_mes)}</td><td class="n" style="${+x.vencido_aberto > 0 ? "color:var(--atr-ink)" : ""}">${brl(x.vencido_aberto)}</td><td class="n hm">${brl(x.a_vencer)}</td><td class="n hm">${x.nf_qtd ?? "—"}</td></tr>`))}</section>
      <div style="display:grid;gap:16px;align-content:start">
        <section class="card"><div class="sec-h"><div><h2>Quem mais deve</h2><p>Os 10 maiores valores vencidos.</p></div></div>
          ${tabela([["Cliente"], ["Vencido", "n"], ["Desde", "n hm"], ["Parcelas", "n hm"]],
            (ca.quem_deve || []).map((x) => `<tr style="cursor:default"><td class="forte">${esc(x.cliente)}</td><td class="n" style="color:var(--atr-ink)">${brl(x.vencido)}</td><td class="n hm">${dmy(x.vencimento_mais_antigo)}</td><td class="n hm">${x.parcelas_abertas}</td></tr>`), "Nenhum valor vencido.")}</section>
        <section class="card"><div class="sec-h"><div><h2>Contas no Conta Azul</h2><p>Saldo atual informado pela API.</p></div></div>
          ${tabela([["Conta"], ["Saldo", "n"]], (ca.contas || []).map((x) => `<tr style="cursor:default"><td class="forte">${esc(x.nome)}<div style="color:var(--ink3);font-size:12px">${esc(x.banco || "")}</div></td><td class="n">${x.saldo == null ? "—" : brl(x.saldo)}</td></tr>`))}</section>
      </div>
    </div>`;
}

// ---------------------------------------------------------------- placar de clientes (Margem), vindo do Utarget Brain
const FAIXA_COR = { Desligar: "atr", Reajustar: "risco", Manter: "ok" };
async function blocoPlacar(alvo) {
  let d; try { d = await rpcMod("app_mod_placar"); } catch (e) { alvo.innerHTML = ""; return; }
  const p = d.placar || [], per = d.periodo || {};
  const cont = (f) => p.filter((x) => x.faixa === f).length;
  alvo.innerHTML = `
    <h2 style="margin:28px 0 4px;font-size:22px;font-weight:800">Placar de clientes</h2>
    <p style="margin:0 0 12px;color:var(--ink2)">Resultado de cada cliente${per.inicio ? ` de ${dmy(per.inicio)} a ${dmy(per.fim)}` : ""}: faturado do Conta Azul contra horas e custo cheio. <b>${cont("Desligar")}</b> para desligar, <b>${cont("Reajustar")}</b> para reajustar, <b>${cont("Manter")}</b> para manter. Decisão de reajuste ou desligamento é da diretoria.</p>
    <section class="card">${tabela([["Cliente"], ["Faixa"], ["Honorário/mês", "n hm"], ["Horas/mês", "n hm"], ["Faturado/hora", "n hm"], ["Empate/hora", "n hm"], ["Resultado", "n"], ["Reajuste p/ meta", "n hm"]],
      p.map((x) => `<tr style="cursor:default"><td class="forte">${esc(x.entidade)}${x.observacao ? `<div style="color:var(--ink3);font-size:12px;font-weight:400">${esc(x.observacao)}</div>` : ""}</td><td>${x.faixa ? `<span class="pill ${FAIXA_COR[x.faixa] || "neu"}">${esc(x.faixa)}</span>` : "—"}</td><td class="n hm">${brl(x.honorario_mensal)}</td><td class="n hm">${n1(x.horas_mes)}</td><td class="n hm">${brl(x.faturado_hora)}</td><td class="n hm">${brl(x.faturado_hora_empate)}</td><td class="n" style="${+x.resultado < 0 ? "color:var(--atr-ink)" : ""}">${brl(x.resultado)}</td><td class="n hm">${x.reajuste_meta == null ? "—" : "+" + n1(x.reajuste_meta * 100) + "%"}</td></tr>`))}</section>`;
}

// ---------------------------------------------------------------- EQUIPE (capacidade, horas, custo, ponto, competição) · só diretoria
async function telaEquipe() {
  cabecalho("Equipe", "Capacidade por área, horas, custo, ponto e competição · dado pessoal e salarial, só diretoria");
  carregandoView();
  let d; try { d = await rpcMod("app_mod_equipe"); } catch (e) { return erroView(e); }
  const meses = [...new Set((d.equipe_mes || []).map((x) => String(x.mes).slice(0, 10)))].sort();
  // abre no último mês com folha importada: o mês corrente ainda não tem folha nem ponto (24/11/2026)
  const comFolha = meses.filter((m) => (d.equipe_mes || []).some((x) => String(x.mes).slice(0, 10) === m && !x.sem_folha));
  if (!meses.includes(st.equipeMes)) st.equipeMes = comFolha[comFolha.length - 1] || meses[meses.length - 1];
  const mesSel = st.equipeMes;
  const semFolhaMes = !comFolha.includes(mesSel), semPontoMes = !(d.ponto_mes || []).some((x) => String(x.mes).slice(0, 10) === mesSel);
  const eq = (d.equipe_mes || []).filter((x) => String(x.mes).slice(0, 10) === mesSel);
  const cap = (d.capacidade || []).filter((x) => String(x.mes).slice(0, 10) === mesSel);
  const pt = (d.ponto_mes || []).filter((x) => String(x.mes).slice(0, 10) === mesSel);
  const pct = (v) => (v == null ? "—" : n1(+v * (Math.abs(+v) <= 2 ? 100 : 1)) + "%");
  $("#view").innerHTML = `
    <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin:0 0 12px"><div class="seg top-seg vseg" role="group" aria-label="Mês">${meses.map((m) => `<button data-eqm="${m}" aria-pressed="${m === mesSel}">${esc(comp(m))}</button>`).join("")}</div>
      <span style="color:var(--ink2)">Fonte: produtividade do G-Click, folha, ponto e Workmonitor (Utarget Brain).</span></div>
    ${semFolhaMes || semPontoMes ? `<div class="agora"><span class="ag-r">Atenção</span><span>${esc(comp(mesSel))} ainda ${semFolhaMes ? "não tem a folha importada" : ""}${semFolhaMes && semPontoMes ? " nem " : ""}${semPontoMes ? "o ponto e o Workmonitor importados" : ""}: custo, empate, meta e ponto ficam em branco até a carga. As horas do G-Click já estão.</span></div>` : ""}
    <section class="card" style="margin-bottom:16px"><div class="sec-h"><div><h2>Capacidade por área</h2><p>Horas que a carteira pede no tempo padrão contra as horas disponíveis da equipe.</p></div></div>
      ${tabela([["Área"], ["Demanda (padrão)", "n hm"], ["Horas reais", "n"], ["Capacidade", "n"], ["Utilização", "n"], ["Contratar acima de", "n hm"], ["Ociosa abaixo de", "n hm"]],
        cap.map((x) => `<tr style="cursor:default"><td class="forte">${esc(x.area)}</td><td class="n hm">${n1(x.demanda_padrao)}</td><td class="n">${n1(x.horas_reais)}</td><td class="n">${n1(x.capacidade)}</td><td class="n" style="${+x.utilizacao > +x.limite_contratar ? "color:var(--atr-ink);font-weight:700" : ""}">${pct(x.utilizacao)}</td><td class="n hm">${pct(x.limite_contratar)}</td><td class="n hm">${pct(x.limite_ocioso)}</td></tr>`))}</section>
    <section class="card" style="margin-bottom:16px"><div class="sec-h"><div><h2>Pessoas no mês</h2><p>Horas, eficiência contra o tempo padrão, custo total e quanto cada pessoa precisa entregar para empatar e para a meta.</p></div></div>
      ${tabela([["Pessoa"], ["Área", "hm"], ["Horas", "n"], ["Em clientes", "n hm"], ["Eficiência", "n hm"], ["Custo total", "n"], ["Receita atribuída", "n hm"], ["Empate", "n"], ["Meta", "n hm"]],
        eq.map((x) => `<tr style="cursor:default"><td class="forte">${esc(x.usuario)}<div style="color:var(--ink3);font-size:12px;font-weight:400">${esc(x.papel || "")} · ${esc(x.vinculo || "")}</div></td><td class="hm">${esc(x.area_principal || "—")}</td><td class="n">${n1(x.horas)}</td><td class="n hm">${n1(x.horas_clientes)}</td><td class="n hm" title="${x.eficiencia == null ? "Sem tarefas com tempo padrão definido no mês" : ""}">${x.eficiencia == null ? '<span style="color:var(--ink3)">sem padrão</span>' : pct(x.eficiencia)}</td><td class="n">${x.sem_folha ? '<span style="color:var(--ink3)">sem folha</span>' : brl(x.custo_total)}</td><td class="n hm">${brl(x.receita_atribuida)}</td><td class="n">${brl(x.entrega_empate)}</td><td class="n hm">${brl(x.entrega_meta)}</td></tr>`))}</section>
    <div class="grade">
      <section class="card"><div class="sec-h"><div><h2>Ponto e computador</h2><p>Dias, ausências, atrasos e tempo produtivo sobre a jornada.</p></div></div>
        ${tabela([["Pessoa"], ["Dias", "n hm"], ["Ausências", "n"], ["Atrasos", "n"], ["Produtivo/jornada", "n"], ["Ociosas (h)", "n hm"]],
          pt.map((x) => `<tr style="cursor:default"><td class="forte">${esc(x.usuario)}</td><td class="n hm">${x.dias_trabalhados}</td><td class="n">${x.ausencias}</td><td class="n">${x.atrasos}</td><td class="n">${pct(x.produtivo_sobre_jornada)}</td><td class="n hm">${n1(x.horas_ociosas)}</td></tr>`), "Sem ponto importado para o mês.")}</section>
      <section class="card"><div class="sec-h"><div><h2>Competição do trimestre</h2><p>Pontos de eficiência, prazo, qualidade e assiduidade. Só entra quem é elegível.</p></div></div>
        ${tabela([["Pessoa"], ["Pontos", "n"], ["Eficiência", "n hm"], ["Prazo", "n hm"], ["Qualidade", "n hm"], ["Assiduidade", "n hm"]],
          (d.competicao || []).filter((x) => x.elegivel).map((x) => `<tr style="cursor:default"><td class="forte">${esc(x.usuario)}${x.criterios_com_dado < 4 ? `<div style="color:var(--ink3);font-size:12px;font-weight:400">${x.criterios_com_dado} de 4 critérios com dado</div>` : ""}<div style="color:var(--ink3);font-size:12px;font-weight:400">${esc(x.area || "")}</div></td><td class="n forte">${n1(x.pontos)}</td><td class="n hm">${n1(x.p_eficiencia)}</td><td class="n hm">${n1(x.p_prazo)}</td><td class="n hm">${n1(x.p_qualidade)}</td><td class="n hm">${n1(x.p_assiduidade)}</td></tr>`))}</section>
    </div>`;
  $$("[data-eqm]").forEach((b) => (b.onclick = () => { st.equipeMes = b.dataset.eqm; telaEquipe(); }));
  ligaIr($("#view"));
}

// ---------------------------------------------------------------- FECHAMENTO CONTÁBIL (fichas da Cristina, vindas do Utarget Brain)
async function telaFechamento() {
  cabecalho("Fechamento contábil", "Pendências, propostas de lançamento e reaberturas por cliente");
  carregandoView();
  let d; try { d = await rpcMod("app_mod_fechamento"); } catch (e) { return erroView(e); }
  const c = d.carteira || [], pend = d.pendencias || [];
  const tot = (k) => c.reduce((a, x) => a + (+x[k] || 0), 0);
  const prox = (x) => (+x.propostas_aguardando_rt ? "Aprovar propostas" : +x.aprovadas_nao_importadas ? "Importar no Domínio" : +x.reaberturas_abertas ? "Fechar reabertura" : +x.pendencias_abertas ? "Resolver pendências" : "Em dia");
  $("#view").innerHTML = `
    <div class="kpis">
      ${kpiM("Pendências abertas", tot("pendencias_abertas"), `${c.filter((x) => +x.pendencias_abertas).length} clientes`, tot("pendencias_abertas") ? "risco" : "ok")}
      ${kpiM("Propostas aguardando RT", tot("propostas_aguardando_rt"), "lançamentos propostos para aprovar", tot("propostas_aguardando_rt") ? "atr" : "ok")}
      ${kpiM("Aprovadas não importadas", tot("aprovadas_nao_importadas"), "aguardando importação no Domínio", tot("aprovadas_nao_importadas") ? "risco" : "ok")}
      ${kpiM("Reaberturas", tot("reaberturas_abertas"), "períodos reabertos", tot("reaberturas_abertas") ? "atr" : "ok")}
    </div>
    <section class="card" style="margin-bottom:16px"><div class="sec-h"><div><h2>Por cliente</h2><p>Os ${c.length} clientes com ficha de fechamento. Lançamento só entra no Domínio depois de aprovado pela responsável técnica.</p></div></div>
      ${tabela([["Cliente"], ["Pendências", "n"], ["Aguardando RT", "n hm"], ["Aprovadas não importadas", "n hm"], ["Reaberturas", "n hm"], ["Próximo passo"], ["Atualizado", "n hm"]],
        c.map((x) => `<tr ${x.entidade_id ? `data-ent="${x.entidade_id}"` : 'style="cursor:default"'}><td class="forte">${esc(x.sigla)}<div style="color:var(--ink3);font-size:12px;font-weight:400">${esc(x.razao_social || "")}</div></td><td class="n">${x.pendencias_abertas}</td><td class="n hm">${x.propostas_aguardando_rt}</td><td class="n hm">${x.aprovadas_nao_importadas}</td><td class="n hm">${x.reaberturas_abertas}</td><td>${prox(x) === "Em dia" ? '<span class="pill ok">Em dia</span>' : `<span class="pill risco">${prox(x)}</span>`}</td><td class="n hm">${dmy(String(x.ultima_atualizacao || "").slice(0, 10))}</td></tr>`))}</section>
    <section class="card"><div class="sec-h"><div><h2>Pendências abertas</h2><p>As 300 mais recentes.</p></div></div>
      ${tabela([["Cliente"], ["Área", "hm"], ["Pendência"], ["Responsável", "hm"], ["Valor", "n hm"]],
        pend.map((x) => `<tr style="cursor:default"><td class="forte">${esc(x.sigla)}</td><td class="hm">${esc(x.area || "")}</td><td style="white-space:normal">${esc(x.texto || "")}</td><td class="hm">${esc(x.responsavel || "—")}</td><td class="n hm">${x.valor == null ? "—" : brl(x.valor)}</td></tr>`), "Nenhuma pendência aberta.")}</section>`;
  ligaIr($("#view"));
}

// ---------------------------------------------------------------- MARGEM (custo-hora por departamento × grupo econômico)
async function telaMargem() {
  cabecalho("Margem", "Resultado por grupo econômico com custo-hora de cada departamento");
  carregandoView();
  const pm = st.margemMes ? { p_mes: st.margemMes } : {};
  let d, cm; try { [d, cm] = await Promise.all([rpcMod("app_mod_margem", pm), rpcMod("app_mod_margem_comum", pm).catch(() => null)]); } catch (e) { return erroView(e); }
  if (st.view !== "margem") return;
  const mi = d.meses || [], meses = mi.map((x) => m10(x.mes)), ultMes = meses[meses.length - 1], sel = m10(d.resumo?.competencia_horas), inc = mi.find((x) => m10(x.mes) === sel)?.incompletos || [];
  const semHoras = meses.includes(mesAtual()) ? [] : [mesAtual()];
  const r = d.resumo || {}; const pc = d.parametros_custo || {};
  // custo comum aberto por natureza (estrutura, gestão, horas internas); aquisição fica fora da margem
  const cItens = (cm?.itens || []).filter((i) => i.natureza === "comum"), aItens = (cm?.itens || []).filter((i) => i.natureza === "aquisicao");
  const somaG = (g) => cItens.filter((i) => i.grupo === g).reduce((a, i) => a + +i.valor, 0);
  const COMUM_G = [["Estrutura", "Estrutura", "Sistemas, financeiro interno, ocupação, copa, tarifas e CRC"], ["Mentoria e cursos", "Formação", "Mentoria de R$ 35.690 (out/2026) em 12 meses e cursos recorrentes"], ["Gestão e coordenação", "Gestão", "Parte do tempo de Cris, Jean e Lucas dedicada a gerir o escritório"], ["Horas internas da equipe", "Horas", "Horas que a equipe lançou em atividades internas, sem cliente"]];
  const aqTot = aItens.reduce((a, i) => a + +i.valor, 0);
  const abertos = st.margemAbertos || (st.margemAbertos = new Set());
  const modo = st.margemModo || (st.margemModo = "grupo");
  let cnpjs = [];
  if (modo === "cnpj") { try { cnpjs = await rpcMod("app_mod_margem_cnpj", pm); } catch (e) { return erroView(e); } }
  const gs = d.grupos.filter((x) => casa(x, ["grupo", "status"]) || (x.unidades || []).some((u) => casa(u, ["sigla", "cliente"])));
  const comHoras = d.grupos.filter((x) => x.resultado != null);
  const res = comHoras.reduce((a, x) => a + +x.resultado, 0), neg = comHoras.filter((x) => x.resultado < 0);
  const dep0 = d.departamentos[0] || {};
  const custoTot = d.departamentos.reduce((a, k) => a + +k.custo_direto, 0) + +(dep0.custo_comum_total || 0);
  const recTot = d.grupos.reduce((a, x) => a + +(x.receita_liquida || 0), 0);
  const honTot = d.grupos.reduce((a, x) => a + +(x.honorario || 0), 0), tribTot = honTot - recTot;
  const semDono = custoTot - comHoras.reduce((a, x) => a + +x.custo_total, 0);
  const mg = (v) => (v == null ? "—" : `<span class="${v < 0 ? "t-atr" : v < 40 ? "t-risco" : "t-ok"}">${n1(v)}%</span>`);
  const linha = (x) => {
    const ab = abertos.has(x.grupo), top = (x.deptos || [])[0];
    return `<tr class="gr" data-g="${esc(x.grupo)}">
      <td class="cl-c"><b><span class="tg">${ab ? "▾" : "▸"}</span>${esc(x.grupo)}</b><small>${x.cnpjs > 1 ? plural(x.cnpjs, "CNPJ", "CNPJs") + " no grupo" : esc(x.unidades?.[0]?.cliente || "")}</small></td>
      <td class="n">${brl(x.honorario)}</td><td class="n">${x.custo_total == null ? "—" : brl(x.custo_total)}</td>
      <td class="n">${x.resultado == null ? "—" : `<span class="${x.resultado < 0 ? "t-atr" : ""}">${brl(x.resultado)}</span>`}</td><td class="n">${mg(x.margem_pct)}</td>
      <td class="n" title="${x.recebido_pct == null ? "Sem parcela vencida nos últimos 90 dias" : `Recebeu ${n1(x.recebido_pct)}% do que venceu nos últimos 90 dias`}${+x.vencido > 0 ? ` · ${brl(x.vencido)} vencido desde ${dmy(x.vencido_desde)}` : ""}">${x.custo_total == null ? "—" : mg(x.margem_caixa_pct)}${+x.vencido > 0 ? `<small style="display:block;color:var(--atr-ink);font-size:11.5px">${brl(x.vencido)} vencido</small>` : ""}</td>
      <td class="hm">${top ? `<b style="font-size:12.5px">${esc(top.departamento)}</b> <small style="color:var(--ink3)">${n1(top.horas)}h · ${n0(top.pct)}% do custo</small>` : '<span style="color:var(--ink3)">sem apontamento</span>'}</td>
      <td><div class="mg-acts"><button class="st-b" data-mgg="${esc(x.grupo)}" title="Abrir análise de rentabilidade">${pillSem(x.status)}</button>${botaoRel("g", x.grupo)}</div></td></tr>
      ${ab ? `<tr class="un"><td colspan="8"><div class="mg-ab">
        <div><div class="mg-t">Custo por departamento</div>${(x.deptos || []).map((k) => `<div class="mg-l"><span>${esc(k.departamento)}</span><span class="tr"><i style="width:${k.pct}%"></i></span><b>${brl(k.custo)}</b><small>${n1(k.horas)}h</small></div>`).join("") || '<div style="color:var(--ink3);font-size:12.5px">Sem horas apontadas na competência.</div>'}</div>
        <div><div class="mg-t">CNPJs do grupo</div>${(x.unidades || []).map((u) => `<button class="mg-u" ${u.entidade_id ? `data-ent="${u.entidade_id}"` : ""}><span>${esc(u.sigla || "—")}</span><small>${esc(u.cliente || "")}</small><b>${brl(u.honorario)}</b></button>`).join("")}</div>
      </div></td></tr>` : ""}`;
  };
  const resOp = recTot - custoTot;
  const depOrd = DEPS.map((k) => d.departamentos.find((x) => x.departamento === k)).filter(Boolean);
  const cascata = [{ rot: "Honorários", rot2: "do mês", v: honTot, total: true, cor: "var(--c-ok)", sub: "Contratos ativos + projetos ÷ 12" },
      { rot: "Tributos", rot2: "Simples", v: -tribTot, cor: "var(--s-neu)", sub: "DAS sobre a nota: custo, não desconto" }]
    .concat(depOrd.map((k) => ({ rot: k.departamento, rot2: `${n0(k.horas_apontadas)}h`, v: -k.custo_direto, cor: DEPC[k.departamento], sub: `Custo direto de quem produz · R$ ${n1(k.custo_direto_hora)}/h` })))
    .concat(cItens.length ? COMUM_G.map(([g, rot, sub]) => ({ rot, rot2: g === "Horas internas da equipe" ? "internas" : "", v: -somaG(g), cor: "var(--s-neu)", sub }))
      : [{ rot: "Comum", rot2: "estrutura", v: -dep0.custo_comum_total, cor: "var(--s-neu)", sub: "Sistemas, ocupação, gestão, financeiro, encargos e mentoria" }])
    .concat([
             { rot: "Resultado", rot2: "operação", v: resOp, total: true, cor: resOp < 0 ? "var(--c-atr)" : "var(--ok-ink)" }]);
  const pts = comHoras.map((x) => ({ id: x.grupo, x: +x.honorario, y: +x.custo_total, r: +x.horas || 1, st: x.status,
    tip: `<div class="tt">${esc(x.grupo)}${x.cnpjs > 1 ? ` · ${x.cnpjs} CNPJs` : ""}</div>${tipLinha("var(--c-ok)", "Honorário", brl(x.honorario))}${tipLinha(STC[x.status], "Custo de servir", brl(x.custo_total))}${tipLinha("var(--ink)", "Resultado", brl(x.resultado))}<div style="font-size:11.5px;color:var(--ink3);margin-top:4px">${n1(x.horas)}h · margem ${n1(x.margem_pct)}% · clique para a análise</div>` }));
  const topG = [...comHoras].sort((a, b) => b.custo_total - a.custo_total).slice(0, 10).map((x) => {
    const partes = {}; const extra = {}; (x.deptos || []).forEach((k) => { partes[k.departamento] = +k.custo; extra[k.departamento] = `${n1(k.horas)}h · ${n0(k.pct)}% do custo do grupo`; });
    return { rot: x.grupo, partes, extra, total: +x.custo_total, marcador: +x.receita_liquida, valor: `<span class="${x.resultado < 0 ? "t-atr" : ""}">${kbrl(x.resultado)}</span>`, valor2: `margem ${n0(x.margem_pct)}%`, attr: `data-mgg="${esc(x.grupo)}"` };
  });
  $("#view").innerHTML = `
    ${barraMes(meses, sel, "As horas são do mês escolhido. Honorários e custos da equipe são os do cadastro atual.", semHoras)}
    ${semHoras.length && sel === ultMes ? `<div class="agora"><span class="ag-r">Atenção</span><span><b>${comp(mesAtual())}</b> ainda não tem horas no banco. A tela abre no último mês carregado, <b>${comp(ultMes)}</b>, e passa sozinha para o mês atual quando o relatório de produtividade do G-Click for carregado.</span></div>` : ""}
    ${inc.length ? `<div class="agora"><span class="ag-r">Incompleto</span><span>Em ${comp(sel)} faltam horas no fim do mês: ${inc.map((x) => `<b>${esc(x.nome)}</b> só até ${dm(x.ate)}`).join(", ")}. A divisão do custo entre clientes pode mudar.</span></div>` : ""}
    <section class="card" style="margin-bottom:16px"><div class="hero">
      <div class="hero-n"><span class="rot">Resultado da operação · ${comp(r.competencia_horas)}</span>
        <span class="num ${resOp < 0 ? "t-atr" : ""}">${kbrl(resOp)}</span>
        <span class="sub">Margem de <b>${n1((100 * resOp) / (honTot || 1))}%</b> sobre <b>${brl(honTot)}</b> de honorários, já com <b>${brl(tribTot)}</b> de tributos no custo.<br>
          <b>${neg.length}</b> ${neg.length === 1 ? "grupo dá" : "grupos dão"} prejuízo${neg.length ? ` (${neg.slice(0, 3).map((x) => esc(x.grupo)).join(", ")})` : ""}.<br>
          <b>${brl(semDono)}</b> do custo está em horas de clientes sem contrato ativo no banco.<br>
          Inadimplência: <b>${brl(d.grupos.reduce((a, x) => a + +(x.vencido || 0), 0))}</b> vencidos no Conta Azul; descontando o que não foi pago nos últimos 90 dias, o resultado cai <b>${brl(comHoras.reduce((a, x) => a + Math.max(0, +x.resultado - +(x.resultado_caixa ?? x.resultado)), 0))}</b> por mês (coluna "Margem recebida").</span></div>
      <div>${vizCascata(cascata)}</div></div></section>
    ${cItens.length ? `<section class="card" style="margin-bottom:16px"><div class="sec-h"><div><h2>Do que é feito o custo comum</h2><p>${brl(cItens.reduce((a, i) => a + +i.valor, 0))} por mês divididos pelas horas de cliente. Aquisição de clientes (comercial e social mídia) não entra: são <b>${brl(aqTot)}</b> por mês fora da margem.</p></div></div>
        <div class="bi-r c4">${COMUM_G.map(([g, rot]) => `<div><div class="mg-t" style="margin-bottom:6px">${esc(g)} · <b>${brl(somaG(g))}</b></div>${vizBarras(cItens.filter((i) => i.grupo === g).map((i) => ({ rot: i.item.replace(/^(Gestão|Horas internas) · /, ""), valor: brl(i.valor), partes: [{ v: +i.valor, cor: "var(--s-neu)", rot: i.item }] })), { max: Math.max(...cItens.map((i) => +i.valor)) })}</div>`).join("")}</div>
        <div style="margin-top:12px;font-size:12.5px;color:var(--ink2)"><b>Fora da margem (aquisição):</b> ${aItens.map((i) => `${esc(i.item)} ${brl(i.valor)}`).join(" · ")}</div></section>` : ""}
    <div class="bi-r c2">
      <section class="card"><div class="sec-h"><div><h2>Honorário × custo de servir</h2><p>Cada bolha é um grupo econômico; o tamanho é o número de horas. Acima da linha vermelha, o grupo dá prejuízo.</p></div></div>
        ${legenda([["Prejuízo", STC.critico], ["Abaixo de 40%", STC.atencao], ["Margem saudável", STC.ok], ["Empate", "var(--c-atr)", "ln"], ["Margem-alvo 40%", "var(--ok-ink)", "ln"]])}
        ${vizDispersao(pts, { das: 11, alvo: 40 })}</section>
      <section class="card"><div class="sec-h"><div><h2>Custo-hora por departamento</h2><p>Custo direto de quem produz + parcela do custo comum por hora.</p></div></div>
        ${legenda([["Direto do departamento", "var(--s1)"], ["Custo comum", "var(--s-neu)"]])}
        ${vizBarras(depOrd.sort((a, b) => b.custo_hora - a.custo_hora).map((k) => ({ rot: k.departamento, valor: `R$ ${n0(k.custo_hora)}`,
          partes: [{ v: +k.custo_direto_hora, cor: DEPC[k.departamento], rot: "Direto" }, { v: +k.custo_comum_hora, cor: "var(--s-neu)", rot: "Comum" }] })), { fmt: (v) => "R$ " + n1(v) + "/h" })}
        <div class="tbw" style="margin-top:14px">${tabela([["Departamento"], ["Horas", "n"], ["Custo direto", "n"], ["Custo-hora", "n"]],
          d.departamentos.map((k) => `<tr style="cursor:default"><td class="forte">${esc(k.departamento)}</td><td class="n">${n1(k.horas_apontadas)}</td><td class="n">${brl(k.custo_direto)}</td><td class="n"><b>R$ ${(+k.custo_hora).toFixed(2).replace(".", ",")}</b></td></tr>`))}</div></section>
    </div>
    <section class="card" style="margin-bottom:16px"><div class="sec-h"><div><h2>Onde está o custo dos maiores grupos</h2><p>Custo por departamento; o traço preto é a receita líquida. Barra que passa do traço é prejuízo. Clique para a análise.</p></div></div>
      ${legenda(DEPS.map((k) => [k, DEPC[k]]).concat([["Receita líquida", "var(--ink)", "ln"]]))}
      ${vizEmpilhadas(topG, DEPS, DEPC)}</section>
    <div class="card" style="padding:4px 8px">
      <div class="sec-h" style="padding:12px 8px 4px"><div><h2>${modo === "grupo" ? "Grupos econômicos" : "Por CNPJ"}</h2><p>${modo === "grupo" ? "Do pior resultado ao melhor. Clique na linha para abrir; na situação, para a análise completa." : "Cada CNPJ com as horas lançadas nele. Clique na situação para a análise do CNPJ."}</p></div>
        ${segV("mg", [["grupo", "Por grupo"], ["cnpj", "Por CNPJ"]], modo)}</div>
      ${modo === "grupo" ? tabela([["Grupo"], ["Honorário", "n"], ["Custo", "n"], ["Resultado", "n"], ["Margem", "n"], ["Margem recebida", "n"], ["Departamento que mais pesa", "hm"], ["Situação"]], gs.map(linha))
        : tabela([["CNPJ"], ["Honorário", "n"], ["Horas", "n hm"], ["Custo", "n"], ["Resultado", "n"], ["Margem", "n"], ["Situação"]],
          cnpjs.filter((x) => casa(x, ["sigla", "cliente", "grupo"])).map((x) => `<tr ${x.entidade_id ? `data-ent="${x.entidade_id}"` : ""}><td class="cl-c"><b>${esc(x.sigla || "—")}</b><small>${esc(x.cliente || "")}${x.grupo && x.grupo !== x.sigla ? " · grupo " + esc(x.grupo) : ""}</small></td>
            <td class="n">${brl(x.honorario)}</td><td class="n hm">${x.horas == null ? "—" : n1(x.horas)}</td><td class="n">${x.custo == null ? "—" : brl(x.custo)}</td>
            <td class="n">${x.custo == null ? "—" : `<span class="${x.resultado < 0 ? "t-atr" : ""}">${brl(x.resultado)}</span>`}</td><td class="n">${mg(x.margem_pct)}</td>
            <td><div class="mg-acts"><button class="st-b" data-mge="${x.entidade_id}" title="Abrir análise de rentabilidade">${pillSem(x.status)}</button>${x.custo == null ? "" : botaoRel("e", x.entidade_id)}</div></td></tr>`))}</div>
    <div style="color:var(--ink3);font-size:12.5px;margin:10px 4px">Custo inclui tributos (Simples/DAS sobre a nota, decisão de 21/11/2026), pró-labore da Cris e remuneração do Jean (decisão de 19/11/2026), encargos reais (FGTS e INSS), benefícios, provisão de 13º e férias, estrutura (sistemas, ocupação, CRC, mentoria em 12 meses). A margem é medida sobre o honorário cheio. Aquisição de clientes e despesas pessoais dos sócios ficam fora. Horas em clientes sem contrato ativo não entram em nenhum grupo.</div>
    ${linhaAgora(neg.length ? `Renegociar os <b>${neg.length}</b> grupos no prejuízo — começar por <b>${esc([...neg].sort((a, b) => a.resultado - b.resultado)[0].grupo)}</b>, com o relatório de custo pronto no botão ao lado da situação.` : "Nenhum grupo no prejuízo nesta competência.")}`;
  $$("tr.gr").forEach((t) => (t.onclick = () => { const g = t.dataset.g; abertos.has(g) ? abertos.delete(g) : abertos.add(g); telaMargem(); }));
  ligaMes(meses, sel, (m) => { st.margemMes = m === ultMes ? null : m; telaMargem(); });
  $$("[data-seg=mg]").forEach((b) => (b.onclick = () => { st.margemModo = b.dataset.k; telaMargem(); }));
  ligaIr($("#view"));
  { const pl = document.createElement("div"); pl.id = "placar"; $("#view").appendChild(pl); blocoPlacar(pl); } // placar do Utarget Brain (24/11/2026)
  $$("[data-mgg]").forEach((b) => (b.onclick = (e) => { e.stopPropagation(); analiseMargem({ p_grupo: b.dataset.mgg }); }));
  $$("[data-pt]").forEach((b) => (b.onclick = () => analiseMargem({ p_grupo: b.dataset.pt })));
  ligaTips($("#view"));
  $$("[data-mge]").forEach((b) => (b.onclick = (e) => { e.stopPropagation(); analiseMargem({ p_entidade: b.dataset.mge }); }));
  $$("[data-rel]").forEach((b) => (b.onclick = async (e) => {
    e.stopPropagation();
    const w = window.open("", "_blank"); // abre já no clique, senão o navegador bloqueia o pop-up
    if (!w) return toast("Libere pop-ups para abrir o relatório");
    w.document.write('<p style="font:16px Montserrat,Arial,sans-serif;padding:32px">Gerando o relatório…</p>');
    const [tipo, id] = [b.dataset.rel, b.dataset.id];
    try { const d = await rpcMod("app_mod_margem_detalhe", { p_grupo: tipo === "g" ? id : null, p_entidade: tipo === "e" ? id : null, ...(st.margemMes ? { p_mes: st.margemMes } : {}) }, true); relatorioCliente(d, { margem: true, janela: w }); }
    catch (err) { w.close(); toast(err.message); }
  }));
}
// Botão do relatório de custo ao cliente, ao lado da situação (só diretoria; regra de 19/11/2026)
const botaoRel = (tipo, id) => (st.eu?.papel === "admin" ? `<button class="rel-b" data-rel="${tipo}" data-id="${esc(String(id))}" title="Relatório de custo e margem para o cliente (PDF)"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/></svg>Relatório</button>` : "");

// análise de rentabilidade (gaveta) de um grupo ou de um CNPJ
async function analiseMargem(args) {
  const g = gaveta(`<div class="gh"><button class="ib gx" aria-label="Fechar">${I.x}</button><div class="ey">Análise de rentabilidade</div><h3>Carregando…</h3></div><div class="gb"><div class="sk" style="height:420px"></div></div>`);
  let d; try { d = await rpcMod("app_mod_margem_detalhe", { p_grupo: args.p_grupo || null, p_entidade: args.p_entidade || null, ...(st.view === "margem" && st.margemMes ? { p_mes: st.margemMes } : {}) }, true); } catch (e) { $(".gb", g).innerHTML = `<div class="vazio-g">${esc(e.message)}</div>`; return; }
  const r = d.resultado || {}, s = d.sinais || {};
  const bloco = (tit, html) => `<div class="bloco"><h4>${tit}</h4>${html}</div>`;
  const kv = (rot, v, cls) => `<div class="am-k"><span>${rot}</span><b class="${cls || ""}">${v}</b></div>`;
  const grupo = d.tipo === "grupo";
  $(".gh", g).innerHTML = `<button class="ib gx" aria-label="Fechar">${I.x}</button>
    <div class="ey">${grupo ? "Grupo econômico" : "CNPJ"} · competência ${comp(d.competencia)}</div><h3>${esc(d.nome || "—")}</h3>
    <div class="gc">${grupo ? plural(d.cnpjs.length, "CNPJ", "CNPJs") + " no grupo" : esc(d.cnpjs?.[0]?.cliente || "")}</div>
    <div class="gp">${pillSem(d.status)}${r.margem_pct != null ? ` <span class="pill ${r.margem_pct < 0 ? "atr" : r.margem_pct < r.margem_alvo_pct ? "risco" : "ok"}">Margem ${n1(r.margem_pct)}%</span>` : ""}</div>`;
  $(".gx", g).onclick = () => fecharGaveta();
  const falta = r.honorario_sugerido > r.honorario ? r.honorario_sugerido - r.honorario : 0;
  $(".gb", g).innerHTML =
    bloco("Resultado do mês", `<div class="am-g">
      ${kv("Honorário", brl(r.honorario))}${kv(`Tributos (DAS ${n0(r.das_pct)}%)`, "− " + brl(r.tributos ?? r.honorario - r.receita_liquida))}
      ${kv("Custo de servir", "− " + brl(r.custo))}${kv("Resultado", brl(r.resultado), r.resultado < 0 ? "t-atr" : "t-ok")}
      ${kv("Horas apontadas", n1(r.horas) + "h")}${kv("Custo médio por hora", r.horas ? "R$ " + n1(r.custo / r.horas) : "—")}</div>
      ${falta ? `<div class="am-al">Para ${n0(r.margem_alvo_pct)}% de margem, o honorário precisaria ser <b>${brl(r.honorario_sugerido)}</b>: <b>+${brl(falta)}</b> por mês, ou ${n1((r.custo - (r.receita_liquida - r.honorario * (r.margem_alvo_pct / 100))) / (r.custo / r.horas || 1))} horas a menos no mês com o honorário atual.</div>` : ""}`) +
    bloco("Custo por departamento", (d.departamentos || []).map((k) => `<div class="mg-l"><span>${esc(k.departamento)}</span><span class="tr"><i style="width:${k.pct}%"></i></span><b>${brl(k.custo)}</b><small>${n1(k.horas)}h × R$ ${n0(k.custo_hora)}</small></div>`).join("") || '<div style="color:var(--ink3);font-size:13px">Sem horas apontadas na competência.</div>') +
    bloco("Quem trabalhou", (d.colaboradores || []).map((c) => `<div class="am-c"><b>${esc(curto(c.colaborador))}</b><span>${n1(c.horas)}h</span><small>${esc(c.setores)}</small></div>`).join("") + (d.horas_internas ? `<div style="font-size:12px;color:var(--ink3);margin-top:6px">${n1(d.horas_internas)}h lançadas como "Outros" ficam no custo comum, não neste cliente.</div>` : "")) +
    (grupo ? bloco("CNPJs do grupo", `<div class="tbw"><table class="tb mini"><thead><tr><th>CNPJ</th><th class="n">Honorário</th><th class="n">Custo</th><th class="n">Resultado</th><th></th></tr></thead><tbody>${(d.cnpjs || []).map((c) => `<tr data-amc="${c.entidade_id}"><td><b>${esc(c.sigla || "—")}</b><div style="font-size:11.5px;color:var(--ink3)">${esc(c.cliente || "")}</div></td><td class="n">${brl(c.honorario)}</td><td class="n">${c.custo == null ? "—" : brl(c.custo)}</td><td class="n"><span class="${c.resultado < 0 ? "t-atr" : ""}">${c.custo == null ? "—" : brl(c.resultado)}</span></td><td>${pillSem(c.status)}</td></tr>`).join("")}</tbody></table></div>
      <div style="font-size:12px;color:var(--ink3);margin-top:6px">Unidades sem horas costumam ter o trabalho lançado na matriz; o resultado que vale é o do grupo.</div>`) : "") +
    bloco("Sinais de atendimento (90 dias)", `<div class="am-g">${kv("Atendimentos WhatsApp", n0(s.tickets_90d))}${kv("Mensagens da Utarget", n0(s.msgs_utarget_90d))}${kv("1ª resposta (mediana)", s.resp_mediana_min == null ? "—" : n0(s.resp_mediana_min) + " min")}${kv("Tarefas abertas no G-Click", n0(s.gc_abertas))}${kv("Atrasadas", n0(s.gc_atrasadas), s.gc_atrasadas ? "t-atr" : "")}${kv("Entregues com atraso", n0(s.gc_entregues_atraso_90d))}</div>`);
  $(".gf", g)?.remove();
  g.insertAdjacentHTML("beforeend", `<div class="gf" style="flex-wrap:wrap">${st.eu.papel === "admin" ? `<button class="btn s" id="am-pdf" title="Só Jean ou Cris enviam ao cliente">Relatório de custo para o cliente (PDF)</button>` : ""}${!grupo && d.entidade_id ? `<button class="btn s" id="am-ficha">Abrir ficha da entidade</button>` : ""}${!grupo && d.cnpjs?.[0]?.grupo && d.cnpjs[0].grupo !== d.nome ? `<button class="btn s" id="am-grupo">Ver o grupo ${esc(d.cnpjs[0].grupo)}</button>` : ""}<button class="btn p" id="am-ok">Fechar</button></div>`);
  $("#am-ok", g).onclick = () => fecharGaveta();
  if ($("#am-pdf", g)) $("#am-pdf", g).onclick = () => relatorioCliente(d, { margem: true }); // regra 20/11/2026: custo, valor do serviço e margem atual
  if ($("#am-ficha", g)) $("#am-ficha", g).onclick = () => fichaEntidade(d.entidade_id);
  if ($("#am-grupo", g)) $("#am-grupo", g).onclick = () => analiseMargem({ p_grupo: d.cnpjs[0].grupo });
  $$("[data-amc]", g).forEach((t) => (t.onclick = () => analiseMargem({ p_entidade: t.dataset.amc })));
}


// relatório imprimível para o cliente (marca Utarget, A4)
function relatorioCliente(d, { margem = true, janela = null } = {}) { // margem atual entra no PDF desde 20/11/2026 (Jean)
  const r = d.resultado || {}, s = d.sinais || {}, grupo = d.tipo === "grupo";
  const hojeBR = new Date().toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "long", year: "numeric" });
  const mesRef = new Date(String(d.competencia).slice(0, 10) + "T12:00:00").toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
  const cnpjFmt = (c) => (c && c.length === 14 ? c.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, "$1.$2.$3/$4-$5") : c || "");
  const R = (v) => (v == null ? "—" : Number(v).toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }));
  const H1 = (v) => Number(v || 0).toLocaleString("pt-BR", { maximumFractionDigits: 1 });
  const CORES = { "Contábil": "#2a78d6", "DP": "#eb6834", "BPO": "#1baf7a", "Legalização": "#eda100", "Fiscal": "#e87ba4" };
  const NOME = { "Contábil": "Contabilidade", "DP": "Departamento Pessoal", "BPO": "BPO Financeiro", "Legalização": "Legalização e certificações", "Fiscal": "Fiscal" };
  const totH = r.horas || 0, totC = r.custo || 0;
  // Valor do serviço entregue = custo da área ÷ (1 − Simples − margem mínima): preço que o trabalho deveria ter
  const das = (r.das_pct ?? 11) / 100, alvo = (r.margem_alvo_pct ?? 40) / 100, fator = 1 - das - alvo; // tributos no custo (21/11/2026)
  const preco = (custo) => (+custo || 0) / fator;
  const totV = (d.departamentos || []).reduce((s, k) => s + preco(k.custo), 0) || preco(totC);
  const cobreV = totV ? Math.round((100 * (r.honorario || 0)) / totV) : null;
  // empresas
  const emp = new Map();
  (d.empresas || []).forEach((e) => emp.set(e.entidade_id, { ...e, horas: 0, custo: 0, deps: {} }));
  (d.matriz || []).forEach((m) => { const e = emp.get(m.entidade_id) || { entidade_id: m.entidade_id, sigla: m.sigla, nome: m.nome, cnpj: m.cnpj, horas: 0, custo: 0, deps: {} }; e.horas += +m.horas; e.custo += +m.custo; e.deps[m.departamento] = (e.deps[m.departamento] || 0) + +m.horas; emp.set(m.entidade_id, e); });
  (d.cnpjs || []).forEach((c) => { const e = emp.get(c.entidade_id); if (e) e.honorario = +c.honorario; });
  const lista = [...emp.values()].sort((a, b) => b.horas - a.horas);
  const maxH = Math.max(1, ...lista.map((e) => e.horas));
  const top = lista[0], dep0 = (d.departamentos || [])[0];
  const barra = (deps, total, larg) => `<div class="bar" style="width:${larg}%">${DEPS.filter((k) => deps[k] > 0).map((k) => `<i style="flex:${deps[k]};background:${CORES[k]}" title="${NOME[k]}: ${H1(deps[k])}h"></i>`).join("")}</div>`;
  const leitura = [
    top && totH ? `<b>${Math.round((100 * top.horas) / totH)}%</b> do trabalho do mês foi para <b>${esc(top.sigla || top.nome)}</b>.` : "",
    dep0 ? `<b>${esc(NOME[dep0.departamento] || dep0.departamento)}</b> concentra <b>${Math.round(dep0.pct)}%</b> do esforço da equipe.` : "",
    grupo && lista.filter((e) => !e.horas).length ? `${lista.filter((e) => !e.horas).length} ${lista.filter((e) => !e.horas).length === 1 ? "empresa não teve" : "empresas não tiveram"} horas lançadas diretamente: o trabalho delas foi registrado na matriz.` : "",
    cobreV != null && r.honorario ? (cobreV < 100 ? `O honorário atual corresponde a <b>${cobreV}%</b> do valor do serviço entregue no mês (${R(r.honorario)} de ${R(totV)}).` : `O honorário atual cobre o valor do serviço entregue no mês.`) : "",
    margem && r.margem_pct != null ? (r.resultado < 0
      ? `O honorário atual não cobre nem o custo do trabalho: a Utarget tem <b class="neg">prejuízo de ${R(-r.resultado)} por mês</b> com ${grupo ? "o grupo" : "a entidade"} (margem de <b class="neg">${H1(r.margem_pct)}%</b>). Hoje esse prejuízo é pago pelo resultado dos demais clientes do escritório.`
      : r.margem_pct < alvo * 100 ? `O honorário cobre o custo do trabalho, mas a margem de <b>${H1(r.margem_pct)}%</b> fica abaixo dos <b>${Math.round(alvo * 100)}%</b> que sustentam o escritório.`
      : `O honorário cobre o trabalho entregue com margem de <b>${H1(r.margem_pct)}%</b>, dentro do mínimo do escritório.`) : "",
  ].filter(Boolean);
  const html = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Relatório de consumo — ${esc(d.nome)} — ${esc(mesRef)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<style>
:root{--azul:#0071D4;--laranja:#FF9100;--grafite:#404040;--ink:#16202C;--ink2:#4A5563;--ink3:#6E7988;--linha:#E2E7EE;--fundo:#F3F5F8}
*{box-sizing:border-box}html,body{margin:0;background:#E9EDF2;color:var(--ink);font-family:Montserrat,Arial,sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.pg{width:210mm;min-height:297mm;margin:16px auto;background:#fff;padding:16mm 15mm 14mm;position:relative;box-shadow:0 4px 24px rgba(0,0,0,.08)}
.bar-top{display:flex;justify-content:space-between;align-items:center;border-bottom:3px solid var(--azul);padding-bottom:10px}
.bar-top img{height:34px}.bar-top .dt{text-align:right;font-size:10px;color:var(--ink3);line-height:1.5}
h1{font-size:22px;font-weight:800;margin:18px 0 2px;letter-spacing:-.3px}h1 span{color:var(--azul)}
.sub{font-size:11.5px;color:var(--ink2);margin:0 0 16px}
.kp{display:grid;grid-template-columns:repeat(${margem ? 4 : 3},1fr);gap:8px;margin-bottom:16px}
.k{background:var(--fundo);border-radius:10px;padding:10px 12px}.k .r{font-size:9.5px;font-weight:700;letter-spacing:.5px;text-transform:uppercase;color:var(--ink3)}
.k .v{font-size:20px;font-weight:800;margin-top:3px;letter-spacing:-.4px}.k .s{font-size:9.5px;color:var(--ink3);margin-top:2px}
.k.dest{background:var(--azul);color:#fff}.k.dest .r,.k.dest .s{color:rgba(255,255,255,.85)}
.k.neg .v{color:#C5221F}.k.alerta{background:#FDECEA}.k.alerta .v,.k.alerta .r{color:#B3261E}.k.aviso{background:#FFF4E0}.k.aviso .v{color:#8A5300}.k.bom .v{color:#137333}
h2{font-size:12.5px;font-weight:800;text-transform:uppercase;letter-spacing:.6px;color:var(--grafite);margin:18px 0 8px;border-left:4px solid var(--laranja);padding-left:8px}
.dl{display:grid;gap:6px}.dl .l{display:grid;grid-template-columns:160px 1fr 150px;gap:10px;align-items:center;font-size:11px}
.dl .t{height:12px;background:var(--fundo);border-radius:4px;overflow:hidden}.dl .t i{display:block;height:100%;border-radius:4px}
.dl .n{text-align:right;font-weight:700}.dl .n small{font-weight:500;color:var(--ink3)}
table{width:100%;border-collapse:collapse;font-size:10.5px}th{text-align:left;font-size:9px;letter-spacing:.5px;text-transform:uppercase;color:var(--ink3);font-weight:700;border-bottom:1.5px solid var(--grafite);padding:6px 5px}
td{border-bottom:1px solid var(--linha);padding:6px 5px;vertical-align:middle}td.n,th.n{text-align:right;font-variant-numeric:tabular-nums}
td b{font-size:11px}td small{display:block;color:var(--ink3);font-size:9px}
.bar{display:flex;gap:1.5px;height:9px;min-width:2px}.bar i{display:block;height:100%}.bar i:first-child{border-radius:3px 0 0 3px}.bar i:last-child{border-radius:0 3px 3px 0}
.leg{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:9.5px;color:var(--ink2);margin:0 0 8px}.leg i{display:inline-block;width:9px;height:9px;border-radius:2px;margin-right:4px;vertical-align:-1px}
.box{background:#EAF3FC;border-radius:10px;padding:10px 14px;font-size:11.5px;line-height:1.6}.box p{margin:2px 0}
.neg{color:#C5221F}.pos{color:#137333}
.met{font-size:9px;color:var(--ink3);line-height:1.5;margin-top:14px}
.rod{position:absolute;left:15mm;right:15mm;bottom:9mm;display:flex;justify-content:space-between;font-size:9px;color:var(--ink3);border-top:1px solid var(--linha);padding-top:6px}
.acoes{position:fixed;top:12px;right:16px;display:flex;gap:8px}.acoes button{font:700 13px Montserrat,sans-serif;border:0;border-radius:10px;padding:10px 16px;cursor:pointer;background:var(--azul);color:#fff}.acoes button.s{background:#fff;color:var(--ink);border:1px solid var(--linha)}
@page{size:A4;margin:0}@media print{body{background:#fff}.pg{margin:0;box-shadow:none}.acoes{display:none}}
/* Descomplica (24/11/2026): filetes no lugar de caixas, números de livro-caixa, rótulos sem caixa alta, marca-texto na leitura */
:root{--ink:#2B2B2B;--ink2:#404040;--ink3:#6B6760;--linha:#DDD6CA;--papel:#FBF9F5;--mono:"JetBrains Mono","Cascadia Mono",Consolas,ui-monospace,monospace;--marca:rgba(255,145,0,.42)}
html,body{background:#E7E2D8}.pg{box-shadow:none}
.bar-top{border-bottom:2px solid var(--ink)}
h1{font-size:26px;letter-spacing:-.6px;line-height:1.15}
.sub{font-size:12px}
.kp{gap:0;border-top:2px solid var(--ink);margin-bottom:6px}
.k,.k.dest,.k.alerta,.k.aviso,.k.bom{background:none;border-radius:0;padding:8px 10px 6px 0;color:var(--ink)}
.k + .k{border-left:1px solid var(--linha);padding-left:10px}
.k .r,.k.dest .r{text-transform:none;letter-spacing:0;font-size:10px;font-weight:700;color:var(--ink2)}
.k .s,.k.dest .s{color:var(--ink3)}
.k .v{font-family:var(--mono);font-weight:600;font-size:18px;letter-spacing:-.02em}
.k.dest .v{color:var(--azul)}.k.dest .r::before{content:"";display:inline-block;width:7px;height:7px;background:var(--azul);margin-right:5px}
.k.alerta .v,.k.alerta .r{color:#B3261E}.k.alerta .r::before{content:"";display:inline-block;width:7px;height:7px;background:#B3261E;margin-right:5px}
.k.aviso .r::before{content:"";display:inline-block;width:7px;height:7px;background:var(--laranja);margin-right:5px}
h2{text-transform:none;letter-spacing:-.2px;font-size:15px;color:var(--ink);border-left:0;padding:8px 0 0;border-top:2px solid var(--ink);margin:20px 0 8px}
.dl .t{border-radius:0;background:#F2EEE6}.dl .t i{border-radius:0}
.dl .n,td.n{font-family:var(--mono)}
th{text-transform:none;letter-spacing:0;font-size:9.5px;color:var(--ink);border-bottom:2px solid var(--ink)}
.bar i:first-child,.bar i:last-child{border-radius:0}
.leg i{border-radius:1px}
.box{background:none;border-radius:0;padding:0;font-size:12px}
.box b{background:linear-gradient(transparent 52%,var(--marca) 52%,var(--marca) 92%,transparent 92%);padding:0 .05em}
.rod{border-top:2px solid var(--ink)}
.acoes button{border-radius:3px}.acoes button.s{border:1px solid var(--ink)}
@media print{html,body{background:#fff}}
</style></head><body>
<div class="acoes"><button onclick="print()">Salvar em PDF / imprimir</button><button class="s" onclick="window.close()">Fechar</button></div>
<div class="pg">
  <div class="bar-top"><img src="${location.origin}${location.pathname.replace(/[^/]*$/, "")}logo-claro.svg" alt="Utarget Contabilidade & Assessoria"><div class="dt">Emitido em ${hojeBR}<br>Competência: ${mesRef}</div></div>
  <h1>Relatório de consumo de serviços<br><span>${esc(d.nome)}</span></h1>
  <p class="sub">${grupo ? `${lista.length} empresas do grupo atendidas pela Utarget` : esc(lista[0]?.nome || "")}${!grupo && lista[0]?.cnpj ? " · CNPJ " + cnpjFmt(lista[0].cnpj) : ""}</p>
  <div class="kp">
    <div class="k"><div class="r">Honorário mensal</div><div class="v">${R(r.honorario)}</div><div class="s">${grupo ? "soma das empresas" : "contrato vigente"}</div></div>
    <div class="k"><div class="r">Horas de trabalho</div><div class="v">${H1(totH)} h</div><div class="s">lançadas pela equipe no mês</div></div>
    <div class="k dest"><div class="r">Valor do serviço entregue</div><div class="v">${R(totV)}</div><div class="s">horas de cada área × preço-hora de referência</div></div>
    ${margem ? `<div class="k ${r.margem_pct == null ? "" : r.margem_pct < 0 ? "alerta" : r.margem_pct < alvo * 100 ? "aviso" : "bom"}"><div class="r">Margem atual do escritório</div><div class="v">${r.margem_pct == null ? "—" : H1(r.margem_pct) + "%"}</div><div class="s">${r.resultado == null ? "" : (r.resultado < 0 ? "prejuízo de " : "resultado de ") + R(Math.abs(r.resultado)) + " no mês · mínimo " + Math.round(alvo * 100) + "%"}</div></div>` : ""}
  </div>
  <h2>Onde o trabalho se concentra</h2>
  <div class="dl">${(d.departamentos || []).map((k) => `<div class="l"><span>${esc(NOME[k.departamento] || k.departamento)}</span><span class="t"><i style="width:${k.pct}%;background:${CORES[k.departamento] || "#999"}"></i></span><span class="n">${H1(k.horas)} h <small>· ${R(preco(k.custo))}</small></span></div>`).join("")}<div class="l" style="border-top:1px solid var(--linha);padding-top:6px"><b>Total</b><span></span><span class="n">${H1(totH)} h <small>· ${R(totV)}</small></span></div></div>
  <h2>Consumo por empresa</h2>
  <div class="leg">${DEPS.filter((k) => (d.departamentos || []).some((x) => x.departamento === k)).map((k) => `<span><i style="background:${CORES[k]}"></i>${NOME[k]}</span>`).join("")}</div>
  <table><thead><tr><th>Empresa</th><th class="n">Honorário</th><th class="n">Horas</th><th style="width:30%">Distribuição do trabalho</th><th class="n">% do grupo</th><th class="n">Valor do serviço</th></tr></thead><tbody>
  ${lista.map((e) => `<tr><td><b>${esc(e.sigla || "—")}</b><small>${esc(e.nome || "")}${e.cnpj ? " · " + cnpjFmt(e.cnpj) : ""}</small></td><td class="n">${e.honorario ? R(e.honorario) : "—"}</td><td class="n">${e.horas ? H1(e.horas) : "—"}</td>
    <td>${e.horas ? barra(e.deps, e.horas, Math.max(4, (100 * e.horas) / maxH)) : '<small>registrado na matriz</small>'}</td><td class="n">${totH && e.horas ? Math.round((100 * e.horas) / totH) + "%" : "—"}</td><td class="n">${e.custo ? R(preco(e.custo)) : "—"}</td></tr>`).join("")}
  </tbody></table>
  <h2>Leitura do mês</h2>
  <div class="box">${leitura.map((t) => `<p>${t}</p>`).join("")}${s.tickets_90d ? `<p>Nos últimos 90 dias foram <b>${s.tickets_90d}</b> atendimentos pelo WhatsApp${s.resp_mediana_min != null ? `, com primeira resposta em <b>${Math.round(s.resp_mediana_min)} min</b> (mediana)` : ""}.</p>` : ""}</div>
  <p class="met">Metodologia: horas lançadas pela equipe da Utarget na competência de ${mesRef}, por área. O valor do serviço multiplica as horas de cada área pelo preço-hora de referência da Utarget para aquela área, que cobre a equipe, encargos, benefícios, a estrutura do escritório, os tributos e a margem mínima de operação. ${margem ? "A margem atual desconta do honorário os tributos (Simples Nacional) e o custo do trabalho entregue, medida sobre o honorário cheio. " : ""}Trabalho feito para mais de uma empresa do grupo pode estar registrado na matriz.</p>
  <div class="rod"><span>Utarget Contabilidade &amp; Assessoria · especializada no Terceiro Setor desde 2016</span><span>WhatsApp (11) 2642-8636 · utarget.com.br</span></div>
</div></body></html>`;
  const w = janela || window.open("", "_blank");
  if (!w) return toast("Libere pop-ups para abrir o relatório");
  w.document.open(); w.document.write(html); w.document.close();
}

// ---------------------------------------------------------------- ACESSOS (admin)
async function telaAcessos() {
  cabecalho("Acessos", "Quem vê cada módulo. A regra vale no banco, não só na tela.");
  carregandoView();
  let d; try { d = await rpcMod("app_mod_acessos", {}, true); } catch (e) { return erroView(e); }
  const mods = d.modulos;
  const PAP = { admin: "Administrador", lider: "Líder", operador: "Operador", comercial: "Comercial", terceirizado: "Terceirizado" };
  const quem = (r) => (r.papel ? "Perfil: " + (PAP[r.papel] || r.papel) : r.departamento ? "Depto: " + r.departamento : "Pessoa: " + curto(r.usuario));
  $("#view").innerHTML = `
    <div class="card" style="padding:6px 10px;margin-bottom:16px"><div class="sec-h" style="padding:10px 6px 0"><div><h2>Acesso efetivo por pessoa</h2><p>T = total · L = leitura · — = sem acesso. Administrador vê tudo.</p></div></div>
      ${tabela([["Pessoa"], ["Perfil", "hm"]].concat(mods.map((m) => [m.nome, "c"])),
        d.usuarios.map((u) => `<tr style="cursor:default"><td class="forte">${esc(curto(u.nome))}</td><td class="hm">${esc(PAP[u.papel] || u.papel)}</td>${mods.map((m) => { const v = u.efetivo?.[m.codigo]; return `<td class="c">${v === "total" ? '<span class="pill ok">T</span>' : v === "leitura" ? '<span class="pill risco">L</span>' : '<span style="color:var(--ink3)">—</span>'}</td>`; }).join("")}</tr>`))}</div>
    <div class="card"><div class="sec-h"><div><h2>Regras</h2><p>Cada regra libera um módulo para um perfil, um departamento ou uma pessoa.</p></div></div>
      <div class="ac-g">${mods.filter((m) => m.codigo !== "acessos").map((m) => `<div class="ac-m"><div class="ac-h">${I[m.codigo] || ""}<b>${esc(m.nome)}</b></div>
        ${d.regras.filter((r) => r.modulo === m.codigo).map((r) => `<span class="ativo">${esc(quem(r))}${r.nivel === "leitura" ? " · leitura" : ""}<button data-del-ac="${r.id}" aria-label="Remover regra">${I.x}</button></span>`).join("") || '<span style="color:var(--ink3);font-size:12.5px">Só administradores</span>'}</div>`).join("")}</div>
      <form id="ac-f" class="ac-f">
        <select class="sel" id="ac-m">${mods.filter((m) => m.codigo !== "acessos").map((m) => `<option value="${m.codigo}">${esc(m.nome)}</option>`).join("")}</select>
        <select class="sel" id="ac-t"><option value="papel">Perfil</option><option value="departamento_id">Departamento</option><option value="usuario_id">Pessoa</option></select>
        <select class="sel" id="ac-v"></select>
        <select class="sel" id="ac-n"><option value="total">Total</option><option value="leitura">Leitura</option></select>
        <button class="btn p" type="submit" style="height:36px">${I.mais} Adicionar regra</button>
      </form></div>`;
  const opcoes = () => {
    const t = $("#ac-t").value;
    $("#ac-v").innerHTML = t === "papel" ? Object.entries(PAP).filter(([k]) => k !== "admin").map(([k, n]) => `<option value="${k}">${n}</option>`).join("")
      : t === "departamento_id" ? d.departamentos.map((x) => `<option value="${x.id}">${esc(x.nome)}</option>`).join("")
      : d.usuarios.filter((u) => u.papel !== "admin").map((u) => `<option value="${u.id}">${esc(u.nome)}</option>`).join("");
  };
  $("#ac-t").onchange = opcoes; opcoes();
  $("#ac-f").onsubmit = async (e) => {
    e.preventDefault();
    const t = $("#ac-t").value, v = $("#ac-v").value;
    const reg = { modulo: $("#ac-m").value, nivel: $("#ac-n").value, [t]: t === "departamento_id" ? +v : v };
    const { error } = await sb.from("app_acessos").insert(reg);
    if (error) return toast("Não salvou: " + error.message);
    toast("Regra adicionada"); telaAcessos();
  };
  $$("[data-del-ac]").forEach((b) => (b.onclick = async () => {
    const { error } = await sb.from("app_acessos").delete().eq("id", +b.dataset.delAc);
    if (error) return toast("Não removeu: " + error.message);
    toast("Regra removida"); telaAcessos();
  }));
}

// ---------------------------------------------------------------- menu "Mais" (celular)
function menuMais() {
  const g = gaveta(`<div class="gh"><button class="ib gx" aria-label="Fechar">${I.x}</button><div class="ey">Cockpit Utarget</div><h3>Módulos</h3></div>
    <div class="gb"><div class="lista">${navItens().map(([k, n, ic]) => `<button class="mp-i" data-vm="${k}"><div style="display:flex;align-items:center;gap:12px">${ic.replace("<svg", '<svg width="20" height="20"')}<div class="mp-n">${esc(n)}</div></div></button>`).join("")}</div>
    <div style="margin-top:16px;display:flex;gap:8px"><button class="btn s" id="mm-sair">${I.sair} Sair</button></div></div>`);
  $$("[data-vm]", g).forEach((b) => (b.onclick = () => { fecharGaveta(true); irPara(b.dataset.vm); }));
  $("#mm-sair", g).onclick = async () => { await sb.auth.signOut(); location.reload(); };
}

// lista de itens de navegação montada a partir dos módulos liberados
// ---------------------------------------------------------------- CENTRAL DE PRAZOS (espelho do G-Click, só leitura)
// Fonte: gclick_tarefas + gclick_resp, coletados pela edge function coletor-gclick-tarefas (dias úteis, a cada 2h).
// O G-Click continua sendo onde a tarefa é executada e baixada; aqui é leitura para decidir.
const DEP_CURTO = (d) => ({ "Contabilidade": "Contábil", "Departamento Pessoal": "DP", "Certificações (CENTS, CMDCA, CRCE, ETC )": "Certificações", "Sucesso do Cliente": "CS" }[d] || d || "Sem departamento");
const GC_COR = { atr: "var(--c-risco)", v7: "var(--s-neu)", ok: "var(--c-ok)", multa: "var(--c-atr)", sem: "var(--s-neu)" }; // vermelho é só da multa (lei de Von Restorff)
function gcSituacao(t, hoje) {
  if (!t.ab) return "feita";
  if (!t.venc) return "ok";
  const d = diff(t.venc, hoje);
  return d < 0 ? "atr" : d <= 7 ? "v7" : "ok";
}
async function telaGclick() {
  const hoje = hojeISO();
  cabecalho("Central de prazos", "Espelho do G-Click · carregando…");
  carregandoView();
  let d; try { d = await rpcMod("app_mod_gclick"); } catch (e) { return erroView(e); }
  const f = st.fg || (st.fg = { chip: "atr", dep: "", resp: "", cli: "", cat: "todas", lim: 40 });
  if (!f.vista) f.vista = "agora"; // Lei de Miller: decisão e análise em abas separadas
  const nomeP = (n) => (n === n.toUpperCase() ? n.toLowerCase().replace(/(^|\s)\p{L}/gu, (c) => c.toUpperCase()) : n);
  const todas = d.tarefas.map((t) => ({ ...t, dep: DEP_CURTO(t.dep), sit: gcSituacao(t, hoje), resp: [...new Set((t.resp || []).map(nomeP))],
    respA: [...new Set((t.resp_ativos || []).map(nomeP))], interna: /utarget/i.test(t.cli || "") })); // respA = equipe atual; interna = tarefa da própria Utarget
  const dow = new Date(hoje + "T12:00:00Z").getUTCDay(), segunda = addD(hoje, -((dow + 6) % 7)), domingo = addD(segunda, 6);
  const pinta = () => {
    const U = todas.filter((t) => (st.escopo === "minhas" ? t.minha : true) && (f.cat === "todas" || t.cat === f.cat));
    const ab = U.filter((t) => t.ab), atr = ab.filter((t) => t.sit === "atr"), v7 = ab.filter((t) => t.sit === "v7");
    const ent = U.filter((t) => !t.ab && t.conc && ["Concluída", "Finalizada", "Retificada"].includes(t.st));
    const noPrazo = ent.filter((t) => !t.venc || t.conc <= t.venc);
    const pct = ent.length ? Math.round((100 * noPrazo.length) / ent.length) : null;
    const atrM = atr.filter((t) => t.multa), v7M = v7.filter((t) => t.multa);
    const velhas = atr.filter((t) => diff(hoje, t.venc) > 60);
    const semResp = ab.filter((t) => !t.resp.length).length;
    const feitasSem = U.filter((t) => !t.ab && t.conc && t.conc >= segunda && ["Concluída", "Finalizada", "Retificada"].includes(t.st));
    const focoAb = ab.filter((t) => t.venc && t.venc <= domingo);
    const pctSem = feitasSem.length + focoAb.length ? Math.round((100 * feitasSem.length) / (feitasSem.length + focoAb.length)) : null;
    const cober = d.abertas_total ? Math.round((100 * d.abertas_com_resp) / d.abertas_total) : 0;
    cabecalho("Central de prazos", `Espelho do G-Click · atualizado ${quando(d.coletado_em)} · ${st.escopo === "minhas" ? "minhas tarefas" : "visão da equipe"}`);

    // frase de decisão
    const topCli = topN(atr, (t) => t.cli || "Sem cliente", 1)[0], topNome = topN(atr, (t) => t.nome, 1)[0];
    const frase = atr.length
      ? `${topNome ? `A que mais pesa é <b>${esc(topNome.k)}</b> (${topNome.n}).` : ""} ${velhas.length ? `<b>${velhas.length}</b> venceram há mais de 60 dias: confira se foram entregues e ficaram sem baixa no G-Click.` : ""}`
      : v7.length ? `Nada atrasado. <b>${plural(v7.length, "tarefa vence", "tarefas vencem")}</b> nos próximos 7 dias${v7M.length ? `, ${v7M.length} com multa` : ""}.` : "Nada atrasado e nada vencendo nos próximos 7 dias.";

    // idade do atraso
    const faixas = [["1–7 dias", 1, 7], ["8–30", 8, 30], ["31–60", 31, 60], ["61–90", 61, 90], ["+90", 91, 1e5]];
    const idade = faixas.map(([rot, a, b]) => { const l = atr.filter((t) => { const x = diff(hoje, t.venc); return x >= a && x <= b; });
      return { rot, partes: { "Com multa": l.filter((t) => t.multa).length, "Sem multa": l.filter((t) => !t.multa).length }, lista: resumo(l, (t) => t.nome) }; });
    // próximos 30 dias
    const estreito = innerWidth < 760, nDias = estreito ? 14 : 30;
    const dias = Array.from({ length: nDias }, (_, i) => addD(hoje, i));
    const cal = dias.map((dd, i) => { const l = ab.filter((t) => t.venc === dd);
      return { rot: i === 0 ? "Hoje" : String(+dd.slice(8)), tit: `${dsem(dd)} ${dm(dd)}`, partes: { "Com multa": l.filter((t) => t.multa).length, "Sem multa": l.filter((t) => !t.multa).length }, lista: resumo(l, (t) => t.nome) }; });
    // carga por pessoa
    const porResp = new Map();
    ab.forEach((t) => t.respA.forEach((r) => { const o = porResp.get(r) || { k: r, atr: 0, v7: 0, ok: 0, multa: 0 }; o[t.sit]++; if (t.multa && ["atr", "v7"].includes(t.sit)) o.multa++; porResp.set(r, o); }));
    const resp = [...porResp.values()].sort((a, b) => b.multa - a.multa || b.atr - a.atr || b.atr + b.v7 + b.ok - (a.atr + a.v7 + a.ok)).slice(0, 12);
    // departamentos
    const deps = [...new Set(U.map((t) => t.dep))].map((k) => { const a = ab.filter((t) => t.dep === k), e = ent.filter((t) => t.dep === k), p = e.filter((t) => !t.venc || t.conc <= t.venc);
      return { k, ab: a.length, atr: a.filter((t) => t.sit === "atr").length, multa: a.filter((t) => t.sit === "atr" && t.multa).length, v7: a.filter((t) => t.sit === "v7").length, ent: e.length, pct: e.length ? Math.round((100 * p.length) / e.length) : null }; })
      .filter((x) => x.ab || x.ent).sort((a, b) => b.atr - a.atr || b.ab - a.ab);
    const piorDep = deps.filter((x) => x.ent >= 10 && x.pct != null).sort((a, b) => a.pct - b.pct)[0];
    const fraseDep = piorDep && piorDep.pct < 70 ? ` <b>${esc(piorDep.k)}</b> entregou só <b>${piorDep.pct}%</b> no prazo nos últimos 90 dias.` : "";
    // clientes e obrigações (tarefas internas da Utarget ficam fora do ranking de clientes)
    const atrInt = atr.filter((t) => t.interna).length;
    const clis = topN(atr.filter((t) => !t.interna), (t) => t.cli || "Sem cliente", 10).map((o) => ({ ...o, ent: atr.find((t) => (t.cli || "Sem cliente") === o.k)?.ent, multa: o.l.filter((t) => t.multa).length }));
    const obr = topN(atr.filter((t) => !t.interna), (t) => t.nome, 8).map((o) => ({ ...o, multa: o.l.filter((t) => t.multa).length, clis: new Set(o.l.map((t) => t.cli)).size }));

    // lista filtrada
    const chips = { atr: (t) => t.ab && t.sit === "atr", multa: (t) => t.ab && t.multa && ["atr", "v7"].includes(t.sit), v7: (t) => t.ab && t.sit === "v7", ab: (t) => t.ab, ent: (t) => !t.ab && t.conc && ["Concluída", "Finalizada", "Retificada"].includes(t.st), tarde: (t) => !t.ab && t.conc && t.venc && t.conc > t.venc && ["Concluída", "Finalizada", "Retificada"].includes(t.st) };
    const base = U.filter((t) => (!f.dep || t.dep === f.dep) && (!f.resp || (f.resp === "Sem responsável" ? !t.resp.length : t.resp.includes(f.resp))) && (!f.cli || (t.cli || "Sem cliente") === f.cli))
      .filter((t) => casa({ ...t, r: t.resp.join(" ") }, ["nome", "cli", "dep", "r"]));
    const lst = base.filter(chips[f.chip]).sort((a, b) => (f.chip === "ent" || f.chip === "tarde" ? (b.conc || "").localeCompare(a.conc || "") : f.chip === "atr" ? b.multa - a.multa || (b.venc || "").localeCompare(a.venc || "") : (a.venc || "9").localeCompare(b.venc || "9") || b.multa - a.multa));
    const chip = (k, rot, c) => `<button class="chip" data-gc="${k}" aria-pressed="${f.chip === k}">${c ? `<i style="background:${c}"></i>` : ""}${rot} <b>${base.filter(chips[k]).length}</b></button>`;
    const ativo = [f.dep && ["dep", "Depto: " + f.dep], f.resp && ["resp", "Pessoa: " + curto(f.resp)], f.cli && ["cli", "Cliente: " + f.cli]].filter(Boolean);

    $("#view").innerHTML = `
    <div class="saud"><div><h2>${atr.length ? `${atr.length} atrasadas` : "Em dia"}${atrM.length ? ` · <span style="color:var(--atr-ink)">${atrM.length} com multa</span>` : ""}</h2><p>${frase}${fraseDep}</p>
      <div class="prog-s"><span class="tr"><i style="width:${pctSem ?? 0}%"></i></span><small><b>${n0(feitasSem.length)}</b> baixadas no G-Click desde segunda${feitasSem.filter((t) => t.multa).length ? ` (${feitasSem.filter((t) => t.multa).length} com multa)` : ""} · <b>${n0(focoAb.length)}</b> vencidas até domingo seguem abertas</small></div></div>
      <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">${segV("gvista", [["agora", "Agora"], ["analise", "Análise"]], f.vista)}${segV("gcat", [["todas", "Tudo"], ["Obrigacao", "Obrigações"], ["Solicitacao", "Solicitações"]], f.cat)}</div></div>
    <div class="kpis">
      ${kpiG("ab", "Abertas", n0(ab.length), `${plural(new Set(ab.filter((t) => !t.interna).map((t) => t.cli)).size, "cliente", "clientes")}${ab.filter((t) => t.interna).length ? ` · ${ab.filter((t) => t.interna).length} internas da Utarget` : ""}`, "")}
      ${kpiG("atr", "Atrasadas", n0(atr.length), atrM.length ? `<b style="color:var(--atr-ink)">${atrM.length}</b> com multa` : "nenhuma com multa", "risco")}
      ${kpiG("v7", "Vencem em 7 dias", n0(v7.length), v7M.length ? `<b style="color:var(--atr-ink)">${v7M.length}</b> com multa` : "nenhuma com multa", "")}
      ${kpiG("ent", "Entregues no prazo", pct == null ? "—" : pct + "<small>%</small>", ent.length ? `<b>${n0(noPrazo.length)}</b> de ${n0(ent.length)} em 90 dias` : "sem entregas em 90 dias", "ok")}
      ${kpiG("semresp", "Sem responsável", n0(semResp), `nomes lidos em ${cober}% das abertas`, "")}
    </div>
    <div ${f.vista === "analise" ? "" : "hidden"}>
    <div class="grade">
      <section class="card"><div class="sec-h"><div><h2>Carga por pessoa</h2><p>Tarefas abertas por responsável no G-Click, só da equipe atual (contas de sistema e desligados ficam de fora). Clique para filtrar.</p></div></div>
        ${legenda([["Com multa", GC_COR.multa], ["Atrasada", GC_COR.atr], ["Vence em 7 dias", GC_COR.v7], ["Em dia", GC_COR.ok]])}
        ${resp.length ? vizBarras(resp.map((o) => ({ rot: curto(o.k), attr: `data-fresp="${esc(o.k)}" style="cursor:pointer"`, valor: `${o.atr ? `<b${o.multa ? ' style="color:var(--atr-ink)"' : ""}>${o.atr}</b> / ` : ""}${o.atr + o.v7 + o.ok}`,
          partes: [{ v: o.multa, cor: GC_COR.multa, rot: "Com multa à vista" }, { v: Math.max(0, o.atr - o.multa), cor: GC_COR.atr, rot: "Atrasadas sem multa" }, { v: o.v7, cor: GC_COR.v7, rot: "Vencem em 7 dias" }, { v: o.ok, cor: GC_COR.ok, rot: "Em dia" }] }))) : '<div class="vazio-g">Sem tarefas abertas.</div>'}
      </section>
      <section class="card"><div class="sec-h"><div><h2>Há quanto tempo estão atrasadas</h2><p>Atraso antigo costuma ser entrega sem baixa no G-Click ou tarefa que não se aplica mais.</p></div></div>
        ${legenda([["Com multa", GC_COR.multa], ["Sem multa", GC_COR.sem]])}
        ${vizColunas(idade, ["Com multa", "Sem multa"], { "Com multa": GC_COR.multa, "Sem multa": GC_COR.sem }, { H: 230 })}
      </section>
    </div>
    <section class="card" style="margin-bottom:16px"><div class="sec-h"><div><h2>Vencimentos dos próximos ${nDias} dias</h2><p>Tarefas abertas por dia de vencimento. Passe o mouse para ver quais.</p></div></div>
      ${legenda([["Com multa", GC_COR.multa], ["Sem multa", "var(--c-ok)"]])}
      ${vizColunas(cal, ["Com multa", "Sem multa"], { "Com multa": GC_COR.multa, "Sem multa": "var(--c-ok)" }, { H: estreito ? 260 : 230, W: estreito ? 680 : 1360, destaque: "Hoje" })}
    </section>
    <div class="grade b">
      <section class="card"><div class="sec-h"><div><h2>Departamentos</h2><p>Abertas, atrasadas e pontualidade das entregas dos últimos 90 dias.</p></div></div>
        ${tabela([["Departamento"], ["Abertas", "n"], ["Atrasadas", "n"], ["7 dias", "n hm"], ["No prazo (90d)"]],
          deps.map((x) => `<tr data-fdep="${esc(x.k)}"><td class="forte">${esc(x.k)}</td><td class="n">${x.ab}</td><td class="n">${x.atr ? `<span class="pill atr">${x.atr}</span>` : "0"}${x.multa ? ` <span class="pill multa">${x.multa} multa</span>` : ""}</td><td class="n hm">${x.v7}</td>
            <td>${x.pct == null ? '<span style="color:var(--ink3)">—</span>' : `<div class="pct"><span class="tr"><i style="width:${x.pct}%;background:${x.pct >= 90 ? "var(--ok-ink)" : x.pct >= 70 ? "var(--c-risco)" : "var(--c-atr)"}"></i></span><b>${x.pct}%</b></div>`}</td></tr>`))}
      </section>
      <section class="card"><div class="sec-h"><div><h2>Onde está o atraso</h2><p>Clientes e obrigações com mais tarefas atrasadas.${atrInt ? ` As <b>${atrInt}</b> internas da Utarget ficam fora.` : ""}</p></div>${segV("gonde", [["cli", "Clientes"], ["obr", "Obrigações"]], f.onde || "cli")}</div>
        ${(f.onde || "cli") === "cli"
          ? (clis.length ? vizBarras(clis.map((o) => ({ rot: o.k, attr: `data-fcli="${esc(o.k)}" style="cursor:pointer"`, partes: [{ v: o.multa, cor: GC_COR.multa, rot: "Com multa" }, { v: o.n - o.multa, cor: GC_COR.sem, rot: "Sem multa" }] }))) : '<div class="vazio-g">Nenhum cliente com atraso.</div>')
          : (obr.length ? vizBarras(obr.map((o) => ({ rot: o.k, valor: `${o.n}<small style="color:var(--ink3);font-weight:500"> · ${o.clis} cli.</small>`, partes: [{ v: o.multa, cor: GC_COR.multa, rot: "Com multa" }, { v: o.n - o.multa, cor: GC_COR.sem, rot: "Sem multa" }] }))) : '<div class="vazio-g">Nenhuma obrigação atrasada.</div>')}
      </section>
    </div>
    </div>
    <div ${f.vista === "analise" ? "hidden" : ""}>
    <section class="card" id="gc-lista" style="padding:14px 8px 4px">
      <div class="filtros stick" style="padding:8px 8px 10px">${chip("atr", "Atrasadas", GC_COR.atr)}${chip("multa", "Multa à vista", GC_COR.multa)}${chip("v7", "Vencem em 7 dias", GC_COR.v7)}${f.maisF || ["ab", "ent", "tarde"].includes(f.chip) ? `${chip("ab", "Todas abertas")}${chip("ent", "Entregues (90d)", "var(--ok-ink)")}${chip("tarde", "Entregues com atraso")}` : ""}<button class="chip" id="gc-maisf">${f.maisF ? "Menos filtros" : "Mais filtros"}</button>
        ${ativo.map(([k, r]) => `<button class="chip" data-limpa="${k}" aria-pressed="true">${esc(r)} ✕</button>`).join("")}</div>
      ${tabela([["Tarefa"], ["Cliente"], [f.chip === "ent" || f.chip === "tarde" ? "Entregue" : "Vencimento", "n"], ["Responsável", "hm"], ["Situação"]],
        lst.slice(0, f.lim).map((t) => `<tr ${t.ent ? `data-ent="${t.ent}"` : 'style="cursor:default"'}><td><div class="forte" style="font-size:13px">${esc(t.nome)}</div><small style="color:var(--ink3)">${esc(t.dep)}${t.comp ? " · comp. " + comp(t.comp) : ""}${t.cat === "Solicitacao" ? " · solicitação" : ""}</small></td>
          <td>${esc(t.cli || "—")}</td>
          <td class="n">${t.ab ? dmy(t.venc) : dmy(t.conc)}${t.ab && t.venc ? `<small style="display:block;color:${t.sit === "atr" ? "var(--atr-ink)" : "var(--ink3)"}">${t.sit === "atr" ? diff(hoje, t.venc) + "d atrasada" : diff(t.venc, hoje) === 0 ? "hoje" : "em " + diff(t.venc, hoje) + "d"}</small>` : !t.ab && t.venc && t.conc > t.venc ? `<small style="display:block;color:var(--risco-ink)">${diff(t.conc, t.venc)}d após o prazo</small>` : ""}</td>
          <td class="hm" style="font-size:12.5px">${t.resp.length ? esc(t.resp.map(curto).join(", ")) : '<span style="color:var(--ink3)">—</span>'}</td>
          <td>${t.ab ? `<span class="pill ${t.sit === "atr" ? "atr" : t.sit === "v7" ? "risco" : "neu"}">${esc(t.st)}</span>` : `<span class="pill ${t.venc && t.conc > t.venc ? "risco" : "ok"}">${esc(t.st)}</span>`}${t.multa ? ' <span class="pill multa">Multa</span>' : ""}</td></tr>`),
        "Nada com esse filtro.")}
      ${lst.length > f.lim ? `<button class="mais" id="gc-mais">Mostrar mais ${Math.min(100, lst.length - f.lim)} de ${lst.length - f.lim}</button>` : ""}
    </section>
    ${linhaAgora(atrM.length + v7M.length ? `Baixar primeiro as <b>${atrM.length + v7M.length}</b> com multa à vista${velhas.length ? `; depois conferir as <b>${velhas.length}</b> vencidas há mais de 60 dias, que podem já ter sido entregues sem baixa` : ""}.` : atr.length ? `Confirmar as <b>${atr.length}</b> atrasadas e dar baixa no G-Click no que já foi entregue.` : "Tudo em dia: manter as entregas da semana.")}
    <div style="color:var(--ink3);font-size:12.5px;margin:10px 4px">Leitura do G-Click; a baixa e a execução continuam lá. Responsáveis são lidos aos poucos a cada coleta (${cober}% das abertas até agora).</div>
    </div>`;

    const vaiLista = () => $("#gc-lista")?.scrollIntoView({ behavior: "smooth", block: "start" });
    $$("[data-seg=gvista]").forEach((b) => (b.onclick = () => { f.vista = b.dataset.k; pinta(); }));
    if ($("#gc-maisf")) $("#gc-maisf").onclick = () => { f.maisF = !f.maisF; pinta(); };
    $$("[data-gc]").forEach((b) => (b.onclick = () => { f.chip = b.dataset.gc; f.lim = 40; pinta(); }));
    $$("[data-limpa]").forEach((b) => (b.onclick = () => { f[b.dataset.limpa] = ""; pinta(); }));
    $$("[data-seg=gcat]").forEach((b) => (b.onclick = () => { f.cat = b.dataset.k; pinta(); }));
    $$("[data-seg=gonde]").forEach((b) => (b.onclick = () => { f.onde = b.dataset.k; pinta(); }));
    $$("[data-fresp]").forEach((b) => (b.onclick = () => { f.resp = b.dataset.fresp; f.chip = "ab"; f.vista = "agora"; pinta(); vaiLista(); }));
    $$("[data-fdep]").forEach((b) => (b.onclick = () => { f.dep = b.dataset.fdep; f.chip = "atr"; f.vista = "agora"; pinta(); vaiLista(); }));
    $$("[data-fcli]").forEach((b) => (b.onclick = () => { f.cli = b.dataset.fcli; f.chip = "atr"; f.vista = "agora"; pinta(); vaiLista(); }));
    $$("[data-gk]").forEach((b) => (b.onclick = () => { const k = b.dataset.gk; if (k === "semresp") { f.resp = "Sem responsável"; f.chip = "ab"; } else f.chip = k; f.vista = "agora"; pinta(); vaiLista(); }));
    if ($("#gc-mais")) $("#gc-mais").onclick = () => { f.lim += 100; pinta(); };
    ligaIr($("#view")); ligaTips($("#view"));
  };
  pinta();
}
const kpiG = (k, rot, v, sub, c) => `<button class="kpi" data-gk="${k}"><div class="r">${c ? `<i style="background:var(--c-${c})"></i>` : ""}${rot}</div><div class="v">${v}</div><div class="s">${sub}</div><span class="seta">${I.seta}</span></button>`;
function topN(l, chave, n) { const m = new Map(); l.forEach((t) => { const k = chave(t); const o = m.get(k) || { k, n: 0, l: [] }; o.n++; o.l.push(t); m.set(k, o); }); return [...m.values()].sort((a, b) => b.n - a.n).slice(0, n); }
function resumo(l, chave) { return topN(l, chave, 4).map((o) => `${o.k}${o.n > 1 ? " (" + o.n + ")" : ""}`).join(" · ") + (new Set(l.map(chave)).size > 4 ? " …" : ""); }

function navItens() {
  if (st.eu?.papel === "cliente") return [["portal", "Minha entidade", I.carteira]];
  const it = [["inicio", "Início", I.inicio]];
  // Por ora o G-Click segue como motor de execução: a área de tarefas é a central de prazos (espelho, só leitura).
  // As telas do motor próprio (Tarefas, Entrada, Modelos) voltam quando a migração do G-Click for decidida.
  if (temMod("tarefas")) it.push(["gclick", "Central de prazos", I.painel]);
  (st.mods || []).filter((m) => m.codigo !== "tarefas" && m.codigo !== "portal").forEach((m) => it.push([m.codigo, m.nome, I[m.codigo] || I.lista]));
  return it;
}

// ---------------------------------------------------------------- Portal do cliente (visão da OSC) · 23/11/2026
// A OSC loga por e-mail, vê a própria situação, resolve pendência com arquivo (fica em conferência até a equipe aceitar),
// acompanha tarefas cliente↔Utarget e as janelas de captação com encaixe (Conecta). O G-Click segue interno.
const PDFJS_CDN = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";
const PDFJS_WORKER = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
const _scripts = {};
const carregaScript = (src) => (_scripts[src] ||= new Promise((ok, ko) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = () => { delete _scripts[src]; ko(new Error("não carregou " + src)); }; document.head.appendChild(s); }));
async function pdfTexto(buf) {
  await carregaScript(PDFJS_CDN);
  const lib = window.pdfjsLib; lib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER;
  const pdf = await lib.getDocument({ data: new Uint8Array(buf.slice(0)) }).promise;
  let t = "";
  for (let i = 1; i <= Math.min(pdf.numPages, 12) && t.length < 40000; i++) { const pg = await pdf.getPage(i); const c = await pg.getTextContent(); t += "\n" + c.items.map((x) => x.str).join(" "); }
  return t;
}
const soDig = (s) => String(s || "").replace(/\D/g, "");
const dataBR = (m) => (m ? m[1].split("/").reverse().join("-") : null);
async function sha256Arq(file) { const h = await crypto.subtle.digest("SHA-256", await file.arrayBuffer()); return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, "0")).join(""); }

function gavetaEnvio(ctx, aoConcluir) {
  // ctx: { tipo, titulo, contexto, ent {id,sigla,cnpj}, tipo_codigo?, alvo_tipo?, alvo_id? }
  const g = gaveta(`<div class="gh"><button class="ib gx" aria-label="Fechar">${I.x}</button><div class="ey">Enviar documento</div><h3>${esc(ctx.titulo)}</h3></div>
    <div class="gb">
      ${ctx.contexto ? `<p style="font-size:13px;color:var(--ink2);margin:0 0 12px">${esc(ctx.contexto)}</p>` : ""}
      <label class="pt-drop" tabindex="0"><b>Escolher o arquivo</b><span>PDF, foto ou imagem · até 10 MB · a leitura acontece no seu navegador</span><input type="file" hidden accept=".pdf,image/*"></label>
      <div data-pe></div>
    </div>`);
  const drop = g.querySelector(".pt-drop"), fi = g.querySelector("input[type=file]"), out = g.querySelector("[data-pe]");
  drop.onclick = () => fi.click();
  drop.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fi.click(); } };
  fi.onchange = async () => {
    const f = fi.files[0]; if (!f) return;
    if (f.size > 10 * 1024 * 1024) { out.innerHTML = `<div class="pt-alerta atr">Arquivo acima de 10 MB. Envie só as páginas necessárias.</div>`; return; }
    out.innerHTML = `<div style="font-size:13px;color:var(--ink2);margin-top:12px">Lendo ${esc(f.name)}…</div>`;
    const dados = { descricao: `${rotulo(ctx.tipo)} — ${ctx.ent.sigla} (${f.name}, portal do cliente)` };
    if (ctx.tipo_codigo) dados.tipo_codigo = ctx.tipo_codigo;
    const avisos = [];
    if (/\.pdf$/i.test(f.name) || f.type === "application/pdf") {
      try {
        const txt = await pdfTexto(await f.arrayBuffer());
        const dig = soDig(txt);
        if (ctx.ent.cnpj) { dados.cnpj_confere = dig.includes(soDig(ctx.ent.cnpj)); if (!dados.cnpj_confere) avisos.push(`O documento não traz o CNPJ de ${ctx.ent.sigla}. Confira se é o arquivo certo antes de enviar.`); }
        const val = dataBR(txt.match(/Validade\s*:?\s*(\d{2}\/\d{2}\/\d{4})/i)) || dataBR(txt.match(/v[áa]lid[ao]\s+at[ée]\s*:?\s*(\d{2}\/\d{2}\/\d{4})/i));
        const emi = dataBR(txt.match(/Expedi[çc][ãa]o\s*:?\s*(\d{2}\/\d{2}\/\d{4})/i)) || dataBR(txt.match(/[Ee]mitida\s+em[^0-9]{0,20}(\d{2}\/\d{2}\/\d{4})/));
        if (val) dados.validade = val;
        if (emi) dados.emissao = emi;
        if (val && val < new Date().toISOString().slice(0, 10)) avisos.push(`O documento aparenta estar vencido (${dmy(val)}).`);
        dados.resumo = txt.replace(/\s+/g, " ").trim().slice(0, 300);
      } catch { avisos.push("Não consegui ler o conteúdo do PDF; a equipe confere manualmente."); }
    }
    out.innerHTML = `
      <div style="margin-top:12px;font-size:13px"><b>${esc(f.name)}</b> <span style="color:var(--ink3)">${(f.size / 1024).toFixed(0)} KB</span></div>
      ${dados.validade || dados.cnpj_confere != null ? `<div style="font-size:12.5px;color:var(--ink2);margin-top:6px">${dados.cnpj_confere === true ? "CNPJ confere · " : ""}${dados.validade ? "validade " + dmy(dados.validade) : ""}</div>` : ""}
      ${avisos.map((a) => `<div class="pt-alerta">${esc(a)}</div>`).join("")}
      <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:14px"><button class="btn-m" data-tr>Trocar arquivo</button><button class="btn-p" data-env>Enviar para a Utarget</button></div><div data-er></div>`;
    out.querySelector("[data-tr]").onclick = () => fi.click();
    out.querySelector("[data-env]").onclick = async (e) => {
      e.target.disabled = true;
      const er = out.querySelector("[data-er]");
      er.innerHTML = `<div style="font-size:13px;color:var(--ink2);margin-top:10px">Enviando…</div>`;
      try {
        const sha = await sha256Arq(f);
        const limpo = f.name.replace(/[^\w.\-]+/g, "_").slice(-80);
        const path = `${ctx.ent.id}/${new Date().toISOString().slice(0, 10)}_${ctx.tipo}_${Date.now().toString(36)}_${limpo}`;
        const up = await sb.storage.from("portal").upload(path, f, { contentType: f.type || "application/octet-stream" });
        if (up.error) throw up.error;
        const { error } = await sb.rpc("app_cli_envio_registrar", { p_tipo: ctx.tipo, p_alvo_tipo: ctx.alvo_tipo || null, p_alvo_id: ctx.alvo_id || null, p_storage_path: path, p_nome: f.name, p_sha256: sha, p_dados: dados });
        if (error) throw error;
        er.innerHTML = `<div class="pt-alerta ok">Recebido. A equipe da Utarget confere e você acompanha o andamento aqui no portal.</div>`;
        setTimeout(() => { fecharGaveta(); limpaCacheMod(); if (aoConcluir) aoConcluir(); }, 1600);
      } catch (err) { e.target.disabled = false; er.innerHTML = `<div class="pt-alerta atr">Não foi possível enviar: ${esc(err.message || err)}</div>`; }
    };
  };
}

async function telaPortal() {
  carregandoView();
  const prev = st.eu?.papel !== "cliente" ? st.portalPrev : null;
  if (st.eu?.papel !== "cliente" && !prev) return erroView(new Error("Escolha uma entidade na Carteira e use \"Ver como o cliente\" na ficha."));
  let d, fin, docs; try { [d, fin, docs] = await Promise.all([rpcMod("app_cli_painel", prev ? { p_entidade: prev.id } : {}), rpcMod("app_cli_fin", prev ? { p_entidade: prev.id } : {}).catch(() => null), rpcMod("app_cli_docs", prev ? { p_entidade: prev.id } : {}).catch(() => null)]); } catch (e) { return erroView(e); }
  docs = docs || { institucional: [], certidoes: [], atas: [], dp: [] };
  if (!d || !d.ent) return erroView(new Error(prev ? "Entidade não encontrada." : "Seu acesso ainda não está ligado a uma entidade. Fale com a Utarget pelo WhatsApp (11) 2642-8636."));
  cabecalho(d.ent.sigla, d.ent.razao);
  const agir = (fn) => (d.preview ? () => alert("Visão de demonstração: esta ação é feita pelo cliente, logado no portal.") : fn);
  const BLOQ_TIPO = { mandato_vencido: "ata", mandato_nao_comprovado: "ata", mandato_em_disputa: "ata", certificacao_ausente: "certificacao", divida_ativa: "certidao", omissao_receita: "certidao", parcelamento: "certidao" };
  const BLOQ_TXT = { ata: "Envie a ata registrada da eleição da diretoria.", certificacao: "Envie o certificado ou o protocolo da inscrição.", certidao: "Envie a certidão que regulariza (negativa ou com efeito de negativa).", documento: "Envie o documento que regulariza." };
  const minhas = d.tarefas.filter((t) => t.lado === "cliente" && t.status === "aberta");
  const daUt = d.tarefas.filter((t) => t.lado === "utarget" && t.status === "aberta");
  const emConf = d.envios.filter((v) => v.status === "em_conferencia").length;
  const pend = d.bloqueios.length + d.certidao_fila.length + minhas.length;
  const certAlerta = d.certificacoes.filter((c) => ["vencido", "critico", "atencao"].includes(c.semaforo));
  const conAbertas = d.conecta.filter((c) => c.encaixe !== "bloqueado");

  // ---- Central de prazos: auditoria visual (uma linha por obrigação, não por unidade) ----
  const przs = d.prazos || [];
  const LEIS = {
    "Folha de pagamento": ["CLT, art. 459, §1º: salário pago até o 5º dia útil do mês seguinte.", "Atraso gera multa administrativa e passivo trabalhista."],
    "13º salário": ["Lei 4.749/1965: 1ª parcela até 30/11 e 2ª até 20/12.", "Atraso gera multa administrativa por empregado."],
    "Férias": ["CLT, arts. 134 e 145: pagamento até 2 dias antes do início.", "Fora do prazo, a remuneração é devida em dobro (CLT, art. 137)."],
    "Rescisão": ["CLT, art. 477, §6º: verbas pagas em até 10 dias do desligamento.", "Atraso gera multa de um salário ao trabalhador (art. 477, §8º)."],
    "Pagamento / obrigação": ["Encargos e tributos: Lei 8.036/1990 (FGTS), Lei 8.212/1991 (INSS) e LC 123/2006 (DAS).", "Atraso gera multa e juros automáticos."],
    "Prestação de contas": ["Lei 13.019/2014 (MROSC), arts. 63 a 72: prazo fixado no termo da parceria.", "Omissão leva à rejeição das contas e impede novas parcerias."],
    "Mandato": ["Estatuto da entidade e Código Civil: diretoria eleita com ata registrada.", "Mandato vencido trava certidões, bancos e parcerias."],
    "Certificação": ["Cada certificação tem lei própria (ex.: CEBAS, LC 187/2021).", "Protocolar a renovação antes do vencimento preserva os efeitos."],
    "Tarefa com você": ["Prazo combinado entre você e a Utarget.", "O atraso segura o andamento do próprio pedido."]
  };
  const ORD_CAT = Object.keys(LEIS);
  const grupão = d.grupo.length > 1;
  const agrupa = (lista, kd, kr) => { const m = new Map(); for (const p of lista) { const k = p[kd] + "|" + p[kr]; if (!m.has(k)) m.set(k, { ...p, sigs: [] }); if (p.sigla) m.get(k).sigs.push(p.sigla); } return [...m.values()]; };
  const unidades = (g) => { const u = [...new Set(g.sigs)]; if (!grupão || !u.length) return ""; return u.length === 1 ? ` <span style="color:var(--ink3);font-size:11px">· ${esc(u[0])}</span>` : ` <span class="pt-chip" data-tip="${esc(u.join(", "))}">${u.length} unidades</span>`; };
  const przG = agrupa(przs, "data", "rot").sort((a, b) => a.dias - b.dias);
  const sitPill = (dias) => dias < 0 ? `<span class="pill atr">vencido há ${-dias} d</span>` : dias === 0 ? '<span class="pill risco">hoje</span>' : dias <= 7 ? `<span class="pill risco">em ${dias} d</span>` : `<span class="pill neu">em ${dias} d</span>`;
  const audCards = ORD_CAT.map((cat) => {
    const its = przG.filter((p) => p.cat === cat); if (!its.length) return "";
    const venc = its.filter((p) => p.dias < 0).length, p7 = its.filter((p) => p.dias >= 0 && p.dias <= 7).length;
    const prox = its.find((p) => p.dias >= 0), velho = prox ? null : its[0];
    const cls = venc ? "atr" : p7 ? "risco" : "ok";
    return `<div class="pt-aud ${cls}">
      <div class="pt-aud-h"><b>${esc(cat)}</b><span>${venc ? `<span class="pill atr">${venc} vencida${venc > 1 ? "s" : ""}</span>` : ""}${p7 ? `<span class="pill risco">${p7} em 7 d</span>` : ""}${!venc && !p7 ? '<span class="pill ok">em dia</span>' : ""}</span></div>
      ${prox ? `<div class="pt-aud-n">Próximo: <b>${dmy(prox.data)}</b> — ${esc(prox.rot)}${unidades(prox)}</div>` : velho ? `<div class="pt-aud-n">Vencido desde <b>${dmy(velho.data)}</b> — ${esc(velho.rot)}${unidades(velho)} · em tratamento com a equipe</div>` : `<div class="pt-aud-n">Nada no período.</div>`}
      <div class="pt-aud-l">${LEIS[cat][0]}</div>
      <div class="pt-aud-l ${venc ? "atr" : ""}">${LEIS[cat][1]}</div>
    </div>`;
  }).join("");
  const vencN = przG.filter((p) => p.dias < 0).length;
  const sem = []; const hoje = new Date();
  for (let w = 0; w < 8; w++) { const its = przG.filter((p) => p.dias >= w * 7 && p.dias < w * 7 + 7); const f = new Date(hoje); f.setDate(f.getDate() + w * 7); sem.push({ rot: w === 0 ? "esta semana" : `${f.getDate()}/${f.getMonth() + 1}`, n: its.length, cls: w === 0 ? "risco" : "neu", tip: [...new Set(its.map((i) => i.rot))].slice(0, 6).join(" · ") }); }
  const maxSem = Math.max(1, vencN, ...sem.map((s) => s.n));
  const colSem = (rot, n, cls, tip) => `<div class="pt-sem-c" ${tip ? `data-tip="${esc(tip)}"` : ""}><b>${n || ""}</b><i class="${cls}" style="height:${n ? Math.max(8, Math.round((n * 100) / maxSem)) : 2}%"></i><span>${rot}</span></div>`;
  $("#view").innerHTML = `
    ${d.preview ? `<div class="pt-alerta" style="margin:0 0 14px;display:flex;justify-content:space-between;align-items:center;gap:10px"><span>Você está vendo o portal <b>como ${esc(d.ent.sigla)} vê</b>. As ações desta tela são do cliente.</span><button class="btn-m" id="pt-sair">Sair da visão</button></div>` : ""}
    <div class="kpis k4">
      ${kpiM("Pendências com você", pend, pend ? "resolva enviando o documento" : "nada pendente", pend ? "risco" : "ok")}
      ${kpiM("Com a Utarget", daUt.length + emConf, "pedidos e envios em conferência", "neu")}
      ${kpiM("Certificações em alerta", certAlerta.length, `de ${d.certificacoes.length} acompanhadas`, certAlerta.length ? "risco" : "ok")}
      ${kpiM("Oportunidades de captação", conAbertas.length, "janelas com encaixe da sua OSC", conAbertas.length ? "ok" : "neu")}
    </div>

    <section class="card" id="pt-prz" style="margin-bottom:16px;scroll-margin-top:90px"><div class="sec-h"><div><h2>Central de prazos</h2><p>Auditoria de conformidade da sua entidade: o que a lei exige, o que vence e quando.</p></div></div>
      ${przG.length ? `
      <div class="pt-sem" aria-label="Prazos por semana">${colSem("vencidos", vencN, "atr", [...new Set(przG.filter((p) => p.dias < 0).map((i) => i.rot))].slice(0, 6).join(" · "))}${sem.map((s) => colSem(s.rot, s.n, s.cls, s.tip)).join("")}</div>
      <div class="pt-aud-g">${audCards}</div>
      <details class="pt-det"${vencN ? " open" : ""}><summary>Agenda completa (${przG.length} ${przG.length === 1 ? "prazo" : "prazos"})</summary>
      ${tabela([["Data", "n"], ["O quê"], ["Categoria"], ["Situação"]], przG.map((p) => `<tr style="cursor:default"><td class="n" style="white-space:nowrap">${dmy(p.data)}</td><td style="font-size:12.5px">${esc(p.rot)}${unidades(p)}</td><td style="font-size:12px;color:var(--ink2)">${esc(p.cat)}${p.multa ? ' <span class="pill atr">multa</span>' : ""}</td><td>${sitPill(p.dias)}</td></tr>`))}
      </details>` : `<div class="vazio-g">Nenhum prazo nos próximos meses.</div>`}
      <p style="font-size:11.5px;color:var(--ink3);margin:10px 4px 0">Fontes: agenda de obrigações da Utarget, mandato e certificações. A mesma obrigação em várias unidades aparece uma vez, com o total de unidades. O vencimento da mensalidade da Utarget entra aqui quando o financeiro for ligado ao portal.</p>
    </section>
    <section class="card" id="pt-pend" style="margin-bottom:16px;scroll-margin-top:90px"><div class="sec-h"><div><h2>O que precisamos de você</h2><p>Enviou, a Utarget confere e a pendência some daqui.</p></div></div>
      ${pend ? `<div class="pt-lista">` +
        d.bloqueios.map((b) => { const t = BLOQ_TIPO[b.motivo] || "documento"; return `<div class="pt-item"><div><b>${rotulo(b.motivo)}</b>${d.grupo.length > 1 ? ` · ${esc(b.sigla)}` : ""}<div class="pt-sub">${esc(b.detalhe || BLOQ_TXT[t])} · pendente desde ${dmy(b.desde)}</div></div><button class="btn-p" data-envb="${b.id}" data-t="${t}">Enviar documento</button></div>`; }).join("") +
        d.certidao_fila.map((f, i) => `<div class="pt-item"><div><b>Certidão ${esc(f.tipo)}</b>${d.grupo.length > 1 ? ` · ${esc(f.sigla)}` : ""}<div class="pt-sub">${esc(f.nome || "")} · ${humano(f.motivo || "")}${f.portal_url ? ` · <a class="link" target="_blank" rel="noopener" href="${esc(f.portal_url)}">emitir no portal do órgão</a>` : ""}</div></div><button class="btn-p" data-envf="${i}">Enviar certidão</button></div>`).join("") +
        minhas.map((t) => `<div class="pt-item"><div><b>${esc(t.titulo)}</b><div class="pt-sub">${esc(t.detalhe || "")}${t.prazo ? " · prazo " + dmy(t.prazo) : ""}</div></div><span style="display:flex;gap:6px"><button class="btn-m" data-envt="${t.id}">Enviar arquivo</button><button class="btn-m" data-ft="${t.id}">Concluir</button></span></div>`).join("") +
        `</div>` : `<div class="vazio-g">Nenhuma pendência com você. Tudo em dia.</div>`}
    </section>

    <section class="card" id="pt-doc" style="margin-bottom:16px;scroll-margin-top:90px"><div class="sec-h"><div><h2>Documentos da entidade</h2><p>Estatuto, atas registradas e certidões — sempre a versão que vale.</p></div></div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:18px">
        <div><h4 style="margin:0 0 8px;font-size:13px">Estatuto e institucionais</h4>
          ${docs.institucional.length ? tabela([["Documento"], ["", "n"]], docs.institucional.map((x, i) => `<tr style="cursor:default"><td style="font-size:12.5px">${esc(x.nome)}</td><td class="n"><button class="btn-m" data-dinst="${i}">Baixar</button></td></tr>`)) : `<div class="vazio-g">A Utarget publica aqui o estatuto vigente e os documentos institucionais.</div>`}
          <h4 style="margin:14px 0 8px;font-size:13px">Atas de diretoria</h4>
          ${docs.atas.length ? tabela([["Mandato"], ["Registro", "n"], ["", "n"]], docs.atas.map((a, i) => `<tr style="cursor:default"><td style="font-size:12.5px">${dmy(a.inicio)} a ${dmy(a.fim)} ${a.vigente ? '<span class="pill ok">vigente</span>' : ""}</td><td class="n">${dmy(a.registro)}</td><td class="n">${a.path || a.url ? `<button class="btn-m" data-data="${i}">Baixar</button>` : '<span style="font-size:11px;color:var(--ink3)">com a Utarget</span>'}</td></tr>`)) : `<div class="vazio-g">Nenhuma ata registrada no sistema ainda.</div>`}
        </div>
        <div><h4 style="margin:0 0 8px;font-size:13px">Certidões</h4>
          ${docs.certidoes.length ? tabela([["Certidão"], ["Validade", "n"], ["Situação"], ["", "n"]], docs.certidoes.map((c, i) => `<tr style="cursor:default"><td style="font-size:12.5px">${esc(c.tipo)}${d.grupo.length > 1 ? ` <span style="color:var(--ink3);font-size:11px">· ${esc(c.sigla)}</span>` : ""}<div style="font-size:11px;color:var(--ink3)">${esc(c.orgao || "")}</div></td><td class="n">${dmy(c.validade)}</td><td>${pillSem(c.situacao)}</td><td class="n">${c.path ? `<button class="btn-m" data-dcert="${i}">Baixar</button>` : ""}</td></tr>`)) : `<div class="vazio-g">Nenhuma certidão registrada.</div>`}
        </div>
      </div>
      ${d.preview ? `<div style="margin-top:14px;border-top:1px dashed var(--linha);padding-top:12px"><div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><b style="font-size:13px">Equipe · publicar institucional</b><button class="btn-m" id="pt-iup">Escolher PDFs…</button><input id="pt-ifile" type="file" hidden accept=".pdf" multiple><span id="pt-imsg" style="font-size:12px;color:var(--ink3)"></span></div><div style="font-size:11px;color:var(--ink3);margin-top:4px">Vai para institucional/ da entidade (estatuto, regimento, comprovantes de inscrição). Ata entra pelo fluxo "Enviar ata" (ficha/bloqueio), que atualiza a diretoria.</div></div>` : ""}
    </section>

    <section class="card" id="pt-dp" style="margin-bottom:16px;scroll-margin-top:90px"><div class="sec-h"><div><h2>Departamento pessoal</h2><p>Folhas, férias, rescisões e encargos da sua equipe no calendário da Utarget.</p></div></div>
      ${(() => { const dp = docs.dp || []; const venc = dp.filter((x) => x.dias < 0).length, prox = dp.filter((x) => x.dias >= 0 && x.dias <= 7).length;
        const TIPO_DP = [["Folha de pagamento", /folha/i], ["13º salário", /13º|décimo/i], ["Férias", /féria/i], ["Rescisões e desligamentos", /rescis|demiss|desligamento|indenizado|aviso prévio/i], ["Encargos (FGTS, INSS)", /fgts|inss|gps|encargo|darf|\bdas\b/i], ["Registro e eSocial", /e-?social|registro|formaliza/i]];
        const LEIS_DP = { "Folha de pagamento": LEIS["Folha de pagamento"], "13º salário": LEIS["13º salário"], "Férias": LEIS["Férias"], "Rescisões e desligamentos": LEIS["Rescisão"], "Encargos (FGTS, INSS)": LEIS["Pagamento / obrigação"], "Registro e eSocial": ["CLT, art. 41: todo empregado registrado já na admissão; o eSocial é o meio oficial.", "Empregado sem registro gera multa por empregado (CLT, art. 47)."], "Outras obrigações": ["Calendário trabalhista do grupo, controlado pela Utarget.", "Atraso gera multa e passivo trabalhista."] };
        const tipoDe = (n) => (TIPO_DP.find(([, re]) => re.test(n || "")) || ["Outras obrigações"])[0];
        // Uma linha por obrigação: a mesma rotina em N unidades/datas vira um grupo com todas as datas no detalhe.
        const porObr = new Map();
        for (const x of dp) { const k = x.nome; if (!porObr.has(k)) porObr.set(k, { nome: x.nome, tipo: tipoDe(x.nome), its: [] }); porObr.get(k).its.push(x); }
        const grs = [...porObr.values()].map((g) => { g.its.sort((a, b) => a.dias - b.dias); g.venc = g.its.filter((i) => i.dias < 0).length; g.prox = g.its.find((i) => i.dias >= 0); g.pior = g.its[0]; g.multa = g.its.some((i) => i.multa); g.sigs = [...new Set(g.its.map((i) => i.sigla).filter(Boolean))]; return g; }).sort((a, b) => a.pior.dias - b.pior.dias);
        const tip = (g) => g.its.map((i) => `${dmy(i.vencimento)}${grupão && i.sigla ? " " + i.sigla : ""}${i.dias < 0 ? " (vencida)" : ""}`).join(" · ");
        const cardsDP = Object.keys(LEIS_DP).map((tipo) => {
          const its = grs.filter((g) => g.tipo === tipo); if (!its.length) return "";
          const v = its.reduce((s, g) => s + g.venc, 0), p7 = its.reduce((s, g) => s + g.its.filter((i) => i.dias >= 0 && i.dias <= 7).length, 0);
          const px = its.map((g) => g.prox).filter(Boolean).sort((a, b) => a.dias - b.dias)[0];
          const velho = px ? null : its[0] && its[0].pior;
          return `<div class="pt-aud ${v ? "atr" : p7 ? "risco" : "ok"}">
            <div class="pt-aud-h"><b>${esc(tipo)}</b><span>${v ? `<span class="pill atr">${v} vencida${v > 1 ? "s" : ""}</span>` : ""}${p7 ? `<span class="pill risco">${p7} em 7 d</span>` : ""}${!v && !p7 ? '<span class="pill ok">em dia</span>' : ""}</span></div>
            ${px ? `<div class="pt-aud-n">Próximo: <b>${dmy(px.vencimento)}</b> — ${esc(px.nome)}${grupão && px.sigla ? ` <span style="color:var(--ink3);font-size:11px">· ${esc(px.sigla)}</span>` : ""}</div>` : velho ? `<div class="pt-aud-n">Vencido desde <b>${dmy(velho.vencimento)}</b> — ${esc(velho.nome)} · em tratamento com a equipe</div>` : ""}
            <div class="pt-aud-l">${LEIS_DP[tipo][0]}</div><div class="pt-aud-l ${v ? "atr" : ""}">${LEIS_DP[tipo][1]}</div>
          </div>`;
        }).join("");
        return `<div class="kpis k4" style="margin-bottom:12px">${kpiM("Obrigações de DP no período", dp.length, "últimos 60 e próximos 90 dias", "neu")}${kpiM("Vencidas", venc, venc ? "em tratamento com a equipe" : "nada vencido", venc ? "atr" : "ok")}${kpiM("Nos próximos 7 dias", prox, "folhas e encargos a vencer", prox ? "risco" : "ok")}${kpiM("Com multa se atrasar", dp.filter((x) => x.multa).length, "prioridade absoluta", dp.some((x) => x.multa && x.dias < 0) ? "atr" : "neu")}</div>` +
        (grs.length ? `<div class="pt-aud-g">${cardsDP}</div>
        <details class="pt-det"><summary>Calendário completo (${grs.length} ${grs.length === 1 ? "rotina" : "rotinas"}, ${dp.length} vencimentos)</summary>` +
        tabela([["Obrigação"], ["Vencimentos"], ["Situação"]], grs.map((g) => `<tr style="cursor:default"><td style="font-size:12.5px">${esc(g.nome)}${g.sigs.length > 1 ? ` <span class="pt-chip" data-tip="${esc(g.sigs.join(", "))}">${g.sigs.length} unidades</span>` : grupão && g.sigs[0] ? ` <span style="color:var(--ink3);font-size:11px">· ${esc(g.sigs[0])}</span>` : ""}${g.multa ? ' <span class="pill atr">multa</span>' : ""}</td><td style="font-size:12px;white-space:nowrap"><span data-tip="${esc(tip(g))}">${g.prox ? dmy(g.prox.vencimento) : dmy(g.pior.vencimento)}${g.its.length > 1 ? ` <span style="color:var(--ink3)">+${g.its.length - 1} data${g.its.length > 2 ? "s" : ""}</span>` : ""}</span></td><td>${g.venc ? `<span class="pill atr">${g.venc} vencida${g.venc > 1 ? "s" : ""}</span> ` : ""}${g.prox ? sitPill(g.prox.dias) : ""}</td></tr>`)) + `</details>` : `<div class="vazio-g">Nenhuma obrigação de DP aberta no período.</div>`);
      })()}
      <p style="font-size:11.5px;color:var(--ink3);margin:10px 4px 0">Quadro de funcionários, holerites e eventos do eSocial entram aqui quando a carga de RH for ligada ao portal.</p>
    </section>

    <div style="display:grid;grid-template-columns:minmax(0,1fr);gap:16px;margin-bottom:16px">
      <section class="card" id="pt-tar" style="scroll-margin-top:90px"><div class="sec-h"><div><h2>Tarefas com a Utarget</h2><p>O que você pediu e o que está em andamento.</p></div><button class="btn-m" id="pt-nova">Pedir algo</button></div>
        ${tabela([["Pedido"], ["Desde", "n"], ["Status"]], daUt.map((t) => `<tr style="cursor:default"><td style="font-size:12.5px"><b>${esc(t.titulo)}</b>${t.detalhe ? `<div style="color:var(--ink3);font-size:11.5px">${esc(t.detalhe)}</div>` : ""}</td><td class="n">${dmy(String(t.criado_em).slice(0, 10))}</td><td><span class="pill neu">Em andamento</span></td></tr>`), "Nenhum pedido em aberto.")}
        ${d.envios.length ? `<h4 style="margin:14px 4px 8px;font-size:13px">Seus envios</h4>` + tabela([["Arquivo"], ["Enviado", "n"], ["Status"]], d.envios.map((v) => `<tr style="cursor:default"><td style="font-size:12px">${esc(v.nome_arquivo)}</td><td class="n">${quando(v.criado_em)}</td><td>${v.status === "aceito" ? '<span class="pill ok">Aceito</span>' : v.status === "recusado" ? `<span class="pill atr" data-tip="${esc(v.motivo_recusa || "")}">Recusado</span>` : '<span class="pill risco">Em conferência</span>'}</td></tr>`)) : ""}
      </section>
    </div>

    ${(() => {
      const dem = (fin && fin.dem && fin.dem[0]) || null, docs = (fin && fin.docs) || [];
      if (!dem && !docs.length && !d.preview) return "";
      const kb = (b) => (b == null ? "" : b > 1048576 ? (b / 1048576).toFixed(1).replace(".", ",") + " MB" : Math.round(b / 1024) + " KB");
      const barras = (its, tot, cor) => its.map((x) => `<div style="display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;align-items:center;font-size:12.5px;padding:3px 0"><span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(x.rot)}</span><b style="white-space:nowrap">${brl(x.v)}</b><span style="grid-column:1/-1;height:6px;background:var(--fundo);border-radius:3px;overflow:hidden"><i style="display:block;height:100%;width:${Math.max(2, Math.round((x.v * 100) / (tot || 1)))}%;background:${cor};border-radius:3px"></i></span></div>`).join("");
      let fe = "";
      if (dem) { const r = dem.dados.dre || {}, b = dem.dados.bp || {};
        fe = `<div class="kpis k4" style="margin-bottom:14px">
          ${kpiM("Receitas " + dem.exercicio, brl(r.receitas_total), "subvenções e doações do exercício", "ok")}
          ${kpiM("Despesas " + dem.exercicio, brl(r.despesas_total), "custos das atividades", "neu")}
          ${kpiM("Resultado do exercício", brl(r.resultado_exercicio), r.resultado_exercicio < 0 ? "déficit" : "superávit", r.resultado_exercicio < 0 ? "atr" : "ok")}
          ${kpiM("Patrimônio social", brl(b.patrimonio_social), b.patrimonio_social < 0 ? "negativo (déficits acumulados)" : "acumulado", b.patrimonio_social < 0 ? "atr" : "ok")}
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:18px">
          <div><h4 style="margin:0 0 6px;font-size:13px">De onde veio (receitas)</h4>${barras(r.receitas || [], r.receitas_total, "var(--azul)")}</div>
          <div><h4 style="margin:0 0 6px;font-size:13px">Para onde foi (despesas)</h4>${barras((r.despesas || []).slice(0, 6), r.despesas_total, "var(--laranja, #FF9100)")}</div>
        </div>
        ${r.multas_e_juros ? `<div class="pt-alerta" style="margin-top:12px">Multas e juros consumiram <b>${brl(r.multas_e_juros)}</b> no exercício — dinheiro que não chegou na atividade.</div>` : ""}
        <p style="font-size:11.5px;color:var(--ink3);margin:10px 4px 0">${esc(dem.dados.obs || "")} Fonte: ${esc(dem.fonte || "")}.</p>`;
      }
      const dl = docs.length ? `<h4 style="margin:16px 4px 8px;font-size:13px">Documentos</h4>` + tabela([["Documento"], ["Tamanho", "n"], ["", "n"]], docs.map((x, i) => `<tr style="cursor:default"><td style="font-size:12.5px">${esc(x.nome)}</td><td class="n" style="font-size:12px">${kb(x.bytes)}</td><td class="n"><button class="btn-m" data-dlt="${i}">Baixar</button></td></tr>`)) : (dem ? "" : `<div class="vazio-g">Os documentos do exercício aparecem aqui assim que a Utarget publicar.</div>`);
      const up = d.preview ? `<div style="margin-top:14px;border-top:1px dashed var(--linha);padding-top:12px"><div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><b style="font-size:13px">Equipe · publicar documento</b><input id="pt-fex" class="inp" type="number" value="2025" style="width:90px" aria-label="Exercício"><button class="btn-m" id="pt-fup">Escolher PDFs…</button><input id="pt-ffile" type="file" hidden accept=".pdf" multiple><span id="pt-fmsg" style="font-size:12px;color:var(--ink3)"></span></div></div>` : "";
      return `<section class="card" id="pt-fin" style="margin-bottom:16px;scroll-margin-top:90px"><div class="sec-h"><div><h2>Financeiro e transparência</h2><p>Demonstrações contábeis da entidade, no padrão ITG 2002, assinadas pela contadora responsável.</p></div></div>${fe}${dl}${up}</section>`;
    })()}
    <section class="card" id="pt-cap" style="scroll-margin-top:90px"><div class="sec-h"><div><h2>Captação · oportunidades para a sua OSC</h2><p>Janelas de edital e financiadores com encaixe no seu perfil, do radar da Utarget.</p></div></div>
      ${tabela([["Fecha", "n"], ["Oportunidade"], ["Encaixe"], ["O que falta"]], d.conecta.map((c) => `<tr style="cursor:default"><td class="n">${c.fecha ? dmy(c.fecha) + (c.dias != null ? ` <span style="color:var(--ink3);font-size:11px">${c.dias} d</span>` : "") : "—"}</td><td style="font-size:12.5px">${c.url ? `<a class="link" target="_blank" rel="noopener" href="${esc(c.url)}">${esc(c.titulo)}</a>` : esc(c.titulo)}</td><td>${pillSem(c.encaixe === "alto" ? "ok" : c.encaixe === "bloqueado" ? "vencido" : "atencao", rotulo(c.encaixe))}</td><td style="font-size:12px;color:var(--ink2)">${esc(c.motivo || (c.encaixe === "alto" ? "Perfil atende; fale com a Utarget para propor." : ""))}</td></tr>`), d.perfil_pronto ? "Nenhuma janela aberta com encaixe agora. O radar roda duas vezes por semana." : "A Utarget está completando o perfil de captação da sua OSC; as oportunidades com encaixe aparecem aqui assim que ele estiver pronto.")}
      ${linhaAgora(pend ? `Resolver as <b>${pend}</b> pendências acima destrava projetos e certidões — comece pela mais antiga.` : conAbertas.length ? `Há <b>${conAbertas.length}</b> janela${conAbertas.length > 1 ? "s" : ""} de captação com encaixe: fale com a Utarget pelo WhatsApp (11) 2642-8636 para avaliar a proposta.` : "Tudo em dia. Qualquer novidade aparece aqui e avisamos você.")}
    </section>`;
  const entDe = (id) => d.grupo.find((x) => x.id === id) || d.ent;
  const finDocs = (fin && fin.docs) || [];
  const abreDoc = async (bucket, path) => { const { data, error } = await sb.storage.from(bucket).createSignedUrl(path, 600); if (error || !data?.signedUrl) return alert("Não foi possível abrir: " + (error?.message || "")); window.open(data.signedUrl, "_blank"); };
  $$("[data-dinst]").forEach((b) => (b.onclick = () => abreDoc("portal", docs.institucional[+b.dataset.dinst].path)));
  $$("[data-dcert]").forEach((b) => (b.onclick = () => { const c = docs.certidoes[+b.dataset.dcert]; abreDoc(c.bucket, c.path); }));
  $$("[data-data]").forEach((b) => (b.onclick = () => { const a = docs.atas[+b.dataset.data]; if (a.path) abreDoc(a.bucket, a.path); else if (a.url) window.open(a.url, "_blank"); }));
  const iup = $("#pt-iup");
  if (iup) { const fi2 = $("#pt-ifile"), msg2 = $("#pt-imsg");
    iup.onclick = () => fi2.click();
    fi2.onchange = async () => {
      const files = [...fi2.files]; if (!files.length) return;
      iup.disabled = true; let ok = 0;
      for (const f of files) {
        msg2.textContent = `Enviando ${f.name}…`;
        const limpo = f.name.replace(/[^\w.\- ()]+/g, "_");
        const { error } = await sb.storage.from("portal").upload(`institucional/${d.ent.id}/${limpo}`, f, { contentType: "application/pdf", upsert: true });
        if (error) { msg2.textContent = `Falhou em ${f.name}: ${error.message}`; iup.disabled = false; return; }
        ok++;
      }
      msg2.textContent = `${ok} publicado${ok > 1 ? "s" : ""}.`;
      limpaCacheMod(); setTimeout(telaPortal, 900);
    };
  }
  $$("[data-dlt]").forEach((b) => (b.onclick = async () => { const x = finDocs[+b.dataset.dlt]; const { data, error } = await sb.storage.from("portal").createSignedUrl(x.path, 600); if (error || !data?.signedUrl) return alert("Não foi possível abrir: " + (error?.message || "")); window.open(data.signedUrl, "_blank"); }));
  const fup = $("#pt-fup");
  if (fup) { const fi = $("#pt-ffile"), msg = $("#pt-fmsg");
    fup.onclick = () => fi.click();
    fi.onchange = async () => {
      const ex = ($("#pt-fex").value || "").trim() || "geral";
      const files = [...fi.files]; if (!files.length) return;
      fup.disabled = true; let ok = 0;
      for (const f of files) {
        msg.textContent = `Enviando ${f.name}…`;
        const limpo = f.name.replace(/[^\w.\- ()]+/g, "_");
        const { error } = await sb.storage.from("portal").upload(`transparencia/${d.ent.id}/${ex} — ${limpo}`, f, { contentType: "application/pdf", upsert: true });
        if (error) { msg.textContent = `Falhou em ${f.name}: ${error.message}`; fup.disabled = false; return; }
        ok++;
      }
      msg.textContent = `${ok} documento${ok > 1 ? "s" : ""} publicado${ok > 1 ? "s" : ""}.`;
      limpaCacheMod(); setTimeout(telaPortal, 900);
    };
  }
  $$("[data-envb]").forEach((b) => (b.onclick = agir(() => { const bl = d.bloqueios.find((x) => x.id === b.dataset.envb); const e = d.grupo.find((x) => x.sigla === bl.sigla) || d.ent; gavetaEnvio({ tipo: b.dataset.t, titulo: rotulo(bl.motivo) + " · " + bl.sigla, contexto: bl.detalhe || "", ent: e, alvo_tipo: "bloqueio", alvo_id: bl.id }, telaPortal); })));
  $$("[data-envf]").forEach((b) => (b.onclick = agir(() => { const f = d.certidao_fila[+b.dataset.envf]; gavetaEnvio({ tipo: "certidao", titulo: `Certidão ${f.tipo} · ${f.sigla}`, contexto: f.nome || "", ent: entDe(f.entidade_id), tipo_codigo: f.tipo, alvo_tipo: "certidao_fila", alvo_id: f.tipo }, telaPortal); })));
  $$("[data-envt]").forEach((b) => (b.onclick = agir(() => { const t = d.tarefas.find((x) => x.id === b.dataset.envt); gavetaEnvio({ tipo: "tarefa", titulo: t.titulo, contexto: t.detalhe || "", ent: entDe(t.entidade_id), alvo_tipo: "portal_tarefa", alvo_id: t.id }, telaPortal); })));
  $$("[data-ft]").forEach((b) => (b.onclick = agir(async () => { if (!confirm("Marcar como concluída?")) return; const { error } = await sb.rpc("app_cli_tarefa_feita", { p_id: b.dataset.ft }); if (error) return alert(error.message); limpaCacheMod(); telaPortal(); })));
  const sair = $("#pt-sair");
  if (sair) sair.onclick = () => { try { history.replaceState(null, "", location.pathname + location.search); } catch {} window.close(); if (!window.closed) { st.portalPrev = null; irPara("carteira"); } };
  const nv = $("#pt-nova");
  if (nv) nv.onclick = agir(() => {
    const g = gaveta(`<div class="gh"><button class="ib gx" aria-label="Fechar">${I.x}</button><div class="ey">Pedido à Utarget</div><h3>O que você precisa?</h3></div>
      <div class="gb"><input id="pt-tt" class="inp" style="width:100%" maxlength="200" placeholder="Ex.: segunda via do balanço de 2025">
      <textarea id="pt-dt" class="inp" style="width:100%;min-height:90px;margin-top:10px" maxlength="2000" placeholder="Detalhe o que precisa (opcional)"></textarea>
      <div style="display:flex;justify-content:flex-end;margin-top:12px"><button class="btn-p" id="pt-ok">Enviar pedido</button></div><div data-er></div></div>`);
    g.querySelector("#pt-ok").onclick = async (e) => {
      const tt = g.querySelector("#pt-tt").value.trim();
      if (!tt) return;
      e.target.disabled = true;
      const { error } = await sb.rpc("app_cli_tarefa_criar", { p_titulo: tt, p_detalhe: g.querySelector("#pt-dt").value.trim() });
      if (error) { e.target.disabled = false; g.querySelector("[data-er]").innerHTML = `<div class="pt-alerta atr">${esc(error.message)}</div>`; return; }
      fecharGaveta(); limpaCacheMod(); telaPortal();
    };
    g.querySelector("#pt-tt").focus();
  });
  ligaTips($("#view"));
}

Object.assign(MODS, {
  inicio: telaInicio, gclick: telaGclick, carteira: telaCarteira, legalizacao: telaLegalizacao, captacao: telaCaptacao, comercial: telaComercial,
  atendimento: telaAtendimento, financeiro: telaFinanceiro, margem: telaMargem, acessos: telaAcessos, portal: telaPortal,
  equipe: telaEquipe, fechamento: telaFechamento,
});

