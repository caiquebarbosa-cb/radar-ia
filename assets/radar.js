(() => {
  "use strict";

  // Dois núcleos e seus subnúcleos. ang = posição em graus em volta do núcleo no mapa.
  const NUCLEOS = [
    { id: "ia", nome: "IA", descricao: "Modelos, pesquisa, ciência feita com IA, quântica, cibersegurança e regulação de tecnologia.", x: 160, y: 210 },
    { id: "economia", nome: "Economia", descricao: "Juros e bancos centrais, política, empresas e mercados, regulação financeira, criptoativos e IA no mercado financeiro.", x: 360, y: 210 }
  ];
  const CATEGORIAS = [
    { id: "modelos", nome: "Modelos e produtos", curto: "Modelos", nucleo: "ia", ang: -100 },
    { id: "pesquisa", nome: "Pesquisa em IA", curto: "Pesquisa", nucleo: "ia", ang: 180 },
    { id: "ciencia", nome: "IA na ciência", curto: "Ciência", nucleo: "ia", ang: 140 },
    { id: "quantica", nome: "Quântica e criptografia", curto: "Quântica", nucleo: "ia", ang: 100 },
    { id: "ciber", nome: "Cibersegurança", curto: "Ciber", nucleo: "ia", ang: 70 },
    { id: "regulacao", nome: "Regulação de IA e tecnologia", curto: "Regulação IA", nucleo: "ia", ang: -60 },
    { id: "relatorios", nome: "Relatórios e dados", curto: "Relatórios", nucleo: "ia", ang: -140 },
    { id: "politica", nome: "Política e fiscal", curto: "Política", nucleo: "economia", ang: -120 },
    { id: "juros", nome: "Juros e bancos centrais", curto: "Juros", nucleo: "economia", ang: -75 },
    { id: "negocios", nome: "Empresas e mercados", curto: "Mercados", nucleo: "economia", ang: -30 },
    { id: "mercado_br", nome: "Regulação financeira no Brasil", curto: "Reg. financeira", nucleo: "economia", ang: 15 },
    { id: "cripto", nome: "Criptoativos", curto: "Cripto", nucleo: "economia", ang: 60 },
    { id: "financas", nome: "IA no mercado financeiro", curto: "IA em finanças", nucleo: "economia", ang: 112 }
  ];
  // Ligações permanentes entre temas que conversam entre si.
  const SINAPSES = [
    ["quantica", "ciber"], ["quantica", "cripto"], ["ciber", "financas"], ["ciber", "mercado_br"], ["modelos", "negocios"],
    ["modelos", "pesquisa"], ["pesquisa", "ciencia"], ["ciencia", "quantica"], ["regulacao", "politica"], ["regulacao", "mercado_br"],
    ["financas", "mercado_br"], ["financas", "modelos"], ["juros", "negocios"], ["juros", "politica"], ["juros", "cripto"],
    ["negocios", "cripto"], ["relatorios", "pesquisa"], ["relatorios", "financas"]
  ];
  const CAT = Object.fromEntries(CATEGORIAS.map((c) => [c.id, c]));
  const NUC = Object.fromEntries(NUCLEOS.map((n) => [n.id, n]));
  const posCat = (c) => { const n = NUC[c.nucleo], a = c.ang * Math.PI / 180; return { x: n.x + 125 * Math.cos(a), y: n.y + 125 * Math.sin(a) }; };
  const conexoesDe = (it) => (it.conexoes || []).filter((c) => CAT[c] && c !== it.categoria);
  const CHECAGEM = {
    confirmado: { nome: "Confirmado", texto: "Conferido na fonte original e corroborado." },
    exagerado: { nome: "Real, mas exagerado", texto: "O fato existe, mas a manchete distorce alcance, números ou prazo." },
    nao_confirmado: { nome: "Não confirmado", texto: "Ainda é rumor ou só tem uma fonte; acompanhar." },
    desmentido: { nome: "Desmentido", texto: "Era poeira: a fonte original desmentiu ou os fatos não se sustentaram." }
  };
  const STATUS_HIP = {
    em_aberto: "Em aberto", confirmada: "Confirmada", exagerada: "Real, mas exagerada", desmentida: "Desmentida", arquivada: "Arquivada sem confirmação"
  };
  const RELEVANCIA = { alta: "Alta", media: "Média", baixa: "Baixa" };
  const NIVEIS = {
    A: { nome: "Fonte primária", texto: "Conta oficial de laboratório, empresa ou instituição, ou pesquisador falando do próprio trabalho. Vale como confirmação quando aponta para um paper, código, blog ou documento." },
    B: { nome: "Especialista", texto: "Pesquisadores, professores e jornalistas especializados com afiliação verificável e bom histórico. Sinal forte, mas precisa de confirmação." },
    C: { nome: "Agregador", texto: "Contas de manchete e repercussão. Servem só como pista: nunca são citadas como fonte, e o assunto só entra se for confirmado por fonte primária." }
  };
  const MESES = ["janeiro","fevereiro","março","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"];

  const estado = { config: null, indice: [], fontes: null, hipoteses: [], cache: {}, filtros: { nuc: "todas", cat: "todas", rel: "todas", chk: "todas" } };
  const main = document.getElementById("conteudo");
  const dica = document.getElementById("dica");

  // ---------- utilidades ----------
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const urlSegura = (u) => { try { const x = new URL(u); return (x.protocol === "https:" || x.protocol === "http:") ? x.href : null; } catch { return null; } };
  const link = (u, texto) => { const s = urlSegura(u); return s ? `<a href="${esc(s)}" target="_blank" rel="noopener">${esc(texto)}</a>` : esc(texto); };
  const data = (iso) => { const [a, m, d] = iso.split("-").map(Number); return { a, m, d }; };
  function periodoExtenso(p) {
    if (!p) return "";
    const i = data(p.inicio), f = data(p.fim);
    if (p.atualizado_ate) { const u = data(p.atualizado_ate); return `Semana de ${i.d} a ${f.d} de ${MESES[f.m - 1]} de ${f.a}, em andamento (notícias até o dia ${u.d})`; }
    if (i.m === f.m && i.a === f.a) return `Semana de ${i.d} a ${f.d} de ${MESES[f.m - 1]} de ${f.a}`;
    if (i.a === f.a) return `Semana de ${i.d} de ${MESES[i.m - 1]} a ${f.d} de ${MESES[f.m - 1]} de ${f.a}`;
    return `Semana de ${i.d} de ${MESES[i.m - 1]} de ${i.a} a ${f.d} de ${MESES[f.m - 1]} de ${f.a}`;
  }
  const dataExtensa = (iso) => { const x = data(iso); return `${x.d} de ${MESES[x.m - 1]} de ${x.a}`; };
  const selo = (c) => CHECAGEM[c] ? `<span class="selo ${c}" title="${esc(CHECAGEM[c].texto)}">${CHECAGEM[c].nome}</span>` : "";
  async function json(caminho) {
    const r = await fetch(caminho, { cache: "no-cache" });
    if (!r.ok) throw new Error(`Não foi possível ler ${caminho} (${r.status}).`);
    return r.json();
  }

  // ---------- mapa de núcleos ----------
  function curva(p, q, forca) {
    const mx = (p.x + q.x) / 2, my = (p.y + q.y) / 2, dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 1;
    const off = d * forca, outros = [...CATEGORIAS.map(posCat), ...NUCLEOS].filter((o) => Math.hypot(o.x - p.x, o.y - p.y) > 1 && Math.hypot(o.x - q.x, o.y - q.y) > 1);
    // escolhe o lado da curva que passa mais longe dos outros nós
    const folga = (cx, cy) => Math.min(...[0.25, 0.5, 0.75].flatMap((k) => {
      const x = (1 - k) * (1 - k) * p.x + 2 * (1 - k) * k * cx + k * k * q.x, y = (1 - k) * (1 - k) * p.y + 2 * (1 - k) * k * cy + k * k * q.y;
      return outros.map((o) => Math.hypot(o.x - x, o.y - y) - (o.nome ? 42 : 0));
    }));
    const c1 = { x: mx - dy / d * off, y: my + dx / d * off }, c2 = { x: mx + dy / d * off, y: my - dx / d * off };
    const c = folga(c1.x, c1.y) >= folga(c2.x, c2.y) ? c1 : c2;
    return `M${p.x.toFixed(1)} ${p.y.toFixed(1)} Q${c.x.toFixed(1)} ${c.y.toFixed(1)} ${q.x.toFixed(1)} ${q.y.toFixed(1)}`;
  }
  function mapaSVG(itens) {
    const mencoes = {}, ligacoes = {};
    itens.forEach((it) => {
      if (!CAT[it.categoria]) return;
      mencoes[it.categoria] = (mencoes[it.categoria] || 0) + 1;
      conexoesDe(it).forEach((c) => {
        mencoes[c] = (mencoes[c] || 0) + 1;
        const k = [it.categoria, c].sort().join("|");
        ligacoes[k] = (ligacoes[k] || 0) + 1;
      });
    });
    let s = `<svg class="mapa" viewBox="-38 58 596 318" role="img" aria-labelledby="mapa-titulo mapa-desc">
      <title id="mapa-titulo">Mapa da semana</title>
      <desc id="mapa-desc">Dois núcleos, IA e Economia, ligados aos seus temas. Círculos maiores têm mais notícias; linhas pretas ligam temas tratados juntos nesta semana.</desc>`;
    const [ia, eco] = NUCLEOS;
    s += `<path class="ligacao-nucleos" d="M${ia.x} ${ia.y} L${eco.x} ${eco.y}"/>`;
    CATEGORIAS.forEach((c) => { const p = posCat(c), n = NUC[c.nucleo]; s += `<path class="haste" data-a="${c.id}" d="M${n.x} ${n.y} L${p.x.toFixed(1)} ${p.y.toFixed(1)}"/>`; });
    SINAPSES.forEach(([a, b]) => {
      if (ligacoes[[a, b].sort().join("|")]) return;
      s += `<path class="sinapse" data-a="${a}" data-b="${b}" d="${curva(posCat(CAT[a]), posCat(CAT[b]), 0.12)}"/>`;
    });
    Object.entries(ligacoes).forEach(([k, n]) => {
      const [a, b] = k.split("|");
      s += `<path class="sinapse ativa" data-a="${a}" data-b="${b}" style="stroke-width:${Math.min(1.2 + n * 0.9, 5).toFixed(1)}px" d="${curva(posCat(CAT[a]), posCat(CAT[b]), 0.12)}"><title>${esc(CAT[a].curto)} e ${esc(CAT[b].curto)}: ${n} ${n === 1 ? "notícia" : "notícias"}</title></path>`;
    });
    CATEGORIAS.forEach((c) => {
      const p = posCat(c), n = mencoes[c.id] || 0, r = n ? 6 + Math.min(10, n * 1.4) : 5;
      s += `<g class="no${n ? "" : " vazio"}" data-cat="${c.id}" tabindex="${n ? 0 : -1}" role="button" aria-label="${esc(c.nome)}: ${n} ${n === 1 ? "notícia" : "notícias"}">
        <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${r.toFixed(1)}"/>
        <text x="${p.x.toFixed(1)}" y="${(p.y < NUC[c.nucleo].y ? p.y - r - 7 : p.y + r + 16).toFixed(1)}" text-anchor="middle">${esc(c.curto)}</text></g>`;
    });
    NUCLEOS.forEach((n) => {
      s += `<g class="nucleo-no" data-nuc="${n.id}" tabindex="0" role="button" aria-label="Núcleo ${esc(n.nome)}">
        <circle cx="${n.x}" cy="${n.y}" r="42"/><text x="${n.x}" y="${n.y + 5}" text-anchor="middle" class="${n.nome.length > 3 ? "longo" : ""}">${esc(n.nome)}</text></g>`;
    });
    return s + `</svg>`;
  }

  function ligarMapa(itens) {
    const contar = (cat) => itens.filter((it) => it.categoria === cat || conexoesDe(it).includes(cat)).length;
    main.querySelectorAll(".mapa .no:not(.vazio)").forEach((g) => {
      const c = CAT[g.dataset.cat];
      const vizinhos = [...new Set(itens.flatMap((it) => it.categoria === c.id ? conexoesDe(it) : conexoesDe(it).includes(c.id) ? [it.categoria] : []))].map((x) => CAT[x].curto);
      const mostrar = (ev) => {
        const n = contar(c.id);
        dica.innerHTML = `${esc(c.nome)}<br><span style="opacity:.75">${n} ${n === 1 ? "notícia" : "notícias"}${vizinhos.length ? ` · liga com ${esc(vizinhos.join(", "))}` : ""}</span>`;
        dica.hidden = false;
        const r = g.getBoundingClientRect();
        dica.style.left = Math.min((ev && ev.clientX ? ev.clientX : r.left + r.width / 2) + 12, window.innerWidth - 270) + "px";
        dica.style.top = ((ev && ev.clientY ? ev.clientY : r.top) + 14) + "px";
      };
      const esconder = () => { dica.hidden = true; };
      const escolher = () => { esconder(); escolherTema(estado.filtros.cat === c.id ? "todas" : c.id); };
      g.addEventListener("mousemove", mostrar); g.addEventListener("focus", () => mostrar());
      g.addEventListener("mouseleave", esconder); g.addEventListener("blur", esconder);
      g.addEventListener("click", escolher);
      g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); escolher(); } });
    });
    main.querySelectorAll(".mapa .nucleo-no").forEach((g) => {
      const escolher = () => {
        estado.filtros.nuc = estado.filtros.nuc === g.dataset.nuc ? "todas" : g.dataset.nuc;
        if (estado.filtros.cat !== "todas" && estado.filtros.nuc !== "todas" && CAT[estado.filtros.cat].nucleo !== estado.filtros.nuc) estado.filtros.cat = "todas";
        aplicarFiltros();
      };
      g.addEventListener("click", escolher);
      g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); escolher(); } });
    });
  }
  function escolherTema(cat) {
    estado.filtros.cat = cat;
    if (cat !== "todas" && estado.filtros.nuc !== "todas" && CAT[cat].nucleo !== estado.filtros.nuc) estado.filtros.nuc = "todas";
    aplicarFiltros();
    if (cat !== "todas") main.querySelector(".filtros")?.scrollIntoView({ block: "start", behavior: "smooth" });
  }

  // ---------- filtros ----------
  function chips(grupo, opcoes, atual) {
    return opcoes.map(([v, nome]) => `<button type="button" class="chip" data-grupo="${grupo}" data-valor="${v}" aria-pressed="${v === atual}">${esc(nome)}</button>`).join("");
  }
  function aplicarFiltros() {
    const f = estado.filtros;
    let visiveis = 0;
    main.querySelectorAll(".item").forEach((el) => {
      const liga = (el.dataset.con || "").split(" ").filter(Boolean);
      // tema escolhido manda; só o núcleo escolhido filtra pelo núcleo principal da notícia
      const ok = (f.cat !== "todas" ? (el.dataset.cat === f.cat || liga.includes(f.cat)) : (f.nuc === "todas" || el.dataset.nuc === f.nuc))
        && (f.rel === "todas" || el.dataset.rel === f.rel) && (f.chk === "todas" || el.dataset.chk === f.chk);
      el.hidden = !ok; if (ok) visiveis++;
    });
    main.querySelectorAll(".categoria").forEach((sec) => { sec.hidden = !sec.querySelector(".item:not([hidden])"); });
    main.querySelectorAll(".nucleo").forEach((sec) => { sec.hidden = !sec.querySelector(".item:not([hidden])"); });
    main.querySelectorAll(".chip").forEach((c) => {
      c.setAttribute("aria-pressed", String(f[c.dataset.grupo] === c.dataset.valor));
      if (c.dataset.grupo === "cat" && c.dataset.valor !== "todas") c.hidden = f.nuc !== "todas" && CAT[c.dataset.valor].nucleo !== f.nuc;
    });
    const mapa = main.querySelector(".mapa");
    if (mapa) {
      mapa.classList.toggle("focado", f.cat !== "todas" || f.nuc !== "todas");
      mapa.querySelectorAll(".no").forEach((g) => {
        const sel = f.cat !== "todas" ? f.cat === g.dataset.cat : (f.nuc !== "todas" && CAT[g.dataset.cat].nucleo === f.nuc);
        g.classList.toggle("selecionado", f.cat === g.dataset.cat);
        g.classList.toggle("aceso", sel);
      });
      mapa.querySelectorAll(".nucleo-no").forEach((g) => g.classList.toggle("selecionado", f.nuc === g.dataset.nuc));
      mapa.querySelectorAll(".sinapse, .haste").forEach((l) => {
        const toca = f.cat !== "todas" ? (l.dataset.a === f.cat || l.dataset.b === f.cat) : f.nuc !== "todas" ? [l.dataset.a, l.dataset.b].some((x) => x && CAT[x].nucleo === f.nuc) : false;
        l.classList.toggle("acesa", toca);
      });
    }
    const cont = main.querySelector(".contagem");
    if (cont) cont.textContent = `${visiveis} ${visiveis === 1 ? "notícia" : "notícias"} nesta seleção`;
  }

  // ---------- páginas ----------
  function paginaVazia() {
    const prox = estado.config?.proxima_edicao;
    main.innerHTML = `<section class="vazio">
      <div>
        <h1>A primeira edição está a caminho</h1>
        <p>Toda segunda-feira, o radar reúne o que realmente mudou em inteligência artificial e na economia na semana anterior: lançamentos, papers, relatórios e regulação. Cada notícia é conferida na fonte original e recebe um selo de checagem.</p>
        ${prox ? `<p class="proxima">Primeira edição: ${esc(dataExtensa(prox))}</p>` : ""}
        <p><a href="#/metodologia">Veja como a checagem funciona</a></p>
      </div>
      <div class="painel-radar">${mapaSVG([])}</div>
    </section>`;
  }

  async function paginaEdicao(id) {
    if (!estado.indice.length) return paginaVazia();
    const meta = id ? estado.indice.find((e) => e.id === id) : estado.indice[0];
    if (!meta) { main.innerHTML = `<div class="pagina"><h1>Edição não encontrada</h1><p class="intro">Essa edição não existe. <a href="#/">Abrir a edição mais recente</a> ou <a href="#/arquivo">ver todas as edições</a>.</p></div>`; return; }
    const ed = estado.cache[meta.id] || (estado.cache[meta.id] = await json(`data/edicoes/${encodeURIComponent(meta.id)}.json`));
    const itens = ed.itens || [];
    estado.filtros = { nuc: "todas", cat: "todas", rel: "todas", chk: "todas" };
    document.title = `${ed.titulo || "Edição"} | Radar IA & Economia`;

    const opcoesEdicao = estado.indice.map((e) => `<option value="${esc(e.id)}" ${e.id === meta.id ? "selected" : ""}>${esc(periodoExtenso(e.periodo).replace("Semana de ", "").replace(/, em andamento \(.*\)$/, " (em andamento)"))}</option>`).join("");
    const destaques = (ed.destaques || []).map((d, i) => `<li><span class="ordem" aria-hidden="true">${i + 1}</span><div><h2>${esc(d.titulo)}</h2><p>${esc(d.texto)}</p></div></li>`).join("");

    const catsPresentes = CATEGORIAS.filter((c) => itens.some((it) => it.categoria === c.id));
    const temasComNoticia = CATEGORIAS.filter((c) => itens.some((it) => it.categoria === c.id || conexoesDe(it).includes(c.id)));
    const ordemRel = ["alta", "media", "baixa"];
    const artigo = ({ it, idx }) => {
      const liga = conexoesDe(it);
      return `
        <article class="item" id="item-${idx}" data-nuc="${esc(CAT[it.categoria]?.nucleo || "")}" data-cat="${esc(it.categoria)}" data-con="${esc(liga.join(" "))}" data-rel="${esc(it.relevancia)}" data-chk="${esc(it.checagem)}">
          <h4>${esc(it.titulo)}</h4>
          <div class="corpo">
            <p>${esc(it.o_que)}</p>
            ${it.por_que ? `<p class="porque"><strong>Por que importa:</strong> ${esc(it.por_que)}</p>` : ""}
            ${it.nota_checagem ? `<p class="porque"><strong>Checagem:</strong> ${esc(it.nota_checagem)}</p>` : ""}
            <p class="fontes">${(it.fontes || []).map((f) => link(f.url, f.nome)).join("")}</p>
            ${it.hipotese ? `<p class="hip-link"><a href="#/acompanhamento/${esc(it.hipotese)}">Hipótese em acompanhamento: ver a evolução</a></p>` : ""}
            ${liga.length ? `<p class="liga">Liga com ${liga.map((c) => `<button type="button" class="ir-tema" data-cat="${c}">${esc(CAT[c].nome)}</button>`).join("")}</p>` : ""}
          </div>
          <div class="lado">${selo(it.checagem)}<span class="relevancia">Relevância <b>${esc(RELEVANCIA[it.relevancia] || "")}</b></span>${it.via_x ? `<span class="via-x">Visto primeiro no X</span>` : ""}</div>
        </article>`;
    };
    const blocosCat = NUCLEOS.map((n) => {
      const cats = catsPresentes.filter((c) => c.nucleo === n.id);
      if (!cats.length) return "";
      return `<section class="nucleo" data-nuc="${n.id}"><h2>${esc(n.nome)}</h2><p class="nucleo-desc">${esc(n.descricao)}</p>${cats.map((c) => {
        const lista = itens.map((it, idx) => ({ it, idx })).filter(({ it }) => it.categoria === c.id)
          .sort((a, b) => ordemRel.indexOf(a.it.relevancia) - ordemRel.indexOf(b.it.relevancia));
        return `<section class="categoria" data-cat="${c.id}"><h3>${esc(c.nome)}</h3>${lista.map(artigo).join("")}</section>`;
      }).join("")}</section>`;
    }).join("");

    const sinais = (ed.sinais_x || []).map((sx) => `<article class="sinal ${esc(sx.checagem)}">
        <h3>${esc(sx.titulo)}</h3><p>${esc(sx.texto)}</p>
        <div class="meta">${selo(sx.checagem)}<span class="nivel" title="${esc(NIVEIS[sx.nivel]?.nome || "")}">Nível ${esc(sx.nivel)}</span>${link(sx.url, "@" + String(sx.conta || "").replace(/^@/, ""))}</div>
      </article>`).join("");

    main.innerHTML = `
      <section class="abertura">
        <div>
          <p class="semana">${esc(periodoExtenso(ed.periodo))}</p>
          <h1>O que mudou nesta semana</h1>
          ${estado.indice.length > 1 ? `<label class="escolha-edicao">Ver outra semana <select id="sel-edicao">${opcoesEdicao}</select></label>` : ""}
          <ol class="destaques">${destaques}</ol>
        </div>
        <aside class="painel-radar" aria-label="Mapa da semana">
          <h2>Mapa da semana</h2>
          <p class="explica">Dois núcleos, IA e Economia, e os temas em volta. Quanto maior o círculo, mais notícias; as linhas pretas ligam temas que apareceram juntos nesta semana. Toque num tema ou num núcleo para filtrar.</p>
          ${mapaSVG(itens)}
          <div class="legenda"><span><i class="lg-ativa"></i>Ligação desta semana</span><span><i class="lg-base"></i>Ligação permanente</span></div>
        </aside>
      </section>

      <div class="filtros" role="group" aria-label="Filtrar notícias">
        <fieldset><legend>Núcleo</legend>${chips("nuc", [["todas", "Os dois"], ...NUCLEOS.map((n) => [n.id, n.nome])], "todas")}</fieldset>
        <fieldset><legend>Tema</legend>${chips("cat", [["todas", "Todos"], ...temasComNoticia.map((c) => [c.id, c.nome])], "todas")}</fieldset>
        <fieldset><legend>Relevância</legend>${chips("rel", [["todas", "Todas"], ["alta", "Alta"], ["media", "Média"], ["baixa", "Baixa"]], "todas")}</fieldset>
        <fieldset><legend>Checagem</legend>${chips("chk", [["todas", "Todas"], ["confirmado", "Confirmado"], ["exagerado", "Real, mas exagerado"], ["nao_confirmado", "Não confirmado"]], "todas")}</fieldset>
        <p class="contagem" aria-live="polite"></p>
      </div>

      ${blocosCat}

      ${sinais ? `<section class="bloco"><h2>Saiu no X, ainda não virou notícia</h2><p class="intro">Assuntos que apareceram primeiro no X. Ficam aqui até serem confirmados por uma fonte primária; o nível indica o peso da conta que publicou.</p><div class="sinais">${sinais}</div></section>` : ""}
      ${(ed.implicacoes || []).length ? `<section class="bloco"><h2>O que isso muda para quem trabalha no mercado financeiro</h2><ul class="implicacoes">${ed.implicacoes.map((t) => `<li>${esc(t)}</li>`).join("")}</ul></section>` : ""}
      ${(ed.acompanhar || []).length ? `<section class="bloco"><h2>Para acompanhar</h2><ul class="acompanhar">${ed.acompanhar.map((t) => `<li>${esc(t)}</li>`).join("")}</ul></section>` : ""}
      ${(ed.glossario || []).length ? `<section class="bloco"><h2>Glossário da edição</h2><dl class="glossario">${ed.glossario.map((g) => `<dt>${esc(g.termo)}</dt><dd>${esc(g.definicao)}</dd>`).join("")}</dl></section>` : ""}
    `;

    main.querySelector("#sel-edicao")?.addEventListener("change", (e) => { location.hash = `#/edicao/${e.target.value}`; });
    main.querySelectorAll(".chip").forEach((c) => c.addEventListener("click", () => {
      estado.filtros[c.dataset.grupo] = c.dataset.valor;
      if (c.dataset.grupo === "nuc" && estado.filtros.cat !== "todas" && c.dataset.valor !== "todas" && CAT[estado.filtros.cat].nucleo !== c.dataset.valor) estado.filtros.cat = "todas";
      aplicarFiltros();
    }));
    main.querySelectorAll(".ir-tema").forEach((b) => b.addEventListener("click", () => escolherTema(b.dataset.cat)));
    ligarMapa(itens);
    aplicarFiltros();
  }

  function paginaArquivo() {
    document.title = "Edições anteriores | Radar IA & Economia";
    const lista = estado.indice.map((e) => `<li><a href="#/edicao/${esc(e.id)}">
        <span class="data">${esc(periodoExtenso(e.periodo).replace("Semana de ", "").replace(/, em andamento \(.*\)$/, " (em andamento)"))}</span>
        <div><h2>${esc(e.titulo)}</h2>${e.resumo ? `<p>${esc(e.resumo)}</p>` : ""}</div></a></li>`).join("");
    main.innerHTML = `<div class="pagina"><h1>Edições anteriores</h1>
      <p class="intro">Todas as edições do radar, da mais recente para a mais antiga.</p>
      ${lista ? `<ul class="lista-edicoes">${lista}</ul>` : `<p>Ainda não há edições publicadas. A primeira sai em ${esc(dataExtensa(estado.config?.proxima_edicao || "2026-11-30"))}.</p>`}</div>`;
  }

  function paginaAcompanhamento(foco) {
    document.title = "Em acompanhamento | Radar IA & Economia";
    const hs = estado.hipoteses.slice().sort((a, b) => (a.status === "em_aberto" ? 0 : 1) - (b.status === "em_aberto" ? 0 : 1) || b.historico.at(-1).data.localeCompare(a.historico.at(-1).data));
    const bloco = (h) => `<article class="hipotese${h.status === "em_aberto" ? "" : " fechada"}" id="hip-${esc(h.id)}">
        <div class="hip-topo"><span class="hip-status ${esc(h.status)}">${esc(STATUS_HIP[h.status] || h.status)}</span><span class="hip-tema">${esc(CAT[h.categoria]?.nome || "")}</span></div>
        <h2>${esc(h.pergunta)}</h2>
        ${h.situacao ? `<p class="hip-situacao">${esc(h.situacao)}</p>` : ""}
        <ol class="linha-tempo">${h.historico.map((e) => `<li>
          <span class="lt-data">${esc(dataExtensa(e.data))}</span>
          <div class="lt-corpo">${selo(e.checagem)}<h3>${esc(e.titulo)}</h3><p>${esc(e.texto)}</p>
          <p class="fontes">${(e.fontes || []).map((f) => link(f.url, f.nome)).join("")}${e.edicao ? `<a href="#/edicao/${esc(e.edicao)}">Ver na edição</a>` : ""}</p></div></li>`).join("")}</ol>
      </article>`;
    const abertas = hs.filter((h) => h.status === "em_aberto"), fechadas = hs.filter((h) => h.status !== "em_aberto");
    main.innerHTML = `<div class="pagina"><h1>Em acompanhamento</h1>
      <p class="intro">Toda alegação que ainda não foi confirmada vira uma hipótese e é acompanhada até o fim: confirmada, exagerada, desmentida ou arquivada se nada novo aparecer em 30 dias. Cada passo fica registrado com data e fonte.</p>
      ${abertas.length ? `<section class="hip-grupo"><h2 class="hip-grupo-titulo">Em aberto (${abertas.length})</h2>${abertas.map(bloco).join("")}</section>` : `<p>Nenhuma hipótese em aberto agora.</p>`}
      ${fechadas.length ? `<section class="hip-grupo"><h2 class="hip-grupo-titulo">Encerradas (${fechadas.length})</h2>${fechadas.map(bloco).join("")}</section>` : ""}
    </div>`;
    if (foco) setTimeout(() => document.getElementById(`hip-${foco}`)?.scrollIntoView({ block: "start" }), 0);
  }

  function paginaMetodologia() {
    document.title = "Como checamos | Radar IA & Economia";
    const f = estado.fontes || { sites: [], x: [] };
    const grupos = [...new Set(f.sites.map((s) => s.grupo))];
    const contas = ["A", "B", "C"].map((n) => f.x.filter((c) => c.nivel === n).map((c) =>
      `<li><span class="nivel">${n}</span>${link("https://x.com/" + c.conta, "@" + c.conta)} <small>${esc(c.area)}</small></li>`).join("")).join("");
    main.innerHTML = `<div class="pagina"><h1>Como checamos</h1>
      <p class="intro">A semana em IA é cheia de manchetes infladas. O radar existe para separar o que mudou de fato do que é barulho. Cada notícia passa pelas mesmas regras antes de entrar.</p>
      <div class="metodo">
        <section><h2>Os selos de checagem</h2>
          <div class="tabela-selos">${Object.keys(CHECAGEM).map((k) => `<div>${selo(k)}<p style="margin:0">${esc(CHECAGEM[k].texto)}</p></div>`).join("")}</div>
        </section>
        <section><h2>As regras</h2>
          <ul>
            <li>Toda notícia é conferida na fonte original: o paper, o comunicado, o documento oficial ou o código.</li>
            <li>Uma notícia só vira “Confirmado” com corroboração independente ou com o artefato original publicado.</li>
            <li>Números de manchete são checados no contexto. Um ganho de “290 vezes” que vale para um único caso recebe o selo “Real, mas exagerado”, com a explicação.</li>
            <li>Notícias sem fonte verificável ficam de fora.</li>
            <li>Os textos são escritos com palavras próprias, em português, com termos técnicos explicados.</li>
          </ul>
        </section>
        <section><h2>Como o X entra no radar</h2>
          <p>Muita coisa aparece primeiro no X e só depois vira notícia. Por isso o radar acompanha uma lista fixa de contas, separadas em três níveis de confiança. O selo azul não conta: ele é pago e não prova identidade nem competência.</p>
          <div class="niveis">${["A", "B", "C"].map((n) => `<article><h3><span class="nivel">${n}</span>${esc(NIVEIS[n].nome)}</h3><p>${esc(NIVEIS[n].texto)}</p></article>`).join("")}</div>
          <p>Sinais de alerta que derrubam a confiança: “URGENTE” ou “BREAKING”, números sem contexto, print sem link, “fontes dizem” e linguagem feita para engajamento. Contas que espalham informação falsa são rebaixadas.</p>
        </section>
        <section><h2>Contas acompanhadas no X</h2>
          <p>Lista revisada a cada edição${f.atualizado_em ? `; última atualização em ${esc(dataExtensa(f.atualizado_em))}` : ""}.</p>
          <ul class="contas">${contas}</ul>
        </section>
        <section class="grupo-fontes"><h2>Fontes consultadas</h2>
          ${grupos.map((g) => `<h3>${esc(g)}</h3><ul>${f.sites.filter((s) => s.grupo === g).map((s) => `<li>${link(s.url, s.nome)}</li>`).join("")}</ul>`).join("")}
        </section>
      </div></div>`;
  }

  // ---------- rotas ----------
  async function rotear() {
    const h = location.hash.replace(/^#\/?/, "");
    const partes = h.split("/").filter(Boolean);
    const rota = ["arquivo", "metodologia", "acompanhamento"].includes(partes[0]) ? partes[0] : "edicao";
    document.querySelectorAll(".nav a").forEach((a) => { if (a.dataset.rota === rota) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
    dica.hidden = true;
    try {
      if (rota === "arquivo") paginaArquivo();
      else if (rota === "metodologia") paginaMetodologia();
      else if (rota === "acompanhamento") paginaAcompanhamento(partes[1]);
      else await paginaEdicao(partes[0] === "edicao" ? partes[1] : null);
    } catch (e) {
      main.innerHTML = `<div class="pagina"><h1>Não foi possível carregar esta página</h1><p class="intro">${esc(e.message)} Atualize a página para tentar de novo.</p></div>`;
    }
    if (location.hash) main.focus({ preventScroll: true });
    if (!(rota === "acompanhamento" && partes[1])) window.scrollTo(0, 0);
  }

  async function iniciar() {
    try {
      const [config, indice, fontes] = await Promise.all([json("data/config.json"), json("data/edicoes.json"), json("data/fontes.json")]);
      estado.config = config;
      estado.indice = (indice.edicoes || []).slice().sort((a, b) => b.id.localeCompare(a.id));
      estado.fontes = fontes;
      try { estado.hipoteses = (await json("data/hipoteses.json")).hipoteses || []; } catch { estado.hipoteses = []; }
      const links = (config.links || []).map((l) => link(l.url, l.nome)).join(" e ");
      document.getElementById("rodape-autor").innerHTML = `Curadoria de ${esc(config.autor)}${links ? `. Siga no ${links}` : ""}.`;
    } catch (e) {
      main.innerHTML = `<div class="pagina"><h1>Não foi possível carregar o radar</h1><p class="intro">${esc(e.message)}</p></div>`;
      return;
    }
    window.addEventListener("hashchange", rotear);
    rotear();
  }
  iniciar();
})();
