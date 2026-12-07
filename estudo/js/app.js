/* ==========================================================================
   Arquiteto de IA em 14 dias · comportamento da página
   JavaScript puro. Funciona em file:// e em http://localhost.
   Progresso salvo no localStorage do navegador (prefixo "ia14:").
   ========================================================================== */
(function () {
  'use strict';

  var PREFIXO = 'ia14:';

  /* ---------- armazenamento (com reserva em memória se o navegador bloquear) ---------- */
  var store = (function () {
    try {
      var t = '__ia14_teste__';
      window.localStorage.setItem(t, '1');
      window.localStorage.removeItem(t);
      return window.localStorage;
    } catch (e) {
      var mem = {};
      return {
        getItem: function (k) { return Object.prototype.hasOwnProperty.call(mem, k) ? mem[k] : null; },
        setItem: function (k, v) { mem[k] = String(v); },
        removeItem: function (k) { delete mem[k]; },
        key: function (i) { return Object.keys(mem)[i] || null; },
        get length() { return Object.keys(mem).length; }
      };
    }
  })();

  function ler(chave) { return store.getItem(PREFIXO + chave); }
  function gravar(chave, valor) { store.setItem(PREFIXO + chave, valor); }
  function apagar(chave) { store.removeItem(PREFIXO + chave); }

  function $(sel, raiz) { return (raiz || document).querySelector(sel); }
  function $$(sel, raiz) { return Array.prototype.slice.call((raiz || document).querySelectorAll(sel)); }
  function el(tag, attrs, html) {
    var e = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === 'class') e.className = attrs[k]; else e.setAttribute(k, attrs[k]);
    });
    if (html != null) e.innerHTML = html;
    return e;
  }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

  var M = window.MANIFESTO || { dias: [], paginas: {} };
  var pagina = document.body.getAttribute('data-pagina') || '';

  /* ---------- tema ---------- */
  function aplicarTema(t) {
    if (t === 'claro' || t === 'escuro') document.documentElement.setAttribute('data-tema', t);
    else document.documentElement.removeAttribute('data-tema');
  }
  aplicarTema(ler('tema'));
  function alternarTema() {
    var atual = document.documentElement.getAttribute('data-tema');
    var escuroSistema = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    var estaEscuro = atual === 'escuro' || (!atual && escuroSistema);
    var novo = estaEscuro ? 'claro' : 'escuro';
    gravar('tema', novo);
    aplicarTema(novo);
  }

  /* ---------- progresso ---------- */
  function checkMarcado(id) { return ler('chk:' + id) === '1'; }
  function quizEstado(id) {            // devolve {idx, ok} ou null
    var v = ler('quiz:' + id);
    if (!v) return null;
    var p = v.split(':');
    return { idx: parseInt(p[0], 10), ok: p[1] === 'ok' };
  }

  // Resumo de um dia a partir do manifesto (não precisa abrir a página)
  function resumoDia(d) {
    var checks = d.checks || [], quizzes = d.quizzes || [];
    var feitos = checks.filter(checkMarcado).length;
    var respondidos = quizzes.filter(function (q) { return quizEstado(q); }).length;
    var certos = quizzes.filter(function (q) { var s = quizEstado(q); return s && s.ok; }).length;
    var totalItens = checks.length + quizzes.length;
    var feitosItens = feitos + respondidos;
    return {
      feitos: feitos, total: checks.length,
      respondidos: respondidos, certos: certos, quizzes: quizzes.length,
      pct: totalItens ? Math.round(100 * feitosItens / totalItens) : 0
    };
  }

  /* ---------- realce de sintaxe (leve, sem dependências) ---------- */
  var KW = {
    python: 'False None True and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield match case',
    sql: 'select from where group by order having limit offset join left right inner outer full cross on as and or not in is null like between exists case when then else end union all distinct with over partition asc desc insert into update delete create table drop alter values set interval using extract date timestamp current_date current_timestamp true false cast safe_cast struct array unnest qualify window rows range preceding following current row',
    bash: 'if then else elif fi for while do done case esac in function return export set unset local echo cd exit source',
    powershell: 'if else elseif foreach for while function param return switch try catch finally throw begin process end',
    dockerfile: 'FROM RUN CMD COPY ADD ENV WORKDIR EXPOSE ARG ENTRYPOINT USER LABEL VOLUME HEALTHCHECK AS',
    hcl: 'resource variable provider output module data locals terraform for in if true false null',
    yaml: 'true false null yes no on off',
    json: 'true false null',
    toml: 'true false'
  };
  var BUILTIN = {
    python: 'print len range list dict set tuple str int float bool open isinstance super min max sum sorted enumerate zip map filter any all type repr round abs reversed next iter getattr setattr hasattr Exception ValueError TypeError KeyError RuntimeError self cls',
    sql: 'count sum avg min max coalesce ifnull nullif round floor ceil abs date_trunc date_sub date_add date_diff timestamp_diff timestamp_trunc extract format_date parse_date current_date concat lower upper trim substr regexp_contains approx_quantiles percentile_cont row_number rank dense_rank lag lead first_value last_value array_agg string_agg safe_divide if countif any_value',
    bash: 'uv git docker gcloud python pip pytest uvicorn curl terraform npx npm claude cd ls cat mkdir rm cp mv',
    powershell: 'Get-Content Set-Content Write-Host Get-ChildItem New-Item Remove-Item Invoke-WebRequest'
  };

  function listaParaRegex(txt, flagCI) {
    return txt.split(/\s+/).filter(Boolean).map(function (w) { return w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|');
  }

  function montarRealce(lang) {
    var partes = [];     // [classe, fonteRegex]
    var ci = false;
    var comentario = null;
    switch (lang) {
      case 'python':
        partes.push(['t-c', '#[^\\n]*']);
        partes.push(['t-s', '[rRbBfFuU]{0,2}"""[\\s\\S]*?"""']);
        partes.push(['t-s', "[rRbBfFuU]{0,2}'''[\\s\\S]*?'''"]);
        partes.push(['t-s', '[rRbBfFuU]{0,2}"(?:\\\\.|[^"\\\\\\n])*"']);
        partes.push(['t-s', "[rRbBfFuU]{0,2}'(?:\\\\.|[^'\\\\\\n])*'"]);
        partes.push(['t-d', '@[A-Za-z_][\\w.]*']);
        break;
      case 'sql':
        ci = true;
        partes.push(['t-c', '--[^\\n]*']);
        partes.push(['t-c', '/\\*[\\s\\S]*?\\*/']);
        partes.push(['t-s', "'(?:''|[^'])*'"]);
        partes.push(['t-v', '`[^`\\n]*`']);
        partes.push(['t-v', '@[A-Za-z_]\\w*']);
        break;
      case 'bash':
      case 'powershell':
        partes.push(['t-c', '#[^\\n]*']);
        partes.push(['t-s', '"(?:\\\\.|[^"\\\\])*"']);
        partes.push(['t-s', "'[^']*'"]);
        partes.push(['t-v', '\\$\\{[^}\\n]*\\}|\\$[A-Za-z_][\\w:]*|\\$env:\\w+']);
        partes.push(['t-d', '(?<=\\s)--?[A-Za-z][\\w-]*']);
        if (lang === 'powershell') ci = true;
        break;
      case 'dockerfile':
        ci = true;
        partes.push(['t-c', '#[^\\n]*']);
        partes.push(['t-s', '"(?:\\\\.|[^"\\\\])*"']);
        partes.push(['t-v', '\\$\\{[^}\\n]*\\}|\\$[A-Za-z_]\\w*']);
        break;
      case 'yaml':
        partes.push(['t-c', '#[^\\n]*']);
        partes.push(['t-s', '"(?:\\\\.|[^"\\\\\\n])*"']);
        partes.push(['t-s', "'[^'\\n]*'"]);
        partes.push(['t-h', '^[ \\t]*-?[ \\t]*[\\w.\\-/${}]+(?=:)']);
        partes.push(['t-v', '\\$\\{\\{[^}]*\\}\\}']);
        break;
      case 'toml':
        partes.push(['t-c', '#[^\\n]*']);
        partes.push(['t-s', '"(?:\\\\.|[^"\\\\\\n])*"']);
        partes.push(['t-s', "'[^'\\n]*'"]);
        partes.push(['t-h', '^\\[[^\\]\\n]+\\]']);
        partes.push(['t-h', '^[\\w.\\-]+(?=[ \\t]*=)']);
        break;
      case 'hcl':
        partes.push(['t-c', '(?:#|//)[^\\n]*']);
        partes.push(['t-c', '/\\*[\\s\\S]*?\\*/']);
        partes.push(['t-s', '"(?:\\\\.|[^"\\\\\\n])*"']);
        break;
      case 'json':
        partes.push(['t-h', '"(?:\\\\.|[^"\\\\\\n])*"(?=\\s*:)']);
        partes.push(['t-s', '"(?:\\\\.|[^"\\\\\\n])*"']);
        break;
      case 'markdown':
        partes.push(['t-h', '^#{1,6}[ \\t].*$']);
        partes.push(['t-s', '`[^`\\n]+`']);
        partes.push(['t-d', '^[ \\t]*(?:[-*]|\\d+\\.)[ \\t]']);
        break;
      default:
        return null;
    }
    if (lang !== 'markdown' && lang !== 'json') partes.push(['t-n', '\\b\\d+(?:\\.\\d+)?(?:[eE][+-]?\\d+)?\\b']);
    if (lang === 'json') partes.push(['t-n', '-?\\b\\d+(?:\\.\\d+)?(?:[eE][+-]?\\d+)?\\b']);
    if (KW[lang]) partes.push(['t-k', '\\b(?:' + listaParaRegex(KW[lang]) + ')\\b']);
    if (BUILTIN[lang]) partes.push(['t-b', '\\b(?:' + listaParaRegex(BUILTIN[lang]) + ')\\b']);
    if (lang === 'python' || lang === 'sql' || lang === 'powershell') partes.push(['t-f', '\\b[A-Za-z_][\\w]*(?=\\()']);
    var fonte = partes.map(function (p) { return '(' + p[1] + ')'; }).join('|');
    try {
      return { re: new RegExp(fonte, 'gm' + (ci ? 'i' : '')), classes: partes.map(function (p) { return p[0]; }) };
    } catch (e) { return null; }
  }

  var cacheRealce = {};
  function realcar(texto, lang) {
    if (!(lang in cacheRealce)) cacheRealce[lang] = montarRealce(lang);
    var cfg = cacheRealce[lang];
    if (!cfg) return esc(texto);
    var saida = '', ultimo = 0, m;
    cfg.re.lastIndex = 0;
    while ((m = cfg.re.exec(texto)) !== null) {
      if (m[0] === '') { cfg.re.lastIndex++; continue; }
      var idx = -1;
      for (var i = 1; i < m.length; i++) { if (m[i] !== undefined) { idx = i - 1; break; } }
      if (idx < 0) continue;
      saida += esc(texto.slice(ultimo, m.index)) + '<span class="' + cfg.classes[idx] + '">' + esc(m[0]) + '</span>';
      ultimo = m.index + m[0].length;
    }
    return saida + esc(texto.slice(ultimo));
  }

  function prepararCodigo() {
    $$('figure.codigo').forEach(function (fig) {
      var code = $('code', fig);
      if (!code || fig.getAttribute('data-pronto')) return;
      fig.setAttribute('data-pronto', '1');
      var lang = ((code.className.match(/language-(\w+)/) || [])[1] || 'text').toLowerCase();
      if (lang === 'ps1') lang = 'powershell';
      if (lang === 'sh' || lang === 'shell') lang = 'bash';
      if (lang === 'yml') lang = 'yaml';
      if (lang === 'docker') lang = 'dockerfile';
      if (lang === 'tf') lang = 'hcl';
      if (lang === 'md') lang = 'markdown';
      var bruto = code.textContent.replace(/\n$/, '');
      code.innerHTML = realcar(bruto, lang);
      var arquivo = fig.getAttribute('data-arquivo');
      var topo = el('div', { 'class': 'cod-topo' },
        '<span class="cod-nome"><span class="cod-lang">' + esc(lang) + '</span>' + (arquivo ? esc(arquivo) : '') + '</span>');
      var btn = el('button', { 'class': 'cod-copiar', type: 'button', 'aria-label': 'Copiar código' }, 'Copiar');
      btn.addEventListener('click', function () {
        copiar(bruto).then(function () {
          btn.textContent = 'Copiado ✓'; btn.classList.add('ok');
          setTimeout(function () { btn.textContent = 'Copiar'; btn.classList.remove('ok'); }, 1600);
        });
      });
      topo.appendChild(btn);
      fig.insertBefore(topo, fig.firstChild);
    });
  }

  function copiar(texto) {
    if (navigator.clipboard && window.isSecureContext !== false) {
      return navigator.clipboard.writeText(texto).catch(function () { return copiarReserva(texto); });
    }
    return copiarReserva(texto);
  }
  function copiarReserva(texto) {
    return new Promise(function (resolve) {
      var ta = el('textarea');
      ta.value = texto; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); } catch (e) { /* sem clipboard */ }
      document.body.removeChild(ta); resolve();
    });
  }

  /* ---------- checkboxes de progresso ---------- */
  function prepararChecks() {
    $$('input[type=checkbox][data-progress]').forEach(function (cb) {
      if (!cb.id) return;
      cb.checked = checkMarcado(cb.id);
      cb.addEventListener('change', function () {
        if (cb.checked) gravar('chk:' + cb.id, '1'); else apagar('chk:' + cb.id);
        atualizarProgressoPagina();
        atualizarMenuProgresso();
      });
    });
  }

  /* ---------- quiz ---------- */
  function prepararQuiz() {
    $$('.quiz').forEach(function (q) {
      var opcoes = $$('.opcao', q);
      var refazer = el('button', { 'class': 'refazer', type: 'button' }, 'Tentar de novo');
      q.appendChild(refazer);

      function marcar(idxEscolhida, salvar) {
        q.classList.add('respondido');
        opcoes.forEach(function (o, i) {
          o.disabled = true;
          if (o.hasAttribute('data-correta')) o.classList.add('certa');
          else if (i === idxEscolhida) o.classList.add('errada');
        });
        if (salvar) {
          var ok = opcoes[idxEscolhida] && opcoes[idxEscolhida].hasAttribute('data-correta');
          gravar('quiz:' + q.id, idxEscolhida + ':' + (ok ? 'ok' : 'erro'));
          atualizarProgressoPagina(); atualizarMenuProgresso();
        }
      }
      opcoes.forEach(function (o, i) {
        o.addEventListener('click', function () { if (!q.classList.contains('respondido')) marcar(i, true); });
      });
      refazer.addEventListener('click', function () {
        q.classList.remove('respondido');
        opcoes.forEach(function (o) { o.disabled = false; o.classList.remove('certa', 'errada'); });
        apagar('quiz:' + q.id);
        atualizarProgressoPagina(); atualizarMenuProgresso();
      });
      var s = quizEstado(q.id);
      if (s && !isNaN(s.idx)) marcar(s.idx, false);
    });
  }

  /* ---------- diário ---------- */
  function prepararDiario() {
    $$('textarea.diario').forEach(function (ta) {
      if (!ta.id) return;
      var v = ler('diario:' + ta.id);
      if (v) ta.value = v;
      var t;
      ta.addEventListener('input', function () {
        clearTimeout(t);
        t = setTimeout(function () { gravar('diario:' + ta.id, ta.value); }, 300);
      });
    });
  }

  /* ---------- barra de progresso da página ---------- */
  function atualizarProgressoPagina() {
    var box = $('.progresso-dia');
    if (!box) return;
    var checks = $$('input[type=checkbox][data-progress]');
    var feitos = checks.filter(function (c) { return c.checked; }).length;
    var quizzes = $$('.quiz');
    var respondidos = quizzes.filter(function (q) { return q.classList.contains('respondido'); }).length;
    var certos = $$('.quiz .opcao.certa').filter(function (o) { return o.parentNode.querySelector('.opcao.errada') === null; }).length;
    var total = checks.length + quizzes.length;
    var pct = total ? Math.round(100 * (feitos + respondidos) / total) : 0;
    $('.barra > span', box).style.width = pct + '%';
    $('small', box).textContent = pct + '% · tarefas ' + feitos + '/' + checks.length +
      (quizzes.length ? ' · quiz ' + respondidos + '/' + quizzes.length + ' respondidas, ' + certos + ' certas' : '');
    var placar = $('.quiz-placar');
    if (placar) placar.textContent = 'Quiz: ' + respondidos + ' de ' + quizzes.length + ' respondidas · ' + certos + ' acertos de primeira tentativa';
  }

  function criarBarraPagina() {
    var cab = $('.dia-cabecalho');
    if (!cab || $('.progresso-dia', cab)) return;
    cab.appendChild(el('div', { 'class': 'progresso-dia' }, '<div class="barra"><span></span></div><small></small>'));
    var primeiroQuiz = $('.quiz');
    if (primeiroQuiz && !$('.quiz-placar')) {
      var ultimo = $$('.quiz').pop();
      ultimo.parentNode.insertBefore(el('div', { 'class': 'quiz-placar' }, ''), ultimo.nextSibling);
    }
  }

  /* ---------- menu lateral ---------- */
  function montarMenu() {
    var menu = $('#menu');
    if (!menu) return;
    var h = '<a class="menu-marca" href="index.html">Arquiteto de IA em 14 dias</a>' +
            '<div class="menu-sub">Plano intensivo · 07/12 a 20/12</div>';
    function item(href, num, tit, id, extra) {
      var atual = (pagina === id) ? ' atual' : '';
      return '<li><a class="item' + atual + '" href="' + href + '" data-id="' + id + '">' +
        '<span class="num">' + num + '</span><span class="tit">' + esc(tit) + '</span>' +
        '<span class="prog" data-prog="' + id + '"></span></a>' + (extra || '') + '</li>';
    }
    h += '<h4>Comece aqui</h4><ul>' +
      item('index.html', '⌂', 'Visão geral', 'index') +
      item('setup.html', '0', 'Antes de começar', 'setup') +
      item('projeto.html', '◇', 'O projeto', 'projeto') + '</ul>';
    var semanas = [
      { rot: 'Semana 1 · Fundamentos e construção', de: 1, ate: 7 },
      { rot: 'Semana 2 · Agentes, produção e arquitetura', de: 8, ate: 14 }
    ];
    semanas.forEach(function (s) {
      h += '<h4>' + s.rot + '</h4><ul>';
      M.dias.filter(function (d) { return d.n >= s.de && d.n <= s.ate; }).forEach(function (d) {
        var extra = '';
        if (pagina === d.id) extra = '<ul class="toc" id="toc-atual"></ul>';
        h += item(d.id + '.html', (d.n < 10 ? '0' : '') + d.n, d.titulo, d.id, extra);
      });
      h += '</ul>';
    });
    h += '<h4>Consulta</h4><ul>' +
      item('glossario.html', 'Aa', 'Glossário', 'glossario') +
      item('recursos.html', '↗', 'Recursos', 'recursos') + '</ul>';
    h += '<div class="menu-rodape"><button class="btn-menu" type="button" id="btn-tema">Tema claro/escuro</button></div>';
    menu.innerHTML = h;
    $('#btn-tema').addEventListener('click', alternarTema);

    // Sumário da página atual
    var toc = $('#toc-atual');
    if (toc) {
      $$('main h2[id], .conteudo h2[id]').forEach(function (h2) {
        toc.appendChild(el('li', null, '<a href="#' + h2.id + '">' + esc(h2.textContent) + '</a>'));
      });
      observarSecoes();
    }
    // Menu móvel
    var toggle = el('button', { 'class': 'menu-toggle', type: 'button', 'aria-label': 'Abrir menu' }, '☰');
    toggle.addEventListener('click', function () { document.body.classList.toggle('menu-aberto'); });
    document.body.appendChild(toggle);
    $$('#menu a').forEach(function (a) { a.addEventListener('click', function () { document.body.classList.remove('menu-aberto'); }); });
    atualizarMenuProgresso();
  }

  function atualizarMenuProgresso() {
    M.dias.forEach(function (d) {
      var alvo = $('.prog[data-prog="' + d.id + '"]');
      if (!alvo) return;
      var r = resumoDia(d);
      alvo.textContent = r.pct >= 100 ? '✓' : (r.pct > 0 ? r.pct + '%' : '');
      alvo.classList.toggle('completo', r.pct >= 100);
    });
  }

  function observarSecoes() {
    if (!('IntersectionObserver' in window)) return;
    var links = {};
    $$('#toc-atual a').forEach(function (a) { links[a.getAttribute('href').slice(1)] = a; });
    var obs = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (e) {
        if (e.isIntersecting) {
          Object.keys(links).forEach(function (k) { links[k].classList.remove('ativo'); });
          if (links[e.target.id]) links[e.target.id].classList.add('ativo');
        }
      });
    }, { rootMargin: '-10% 0px -75% 0px' });
    $$('.conteudo .secao[id]').forEach(function (s) { obs.observe(s); });
  }

  /* ---------- anterior / próximo ---------- */
  function montarNavegacao() {
    var nav = $('#nav-dia');
    if (!nav) return;
    var seq = [{ id: 'setup', href: 'setup.html', tit: 'Antes de começar' }]
      .concat(M.dias.map(function (d) { return { id: d.id, href: d.id + '.html', tit: 'Dia ' + d.n + ' · ' + d.titulo }; }))
      .concat([{ id: 'recursos', href: 'recursos.html', tit: 'Recursos' }]);
    var i = -1;
    seq.forEach(function (s, k) { if (s.id === pagina) i = k; });
    if (i < 0) return;
    var h = '';
    h += i > 0 ? '<a class="ant" href="' + seq[i - 1].href + '"><small>← Anterior</small>' + esc(seq[i - 1].tit) + '</a>' : '<span class="vazio"></span>';
    h += i < seq.length - 1 ? '<a class="prox" href="' + seq[i + 1].href + '"><small>Próximo →</small>' + esc(seq[i + 1].tit) + '</a>' : '<span class="vazio"></span>';
    nav.innerHTML = h;
  }

  /* ---------- glossário ---------- */
  function prepararGlossario() {
    var campo = $('#filtro-glossario');
    if (!campo) return;
    var verbetes = $$('.verbete');
    var contagem = el('div', { 'class': 'glossario-contagem' }, '');
    campo.parentNode.insertBefore(contagem, campo.nextSibling);
    function filtrar() {
      var q = campo.value.trim().toLowerCase(), n = 0;
      verbetes.forEach(function (v) {
        var ok = !q || (v.getAttribute('data-termo') || '').toLowerCase().indexOf(q) >= 0 || v.textContent.toLowerCase().indexOf(q) >= 0;
        v.classList.toggle('oculto', !ok);
        if (ok) n++;
      });
      contagem.textContent = n + ' de ' + verbetes.length + ' termos';
    }
    campo.addEventListener('input', filtrar);
    filtrar();
  }

  /* ---------- página inicial ---------- */
  function prepararIndex() {
    if (pagina !== 'index') return;
    var grade1 = $('#grade-semana-1'), grade2 = $('#grade-semana-2');
    var totalChecks = 0, feitosChecks = 0, totalQuiz = 0, respQuiz = 0, diasCompletos = 0;
    M.dias.forEach(function (d) {
      var r = resumoDia(d);
      totalChecks += r.total; feitosChecks += r.feitos; totalQuiz += r.quizzes; respQuiz += r.respondidos;
      if (r.pct >= 100) diasCompletos++;
      var cartao = el('a', { 'class': 'cartao-dia' + (r.pct >= 100 ? ' completo' : ''), href: d.id + '.html' },
        '<div class="topo"><span>Dia ' + d.n + '</span><span>' + esc(d.data || '') + ' · ' + esc(d.horas || '') + '</span></div>' +
        '<h3>' + esc(d.titulo) + '</h3><p>' + esc(d.tema || '') + '</p>' +
        '<div class="barra"><span style="width:' + r.pct + '%"></span></div>' +
        '<div class="meta"><span>' + r.feitos + '/' + r.total + ' tarefas · ' + r.respondidos + '/' + r.quizzes + ' quiz</span><span>' + (r.pct >= 100 ? 'completo ✓' : r.pct + '%') + '</span></div>');
      (d.n <= 7 ? grade1 : grade2).appendChild(cartao);
    });
    var totalItens = totalChecks + totalQuiz, feitosItens = feitosChecks + respQuiz;
    var pct = totalItens ? Math.round(100 * feitosItens / totalItens) : 0;
    var set = function (id, v) { var e = $(id); if (e) e.textContent = v; };
    set('#kpi-pct', pct + '%');
    set('#kpi-dias', diasCompletos + ' / ' + M.dias.length);
    set('#kpi-tarefas', feitosChecks + ' / ' + totalChecks);
    set('#kpi-quiz', respQuiz + ' / ' + totalQuiz);

    // continuar de onde parou
    var ultimo = ler('ultimo');
    var cont = $('#continuar');
    if (cont) {
      var alvo = M.dias.filter(function (d) { return d.id === ultimo; })[0];
      if (!alvo) alvo = M.dias.filter(function (d) { return resumoDia(d).pct < 100; })[0] || M.dias[0];
      if (alvo) { cont.href = alvo.id + '.html'; cont.textContent = (ultimo ? 'Continuar: ' : 'Começar: ') + 'Dia ' + alvo.n + ' · ' + alvo.titulo; }
    }

    // exportar / importar / zerar
    var bExp = $('#btn-exportar'), bImp = $('#btn-importar'), arq = $('#arquivo-importar'), bZer = $('#btn-zerar');
    if (bExp) bExp.addEventListener('click', function () {
      var dados = {};
      for (var i = 0; i < store.length; i++) {
        var k = store.key(i);
        if (k && k.indexOf(PREFIXO) === 0) dados[k] = store.getItem(k);
      }
      var blob = new Blob([JSON.stringify(dados, null, 2)], { type: 'application/json' });
      var a = el('a', { href: URL.createObjectURL(blob), download: 'progresso-arquiteto-ia.json' });
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
    });
    if (bImp && arq) {
      bImp.addEventListener('click', function () { arq.click(); });
      arq.addEventListener('change', function () {
        var f = arq.files && arq.files[0];
        if (!f) return;
        var leitor = new FileReader();
        leitor.onload = function () {
          try {
            var dados = JSON.parse(leitor.result);
            Object.keys(dados).forEach(function (k) { if (k.indexOf(PREFIXO) === 0) store.setItem(k, dados[k]); });
            location.reload();
          } catch (e) { alert('Arquivo inválido.'); }
        };
        leitor.readAsText(f);
      });
    }
    if (bZer) bZer.addEventListener('click', function () {
      if (!confirm('Apagar todo o progresso, respostas de quiz e diários deste navegador?')) return;
      var apagar_ = [];
      for (var i = 0; i < store.length; i++) { var k = store.key(i); if (k && k.indexOf(PREFIXO) === 0 && k !== PREFIXO + 'tema') apagar_.push(k); }
      apagar_.forEach(function (k) { store.removeItem(k); });
      location.reload();
    });
  }

  /* ---------- ícone da aba (evita o 404 de favicon.ico) ---------- */
  function definirIcone() {
    if ($('link[rel~="icon"]')) return;
    var svg = "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><rect width='64' height='64' rx='14' fill='%234f46e5'/>" +
      "<text x='32' y='44' font-family='Segoe UI,Arial' font-size='34' font-weight='700' text-anchor='middle' fill='white'>IA</text></svg>";
    document.head.appendChild(el('link', { rel: 'icon', href: 'data:image/svg+xml,' + svg.replace(/</g, '%3C').replace(/>/g, '%3E').replace(/#/g, '%23') }));
  }

  /* ---------- inicialização ---------- */
  function iniciar() {
    definirIcone();
    if (pagina && pagina.indexOf('dia-') === 0) gravar('ultimo', pagina);
    montarMenu();
    criarBarraPagina();
    prepararCodigo();
    prepararChecks();
    prepararQuiz();
    prepararDiario();
    atualizarProgressoPagina();
    montarNavegacao();
    prepararGlossario();
    prepararIndex();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
