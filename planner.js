/* Mon Quotidien — planner: planos e anotações do casal + área individual (dias, ano, metas e pastas).
   Cada informação é um "documento" { s: de quem é ('c' casal, '0' Alberto, '1' Marjory), id, d: dados }.
   Tudo é salvo na hora no aparelho (IndexedDB) e enviado à planilha quando há conexão. */
(function () {
'use strict';
var C = Ciclo, M = window.MQ, el = M.el, store = M.store;
var $ = function (id) { return document.getElementById(id); };

/* ---------- textos ---------- */
var MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
var INICIAIS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
var CORES = ['#e9c9c4', '#efd3b9', '#efe2b4', '#d5e2bd', '#bfdfcb', '#bfdfdd', '#c0d8e8', '#c5cce9', '#d5c8e8', '#e4c6df', '#ecc6d1', '#dccfc2'];
var HUMORES = [
  { k: 'alegria', e: '😊', n: 'Alegria', c: '#f2cf6b' }, { k: 'calma', e: '😌', n: 'Calma', c: '#a9cfa4' },
  { k: 'amor', e: '🥰', n: 'Amor', c: '#eba3b1' }, { k: 'cansaco', e: '😴', n: 'Cansaço', c: '#b9b3d9' },
  { k: 'ansiedade', e: '😰', n: 'Ansiedade', c: '#f0b183' }, { k: 'tristeza', e: '😢', n: 'Tristeza', c: '#93b7d8' },
  { k: 'irritacao', e: '😤', n: 'Irritação', c: '#d98880' }
];
var METAS = [['🏃', 'Atividade física'], ['💧', 'Água e saúde'], ['💞', 'Tempo de qualidade'], ['📱', 'Redes sociais'], ['💼', 'Trabalho e negócios'], ['✈️', 'Sonhos e viagens']];
var TIPOS = [['cinema', '🎬', 'Cinema'], ['encontro', '🌹', 'Encontro'], ['viagem', '✈️', 'Viagem'], ['comer', '🍽️', 'Restaurante'], ['casa', '🏡', 'Em casa'], ['outro', '✨', 'Outro']];
var ABAS = [
  ['nos', 'Nós', '<path d="M12 20s-7.5-4.6-9.2-9A5.2 5.2 0 0 1 12 6.6 5.2 5.2 0 0 1 21.200 11C19.500 15.400 12 20 12 20z"/>'],
  ['dias', 'Dias', '<rect x="3.500" y="5" width="17" height="15.500" rx="3"/><path d="M3.500 10h17M8 3v4M16 3v4"/>'],
  ['ano', 'Ano', '<circle cx="12" cy="12" r="4"/><path d="M12 2.500v2.500M12 19v2.500M2.500 12H5M19 12h2.500M5.300 5.300 7 7M17 17l1.700 1.700M5.300 18.700 7 17M17 7l1.700-1.700"/>'],
  ['metas', 'Metas', '<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="4.500"/><circle cx="12" cy="12" r=".8"/>'],
  ['pastas', 'Pastas', '<path d="M3.500 7.500a2 2 0 0 1 2-2H10l2 2.500h6.500a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/>']
];
var TEMA = { nos: '#e5c9be', p0: '#6E859C', p1: '#9C6E85' };

/* ---------- cores e texturas ----------
   Cada pessoa escolhe a paleta da própria área (e, se quiser, da aba Nós) e a textura de cada pasta.
   Fica guardado neste aparelho: { 0: {...}, 1: {...} } em pc_visual. */
var VINHO = ['#dc8f9d', '#e7b0ba', '#cf7486', '#f0c9cf', '#d68aa5', '#e9a9a3', '#c96f80', '#ebbcc8', '#d97f8f', '#e3a3b8', '#c7798f', '#efc0c4'];
var PALETAS = {
  vinho: { n: 'Vinho', v: { c: '#9b2f4a', cd: '#6d1830', cs: '#f6e1e5', cp: '#fdf7f8', cl: '#ebc7cf', fundo: '#f7ecee', ch: '#8e2a44', cht: '#fff4f1', chs: '#f2c6cf' },
    cores: VINHO, aba: '#d9cdea', textura: true,
    tons: [['Framboesa', '#b5485f', '#6a1229', '#f2d3bd'], ['Vinho', '#7f2038', '#4a0b1c', '#ecc3aa'], ['Rosa antigo', '#c97d8b', '#8e3448', '#f8e1d2'], ['Amora', '#8c3a5e', '#55173a', '#f1cdd9']] },
  rosa: { n: 'Rosa', v: { c: '#9e675e', cd: '#7c4b43', cs: '#f6ece7', cp: '#fdf9f7', cl: '#e6d3cb', fundo: '#f3e8e2', ch: '#e5c9be', cht: '#5e3f39', chs: '#8a645b' },
    cores: CORES, aba: '#efdcd3',
    tons: [['Rosê', '#d9a99c', '#9e675e', '#fbefe9'], ['Terracota', '#b87566', '#7c4b43', '#f6e3da'], ['Nude', '#e5c9be', '#b48a7f', '#fffaf6']] },
  malva: { n: 'Malva', v: { c: '#9C6E85', cd: '#774F64', cs: '#f0e3ea', cp: '#fcf8fa', cl: '#e0ccd6', fundo: '#f6eef2', ch: '#e3cdd9', cht: '#5c3a4d', chs: '#86607a' },
    cores: CORES, aba: '#e6d9ef',
    tons: [['Malva', '#a87a91', '#6e4459', '#f6e8ef'], ['Ameixa', '#7d4f66', '#4d2a3d', '#efd9e4'], ['Lilás', '#c3a6c9', '#7f5c86', '#fbf3fc']] },
  azul: { n: 'Azul', v: { c: '#6E859C', cd: '#4A6178', cs: '#e2e9f0', cp: '#f8fafc', cl: '#cbd6e1', fundo: '#eef2f6', ch: '#cdd9e5', cht: '#33475b', chs: '#5a7189' },
    cores: CORES, aba: '#dde6ef',
    tons: [['Azul', '#7d93a9', '#4a6178', '#eef3f8'], ['Marinho', '#4a6178', '#2a3b4d', '#dfe8f1'], ['Céu', '#a9c0d6', '#5d7690', '#f7fbff']] }
};
var TEXTURAS = [['liso', 'Liso'], ['listra', 'Listras'], ['bolinha', 'Bolinhas'], ['xadrez', 'Xadrez']];
function visual(p) {
  var v = ((store.get('visual', {}) || {})[p]) || {};
  return { pal: PALETAS[v.pal] ? v.pal : (+p === 1 ? 'vinho' : 'azul'), nos: v.nos == null ? +p === 1 : !!v.nos, pastas: v.pastas || {} };
}
function mudarVisual(p, fn) { var t = clone(store.get('visual', {})) || {}, v = visual(p); fn(v); t[p] = v; store.set('visual', t); }
function paletaDe(p) { return PALETAS[visual(p).pal]; }
function cor(i) { var me = M.me(); return (me == null ? CORES : paletaDe(me).cores)[i % 12]; }
// Tema da tela atual: a paleta da pessoa (na aba Nós só se ela quiser), ou o rosa original do casal.
function aplicarTema() {
  var me = M.me(), b = document.body, pal = null;
  if (me != null && (rota.tab !== 'nos' || visual(me).nos)) pal = visual(me).pal;
  b.dataset.tema = pal || 'nos';
  ['c', 'cd', 'cs', 'cp', 'cl', 'fundo', 'ch', 'cht', 'chs'].forEach(function (k) { if (pal) b.style.setProperty('--' + k, PALETAS[pal].v[k]); else b.style.removeProperty('--' + k); });
  document.querySelector('meta[name=theme-color]').content = pal ? PALETAS[pal].v[rota.tab === 'nos' ? 'ch' : 'c'] : TEMA.nos;
}
// Pinta uma pasta (mês i) com a cor e a textura escolhidas.
function estiloPasta(b, i, p) {
  var v = visual(p), P = PALETAS[v.pal], c = v.pastas[i] || {};
  var tx = c.tx || (P.textura ? ['listra', 'bolinha', 'xadrez'][i % 3] : 'liso');
  var tom = c.tom != null ? c.tom : (P.textura ? i % P.tons.length : -1);
  var t = P.tons[tom], forte = tx !== 'liso' || !!t;
  b.classList.add('tx-' + tx); b.classList.toggle('forte', forte);
  b.style.setProperty('--pb', t ? t[1] : P.cores[i]);
  b.style.setProperty('--pe', t ? t[2] : 'color-mix(in srgb,' + P.cores[i] + ' 55%,#3a2430)');
  b.style.setProperty('--pl', t ? t[3] : 'rgba(255,255,255,.8)');
  b.style.setProperty('--pt', forte ? P.aba : P.cores[i]);
}

/* ---------- utilidades ---------- */
function novoId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
function clone(o) { return o == null ? o : JSON.parse(JSON.stringify(o)); }
function p2(n) { return String(n).padStart(2, '0'); }
function chave(y, m, d) { return y + '-' + p2(m + 1) + '-' + p2(d); }
function dataDe(k) { var p = k.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
function maiuscula(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
function dataCurta(k) { return dataDe(k).toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric', month: 'short' }).replace(/\./g, ''); }
function botao(cls, txt, fn, rotulo) { var b = el('button', cls, txt); b.type = 'button'; b.onclick = fn; if (rotulo) b.setAttribute('aria-label', rotulo); return b; }
function campo(tag, valor, dica, max, fn) {
  var i = el(tag); if (tag === 'input') i.type = 'text';
  i.value = valor || ''; i.placeholder = dica || ''; if (max) i.maxLength = max;
  i.setAttribute('aria-label', dica || 'Texto');
  if (fn) i.oninput = function () { fn(i.value); };
  return i;
}
function sha(s) {
  return crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)).then(function (b) {
    return Array.prototype.map.call(new Uint8Array(b), function (x) { return p2(x.toString(16)); }).join('');
  });
}
function tamanho(n) { return n > 1048576 ? (n / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB'; }

/* ---------- banco local ---------- */
var docs = {}, blobsMem = {}, db = null;
function abrirDb() {
  return new Promise(function (ok) {
    try {
      var r = indexedDB.open('monquotidien', 1);
      r.onupgradeneeded = function () { r.result.createObjectStore('docs', { keyPath: 'k' }); r.result.createObjectStore('blobs'); };
      r.onsuccess = function () { db = r.result; ok(); };
      r.onerror = r.onblocked = function () { ok(); };
    } catch (e) { ok(); }
  });
}
function tx(loja, modo, fn) {
  return new Promise(function (ok) {
    if (!db) return ok(null);
    try {
      var t = db.transaction(loja, modo), r = fn(t.objectStore(loja));
      t.oncomplete = function () { ok(r ? r.result : null); };
      t.onerror = t.onabort = function () { M.toast('Sem espaço para salvar neste aparelho'); ok(null); };
    } catch (e) { ok(null); }
  });
}
function gravar(rec) { return tx('docs', 'readwrite', function (o) { return rec.d == null && !rec.sujo ? o.delete(rec.k) : o.put(rec); }); }
function guardarBlob(id, b) { blobsMem[id] = b; return tx('blobs', 'readwrite', function (o) { return o.put(b, id); }); }
function lerBlob(id) { return blobsMem[id] ? Promise.resolve(blobsMem[id]) : tx('blobs', 'readonly', function (o) { return o.get(id); }); }
function apagarBlob(id) { delete blobsMem[id]; return tx('blobs', 'readwrite', function (o) { return o.delete(id); }); }

function get(s, id) { var r = docs[s + '|' + id]; return r ? r.d : null; }
function put(s, id, d) {
  var k = s + '|' + id, r = docs[k] = docs[k] || { k: k, s: s, id: id, v: 0 };
  r.d = d; r.sujo = 1; r.v++;
  gravar(r); agendar();
}
// Altera sempre a versão mais recente, para não desfazer o que chegou do outro aparelho.
function mudar(s, id, fn) { var d = clone(get(s, id)) || {}; fn(d); put(s, id, d); }
/* Junta duas edições feitas ao mesmo tempo, partindo da versão que ambas tinham (base).
   Campos e itens diferentes convivem; se os dois mexeram no mesmo campo, vale o deste aparelho. */
function unir(base, meu, dele) {
  var jb = JSON.stringify(base), jm = JSON.stringify(meu);
  if (jm === jb) return dele;
  if (JSON.stringify(dele) === jb || meu == null || dele == null) return meu;
  if (Array.isArray(meu) && Array.isArray(dele)) {
    if (!meu.concat(dele).every(function (x) { return x && x.i; })) return meu;
    var idx = function (l) { var o = {}; (l || []).forEach(function (x) { o[x.i] = x; }); return o; }, B = idx(base), D = idx(dele), Me = idx(meu);
    return meu.filter(function (x) { return !B[x.i] || D[x.i] || JSON.stringify(B[x.i]) !== JSON.stringify(x); })
      .map(function (x) { return D[x.i] ? unir(B[x.i], x, D[x.i]) : x; })
      .concat(dele.filter(function (x) { return !Me[x.i] && !B[x.i]; }));
  }
  if (typeof meu !== 'object' || typeof dele !== 'object' || Array.isArray(meu) || Array.isArray(dele)) return meu;
  var r = {}; base = base || {};
  Object.keys(Object.assign({}, dele, meu)).forEach(function (k) { var v = unir(base[k], meu[k], dele[k]); if (v !== undefined) r[k] = v; });
  return r;
}
function listar(s, prefixo) {
  return Object.keys(docs).filter(function (k) { return k.indexOf(s + '|' + prefixo) === 0 && docs[k].d; })
    .map(function (k) { return { id: docs[k].id, d: docs[k].d }; });
}

/* ---------- acesso individual ---------- */
var acesso = store.get('pl_acesso', null);          // { p, h }: quem está com a área aberta neste aparelho
var conhecidas = store.get('pl_senhas', {});        // permite abrir sem internet
function dono() { return acesso && acesso.p === M.me() ? String(acesso.p) : null; }
function entrar(p, h) {
  acesso = { p: p, h: h }; conhecidas[p] = h;
  store.set('pl_acesso', acesso); store.set('pl_senhas', conhecidas);
}
function sair() { acesso = null; store.set('pl_acesso', null); mostrar(); }
function senhaHash(p, pin) { return sha('monquotidien|' + p + '|' + pin); }

/* ---------- sincronização ---------- */
var estado = 'local', sincronizando = false, denovo = false, timer, desde = store.get('pl_desde', { url: null });
function agendar() { clearTimeout(timer); timer = setTimeout(sync, 1500); }
function sync() {
  var cfg = M.cfg();
  if (!cfg) { estado = 'local'; return Promise.resolve(); }
  if (sincronizando) { denovo = true; return Promise.resolve(); }
  if (desde.url !== cfg.url) desde = { url: cfg.url };
  sincronizando = true;
  var quem = acesso, escopos = quem ? ['c', String(quem.p)] : ['c'], peso = 0, sobrou = false;
  var lote = Object.keys(docs).map(function (k) { return docs[k]; }).filter(function (r) {
    if (!r.sujo || escopos.indexOf(r.s) < 0) return false;
    if (peso > 1500000) { sobrou = true; return false; }
    peso += JSON.stringify(r.d || '').length; return true;
  }).map(function (r) { return { r: r, v: r.v, doc: { s: r.s, id: r.id, d: r.d, b: r.ts || 0 }, d: clone(r.d) }; });
  return M.apiPost({ a: 'pl', p: quem ? quem.p : null, pin: quem ? quem.h : null, since: desde, docs: lote.map(function (x) { return x.doc; }) }).then(function (r) {
    if (!r || r.pl !== 1) { estado = 'antigo'; return; }              // servidor ainda sem o Planner.gs
    if (!r.ok) {
      if (r.error === 'pin' && quem) {                                 // senha trocada em outro aparelho
        delete conhecidas[quem.p]; store.set('pl_senhas', conhecidas);
        if (acesso === quem) sair();
        M.toast('Sua senha mudou. Entre de novo na sua área.'); estado = 'ok'; return;
      }
      throw new Error(r.error);
    }
    var rej = r.rej || [], salvos = r.salvos || {}, mudou = false;
    (r.conf || []).forEach(function (c) {
      var x = docs[c.s + '|' + c.id]; if (!x) return;
      x.d = unir(x.base === undefined ? null : x.base, x.d, c.d); x.base = c.d; x.ts = c.t; x.v++; gravar(x);
      denovo = mudou = true;
    });
    lote.forEach(function (x) {
      if (salvos[x.r.k]) { x.r.ts = salvos[x.r.k]; x.r.base = x.d; if (x.r.v !== x.v) gravar(x.r); }
      if (x.r.v !== x.v) return;
      if (rej.indexOf(x.r.k) >= 0) M.toast('Uma anotação ficou grande demais para sincronizar. Divida em duas.');
      x.r.sujo = 0; gravar(x.r); if (x.r.d == null) delete docs[x.r.k];
    });
    r.docs.forEach(function (d) {
      var k = d.s + '|' + d.id, at = docs[k];
      if (at && at.sujo) return;                                       // editado aqui: será unido no próximo envio
      var rec = { k: k, s: d.s, id: d.id, d: d.d, base: clone(d.d), ts: d.t, v: at ? at.v + 1 : 0, sujo: 0 };
      if (d.d == null) delete docs[k]; else docs[k] = rec;
      gravar(rec); mudou = true;
    });
    Object.keys(r.ts).forEach(function (s) { desde[s] = r.ts[s]; });
    store.set('pl_desde', desde);
    estado = 'ok';
    if (sobrou) denovo = true;
    if (mudou) atualizar();
    subirArquivos();
  }).catch(function () { estado = 'erro'; }).then(function () {
    sincronizando = false; pintarEstado();
    if (denovo) { denovo = false; agendar(); }
  });
}
function textoEstado() {
  var n = Object.keys(docs).filter(function (k) { return docs[k].sujo; }).length;
  if (!M.cfg() || estado === 'local') return '📱 Salvo só neste aparelho';
  if (estado === 'antigo') return '📱 Salvo neste aparelho (falta atualizar a planilha)';
  if (estado === 'erro') return '⚠️ Sem conexão, salvo no aparelho';
  return n ? '⏳ Enviando...' : '☁️ Sincronizado';
}
function pintarEstado() { var e = $('plEstado'); if (e) e.textContent = textoEstado(); }

/* ---------- arquivos ---------- */
var LIMITE = 15 * 1048576, subindo = false;
function paraB64(b) { return new Promise(function (ok, no) { var r = new FileReader(); r.onload = function () { ok(String(r.result).split(',')[1] || ''); }; r.onerror = no; r.readAsDataURL(b); }); }
function deB64(s, mime) { var raw = atob(s), a = new Uint8Array(raw.length); for (var i = 0; i < raw.length; i++) a[i] = raw.charCodeAt(i); return new Blob([a], { type: mime }); }
function subirArquivos() {
  var u = dono(); if (subindo || estado !== 'ok' || u == null) return;
  var fila = listar(u, 'f:').filter(function (x) { return x.d.lf && !x.d.fid; });
  subindo = true;
  fila.reduce(function (p, x) {
    return p.then(function () { return lerBlob(x.d.lf); }).then(function (b) {
      if (!b || !get(u, x.id) || dono() !== u) return;                 // enviado por outro aparelho, apagado ou saiu
      return paraB64(b).then(function (s) { return M.apiPost({ a: 'plup', s: u, p: acesso.p, pin: acesso.h, name: x.d.t || 'arquivo', mime: x.d.mime, b64: s }); })
        .then(function (r) { if (r && r.ok && get(u, x.id)) mudar(u, x.id, function (d) { d.fid = r.fid; }); });
    });
  }, Promise.resolve()).catch(function () {}).then(function () { subindo = false; });
}
function reduzir(arq, lado, q) {
  return new Promise(function (ok, no) {
    var img = new Image(), u = URL.createObjectURL(arq);
    img.onload = function () {
      var k = Math.min(1, lado / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
      var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(u); ok(c);
    };
    img.onerror = function () { URL.revokeObjectURL(u); no(); };
    img.src = u;
  }).then(function (c) { return new Promise(function (ok, no) { c.toBlob(function (b) { b ? ok({ blob: b, url: c.toDataURL('image/jpeg', q) }) : no(); }, 'image/jpeg', q); }); });
}
function adicionarArquivos(s, mes, files) {
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});
  return Array.prototype.reduce.call(files, function (p, f) {
    return p.then(function () {
      var foto = /^image\/(jpe?g|png|webp|gif|hei[cf]|avif)/.test(f.type);
      return (foto ? Promise.all([reduzir(f, 1800, .82), reduzir(f, 260, .6)]) : Promise.reject()).then(function (r) { return { b: r[0].blob, th: r[1].url, tp: 'foto', mime: 'image/jpeg' }; },
        function () { return { b: f, tp: 'doc', mime: f.type || 'application/octet-stream' }; });
    }).then(function (r) {
      if (r.b.size > LIMITE) { M.toast(f.name + ' passa de 15 MB e não foi adicionado'); return; }
      var id = novoId();
      return guardarBlob(id, r.b).then(function () {
        put(s, 'f:' + mes + ':' + id, { tp: r.tp, t: r.tp === 'foto' ? f.name.replace(/\.\w+$/, '') + '.jpg' : f.name, mime: r.mime, n: r.b.size, th: r.th || null, lf: id, em: Date.now() });
      });
    });
  }, Promise.resolve());
}
function obterArquivo(s, d) {
  return lerBlob(d.lf).then(function (b) {
    if (b) return b;
    if (!d.fid) throw new Error('Este arquivo ainda está sendo enviado pelo outro aparelho');
    if (!acesso) throw new Error('Entre na sua área');
    return M.apiPost({ a: 'pldown', s: s, p: acesso.p, pin: acesso.h, fid: d.fid }).then(function (r) {
      if (!r.ok) throw new Error('Não foi possível baixar');
      var n = deB64(r.b64, d.mime); guardarBlob(d.lf, n); return n;
    });
  });
}

/* ---------- navegação ---------- */
var pagina = $('pagina'), rota = { tab: 'nos', arg: null }, anoSel, mesDias, pendente = false;
(function () { var h = new Date(); anoSel = h.getFullYear() + (h.getMonth() === 11 ? 1 : 0); mesDias = { y: h.getFullYear(), m: h.getMonth() }; })();
function lerRota() {
  var p = location.hash.replace(/^#\/?/, '').split('/');
  if (p[0] === 'dia' && /^\d{4}-\d\d-\d\d$/.test(p[1])) return { tab: 'dias', arg: p[1] };
  if (p[0] === 'pasta' && /^\d{4}-(0[1-9]|1[0-2])$/.test(p[1])) return { tab: 'pastas', arg: p[1] };
  return { tab: ABAS.some(function (a) { return a[0] === p[0]; }) ? p[0] : 'nos', arg: null };
}
function ir(h) { if (location.hash === '#/' + h) mostrar(); else location.hash = '#/' + h; }
function montarNav() {
  var n = $('nav');
  n.appendChild(el('div', 'nav-marca', 'Mon Quotidien'));
  ABAS.forEach(function (a) {
    var b = botao('nav-b', null, function () { ir(a[0]); }); b.dataset.t = a[0];
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + a[2] + '</svg>';
    b.appendChild(el('span', null, a[1])); n.appendChild(b);
  });
}
function mostrar(manterRolagem) {
  var y = window.scrollY; pendente = false;
  rota = lerRota();
  var casal = rota.tab === 'nos', me = M.me();
  aplicarTema();
  document.querySelectorAll('.nav-b').forEach(function (b) { b.dataset.t === rota.tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'); });
  $('app').hidden = !casal; pagina.hidden = casal; pagina.textContent = '';
  if (casal) M.render();
  else if (me == null) telaQuem();
  else if (dono() == null) telaSenha(me);
  else if (rota.tab === 'dias') rota.arg ? telaDia(rota.arg) : telaDias();
  else if (rota.tab === 'ano') telaAno();
  else if (rota.tab === 'metas') telaMetas();
  else rota.arg ? telaPasta(rota.arg) : telaPastas();
  window.scrollTo(0, manterRolagem ? y : 0);
}
// Chegou novidade de outro aparelho: redesenha, mas nunca enquanto a pessoa digita.
function digitando() { var a = document.activeElement; return a && /INPUT|TEXTAREA/.test(a.tagName) && pagina.contains(a); }
function atualizar() { if (rota.tab !== 'nos' && digitando()) pendente = true; else mostrar(true); }
document.addEventListener('focusout', function () { setTimeout(function () { if (pendente && !digitando()) mostrar(true); }, 150); });

function cabecalho(titulo, sub, voltar, anos) {
  var h = el('header', 'p-head'), l = el('div', 'p-linha');
  if (voltar) l.appendChild(botao('p-volta', '‹', function () { ir(voltar); }, 'Voltar'));
  var t = el('div', 'p-tit');
  t.appendChild(el('h1', null, titulo)); if (sub) t.appendChild(el('p', null, sub));
  l.appendChild(t);
  if (anos) {
    var a = el('div', 'p-ano');
    a.appendChild(botao(null, '‹', function () { anoSel--; mostrar(true); }, 'Ano anterior'));
    a.appendChild(el('b', null, anoSel));
    a.appendChild(botao(null, '›', function () { anoSel++; mostrar(true); }, 'Próximo ano'));
    l.appendChild(a);
  }
  h.appendChild(l);
  if (dono() != null) { var e = el('div', 'p-estado', textoEstado()); e.id = 'plEstado'; h.appendChild(e); }
  pagina.appendChild(h);
  var c = el('div', 'p-corpo'); pagina.appendChild(c); return c;
}
function quadro(pai, titulo, cls) { var q = el('section', 'quadro ' + (cls || '')); if (titulo) q.appendChild(el('h2', null, titulo)); pai.appendChild(q); return q; }

/* ---------- entrada ---------- */
function telaQuem() {
  var c = cabecalho('Sua área', 'Cada um tem a sua, com calendário, metas e pastas próprias'), q = quadro(c, 'Quem está usando?', 'entrada');
  var r = el('div', 'quem'); M.choosePerson(r); q.appendChild(r);
}
function telaSenha(p) {
  var nome = M.people()[p].name, c = cabecalho('Área de ' + nome, 'Só abre com a sua senha'), q = quadro(c, null, 'entrada');
  q.appendChild(el('p', 'texto', 'Verificando...'));
  var cfg = M.cfg();
  (cfg ? M.apiPost({ a: 'plst' }).then(function (r) { return r && r.pl === 1 && r.ok ? (r.hasPin[p] ? 'tem' : 'nova') : 'antigo'; }, function () { return 'off'; }) : Promise.resolve('local')).then(function (st) {
    if (!q.isConnected) return;
    var tem = st === 'tem' || (st !== 'nova' && conhecidas[p]);
    q.textContent = '';
    if (st === 'off' && !tem) {
      q.appendChild(el('p', 'texto', 'Sem conexão. Na primeira vez neste aparelho é preciso internet para conferir a senha.'));
      q.appendChild(botao('bt', 'Tentar de novo', function () { mostrar(); })); return;
    }
    q.appendChild(el('h2', null, tem ? 'Digite sua senha' : 'Crie sua senha'));
    if (!tem) q.appendChild(el('p', 'texto', 'De 4 a 8 números. Ela separa a sua área da área de ' + M.people()[1 - p].name + ' e vale em todos os seus aparelhos.'));
    var f = el('form'), i = campo('input', '', 'Senha', 8), i2 = campo('input', '', 'Repita a senha', 8);
    [i, i2].forEach(function (x) { x.type = 'password'; x.inputMode = 'numeric'; x.className = 'pin'; x.autocomplete = 'off'; });
    f.appendChild(i); if (!tem) f.appendChild(i2);
    var ok = el('button', 'bt', tem ? 'Entrar' : 'Criar e entrar'); ok.type = 'submit'; f.appendChild(ok);
    f.onsubmit = function (e) {
      e.preventDefault();
      if (!/^\d{4,8}$/.test(i.value)) { M.toast('Use de 4 a 8 números'); return; }
      if (!tem && i.value !== i2.value) { M.toast('As senhas não são iguais'); return; }
      ok.disabled = true;
      senhaHash(p, i.value).then(function (h) {
        if (st !== 'tem' && st !== 'nova') return tem && conhecidas[p] !== h ? 'pin' : h;
        return M.apiPost({ a: 'pl', p: p, pin: h, since: { c: 9e15, 0: 9e15, 1: 9e15 }, docs: [] }).then(function (r) { return r.ok ? h : r.error; });
      }).then(function (h) {
        ok.disabled = false;
        if (h === 'pin') { M.toast('Senha incorreta'); i.value = ''; i.focus(); return; }
        if (h === 'bloqueado') { M.toast('Muitas tentativas. Espere 10 minutos.'); return; }
        if (!/^[0-9a-f]{64}$/.test(h)) throw 0;
        entrar(p, h); mostrar(); sync();
      }).catch(function () { ok.disabled = false; M.toast('Sem conexão. Tente de novo.'); });
    };
    q.appendChild(f);
    q.appendChild(botao('ghost', 'Não sou ' + nome, function () { M.openCfg(); }));
  });
}

/* ---------- peças ---------- */
// Lista editável: escreva na última linha e tecle Enter. op.check = caixinha; op.bol = marcador
function lista(pai, s, id, campoNome, op) {
  op = op || {};
  var ul = el('div', 'lista ' + (op.cls || ''));
  function itens(d) { return (d[campoNome] = d[campoNome] || []); }
  function linha(it) {
    var li = el('div', 'li' + (it && it.ok ? ' ok' : '')), novo = !it;
    var ck = botao('ck', null, function () {
      if (!it) { tx.focus(); return; }
      it.ok = it.ok ? 0 : 1; li.classList.toggle('ok', !!it.ok); ck.setAttribute('aria-checked', !!it.ok);
      gravarItem(function (x) { x.ok = it.ok; }); if (op.aoMudar) op.aoMudar();
    }, 'Concluir');
    ck.setAttribute('role', 'checkbox'); ck.setAttribute('aria-checked', !!(it && it.ok));
    var tx = campo('input', it && it.t, novo ? (op.dica || 'Adicionar...') : 'Item', 200);
    tx.enterKeyHint = 'next';
    function gravarItem(fn) { mudar(s, id, function (d) { itens(d).forEach(function (x) { if (x.i === it.i) fn(x); }); }); }
    tx.oninput = function () {
      if (!it) {
        if (!tx.value.trim()) return;
        it = { i: novoId(), t: tx.value }; mudar(s, id, function (d) { itens(d).push(clone(it)); });
        li.classList.remove('nova'); x.hidden = false; ul.appendChild(linha(null)); if (op.aoMudar) op.aoMudar();
      } else { it.t = tx.value; gravarItem(function (y) { y.t = it.t; }); }
    };
    tx.onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); var n = li.nextSibling; if (n) n.querySelector('input').focus(); } };
    tx.onblur = function () { if (it && !tx.value.trim()) tirar(); };
    function tirar() { mudar(s, id, function (d) { d[campoNome] = itens(d).filter(function (y) { return y.i !== it.i; }); }); li.remove(); if (op.aoMudar) op.aoMudar(); }
    var x = botao('x', '×', tirar, 'Remover'); x.hidden = novo;
    x.onmousedown = function (e) { e.preventDefault(); };
    li.appendChild(ck); li.appendChild(tx); li.appendChild(x); if (novo) li.classList.add('nova');
    return li;
  }
  ((get(s, id) || {})[campoNome] || []).forEach(function (it) { ul.appendChild(linha(clone(it))); });
  ul.appendChild(linha(null)); pai.appendChild(ul);
}
function texto(pai, s, id, nome, dica, cls, max) {
  var t = campo('textarea', (get(s, id) || {})[nome], dica, max || 4000, function (v) { mudar(s, id, function (d) { d[nome] = v; }); crescer(); });
  t.className = 'pautado ' + (cls || '');
  function crescer() { t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; }
  pai.appendChild(t); requestAnimationFrame(crescer);
}
function temDia(d) {
  return !!d && !!(d.palavra || d.notas || (d.prior && d.prior.length) || (d.lista && d.lista.length) || Object.keys(d.horas || {}).some(function (h) { return d.horas[h]; }));
}
function humorDe(d) { return d && d.humor ? HUMORES.filter(function (h) { return h.k === d.humor; })[0] : null; }
function calendario(pai, y, m, op) {
  op = op || {}; var u = dono(), hoje = C.key(C.today());
  var g = el('div', 'cal-g' + (op.mini ? ' mini' : ''));
  INICIAIS.forEach(function (s) { g.appendChild(el('span', 'sem', s)); });
  for (var i = new Date(y, m, 1).getDay(); i > 0; i--) g.appendChild(el('span'));
  for (var n = 1, t = new Date(y, m + 1, 0).getDate(); n <= t; n++) (function (n) {
    var k = chave(y, m, n), b = el(op.mini === 2 ? 'span' : 'button', 'dia' + (k === hoje ? ' hoje' : '') + (k === op.sel ? ' sel' : '')), d = get(u, 'd:' + k);
    b.appendChild(el('b', null, n));
    if (op.mini !== 2) {
      b.onclick = function () { ir('dia/' + k); }; b.setAttribute('aria-label', n + ' de ' + MESES[m]);
      var pts = el('i', 'pts'), h = humorDe(d);
      if (temDia(d)) pts.appendChild(el('i', 'pt'));
      if (h) { b.style.setProperty('--h', h.c); b.classList.add('hum'); }
      b.appendChild(pts);
    } else if (temDia(d)) b.classList.add('cheio');
    g.appendChild(b);
  })(n);
  pai.appendChild(g);
}

/* ---------- aba Dias ---------- */
function telaDias() {
  var c = cabecalho('Meus dias', 'Calendário só de ' + M.people()[M.me()].name + '. Toque em um dia para planejar'), t = C.today(), u = dono();
  var q2 = quadro(c, 'Meu calendário', 'meses'), top = el('div', 'mes-top');
  function passo(n) { return function () { var d = new Date(mesDias.y, mesDias.m + n, 1); mesDias = { y: d.getFullYear(), m: d.getMonth() }; mostrar(true); }; }
  top.appendChild(botao('seta', '‹', passo(-1), 'Mês anterior')); top.appendChild(el('h2', null, MESES[mesDias.m] + ' ' + mesDias.y)); top.appendChild(botao('seta', '›', passo(1), 'Próximo mês'));
  q2.appendChild(top); calendario(q2, mesDias.y, mesDias.m);
  var lg = el('p', 'leg'); lg.appendChild(el('i', 'pt')); lg.appendChild(document.createTextNode('planejado ')); lg.appendChild(document.createTextNode('· a cor do dia é o seu humor'));
  q2.appendChild(lg);
  var q = quadro(c, 'Meu dia, agora', 'semana'), r = el('div', 'sete'), ini = t - new Date().getDay();
  for (var i = 0; i < 7; i++) (function (n) {
    var k = C.key(n), dt = dataDe(k), b = botao('sd' + (n === t ? ' hoje' : ''), null, function () { ir('dia/' + k); }, dataCurta(k));
    b.appendChild(el('small', null, dt.toLocaleDateString('pt-BR', { weekday: 'short' }).slice(0, 3))); b.appendChild(el('b', null, dt.getDate()));
    r.appendChild(b);
  })(ini + i);
  q.appendChild(r);
  var h = get(u, 'd:' + C.key(t)) || {}, pr = (h.prior || []).filter(function (x) { return !x.ok; });
  q.appendChild(el('p', 'texto', pr.length ? 'Prioridade de hoje: ' + pr.slice(0, 3).map(function (x) { return x.t; }).join(' · ') : 'Nenhuma prioridade marcada para hoje.'));
  q.appendChild(botao('bt', 'Abrir o dia de hoje', function () { ir('dia/' + C.key(t)); }));

  c.classList.add('duas');
}

/* ---------- planner do dia ---------- */
function telaDia(k) {
  var u = dono(), id = 'd:' + k, dt = dataDe(k), n = C.num(k), futuro = n > C.today();
  mesDias = { y: dt.getFullYear(), m: dt.getMonth() };
  var c = cabecalho('Planner diário', maiuscula(dt.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })), 'dias');
  c.classList.add('folha');
  var top = el('div', 'f-top'), sem = el('div', 'letras');
  sem.appendChild(botao('seta', '‹', function () { ir('dia/' + C.key(n - 7)); }, 'Semana anterior'));
  var seg = n - (dt.getDay() + 6) % 7;                                 // S T Q Q S S D
  ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].forEach(function (l, i) {
    var kk = C.key(seg + i); sem.appendChild(botao('let' + (seg + i === n ? ' on' : '') + (seg + i === C.today() ? ' hoje' : ''), l, function () { ir('dia/' + kk); }, dataCurta(kk)));
  });
  sem.appendChild(botao('seta', '›', function () { ir('dia/' + C.key(n + 7)); }, 'Próxima semana'));
  top.appendChild(sem);
  var pal = el('label', 'palavra'); pal.appendChild(el('span', null, 'Palavra do dia'));
  pal.appendChild(campo('input', (get(u, id) || {}).palavra, 'uma palavra', 60, function (v) { mudar(u, id, function (d) { d.palavra = v; }); }));
  top.appendChild(pal); c.appendChild(top);

  var hs = quadro(c, 'Horários', 'horas'), H = (get(u, id) || {}).horas || {};
  for (var i = 5; i <= 24; i++) (function (h) {
    var l = el('label', 'hora'); l.appendChild(el('span', null, h + 'h'));
    var inp = campo('input', H[h], '', 160, function (v) { mudar(u, id, function (d) { (d.horas = d.horas || {})[h] = v; }); });
    inp.setAttribute('aria-label', h + ' horas');
    inp.onkeydown = function (e) { if (e.key === 'Enter') { var p = l.nextSibling; if (p) p.querySelector('input').focus(); } };
    l.appendChild(inp); hs.appendChild(l);
  })(p2(i % 24));

  lista(quadro(c, 'Prioridade', 'prior'), u, id, 'prior', { dica: 'O que não pode faltar' });
  lista(quadro(c, 'Lista do dia', 'tarefas'), u, id, 'lista', { dica: 'Adicionar tarefa' });

  var ag = quadro(c, 'Água', 'agua'); agua(ag, k, futuro);
  remedios(quadro(c, 'Remédios e vitaminas', 'rem2'), u, k);

  var hu = quadro(c, 'Como foi o dia?', 'humor'), hr = el('div', 'hums'), atual = (get(u, id) || {}).humor;
  HUMORES.forEach(function (m) {
    var b = botao('hm' + (atual === m.k ? ' on' : ''), m.e, function () { atual = atual === m.k ? null : m.k; mudar(u, id, function (d) { d.humor = atual; }); hr.childNodes.forEach(function (x, j) { x.classList.toggle('on', HUMORES[j].k === atual); }); }, m.n);
    b.style.setProperty('--h', m.c); b.appendChild(el('small', null, m.n)); hr.appendChild(b);
  });
  hu.appendChild(hr);
  texto(quadro(c, 'Notas', 'notas2'), u, id, 'notas', 'Escreva aqui');
}
// Garrafas de 500 ml ligadas ao mesmo controle de água da aba do casal.
function agua(q, k, futuro) {
  var me = M.me(), box = el('div', 'agua-g');
  function pintar() {
    var v = M.waterVal(k, me), meta = M.people()[me].goal; box.textContent = '';
    M.garrafas(box, v, meta, futuro ? null : function (ml) { M.setWater(k, me, ml); pintar(); });
    box.appendChild(el('p', 'texto', futuro ? 'Dá para marcar quando o dia chegar.' : M.fmtMl(v) + ' de ' + M.fmtMl(meta) + '. Cada garrafa tem 500 ml. É o mesmo controle da aba Nós.'));
    if (!futuro) {
      var bt = el('div', 'wbtns');
      bt.appendChild(botao('wb', '− 100 ml', function () { M.setWater(k, me, v - 100); pintar(); })).disabled = v <= 0;
      bt.appendChild(botao('wb', '+ 100 ml', function () { M.setWater(k, me, v + 100); pintar(); }));
      bt.appendChild(botao('wb plus', '+ 500 ml', function () { M.setWater(k, me, v + 500); pintar(); }));
      box.appendChild(bt);
    }
  }
  pintar(); q.appendChild(box);
}
// A lista de remédios vale para todos os dias; a marcação é de cada dia.
function remedios(q, u, k) {
  var box = el('div', 'lista'); q.appendChild(box);
  function pintar(focar) {
    box.textContent = '';
    var feitos = (get(u, 'd:' + k) || {}).rem || {};
    ((get(u, 'remedios') || {}).l || []).filter(function (r) { return r.de <= k && (!r.ate || k < r.ate); }).forEach(function (r) {
      var li = el('div', 'li' + (feitos[r.i] ? ' ok' : ''));
      var ck = botao('ck', null, function () { mudar(u, 'd:' + k, function (d) { d.rem = d.rem || {}; if (d.rem[r.i]) delete d.rem[r.i]; else d.rem[r.i] = 1; }); pintar(); }, r.t);
      ck.setAttribute('role', 'checkbox'); ck.setAttribute('aria-checked', !!feitos[r.i]);
      li.appendChild(ck); li.appendChild(el('span', 'nome', r.t));
      li.appendChild(botao('x', '×', function () { mudar(u, 'remedios', function (d) { d.l.forEach(function (y) { if (y.i === r.i) y.ate = k; }); d.l = d.l.filter(function (y) { return y.ate !== y.de; }); }); pintar(); }, 'Parar de mostrar'));
      box.appendChild(li);
    });
    var li2 = el('div', 'li nova'), i = campo('input', '', 'Adicionar (aparece todo dia)', 80);
    function add() { var v = i.value.trim(); if (!v) return false; i.value = ''; mudar(u, 'remedios', function (d) { (d.l = d.l || []).push({ i: novoId(), t: v, de: k }); }); return true; }
    i.onkeydown = function (e) { if (e.key === 'Enter' && add()) { e.preventDefault(); pintar(true); } };
    i.onblur = function () { if (add()) pintar(); };
    li2.appendChild(el('span', 'ck')); li2.appendChild(i); box.appendChild(li2); if (focar) i.focus();
  }
  pintar();
}

/* ---------- aba Ano ---------- */
function telaAno() {
  var u = dono(), id = 'y:' + anoSel, c = cabecalho('Meu ' + anoSel, 'Planejamento do ano', null, true);
  c.classList.add('ano');
  var pl = el('div', 'todo'); c.appendChild(pl);
  pl.appendChild(el('h2', 'todo-t', 'Lista do que fazer'));
  texto(quadro(pl, 'Foco', 'foco'), u, id, 'foco', 'No que vou me concentrar este ano');
  lista(quadro(pl, 'O que fazer', 'oque'), u, id, 'lista', { dica: 'Adicionar' });
  lista(quadro(pl, 'Imprescindível', 'impre'), u, id, 'impre', { dica: 'Não abro mão de...' });
  lista(quadro(pl, 'Pode esperar', 'espera'), u, id, 'espera', { dica: 'Fica para depois' });

  var q = quadro(c, 'Calendário de ' + anoSel, 'doze-q'), g = el('div', 'doze');
  MESES.forEach(function (m, i) {
    var b = botao('mm', null, function () { mesDias = { y: anoSel, m: i }; ir('dias'); }, 'Abrir ' + m); b.style.setProperty('--f', cor(i));
    b.appendChild(el('strong', null, m)); calendario(b, anoSel, i, { mini: 2 }); g.appendChild(b);
  });
  q.appendChild(g);

  var h = quadro(c, 'Meu ano em humores', 'hum-q'), gr = el('div', 'hgrade');
  gr.appendChild(el('span')); for (var d = 1; d <= 31; d++) gr.appendChild(el('span', 'hn', d));
  for (var m = 0; m < 12; m++) {
    gr.appendChild(el('span', 'hn mes', MESES[m].charAt(0)));
    var t = new Date(anoSel, m + 1, 0).getDate();
    for (d = 1; d <= 31; d++) (function (m, d) {
      if (d > t) { gr.appendChild(el('span')); return; }
      var k = chave(anoSel, m, d), hm = humorDe(get(u, 'd:' + k)), b = botao('hq', null, function () { ir('dia/' + k); }, d + ' de ' + MESES[m] + (hm ? ': ' + hm.n : ''));
      if (hm) b.style.background = hm.c; gr.appendChild(b);
    })(m, d);
  }
  h.appendChild(gr);
  var lg = el('p', 'leg'); HUMORES.forEach(function (x) { var s = el('span'), i = el('i', 'hq'); i.style.background = x.c; s.appendChild(i); s.appendChild(document.createTextNode(x.n)); lg.appendChild(s); }); h.appendChild(lg);
}

/* ---------- aba Metas ---------- */
function catsDe(u, ano) {
  var d = get(u, 'g:' + ano);
  return d && d.cats ? d.cats : METAS.map(function (m, i) { return { i: 'base' + i, e: m[0], n: m[1], c: i }; });
}
function telaMetas() {
  var u = dono(), ano = anoSel, c = cabecalho('Minhas metas', 'Prioridades de ' + ano, null, true), tot = el('div', 'progresso'), g = el('div', 'metas');
  c.appendChild(tot); c.appendChild(g);
  var cats = catsDe(u, ano);
  function progresso() {
    var n = 0, ok = 0;
    cats.forEach(function (ct) { ((get(u, 'gi:' + ano + ':' + ct.i) || {}).l || []).forEach(function (x) { n++; if (x.ok) ok++; }); });
    tot.textContent = ''; tot.appendChild(el('p', null, n ? ok + ' de ' + n + (n === 1 ? ' meta concluída' : ' metas concluídas') : 'Escreva sua primeira meta em um dos cartões.'));
    var b = el('div', 'barra'), i = el('i'); i.style.width = (n ? ok / n * 100 : 0) + '%'; b.appendChild(i); tot.appendChild(b);
  }
  cats.forEach(function (ct) {
    var q = el('section', 'meta'); q.style.setProperty('--f', cor(ct.c * 2 + (ct.c > 5 ? 1 : 0)));
    var h = el('div', 'meta-h'); h.appendChild(el('span', null, ct.e)); h.appendChild(el('h2', null, ct.n));
    h.appendChild(botao('mini-b', '✎', function () { editarCat(u, ano, ct); }, 'Editar ' + ct.n)); q.appendChild(h);
    lista(q, u, 'gi:' + ano + ':' + ct.i, 'l', { dica: 'Adicionar meta', aoMudar: progresso }); g.appendChild(q);
  });
  g.appendChild(botao('meta nova-m', '+ Nova área de metas', function () { editarCat(u, ano, null); }));
  progresso();
}
function editarCat(u, ano, ct) {
  var sh = folha(ct ? 'Editar área' : 'Nova área de metas'), e = campo('input', ct ? ct.e : '🌟', 'Emoji', 8), n = campo('input', ct && ct.n, 'Nome da área', 40);
  var r = el('div', 'row'); e.style.width = '72px'; e.style.flex = 'none'; r.appendChild(e); r.appendChild(n); sh.appendChild(r);
  function salvar(fn) { var l = clone(catsDe(u, ano)); l = fn(l) || l; put(u, 'g:' + ano, { cats: l }); M.closeAll(); mostrar(true); }
  sh.appendChild(botao('save', 'Salvar', function () {
    var nome = n.value.trim(); if (!nome) { M.toast('Dê um nome para a área'); return; }
    salvar(function (l) { if (ct) l.forEach(function (x) { if (x.i === ct.i) { x.e = e.value.trim() || '🌟'; x.n = nome; } }); else l.push({ i: novoId(), e: e.value.trim() || '🌟', n: nome, c: l.length }); });
  }));
  if (ct) sh.appendChild(botao('ghost', 'Apagar esta área e suas metas', function () {
    if (!confirm('Apagar "' + ct.n + '" e todas as metas dela?')) return;
    if (get(u, 'gi:' + ano + ':' + ct.i)) put(u, 'gi:' + ano + ':' + ct.i, null);
    salvar(function (l) { return l.filter(function (x) { return x.i !== ct.i; }); });
  }));
  if (!ct) n.focus();
}

/* ---------- aba Pastas ---------- */
function telaPastas() {
  var u = dono(), c = cabecalho('Minhas pastas', 'Anotações, resumos, fotos e documentos', null, true), g = el('div', 'pastas');
  MESES.forEach(function (m, i) {
    var mk = anoSel + '-' + p2(i + 1), n = listar(u, 'f:' + mk + ':').length, b = botao('pasta', null, function () { ir('pasta/' + mk); });
    estiloPasta(b, i, +u); var et = el('span', 'etq'); et.appendChild(el('strong', null, m)); et.appendChild(el('small', null, n ? C.plural(n, 'item', 'itens') : 'vazia')); b.appendChild(et); g.appendChild(b);
  });
  var tp = el('div', 'p-acoes'); tp.appendChild(botao('bt2', '🎨 Cores e texturas', function () { abrirVisual(null); })); c.appendChild(tp);
  c.appendChild(g);
}
var filtro = 'tudo';
function telaPasta(mk) {
  var u = dono(), y = +mk.slice(0, 4), m = +mk.slice(5) - 1; anoSel = y;
  var c = cabecalho(MESES[m], String(y), 'pastas'); c.classList.add('duas');
  c.style.setProperty('--f', cor(m));
  var lado = el('div', 'lado'); c.appendChild(lado);
  var fx = botao('pasta faixa', null, function () { abrirVisual(m); }, 'Cor e textura desta pasta'); estiloPasta(fx, m, +u);
  var fe = el('span', 'etq'); fe.appendChild(el('strong', null, '🎨 Cor e textura')); fe.appendChild(el('small', null, 'Toque para mudar esta pasta')); fx.appendChild(fe); lado.appendChild(fx);
  var q = quadro(lado, 'Palavra do mês'); q.appendChild(campo('input', (get(u, 'm:' + mk) || {}).palavra, 'Uma palavra ou intenção', 80, function (v) { mudar(u, 'm:' + mk, function (d) { d.palavra = v; }); }));
  calendario(quadro(lado, 'Calendário'), y, m);
  lista(quadro(lado, 'Para este mês'), u, 'm:' + mk, 'lista', { dica: 'Adicionar' });

  var arq = quadro(c, 'Na pasta', 'arquivos'), ac = el('div', 'acoes');
  ac.appendChild(botao('bt2', '📝 Anotação', function () { editarNota(u, mk, null, 'nota'); }));
  ac.appendChild(botao('bt2', '📚 Resumo', function () { editarNota(u, mk, null, 'resumo'); }));
  [['📷 Foto', 'image/*'], ['📎 Documento', '']].forEach(function (o) {
    var l = el('label', 'bt2', o[0]), f = el('input'); f.type = 'file'; f.multiple = true; if (o[1]) f.accept = o[1]; f.className = 'some';
    f.onchange = function () { var fs = Array.prototype.slice.call(f.files); if (!fs.length) return; M.toast('Adicionando...'); adicionarArquivos(u, mk, fs).then(function () { mostrar(true); }); };
    l.appendChild(f); ac.appendChild(l);
  });
  arq.appendChild(ac);
  var itens = listar(u, 'f:' + mk + ':').sort(function (a, b) { return b.d.em - a.d.em; });
  if (!itens.length) { arq.appendChild(el('p', 'vazio', 'Nada guardado em ' + MESES[m].toLowerCase() + ' ainda. Comece por uma anotação ou uma foto.')); return; }
  var fl = el('div', 'filtros');
  [['tudo', 'Tudo'], ['nota', 'Anotações'], ['resumo', 'Resumos'], ['foto', 'Fotos'], ['doc', 'Documentos']].forEach(function (o) {
    fl.appendChild(botao('chip' + (filtro === o[0] ? ' on' : ''), o[1], function () { filtro = o[0]; mostrar(true); }));
  });
  arq.appendChild(fl);
  var g = el('div', 'itens'), vis = itens.filter(function (x) { return filtro === 'tudo' || x.d.tp === filtro; });
  vis.forEach(function (x) {
    var d = x.d, b = botao('it ' + d.tp, null, function () { d.tp === 'nota' || d.tp === 'resumo' ? editarNota(u, mk, x.id, d.tp) : verArquivo(u, x.id); });
    if (d.th) { var im = el('img'); im.src = d.th; im.alt = d.t; im.loading = 'lazy'; b.appendChild(im); }
    else if (d.tp === 'doc') { b.appendChild(el('span', 'ic', '📄')); b.appendChild(el('strong', null, d.t)); b.appendChild(el('small', null, tamanho(d.n))); }
    else { b.appendChild(el('strong', null, d.t || (d.tp === 'nota' ? 'Anotação' : 'Resumo'))); b.appendChild(el('p', null, (d.x || '').slice(0, 160))); }
    g.appendChild(b);
  });
  arq.appendChild(vis.length ? g : el('p', 'vazio', 'Nenhum item deste tipo.'));
}
function folha(titulo) {
  var sh = $('plSheet'); sh.textContent = ''; sh.scrollTop = 0; sh.appendChild(el('div', 'handle')); sh.appendChild(el('div', 's-title', titulo));
  $('plOv').classList.add('open'); return sh;
}
function editarNota(u, mk, id, tp) {
  var velho = id ? clone(get(u, id)) : null, d = clone(velho) || { tp: tp, em: Date.now() };
  notaSheet(tp === 'resumo' ? 'Resumo' : 'Anotação', d, function () { put(u, id || 'f:' + mk + ':' + novoId(), id ? unir(velho, d, get(u, id)) : d); mostrar(true); }, id && function () { put(u, id, null); mostrar(true); });
}
function notaSheet(titulo, d, salvar, apagar) {
  var sh = folha(titulo), t = campo('input', d.t, 'Título', 120), x = campo('textarea', d.x, 'Escreva aqui', 20000);
  x.className = 'grande'; sh.appendChild(t); sh.appendChild(x);
  sh.appendChild(botao('save', 'Salvar', function () { d.t = t.value.trim(); d.x = x.value; if (!d.t && !d.x.trim()) { M.toast('Escreva algo antes de salvar'); return; } M.closeAll(); salvar(); M.toast('Salvo'); }));
  if (apagar) sh.appendChild(botao('ghost', 'Apagar', function () { if (confirm('Apagar esta anotação?')) { M.closeAll(); apagar(); } }));
  sh.appendChild(botao('ghost', 'Cancelar', M.closeAll));
}
var urlAberta = null;
function verArquivo(u, id) {
  var d = get(u, id), sh = folha(d.t), corpo = el('div', 'ver', 'Abrindo...'); sh.appendChild(corpo);
  obterArquivo(u, d).then(function (b) {
    if (!corpo.isConnected) return;
    if (urlAberta) URL.revokeObjectURL(urlAberta);
    urlAberta = URL.createObjectURL(b); corpo.textContent = '';
    if (d.tp === 'foto') { var im = el('img'); im.src = urlAberta; im.alt = d.t; corpo.appendChild(im); }
    var a = el('a', 'save', 'Baixar'); a.href = urlAberta; a.download = d.t; corpo.appendChild(a);
    var f = null; try { f = new File([b], d.t, { type: d.mime }); } catch (e) {}
    if (f && navigator.canShare && navigator.canShare({ files: [f] })) corpo.appendChild(botao('btn2', 'Abrir ou enviar para outro app', function () { navigator.share({ files: [f] }).catch(function () {}); }));
  }).catch(function (e) { corpo.textContent = navigator.onLine === false ? 'Sem conexão para baixar este arquivo.' : e.message || 'Não foi possível abrir.'; });
  sh.appendChild(botao('ghost', 'Apagar', function () { if (!confirm('Apagar "' + d.t + '"?')) return; apagarBlob(d.lf); put(u, id, null); M.closeAll(); mostrar(true); }));
  sh.appendChild(botao('ghost', 'Fechar', M.closeAll));
}

/* ---------- aba do casal: planos e anotações ---------- */
function tipoDe(d) { return TIPOS.filter(function (t) { return t[0] === d.tipo; })[0] || TIPOS[5]; }
function planosDe(k) { return listar('c', 'plano:').filter(function (p) { return p.d.dia && !p.d.feito && p.d.dia <= k && k <= (p.d.ate || p.d.dia); }); }
var vista = 'proximos';
function renderCasal() {
  var box = $('planos'), todos = listar('c', 'plano:'), hoje = C.key(C.today()); box.textContent = '';
  var h = el('h3'); h.appendChild(document.createTextNode('💞 Nossos planos')); h.appendChild(botao('linkb', '+ Novo plano', function () { abrirPlano(null); })); box.appendChild(h);
  var grupos = {
    proximos: todos.filter(function (p) { return !p.d.feito && p.d.dia; }).sort(function (a, b) { return a.d.dia + (a.d.h || '99') < b.d.dia + (b.d.h || '99') ? -1 : 1; }),
    ideias: todos.filter(function (p) { return !p.d.feito && !p.d.dia; }).sort(function (a, b) { return b.d.em - a.d.em; }),
    feitos: todos.filter(function (p) { return p.d.feito; }).sort(function (a, b) { return (a.d.dia || '') < (b.d.dia || '') ? 1 : -1; })
  };
  var f = el('div', 'filtros');
  [['proximos', 'Marcados'], ['ideias', 'Ideias'], ['feitos', 'Já fizemos']].forEach(function (o) {
    f.appendChild(botao('chip' + (vista === o[0] ? ' on' : ''), o[1] + (grupos[o[0]].length ? ' ' + grupos[o[0]].length : ''), function () { vista = o[0]; renderCasal(); }));
  });
  box.appendChild(f);
  grupos[vista].forEach(function (p) {
    var d = p.d, b = botao('plano-i', null, function () { abrirPlano(p.id); }), t = el('span', 'pt-tx'); b.appendChild(el('span', 'pt-e', tipoDe(d)[1]));
    t.appendChild(el('strong', null, d.t));
    var quando = d.dia ? (d.dia === hoje ? 'Hoje' : d.dia === C.key(C.today() + 1) ? 'Amanhã' : dataCurta(d.dia)) + (d.ate ? ' a ' + dataCurta(d.ate) : '') + (d.h ? ', ' + d.h : '') : tipoDe(d)[2];
    var cl = d.itens || [], feitos = cl.filter(function (x) { return x.ok; }).length;
    t.appendChild(el('small', null, [quando, d.local, cl.length ? feitos + '/' + cl.length + ' itens' : '', !d.feito && d.dia && (d.ate || d.dia) < hoje ? 'já passou, como foi?' : ''].filter(Boolean).join(' · ')));
    b.appendChild(t); box.appendChild(b);
  });
  if (!grupos[vista].length) box.appendChild(el('p', 'vazio', { proximos: 'Nenhum plano com data. Que tal marcar um cinema?', ideias: 'Guarde aqui o que vocês querem fazer um dia. É só criar um plano sem data.', feitos: 'Os planos concluídos ficam aqui de lembrança.' }[vista]));

  var nb = $('notas'); nb.textContent = '';
  h = el('h3'); h.appendChild(document.createTextNode('📝 Nossas anotações')); h.appendChild(botao('linkb', '+ Nova', function () { abrirNotaCasal(null); })); nb.appendChild(h);
  var ns = listar('c', 'nota:').sort(function (a, b) { return b.d.em - a.d.em; });
  if (!ns.length) { nb.appendChild(el('p', 'vazio', 'Lista do mercado, filmes para ver, recados: o que um escrever, o outro vê.')); return; }
  var g = el('div', 'post');
  ns.forEach(function (n) {
    var b = botao('po', null, function () { abrirNotaCasal(n.id); });
    if (n.d.t) b.appendChild(el('strong', null, n.d.t));
    if (n.d.x) b.appendChild(el('p', null, n.d.x.slice(0, 220)));
    if (n.d.por != null) b.appendChild(el('small', null, M.people()[n.d.por].name)); g.appendChild(b);
  });
  nb.appendChild(g);
}
function abrirNotaCasal(id) {
  var velho = id ? clone(get('c', id)) : null, d = clone(velho) || {};
  notaSheet('Anotação do casal', d, function () { d.em = Date.now(); d.por = M.me(); put('c', id || 'nota:' + novoId(), id ? unir(velho, d, get('c', id)) : d); M.render(); }, id && function () { put('c', id, null); M.render(); });
}
function lembreteDe(d) { return d && d.avisar && d.dia && d.h && !d.feito ? { k: d.dia, t: d.h, txt: (tipoDe(d)[1] + ' ' + d.t).slice(0, 120) } : null; }
function abrirPlano(id, dia) {
  var velho = id ? clone(get('c', id)) : null, d = clone(velho) || { tipo: 'cinema', em: Date.now(), por: M.me(), dia: dia || '' };
  function pintar() {
    var sh = folha(id ? 'Nosso plano' : 'Novo plano a dois');
    var r = el('div', 'tipos');
    TIPOS.forEach(function (t) { var b = botao('opt' + (d.tipo === t[0] ? ' on' : ''), t[1] + ' ' + t[2], function () { d.tipo = t[0]; if (t[0] !== 'viagem') d.ate = ''; pintar(); }); r.appendChild(b); });
    sh.appendChild(r);
    function bloco(t) { sh.appendChild(el('div', 'sec', t)); }
    bloco('O que vamos fazer?'); sh.appendChild(campo('input', d.t, { cinema: 'Qual filme?', viagem: 'Para onde?', comer: 'Qual restaurante?' }[d.tipo] || 'Ex.: piquenique no parque', 100, function (v) { d.t = v; }));
    bloco(d.tipo === 'viagem' ? 'Ida, volta e horário' : 'Quando?');
    var l = el('div', 'row datas');
    function dt(tipo, nome, rot) { var i = el('input'); i.type = tipo; i.value = d[nome] || ''; i.setAttribute('aria-label', rot); i.onchange = i.oninput = function () { d[nome] = i.value; }; l.appendChild(i); }
    dt('date', 'dia', 'Data'); if (d.tipo === 'viagem') dt('date', 'ate', 'Volta'); dt('time', 'h', 'Horário'); sh.appendChild(l);
    sh.appendChild(el('p', 'help', 'Sem data, o plano fica guardado em Ideias.'));
    var av = botao('toggle' + (d.avisar ? ' on' : ''), (d.avisar ? '🔔 Vai avisar os dois na hora marcada' : '🔕 Avisar os dois na hora marcada'), function () { d.avisar = d.avisar ? 0 : 1; pintar(); }); av.style.width = '100%'; av.style.marginTop = '10px'; sh.appendChild(av);
    bloco('Onde?'); sh.appendChild(campo('input', d.local, 'Local ou endereço', 160, function (v) { d.local = v; }));
    bloco(d.tipo === 'viagem' ? 'Reservas, malas e passeios' : 'Lista'); var ul = el('div', 'lista casal'); sh.appendChild(ul);
    function itens(focar) {
      ul.textContent = '';
      (d.itens = d.itens || []).concat([null]).forEach(function (it) {
        var li = el('div', 'li' + (it ? it.ok ? ' ok' : '' : ' nova')), ck = botao('ck', null, function () { if (it) { it.ok = it.ok ? 0 : 1; itens(); } }, 'Concluir');
        var i = campo('input', it && it.t, it ? 'Item' : 'Adicionar item', 160, it && function (v) { it.t = v; });
        if (!it) {
          var add = function () { var v = i.value.trim(); if (!v) return false; i.value = ''; d.itens.push({ i: novoId(), t: v }); return true; };
          i.onkeydown = function (e) { if (e.key === 'Enter' && add()) { e.preventDefault(); itens(true); } };
          i.onchange = function () { if (add()) itens(); };
        }
        li.appendChild(ck); li.appendChild(i);
        if (it) li.appendChild(botao('x', '×', function () { d.itens.splice(d.itens.indexOf(it), 1); itens(); }, 'Remover'));
        ul.appendChild(li); if (!it && focar) i.focus();
      });
    }
    itens();
    bloco('Anotações'); sh.appendChild(campo('textarea', d.x, 'Ingressos, ideias, quanto vai custar...', 8000, function (v) { d.x = v; }));
    if (id) { var ft = botao('toggle' + (d.feito ? ' on' : ''), d.feito ? '✓ Já fizemos' : 'Marcar como feito', function () { d.feito = d.feito ? 0 : 1; pintar(); }); ft.style.width = '100%'; ft.style.marginTop = '14px'; sh.appendChild(ft); }
    sh.appendChild(botao('save', 'Salvar plano', function () {
      d.t = (d.t || '').trim();
      if (!d.t) { M.toast('Diga o que vocês vão fazer'); return; }
      if (d.ate && (!d.dia || d.ate < d.dia)) { M.toast('A volta precisa ser depois da ida'); return; }
      if (d.avisar && !d.feito && !(d.dia && d.h)) { M.toast('Para avisar, escolha a data e o horário'); return; }
      d.itens = d.itens.filter(function (x) { return x.t.trim(); });
      var antes = id ? get('c', id) : null; if (id) d = unir(velho, d, antes);
      put('c', id || 'plano:' + novoId(), d); M.lembretePlano(lembreteDe(antes), lembreteDe(d));
      vista = d.feito ? 'feitos' : d.dia ? 'proximos' : 'ideias'; fim(); M.toast('Plano salvo 💞');
    }));
    if (id) sh.appendChild(botao('ghost', 'Apagar plano', function () { if (!confirm('Apagar este plano para os dois?')) return; put('c', id, null); M.lembretePlano(lembreteDe(velho), null); fim(); }));
    sh.appendChild(botao('ghost', 'Cancelar', M.closeAll));
  }
  function fim() { M.closeAll(); mostrar(true); }
  pintar();
}
function secaoPlanos(sh, k) {                       // dentro do registro do dia
  sh.appendChild(el('div', 'sec', 'Planos do casal 💞'));
  planosDe(k).forEach(function (p) { sh.appendChild(botao('addl cheio', tipoDe(p.d)[1] + ' ' + p.d.t + (p.d.h ? ', ' + p.d.h : ''), function () { M.closeAll(); abrirPlano(p.id); })); });
  if (k >= C.key(C.today())) sh.appendChild(botao('addl', '+ Planejar algo neste dia', function () { M.closeAll(); abrirPlano(null, k); }));
}
function abrirVisual(mesSel) {
  var me = M.me(); if (me == null) return;
  $('cfgOv').classList.remove('open');
  var sel = mesSel == null ? null : mesSel;
  function pintar() {
    var y = $('plSheet').scrollTop, sh = folha('Cores e texturas'), v = visual(me);
    sh.appendChild(el('div', 's-sub', 'Só muda o visual deste aparelho. Os seus dados continuam iguais.'));
    sh.appendChild(el('div', 'sec', 'Paleta da sua área'));
    var pr = el('div', 'paletas');
    Object.keys(PALETAS).forEach(function (k) {
      var P = PALETAS[k], b = botao('pal' + (v.pal === k ? ' on' : ''), null, function () { mudarVisual(me, function (x) { x.pal = k; }); aplicarTema(); mostrar(true); pintar(); }, 'Paleta ' + P.n);
      var sw = el('span', 'sw'); [P.v.cd, P.v.c, P.tons[0][1], P.v.cs].forEach(function (c) { var i = el('i'); i.style.background = c; sw.appendChild(i); });
      b.appendChild(sw); b.appendChild(el('span', null, P.n)); pr.appendChild(b);
    });
    sh.appendChild(pr);
    var tn = botao('toggle' + (v.nos ? ' on' : ''), v.nos ? '✓ Usando também na aba Nós' : 'Usar também na aba Nós', function () { mudarVisual(me, function (x) { x.nos = !x.nos; }); aplicarTema(); M.render(); pintar(); });
    tn.style.width = '100%'; tn.style.marginTop = '10px'; sh.appendChild(tn);

    sh.appendChild(el('div', 'sec', 'Pastas'));
    sh.appendChild(el('p', 'help', sel == null ? 'Escolha uma pasta para mudar a textura e a cor, ou mude todas de uma vez.' : 'Pasta de ' + MESES[sel] + ':'));
    var g = el('div', 'pastas mini-p');
    MESES.forEach(function (m, i) {
      var b = botao('pasta' + (sel === i ? ' sel' : ''), null, function () { sel = sel === i ? null : i; pintar(); }, m);
      estiloPasta(b, i, me); var et = el('span', 'etq'); et.appendChild(el('strong', null, m.slice(0, 3))); b.appendChild(et); g.appendChild(b);
    });
    sh.appendChild(g);
    function aplicar(fn) { mudarVisual(me, function (x) { (sel == null ? MESES.map(function (_, i) { return i; }) : [sel]).forEach(function (i) { x.pastas[i] = x.pastas[i] || {}; fn(x.pastas[i], i); }); }); mostrar(true); pintar(); }
    sh.appendChild(el('div', 'sec', sel == null ? 'Textura de todas' : 'Textura'));
    var tr = el('div', 'tipos');
    TEXTURAS.forEach(function (t) {
      var on = sel != null && (v.pastas[sel] || {}).tx === t[0];
      var b = botao('opt', null, function () { aplicar(function (c) { c.tx = t[0]; }); }, t[1]); b.appendChild(el('span', null, t[1])); estiloPasta(b, sel == null ? 0 : sel, me); b.className = 'opt amostra tx-' + t[0] + ' forte' + (on ? ' on' : ''); tr.appendChild(b);
    });
    sh.appendChild(tr);
    sh.appendChild(el('div', 'sec', sel == null ? 'Cor de todas' : 'Cor'));
    var cr = el('div', 'cores-p'), P = PALETAS[v.pal];
    P.tons.forEach(function (t, j) {
      var b = botao('tom' + (sel != null && (v.pastas[sel] || {}).tom === j ? ' on' : ''), null, function () { aplicar(function (c) { c.tom = j; }); }, t[0]);
      b.style.background = t[1]; b.style.boxShadow = 'inset 0 -10px 0 ' + t[2]; cr.appendChild(b);
      cr.appendChild(el('small', null, t[0]));
    });
    var bm = botao('tom mes' + (sel != null && (v.pastas[sel] || {}).tom === -1 ? ' on' : ''), null, function () { aplicar(function (c) { c.tom = -1; }); }, 'Cor do mês');
    bm.style.background = 'linear-gradient(135deg,' + P.cores[0] + ',' + P.cores[5] + ',' + P.cores[10] + ')'; cr.appendChild(bm); cr.appendChild(el('small', null, 'Cor do mês'));
    sh.appendChild(cr);
    sh.appendChild(botao('ghost', 'Voltar ao padrão' + (sel == null ? ' em todas as pastas' : ' nesta pasta'), function () { mudarVisual(me, function (x) { if (sel == null) x.pastas = {}; else delete x.pastas[sel]; }); mostrar(true); pintar(); }));
    sh.appendChild(botao('save', 'Pronto', M.closeAll));
    sh.scrollTop = y;
  }
  pintar();
}
function secaoConfig(sh) {
  if (M.me() != null) {
    sh.appendChild(el('div', 'sec', '🎨 Cores e texturas'));
    sh.appendChild(el('p', 'help', 'Paleta: ' + paletaDe(M.me()).n + (visual(M.me()).nos ? ', também na aba Nós.' : '.')));
    sh.appendChild(botao('btn2', 'Escolher cores e texturas', function () { abrirVisual(null); }));
  }
  var u = dono(); if (u == null) return;
  sh.appendChild(el('div', 'sec', '🔒 Área de ' + M.people()[u].name));
  sh.appendChild(el('span', 'pill' + (estado === 'ok' ? ' ok' : ''), textoEstado()));
  sh.appendChild(botao('btn2', 'Trocar minha senha', function () { trocarSenha(+u); }));
  sh.appendChild(botao('btn2', 'Trancar minha área neste aparelho', function () { M.closeAll(); sair(); M.toast('Área trancada'); }));
}
function trocarSenha(p) {
  var sh = folha('Trocar senha'); $('cfgOv').classList.remove('open');
  var a = campo('input', '', 'Senha atual', 8), b = campo('input', '', 'Nova senha (4 a 8 números)', 8);
  [a, b].forEach(function (x) { x.type = 'password'; x.inputMode = 'numeric'; x.style.marginTop = '10px'; sh.appendChild(x); });
  sh.appendChild(botao('save', 'Trocar', function () {
    if (!/^\d{4,8}$/.test(b.value)) { M.toast('Use de 4 a 8 números'); return; }
    Promise.all([senhaHash(p, a.value), senhaHash(p, b.value)]).then(function (h) {
      if (h[0] !== acesso.h) { M.toast('A senha atual não confere'); return; }
      if (!M.cfg() || estado === 'antigo') { entrar(p, h[1]); M.closeAll(); M.toast('Senha trocada'); return; }
      return M.apiPost({ a: 'plpin', p: p, pin: h[0], novo: h[1] }).then(function (r) { if (!r.ok) throw 0; entrar(p, h[1]); M.closeAll(); M.toast('Senha trocada'); });
    }).catch(function () { M.toast('Sem conexão. A senha continua a mesma.'); });
  }));
  sh.appendChild(botao('ghost', 'Cancelar', M.closeAll));
}

/* ---------- início ---------- */
window.PL = {
  tab: function () { return rota.tab; }, renderCasal: renderCasal, planosDe: planosDe, secaoPlanos: secaoPlanos, secaoConfig: secaoConfig, sync: sync,
  trocouPessoa: function () { if (acesso && acesso.p !== M.me()) { acesso = null; store.set('pl_acesso', null); } mostrar(true); },
  aplicarTema: function () { aplicarTema(); },
  fechar: function () { $('plOv').classList.remove('open'); }
};
rota = lerRota();
aplicarTema();
montarNav();
$('plOv').addEventListener('click', function (e) { if (e.target === $('plOv')) M.closeAll(); });
window.addEventListener('hashchange', function () { M.closeAll(); mostrar(); });
abrirDb().then(function () { return tx('docs', 'readonly', function (o) { return o.getAll(); }); }).then(function (l) {
  (l || []).forEach(function (r) { if (!docs[r.k]) docs[r.k] = r; });
  mostrar(); sync();
});
})();
