(function () {
'use strict';
var C = Ciclo;
var $ = function (id) { return document.getElementById(id); };

/* ---------- armazenamento (com reserva em memória) ---------- */
var mem = {};
var store = {
  get: function (k, d) { try { var v = localStorage.getItem('pc_' + k); return v ? JSON.parse(v) : (k in mem ? mem[k] : d); } catch (e) { return k in mem ? mem[k] : d; } },
  set: function (k, v) { mem[k] = v; try { localStorage.setItem('pc_' + k, JSON.stringify(v)); } catch (e) {} }
};
var entries = store.get('entries', {});
var pending = store.get('pending', {});
var cfg = store.get('cfg', null);                 // {url, key}
var loc = store.get('loc', { lat: -25.43, lon: -49.27, name: 'Curitiba' });
var vapid = store.get('vapid', null);
var water = store.get('water', {});                 // { 'aaaa-mm-dd': { 0: ml, 1: ml } }
var pendingWater = store.get('pendingWater', {});   // { 'aaaa-mm-dd|p': ml }
var people = store.get('people', [{ name: 'Alberto', goal: 2000 }, { name: 'Marjory', goal: 2000 }]);
var me = store.get('me', null);                     // 0 ou 1: quem usa este celular
var pendingGoal = store.get('pendingGoal', null);
var weather = null, syncState = '', pushOn = false;
var now0 = new Date(), view = { y: now0.getFullYear(), m: now0.getMonth() };

/* ---------- frases ---------- */
var FRASES = {
  normal: {
    manha: ['Bom dia, meu amor! Que seu dia seja leve como uma flor. 🌸', 'Acordei pensando em você. Você é meu sol de todas as manhãs. ☀️', 'Mais um dia para cuidar de você. Conta comigo! 💕', 'Bom dia, linda! O mundo fica melhor quando você sorri. 😊', 'Que hoje te aconteçam só coisas boas. Eu torço por você daqui. 🍀', 'Bom dia! Já te falei hoje que tenho sorte de ter você? 💖'],
    tarde: ['Boa tarde, vida! Um cafezinho e um abraço meu para recarregar. ☕', 'Passando para lembrar: você é incrível. 💫', 'Metade do dia já foi, e eu sigo com saudade de você. 💌', 'Respira fundo. O dia já está ganhando cor com você nele. 🌈', 'Boa tarde, amor! Orgulho de você em cada detalhe. 🌷', 'Só um lembrete da tarde: te amo mais que ontem. 💕'],
    noite: ['Boa noite, meu amor. Que seu descanso seja doce e tranquilo. 🌙', 'Te desejo uma noite cheia de sonhos lindos. Te amo! ⭐', 'O melhor do meu dia é terminar ele com você. 💞', 'Hora de desacelerar. Você fez o seu melhor hoje. 🌟', 'Boa noite, vida. Amanhã a gente continua escrevendo nossa história. 📖', 'Dorme bem, amor. Meu lugar preferido é do seu lado. 🫶']
  },
  fertil: {
    manha: ['Bom dia, linda! Você está radiante hoje. ✨', 'Bom dia, meu amor! Essa sua energia ilumina a casa inteira. 🌞', 'Acordou mais bonita ainda, é isso? 😍', 'Bom dia! Hoje o dia combina com você: cheio de vida. 🌺', 'Você brilha, e eu sou o seu fã número um. 🌟'],
    tarde: ['Boa tarde, amor! Saudade do seu sorriso. 😘', 'Que tal um encontro só nosso hoje à noite? 💃🕺', 'Pensando em você e ficando bobo, como sempre. 🥰', 'Boa tarde, vida! Você deixa qualquer dia mais gostoso. 🍓', 'Contando as horas para te ver. ⏳💕'],
    noite: ['Boa noite, meu amor. Hoje eu só quero ficar pertinho de você. 💞', 'A noite é nossa. Vem cá, vem. 🌙', 'Você, eu, um filme e muito carinho. Combinado? 🍿', 'Boa noite, linda. Você é meu lugar favorito. 🫶', 'Terminar o dia abraçado com você é o meu plano perfeito. ✨']
  },
  tpm: {
    manha: ['Bom dia, meu amor. Hoje pode ir devagar, sem cobrança. 🌷', 'Se o dia estiver pesado, me chama. Eu seguro a barra com você. 🤝', 'Bom dia! Você não precisa dar conta de tudo. Eu estou aqui. 💗', 'Tudo bem não estar 100%. Você continua sendo maravilhosa. 🌼', 'Bom dia, vida. Paciência e carinho em dobro para você hoje. 💕'],
    tarde: ['Boa tarde, amor. Já separei chocolate e colo para mais tarde. 🍫', 'Respira. O que você sente é válido, e eu estou do seu lado. 🫂', 'Pausa para um chá e um carinho? Você merece. 🍵', 'Estou aqui se precisar desabafar, reclamar ou só ficar quietinha. 💜', 'Você é mais forte do que qualquer dia difícil. E não está sozinha. 💪'],
    noite: ['Boa noite, meu amor. Deixa que hoje eu cuido de tudo. 🛋️', 'Cobertor, série e eu de travesseiro. Topa? 🧸', 'O dia pode ter sido difícil, mas juntos a gente supera tudo. 💪', 'Descansa, vida. Amanhã é um novo dia, e eu continuo aqui. 🌙', 'Hoje é noite de mimo: você escolhe o filme e a comida. 🍕']
  },
  menstruacao: {
    manha: ['Bom dia, meu amor. Hoje o dia é para se cuidar com carinho. 🌷', 'Bom dia, vida! Vai com calma, seu corpo merece gentileza. 💗', 'Qualquer coisa que precisar hoje, é só falar. Estou aqui. 🤗', 'Bom dia, linda. Já deixo o chá e a bolsinha quente no jeito. 🍵', 'Você é guerreira até nos dias mais chatinhos. Te amo! 💕'],
    tarde: ['Boa tarde, amor. Como você está? Bebe água e descansa um pouquinho. 💧', 'Pensando em você nessa tarde. Estou aqui se precisar de colo. 🤗', 'Chocolate liberado hoje, e eu que trago. 🍫', 'Se a cólica apertar, me chama: massagem e bolsa quente na hora. 💜', 'Sem pressa hoje. Você no seu tempo, eu do seu lado. 🌼'],
    noite: ['Boa noite, meu amor. Vem descansar que eu cuido de você. 🌙', 'Bolsa quente, cobertor e carinho: o combo da noite está pronto. 🧸', 'Hoje você só relaxa. O resto fica comigo. 💞', 'Que seu corpo descanse e a noite seja bem tranquila. Te amo! ⭐', 'Boa noite, vida. Amanhã vai estar mais leve, e eu sigo aqui. 🫶']
  }
};
var HUMOR = {
  triste: ['Dias tristes passam. Meu amor por você, não. 💗', 'Vem cá, deixa eu te abraçar até melhorar. 🫂', 'Você não precisa sorrir o tempo todo. Estou com você do mesmo jeito. 🌧️🌈', 'Hoje eu sou seu colo. Pode vir. 🤗'],
  irritada: ['Pode ficar brava à vontade. Eu fico aqui, quietinho, com chocolate. 🍫', 'Respira fundo, amor. Eu resolvo o que der para você hoje. 🧯', 'Seu espaço é respeitado e seu chá já está a caminho. 🍵', 'Hoje eu só concordo com você. Em tudo. 😌💕'],
  cansada: ['Você já fez muito. Agora descansa, que eu assumo daqui. 🛋️', 'Cansaço pede carinho. Vem que eu faço massagem. 💆‍♀️', 'Menos tarefas, mais sofá. Ordem do amor. 🧸', 'Dorme um pouquinho, amor. Eu cuido do resto. 😴'],
  ansiosa: ['Uma coisa de cada vez, amor. Eu seguro sua mão em todas. 🤝', 'Respira comigo: vai dar tudo certo. 🌬️💗', 'Você já superou tanta coisa. Essa também passa. 🌿', 'Estou aqui. Me conta o que está pesando. 💬'],
  sensivel: ['Sentir muito é uma das coisas mais lindas em você. 🥹', 'Pode chorar, pode rir, pode tudo. Eu fico. 💞', 'Seu coração é enorme, e eu cuido dele com carinho. 💗', 'Hoje é dia de abraço demorado. 🫂']
};
var DICAS = {
  leve: ['Alongamento leve e massagem circular na barriga aliviam.', 'Um chá morno de camomila ou gengibre ajuda a relaxar.', 'Uma caminhada curta melhora a circulação e o humor.', 'Beba bastante água ao longo do dia.'],
  moderada: ['Bolsa de água quente na barriga por 15 a 20 minutos.', 'Banho morno e roupas confortáveis.', 'Chá de camomila ou gengibre e menos café por hoje.', 'Deitar de lado com as pernas dobradas costuma aliviar.', 'Alimentos leves; evite excesso de sal e ultraprocessados.'],
  forte: ['Bolsa de água quente, repouso e banho quente ajudam bastante.', 'Massagem suave na lombar e na barriga.', 'O analgésico que ela já costuma usar, conforme a bula ou orientação médica.', 'Chá de camomila, bastante água e nada de esforço hoje.', 'Se a cólica forte se repetir ou atrapalhar a rotina, vale conversar com a ginecologista.']
};
var MOODS = [
  { key: 'feliz', emoji: '😊', nome: 'Feliz' }, { key: 'triste', emoji: '😢', nome: 'Triste' },
  { key: 'irritada', emoji: '😤', nome: 'Irritada' }, { key: 'cansada', emoji: '😴', nome: 'Cansada' },
  { key: 'ansiosa', emoji: '😰', nome: 'Ansiosa' }, { key: 'sensivel', emoji: '🥹', nome: 'Sensível' }
];
var MOOD_EMOJI = {}; MOODS.forEach(function (m) { MOOD_EMOJI[m.key] = m.emoji; });
var MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

function turno() { var h = new Date().getHours(); return h >= 5 && h < 11 ? 'manha' : h >= 11 && h < 17 ? 'tarde' : 'noite'; }

/* ---------- utilidades ---------- */
function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
var toastT;
function toast(msg) { var t = $('toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('show'); }, 2600); }
function mirror() {            // cópia para o service worker montar as notificações
  if (!('caches' in window)) return;
  try { caches.open('ciclo-state').then(function (c) { return c.put('state.json', new Response(JSON.stringify({ cfg: cfg, loc: loc, entries: entries }))); }).catch(function () {}); } catch (e) {}
}
function persist() { store.set('entries', entries); store.set('pending', pending); store.set('pendingWater', pendingWater); mirror(); }

/* ---------- tela principal ---------- */
function render() {
  if (window.PL && PL.tab() !== 'nos') return;
  var t = C.today(), a = C.analyze(entries, t), tr = turno();
  $('greeting').textContent = (tr === 'manha' ? 'Bom dia' : tr === 'tarde' ? 'Boa tarde' : 'Boa noite') + ', casal 💕';
  $('sync').textContent = !cfg ? '📱 Dados só neste celular' : syncState === 'err' ? '⚠️ Sem conexão — salvo no celular' : Object.keys(pending).length ? '⏳ Enviando...' : '☁️ Sincronizado';

  // frase do turno, com tom conforme fase do ciclo e humor do dia
  var fase = C.phase(a, entries, t), hoje = entries[C.key(t)] || {};
  var ti = ['manha', 'tarde', 'noite'].indexOf(tr), lista;
  if (hoje.mood && HUMOR[hoje.mood]) lista = HUMOR[hoje.mood]; else lista = FRASES[fase][tr];
  var idx = hoje.mood && HUMOR[hoje.mood] ? t * 3 + ti : t;
  $('quoteLabel').textContent = tr === 'manha' ? 'Frase da manhã' : tr === 'tarde' ? 'Frase da tarde' : 'Frase da noite';
  $('quoteText').textContent = lista[idx % lista.length];

  // cartão 1: menstruação
  var d = a.last ? a.next - t : null;
  if (!a.last) { $('c1l').textContent = 'Próxima'; $('c1v').textContent = '--'; $('c1u').textContent = 'registre a última menstruação'; }
  else if (a.ongoing) { $('c1l').textContent = 'Menstruação'; $('c1v').textContent = 'Dia ' + a.cycleDay; $('c1u').textContent = 'próxima em ' + C.plural(d, 'dia', 'dias'); }
  else if (a.late > 0) { $('c1l').textContent = 'Atraso'; $('c1v').textContent = '+' + a.late; $('c1u').textContent = a.late === 1 ? 'dia de atraso' : 'dias de atraso'; }
  else if (d === 0) { $('c1l').textContent = 'Próxima'; $('c1v').textContent = 'Hoje'; $('c1u').textContent = 'é o dia previsto'; }
  else { $('c1l').textContent = 'Próxima'; $('c1v').textContent = d; $('c1u').textContent = d === 1 ? 'dia para menstruar' : 'dias para menstruar'; }

  // cartão 2: fertilidade
  var f = a.last ? C.fertileInfo(a, t) : null;
  if (!f) { $('c2v').textContent = '--'; $('c2u').textContent = 'aguardando registros'; }
  else if (f.now) { $('c2v').textContent = 'Agora'; $('c2u').textContent = f.isOv ? 'ovulação prevista hoje' : 'período fértil'; }
  else { $('c2v').textContent = f.days; $('c2u').textContent = f.days === 1 ? 'dia para o fértil' : 'dias para o fértil'; }

  // cartão 3: tempo
  if (weather) { $('c3e').textContent = weather.rain >= 60 ? '🌧️' : weather.rain >= 30 ? '⛅' : '☀️'; $('c3v').textContent = weather.max + '° / ' + weather.min + '°'; $('c3u').textContent = (weather.rain == null ? '--' : weather.rain) + '% chuva · ' + loc.name; }

  renderWater(t);
  renderRem(t);
  renderCal(a, t);
  renderTips(a, t, fase, hoje);
  renderStats(a);
  if (window.PL) PL.renderCasal();

  var b = $('banner'), ios = /iphone|ipad|ipod/i.test(navigator.userAgent), standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  if (!standalone && location.protocol === 'https:' && !store.get('hideInstall', false)) {
    b.hidden = false;
    b.textContent = ios ? '📲 Para instalar: toque em Compartilhar e depois em "Adicionar à Tela de Início". As notificações só funcionam no app instalado.' : '📲 Para instalar: abra o menu do navegador e toque em "Instalar app" ou "Adicionar à tela inicial".';
  } else b.hidden = true;
}

function renderCal(a, t) {
  $('month').textContent = MESES[view.m] + ' ' + view.y;
  var g = $('grid'); g.textContent = '';
  var first = new Date(view.y, view.m, 1).getDay(), n = new Date(view.y, view.m + 1, 0).getDate();
  for (var i = 0; i < first; i++) g.appendChild(el('div', 'cell'));
  for (var dd = 1; dd <= n; dd++) (function (dd) {
    var k = view.y + '-' + String(view.m + 1).padStart(2, '0') + '-' + String(dd).padStart(2, '0');
    var dn = C.num(k), e = entries[k], cell = el('button', 'cell'), day = el('div', 'day');
    var isP = !!(e && e.period), w = a.last ? C.windowOf(a, dn) : null, pred = a.last && !isP && dn >= t && C.inPredicted(a, dn);
    var fert = w && !isP && dn > (a.last ? a.last.end : 0);
    if (dn === t) day.classList.add('today');
    if (dn > t) day.classList.add('future');
    if (isP) day.classList.add('period'); else if (pred) day.classList.add('pred'); else if (fert) day.classList.add('fertile');
    day.appendChild(el('span', 'n', dd));
    var dots = el('div', 'dots');
    if (isP) dots.appendChild(el('i', 'dot p'));
    if (fert) dots.appendChild(el('i', w.ov === dn ? 'dot o' : 'dot f'));
    if (e && e.sex) dots.appendChild(el('i', 'dot s'));
    day.appendChild(dots);
    if (e && e.mood) day.appendChild(el('span', 'mood', MOOD_EMOJI[e.mood] || ''));
    if (remindersOf(e).length) day.appendChild(el('span', 'bell', '🔔'));
    if (window.PL && PL.planosDe(k).length) day.appendChild(el('span', 'plano', '💞'));
    cell.appendChild(day);
    cell.setAttribute('aria-label', dd + ' de ' + MESES[view.m]);
    cell.onclick = function () { openDay(k); };
    g.appendChild(cell);
  })(dd);
}

function renderTips(a, t, fase, hoje) {
  var box = $('tips'), nivel = hoje.cramps && hoje.cramps !== 'nenhuma' ? hoje.cramps : null;
  if (!nivel && fase !== 'menstruacao' && fase !== 'tpm') { box.hidden = true; return; }
  box.hidden = false; box.textContent = '';
  box.appendChild(el('h3', null, nivel ? '💜 Para aliviar a cólica ' + nivel : fase === 'tpm' ? '💜 Cuidados para os dias de TPM' : '💜 Cuidados para esses dias'));
  var lista = nivel ? DICAS[nivel] : fase === 'tpm'
    ? ['Sono em dia e menos cafeína ajudam no humor.', 'Atividade física leve reduz inchaço e irritação.', 'Prefira refeições leves e beba bastante água.', 'Paciência e carinho em dobro. 💕']
    : DICAS.leve;
  var ul = el('ul'); lista.forEach(function (x) { ul.appendChild(el('li', null, x)); }); box.appendChild(ul);
}

function renderStats(a) {
  var box = $('stats'); box.textContent = '';
  box.appendChild(el('h3', null, '📊 O ciclo dela'));
  var row = el('div', 'stat-row');
  function stat(v, l) { var s = el('div', 'stat'); s.appendChild(el('b', null, v)); s.appendChild(el('small', null, l)); row.appendChild(s); }
  stat(a.cycleLen + (a.spread ? ' ±' + a.spread : ''), 'dias de ciclo');
  stat(a.periodLen, 'dias de menstruação');
  stat(a.cycleDay && a.cycleDay <= 90 ? a.cycleDay + 'º' : '--', 'dia do ciclo');
  box.appendChild(row);
  var msg;
  if (!a.last) msg = 'Marque no calendário os dias da última menstruação. Enquanto não houver registros suficientes, o app usa a média padrão (ciclo de 28 dias, 5 de menstruação).';
  else if (!a.cyclesUsed) msg = 'Ainda usando o ciclo padrão de 28 dias. A partir da segunda menstruação registrada, o app passa a calcular o ciclo real dela.';
  else msg = 'Calculado com ' + (a.cyclesUsed === 1 ? 'o último ciclo registrado' : 'os últimos ' + a.cyclesUsed + ' ciclos registrados') + ', dando mais peso aos recentes. A previsão se ajusta a cada novo registro.';
  box.appendChild(el('p', 'note', msg));
}

/* ---------- água ---------- */
function fmtMl(n) { return Number(n || 0).toLocaleString('pt-BR') + ' ml'; }
function waterVal(d, p) { var w = water[d]; return (w && w[p]) || 0; }
var flushT;
function scheduleFlush() { clearTimeout(flushT); flushT = setTimeout(function () { flush(); }, 900); }
function setWater(d, p, ml) {
  ml = Math.max(0, Math.min(10000, ml));
  (water[d] = water[d] || {})[p] = ml;
  if (cfg) pendingWater[d + '|' + p] = ml;
  store.set('water', water); store.set('pendingWater', pendingWater);
  scheduleFlush();
}
function choosePerson(box) {
  box.appendChild(el('p', 'note', 'Quem usa este celular? Assim cada um registra a própria água e vê a do outro.'));
  var r = el('div', 'row'); r.style.marginTop = '8px';
  people.forEach(function (pp, i) {
    var b = el('button', 'toggle' + (me === i ? ' on' : ''), pp.name);
    b.onclick = function () {
      me = i; store.set('me', me); if (window.PL) PL.trocouPessoa(); render();
      if ($('cfgOv').classList.contains('open')) openCfg();
      if ($('dayOv').classList.contains('open')) drawDay();
      toast('Este celular é de ' + pp.name);
    };
    r.appendChild(b);
  });
  box.appendChild(r);
}
/* Garrafas de 500 ml: a meta vira garrafas e cada uma enche conforme a água anotada.
   Ex.: meta de 2 L = 4 garrafas; 750 ml = 1 cheia e 1 pela metade. Passou da meta, aparecem garrafas extras. */
var GARRAFA = 500, gSeq = 0;
var G_CORPO = 'M9 3h6v5c0 3 4 4 4 9v20a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4V17c0-5 4-6 4-9z';
function garrafas(box, v, goal, onSet, peq) {
  var caps = [], soma = 0;
  while (soma < goal) { caps.push(Math.min(GARRAFA, goal - soma)); soma += caps[caps.length - 1]; }
  var nMeta = caps.length;
  while (soma < v) { caps.push(GARRAFA); soma += GARRAFA; }
  var r = el('div', 'garrafas' + (peq ? ' peq' : '')), ini = 0;
  caps.forEach(function (cap, i) {
    var de = ini, ate = ini + cap, f = Math.max(0, Math.min(1, (v - de) / cap)); ini = ate;
    var id = 'gc' + (++gSeq), h = 29 * f, cls = 'gf' + (f >= 1 ? ' on' : f > 0 ? ' meio' : '') + (i >= nMeta ? ' extra' : '');
    var b = el(onSet ? 'button' : 'span', cls);
    b.innerHTML = '<svg viewBox="0 0 24 44" aria-hidden="true"><defs><clipPath id="' + id + '"><path d="' + G_CORPO + '"/></clipPath></defs>' +
      '<rect class="g-agua" clip-path="url(#' + id + ')" x="0" y="' + (41 - h).toFixed(1) + '" width="24" height="' + (h + 3).toFixed(1) + '"/>' +
      '<path class="g-vidro" d="' + G_CORPO + '"/><rect class="g-tampa" x="8.5" y="1" width="7" height="3.2" rx="1"/></svg>';
    if (cap < GARRAFA) b.appendChild(el('small', null, cap));
    if (onSet) {
      b.setAttribute('aria-label', 'Garrafa ' + (i + 1) + (cap < GARRAFA ? ' de ' + cap + ' ml' : '') + ': ' + Math.round(f * 100) + '% cheia');
      b.onclick = function () { onSet(v === ate ? de : ate); };
    }
    r.appendChild(b);
  });
  box.appendChild(r);
  return r;
}
function waterRows(box, d, onChange) {
  if (me == null) { choosePerson(box); return; }
  [me, 1 - me].forEach(function (p) {
    var v = waterVal(d, p), goal = people[p].goal, row = el('div', 'wrow');
    var top = el('div', 'wtop'), nm = el('div');
    nm.appendChild(el('b', null, people[p].name));
    if (p === me) nm.appendChild(el('span', 'you', 'você'));
    top.appendChild(nm); top.appendChild(el('span', 'wnum', fmtMl(v) + ' / ' + fmtMl(goal)));
    row.appendChild(top);
    garrafas(row, v, goal, p === me ? function (ml) { setWater(d, p, ml); onChange(); } : null, p !== me);
    if (v >= goal) row.appendChild(el('div', 'wdone', '🎉 Meta batida!'));
    if (p === me) {
      var bt = el('div', 'wbtns');
      var mn = el('button', 'wb', '− 100 ml'); mn.disabled = v <= 0;
      mn.onclick = function () { setWater(d, p, v - 100); onChange(); };
      var pl = el('button', 'wb', '+ 100 ml');
      pl.onclick = function () { setWater(d, p, v + 100); onChange(); };
      var gr = el('button', 'wb plus', '💧 + 500 ml');
      gr.onclick = function () { setWater(d, p, v + 500); onChange(); };
      bt.appendChild(mn); bt.appendChild(pl); bt.appendChild(gr); row.appendChild(bt);
    }
    box.appendChild(row);
  });
}
function renderWater(t) {
  var box = $('water'); box.textContent = '';
  var h = el('h3'); h.appendChild(document.createTextNode('💧 Água de hoje'));
  if (me != null) { var lk = el('button', 'linkb', 'Minha meta ✏️'); lk.onclick = openGoal; h.appendChild(lk); }
  box.appendChild(h);
  waterRows(box, C.key(t), render);
  if (me != null) box.appendChild(el('p', 'note', 'Cada garrafa tem 500 ml. Toque numa garrafa para marcar até ela.'));
  if (!cfg && me != null) box.appendChild(el('p', 'note', 'Conecte a planilha em ⚙︎ para ver a água do outro celular.'));
}
var goalT;
function setGoal(ml) {
  ml = Math.max(500, Math.min(6000, ml));
  people[me].goal = ml; store.set('people', people);
  if (cfg) { pendingGoal = ml; store.set('pendingGoal', ml); }
  clearTimeout(goalT); goalT = setTimeout(sendGoal, 900);
}
function sendGoal() {
  if (!cfg || pendingGoal == null || me == null) return Promise.resolve();
  var sent = pendingGoal;
  return apiPost({ a: 'person', p: me, goal: sent }).then(function (r) {
    if (!r.ok) throw 0;
    if (pendingGoal === sent) { pendingGoal = null; store.set('pendingGoal', null); }
  }).catch(function () {});
}
function openGoal() {
  var sh = $('cfgSheet'); sh.textContent = '';
  sh.appendChild(el('div', 'handle'));
  sh.appendChild(el('div', 's-title', 'Minha meta de água'));
  sh.appendChild(el('div', 's-sub', people[me].name + ', quanto você quer beber por dia?'));
  var g = people[me].goal, st = el('div', 'stepper');
  var mn = el('button', 'wb', '− 100'), pl = el('button', 'wb plus', '+ 100');
  mn.onclick = function () { setGoal(people[me].goal - 100); openGoal(); render(); };
  pl.onclick = function () { setGoal(people[me].goal + 100); openGoal(); render(); };
  st.appendChild(mn); st.appendChild(el('b', null, fmtMl(g))); st.appendChild(pl); sh.appendChild(st);
  var ch = el('div', 'chips');
  [1500, 2000, 2500, 3000, 3500].forEach(function (v) {
    var b = el('button', 'opt' + (g === v ? ' on' : ''), (v / 1000).toLocaleString('pt-BR') + ' L');
    b.onclick = function () { setGoal(v); openGoal(); render(); };
    ch.appendChild(b);
  });
  sh.appendChild(ch);
  var close = el('button', 'save', 'Pronto'); close.onclick = closeAll; sh.appendChild(close);
  $('cfgOv').classList.add('open');
}

/* ---------- lembretes ---------- */
function remindersOf(e) {
  if (!e) return [];
  if (e.reminders) return e.reminders;
  return e.note ? [{ t: '', txt: e.note }] : [];     // observação antiga vira lembrete
}
function renderRem(t) {
  var box = $('rem'), itens = [], agora = new Date();
  var hm = String(agora.getHours()).padStart(2, '0') + ':' + String(agora.getMinutes()).padStart(2, '0');
  for (var d = t; d <= t + 7; d++) {
    var k = C.key(d);
    remindersOf(entries[k]).slice().sort(function (a, b) { return (a.t || '99') < (b.t || '99') ? -1 : 1; })
      .forEach(function (r) { itens.push({ d: d, k: k, r: r }); });
  }
  if (!itens.length) { box.hidden = true; return; }
  box.hidden = false; box.textContent = '';
  box.appendChild(el('h3', null, '📌 Próximos lembretes'));
  itens.slice(0, 6).forEach(function (it) {
    var dia = it.d === t ? 'Hoje' : it.d === t + 1 ? 'Amanhã'
      : new Date(it.d * 86400000).toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric', timeZone: 'UTC' });
    var b = el('button', 'rem-item' + (it.d === t && it.r.t && it.r.t < hm ? ' past' : ''));
    b.appendChild(el('span', 'when', dia + (it.r.t ? ' ' + it.r.t : '')));
    b.appendChild(el('span', null, it.r.txt));
    b.onclick = function () { openDay(it.k); };
    box.appendChild(b);
  });
  if (itens.length > 6) box.appendChild(el('p', 'note', '+ ' + (itens.length - 6) + ' no calendário'));
}

/* ---------- registro do dia ---------- */
var draft, draftKey, draftFuture;
function openDay(k) {
  draftKey = k; draftFuture = C.num(k) > C.today();
  var s = entries[k] || {};
  draft = {
    period: !!s.period, flow: s.flow || null, cramps: s.cramps || null, mood: s.mood || null, sex: !!s.sex,
    reminders: remindersOf(s).map(function (r) { return { t: r.t || '', txt: r.txt || '' }; })
  };
  $('daySheet').scrollTop = 0;
  drawDay(); $('dayOv').classList.add('open');
}
function drawReminders(sh) {
  sh.appendChild(el('div', 'sec', 'Lembretes 🔔'));
  sh.appendChild(el('p', 'help', 'Com horário, chega notificação nos dois celulares na hora marcada. Sem horário, fica só anotado.'));
  draft.reminders.forEach(function (r, i) {
    var row = el('div', 'lrow');
    var ti = el('input'); ti.type = 'time'; ti.value = r.t; ti.setAttribute('aria-label', 'Horário');
    ti.onchange = ti.oninput = function () { r.t = ti.value; };
    var tx = el('input'); tx.type = 'text'; tx.value = r.txt; tx.placeholder = 'Ex.: tomar remédio'; tx.maxLength = 120;
    tx.oninput = function () { r.txt = tx.value; };
    var x = el('button', 'lx', '✕'); x.setAttribute('aria-label', 'Remover lembrete');
    x.onclick = function () { draft.reminders.splice(i, 1); drawDay(); };
    row.appendChild(ti); row.appendChild(tx); row.appendChild(x); sh.appendChild(row);
  });
  if (draft.reminders.length < 10) {
    var add = el('button', 'addl', '+ Adicionar lembrete');
    add.onclick = function () {
      draft.reminders.push({ t: '', txt: '' }); drawDay();
      var ins = $('daySheet').querySelectorAll('.lrow input[type=text]'); if (ins.length) ins[ins.length - 1].focus();
    };
    sh.appendChild(add);
  }
}
function drawDay() {
  var sh = $('daySheet'), keep = sh.scrollTop; sh.textContent = '';
  var p = draftKey.split('-'), date = new Date(+p[0], +p[1] - 1, +p[2]);
  sh.appendChild(el('div', 'handle'));
  var titulo = date.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  sh.appendChild(el('div', 's-title', titulo.charAt(0).toUpperCase() + titulo.slice(1)));
  sh.appendChild(el('div', 's-sub', draftFuture ? 'Dia futuro: aqui dá para agendar lembretes 🔔' : 'Conte como foi o dia dela 💗'));

  function simNao(titulo, campo) {
    sh.appendChild(el('div', 'sec', titulo));
    var r = el('div', 'row');
    [['Sim', true], ['Não', false]].forEach(function (o) {
      var b = el('button', 'toggle' + (draft[campo] === o[1] ? ' on' : ''), o[0]);
      b.onclick = function () { draft[campo] = o[1]; if (campo === 'period' && !o[1]) draft.flow = null; drawDay(); };
      r.appendChild(b);
    });
    sh.appendChild(r);
  }
  function opcoes(titulo, campo, lista) {
    sh.appendChild(el('div', 'sec', titulo));
    var r = el('div', 'row tight');
    lista.forEach(function (v) {
      var b = el('button', 'opt' + (draft[campo] === v ? ' on' : ''), v.charAt(0).toUpperCase() + v.slice(1));
      b.onclick = function () { draft[campo] = draft[campo] === v ? null : v; if (campo === 'flow' && draft.flow) draft.period = true; drawDay(); };
      r.appendChild(b);
    });
    sh.appendChild(r);
  }
  if (!draftFuture) {
    simNao('Teve menstruação?', 'period');
    opcoes('Fluxo', 'flow', ['leve', 'moderado', 'intenso']);
    opcoes('Cólica', 'cramps', ['nenhuma', 'leve', 'moderada', 'forte']);
    if (draft.cramps && draft.cramps !== 'nenhuma') {
      var tip = el('div', 'tip'); tip.appendChild(document.createTextNode('💜 Sugestões para aliviar:'));
      var ul = el('ul'); DICAS[draft.cramps].forEach(function (x) { ul.appendChild(el('li', null, x)); }); tip.appendChild(ul); sh.appendChild(tip);
    }
    sh.appendChild(el('div', 'sec', 'Humor'));
    var r = el('div', 'row tight');
    MOODS.forEach(function (m) {
      var b = el('button', 'moodb' + (draft.mood === m.key ? ' on' : ''), m.emoji);
      b.appendChild(el('small', null, m.nome)); b.setAttribute('aria-label', m.nome);
      b.onclick = function () { draft.mood = draft.mood === m.key ? null : m.key; drawDay(); };
      r.appendChild(b);
    });
    sh.appendChild(r);
    simNao('Teve relação sexual?', 'sex');
    sh.appendChild(el('div', 'sec', 'Água 💧'));
    sh.appendChild(el('p', 'help', 'A água é salva na hora, sem precisar tocar em Salvar.'));
    waterRows(sh, draftKey, function () { drawDay(); render(); });
  }
  drawReminders(sh);
  if (window.PL) PL.secaoPlanos(sh, draftKey);

  var save = el('button', 'save', draftFuture ? 'Salvar lembretes' : 'Salvar registro'); save.onclick = saveDay; sh.appendChild(save);
  if (entries[draftKey]) {
    var del = el('button', 'ghost', draftFuture ? 'Apagar lembretes deste dia' : 'Apagar registro deste dia');
    del.onclick = function () { setEntry(draftKey, null); closeAll(); toast('Apagado'); }; sh.appendChild(del);
  }
  var cancel = el('button', 'ghost', 'Cancelar'); cancel.onclick = closeAll; sh.appendChild(cancel);
  sh.scrollTop = keep;
}
function saveDay() {
  var lem = draft.reminders.map(function (r) { return { t: r.t || '', txt: (r.txt || '').trim() }; }).filter(function (r) { return r.txt; });
  var e;
  if (draftFuture) e = lem.length ? { period: false, flow: null, cramps: null, mood: null, sex: false, reminders: lem } : null;
  else {
    var vazio = !draft.period && !draft.flow && !draft.cramps && !draft.mood && !draft.sex && !lem.length;
    e = vazio ? null : { period: draft.period, flow: draft.flow, cramps: draft.cramps, mood: draft.mood, sex: draft.sex, reminders: lem };
  }
  var tinha = !!entries[draftKey];
  setEntry(draftKey, e); closeAll();
  toast(e ? (draftFuture ? 'Lembretes salvos 🔔' : 'Registro salvo 💕') : tinha ? 'Apagado' : 'Nada para salvar');
}
function setEntry(k, e) {
  if (e) entries[k] = e; else delete entries[k];
  if (cfg) pending[k] = 1;
  persist(); render(); flush();
}
function closeAll() { $('dayOv').classList.remove('open'); $('cfgOv').classList.remove('open'); if (window.PL) PL.fechar(); }

/* ---------- sincronização (Planilha Google via Apps Script) ---------- */
function apiGet(q) { return fetch(cfg.url + '?k=' + encodeURIComponent(cfg.key) + '&' + q + '&t=' + Date.now()).then(function (r) { return r.json(); }); }
function apiPost(body) {
  body.k = cfg.key;
  return fetch(cfg.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) }).then(function (r) { return r.json(); });
}
var flushing = false;
function flush() {
  if (!cfg || flushing) return Promise.resolve();
  var goalP = sendGoal();
  var keys = Object.keys(pending), wkeys = Object.keys(pendingWater);
  if (!keys.length && !wkeys.length) return goalP;
  flushing = true;
  var sentE = {}, sentW = {};
  var items = keys.map(function (k) { sentE[k] = JSON.stringify(entries[k] || null); return { date: k, entry: entries[k] || null }; });
  var wl = wkeys.map(function (k) { var q = k.split('|'); sentW[k] = pendingWater[k]; return { date: q[0], p: +q[1], ml: pendingWater[k] }; });
  return apiPost({ a: 'save', items: items, water: wl }).then(function (r) {
    if (!r.ok) throw new Error(r.error || 'erro');
    keys.forEach(function (k) { if (JSON.stringify(entries[k] || null) === sentE[k]) delete pending[k]; });
    wkeys.forEach(function (k) { if (pendingWater[k] === sentW[k]) delete pendingWater[k]; });
    syncState = 'ok'; persist();
  }).catch(function () { syncState = 'err'; }).then(function () {
    flushing = false; render();
    if (syncState === 'ok' && (Object.keys(pending).length || Object.keys(pendingWater).length)) scheduleFlush();
  });
}
function pull() {
  if (!cfg) return Promise.resolve();
  if (window.PL) PL.sync();
  return flush().then(function () { return apiGet('a=all'); }).then(function (r) {
    if (!r.ok) throw new Error(r.error || 'erro');
    var novo = r.entries || {};
    Object.keys(pending).forEach(function (k) { if (entries[k]) novo[k] = entries[k]; else delete novo[k]; });
    entries = novo;
    var nw = r.water || {};
    Object.keys(pendingWater).forEach(function (k) { var q = k.split('|'); (nw[q[0]] = nw[q[0]] || {})[q[1]] = pendingWater[k]; });
    water = nw; store.set('water', water);
    if (r.people && r.people.length === 2) {
      people = r.people;
      if (pendingGoal != null && me != null) people[me].goal = pendingGoal;
      store.set('people', people);
    }
    if (r.vapid) { vapid = r.vapid; store.set('vapid', vapid); }
    syncState = 'ok'; persist(); render();
  }).catch(function () { syncState = 'err'; render(); });
}

/* ---------- notificações ---------- */
function b64ToBytes(s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; var raw = atob(s), out = new Uint8Array(raw.length); for (var i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i); return out; }
function pushSupported() { return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window; }
function checkPush() {
  if (!pushSupported()) return Promise.resolve(false);
  return navigator.serviceWorker.getRegistration().then(function (reg) { return reg ? reg.pushManager.getSubscription() : null; }).then(function (s) { pushOn = !!s; return pushOn; }).catch(function () { return false; });
}
function enablePush() {
  if (!cfg) { toast('Conecte a planilha primeiro'); return; }
  if (!pushSupported()) { toast('Instale o app na tela inicial para ativar as notificações'); return; }
  if (!vapid) { toast('Sincronizando... tente de novo em instantes'); pull(); return; }
  Notification.requestPermission().then(function (perm) {
    if (perm !== 'granted') throw new Error('Permissão negada nas configurações do celular');
    return navigator.serviceWorker.ready;
  }).then(function (reg) {
    return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(vapid) });
  }).then(function (sub) {
    var nome = /iphone|ipad/i.test(navigator.userAgent) ? 'iPhone' : /android/i.test(navigator.userAgent) ? 'Android' : 'Computador';
    return apiPost({ a: 'sub', sub: sub.toJSON(), device: nome, site: location.origin + location.pathname });
  }).then(function (r) {
    if (!r.ok) throw new Error(r.error || 'erro');
    pushOn = true; toast('Notificações ativadas 🔔'); openCfg();
  }).catch(function (e) { toast('Não deu: ' + e.message); });
}
function testPush() { apiPost({ a: 'test' }).then(function (r) { toast(r.ok ? 'Teste enviado para ' + C.plural(r.sent, 'aparelho', 'aparelhos') : 'Erro: ' + r.error); }).catch(function () { toast('Sem conexão'); }); }

/* ---------- configurações ---------- */
function codigo() { return 'PC1.' + btoa(unescape(encodeURIComponent(JSON.stringify({ u: cfg.url, k: cfg.key })))); }
function openCfg() {
  var sh = $('cfgSheet'); sh.textContent = '';
  sh.appendChild(el('div', 'handle'));
  sh.appendChild(el('div', 's-title', 'Configurações'));
  sh.appendChild(el('div', 's-sub', 'Sincronização, notificações e previsão do tempo'));

  sh.appendChild(el('div', 'sec', '☁️ Sincronização do casal'));
  if (cfg) {
    sh.appendChild(el('span', 'pill ok', 'Conectado à planilha'));
    sh.appendChild(el('p', 'help', 'Para conectar o outro celular, copie o código e cole nesta mesma tela no app dele(a).'));
    var cp = el('button', 'btn2', 'Copiar código de conexão');
    cp.onclick = function () { var c = codigo(); (navigator.clipboard ? navigator.clipboard.writeText(c) : Promise.reject()).then(function () { toast('Código copiado'); }).catch(function () { window.prompt('Copie o código:', c); }); };
    sh.appendChild(cp);
    var sy = el('button', 'btn2', 'Sincronizar agora'); sy.onclick = function () { pull().then(function () { toast(syncState === 'ok' ? 'Sincronizado' : 'Sem conexão'); }); }; sh.appendChild(sy);
    var off = el('button', 'ghost', 'Desconectar este celular');
    off.onclick = function () { if (confirm('Desconectar? Os registros continuam na planilha.')) { cfg = null; pending = {}; pendingWater = {}; pendingGoal = null; store.set('pendingGoal', null); store.set('cfg', null); persist(); render(); openCfg(); } };
    sh.appendChild(off);
  } else {
    sh.appendChild(el('span', 'pill', 'Dados só neste celular'));
    sh.appendChild(el('p', 'help', 'Cole o código de conexão recebido do outro celular, ou o link do Apps Script e a senha.'));
    var i1 = el('input'); i1.type = 'text'; i1.placeholder = 'Código (PC1...) ou link do Apps Script'; i1.autocapitalize = 'off'; i1.style.marginTop = '8px'; sh.appendChild(i1);
    var i2 = el('input'); i2.type = 'password'; i2.placeholder = 'Senha (se usou o link)'; i2.style.marginTop = '8px'; sh.appendChild(i2);
    var go = el('button', 'btn2', 'Conectar');
    go.onclick = function () {
      var v = i1.value.trim(), novo;
      try {
        if (v.indexOf('PC1.') === 0) { var o = JSON.parse(decodeURIComponent(escape(atob(v.slice(4))))); novo = { url: o.u, key: o.k }; }
        else novo = { url: v, key: i2.value.trim() };
        if (!/^https:\/\/script\.google\.com\/.+\/exec$/.test(novo.url) || !novo.key) throw 0;
      } catch (e) { toast('Código ou link inválido'); return; }
      var locais = entries; cfg = novo; go.disabled = true; go.textContent = 'Conectando...';
      apiGet('a=all').then(function (r) {
        if (!r.ok) throw new Error(r.error);
        store.set('cfg', cfg);
        Object.keys(locais).forEach(function (k) { if (!(r.entries || {})[k]) pending[k] = 1; });   // envia o que já existia aqui
        Object.keys(water).forEach(function (d) { [0, 1].forEach(function (q) { if (water[d][q] && !((r.water || {})[d] || {})[q]) pendingWater[d + '|' + q] = water[d][q]; }); });
        return pull();
      }).then(function () { toast('Conectado 💕'); openCfg(); })
        .catch(function (e) { cfg = null; go.disabled = false; go.textContent = 'Conectar'; toast(e && e.message === 'senha' ? 'Senha incorreta' : 'Não foi possível conectar'); });
    };
    sh.appendChild(go);
  }

  sh.appendChild(el('div', 'sec', '👤 Quem usa este celular'));
  choosePerson(sh);
  if (me != null) { var gb = el('button', 'btn2', 'Minha meta de água: ' + fmtMl(people[me].goal)); gb.onclick = openGoal; sh.appendChild(gb); }

  if (window.PL) PL.secaoConfig(sh);

  sh.appendChild(el('div', 'sec', '🔔 Notificações'));
  sh.appendChild(el('p', 'help', '7h: previsão do tempo (máxima, mínima e chance de chuva). 20h: dias para a menstruação e para o período fértil. Lembretes: no horário marcado.'));
  var st = el('span', 'pill' + (pushOn ? ' ok' : ''), pushOn ? 'Ativadas neste celular' : 'Desativadas neste celular'); st.style.marginTop = '8px'; sh.appendChild(st);
  if (!pushOn) { var on = el('button', 'btn2', 'Ativar notificações neste celular'); on.onclick = enablePush; sh.appendChild(on); }
  else { var te = el('button', 'btn2', 'Enviar notificação de teste'); te.onclick = testPush; sh.appendChild(te); }
  if (!pushSupported()) sh.appendChild(el('p', 'help', 'Neste navegador as notificações não estão disponíveis. No iPhone, instale o app pela opção "Adicionar à Tela de Início" (iOS 16.4 ou mais novo) e abra por lá.'));

  sh.appendChild(el('div', 'sec', '☀️ Previsão do tempo'));
  sh.appendChild(el('span', 'pill', 'Local: ' + loc.name));
  var gl = el('button', 'btn2', 'Usar a localização deste celular');
  gl.onclick = function () {
    if (!navigator.geolocation) { toast('Localização indisponível'); return; }
    navigator.geolocation.getCurrentPosition(function (p) { loc = { lat: +p.coords.latitude.toFixed(3), lon: +p.coords.longitude.toFixed(3), name: 'Sua região' }; store.set('loc', loc); mirror(); loadWeather(); openCfg(); toast('Local atualizado'); }, function () { toast('Não foi possível obter a localização'); });
  };
  sh.appendChild(gl);
  if (loc.name !== 'Curitiba') { var cw = el('button', 'ghost', 'Voltar para Curitiba'); cw.onclick = function () { loc = { lat: -25.43, lon: -49.27, name: 'Curitiba' }; store.set('loc', loc); mirror(); loadWeather(); openCfg(); }; sh.appendChild(cw); }

  var close = el('button', 'save', 'Fechar'); close.onclick = closeAll; sh.appendChild(close);
  $('cfgOv').classList.add('open');
}

function loadWeather() {
  var c = store.get('wx', null), hoje = C.key(C.today());
  if (c && c.day === hoje && c.lat === loc.lat) { weather = c.w; render(); }
  C.fetchWeather(loc.lat, loc.lon).then(function (w) { if (w) { weather = w; store.set('wx', { day: hoje, lat: loc.lat, w: w }); render(); } else if (!weather) $('c3u').textContent = 'indisponível'; })
    .catch(function () { if (!weather) $('c3u').textContent = 'sem conexão'; });
}

/* ---------- eventos ---------- */
$('prev').onclick = function () { view.m--; if (view.m < 0) { view.m = 11; view.y--; } render(); };
$('next').onclick = function () { view.m++; if (view.m > 11) { view.m = 0; view.y++; } render(); };
$('fab').onclick = function () { openDay(C.key(C.today())); };
$('gear').onclick = function () { checkPush().then(openCfg); };
$('banner').onclick = function () { store.set('hideInstall', true); render(); };
document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeAll(); });
['dayOv', 'cfgOv'].forEach(function (id) { $(id).addEventListener('click', function (e) { if (e.target === $(id)) closeAll(); }); });
document.addEventListener('visibilitychange', function () { if (!document.hidden) { render(); pull(); loadWeather(); } });
window.addEventListener('online', function () { pull(); });
setInterval(render, 60000);     // troca a frase quando muda o turno
setInterval(function () { if (!document.hidden) pull(); }, 90000);   // traz a água do outro celular

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  var tinhaSw = !!navigator.serviceWorker.controller, trocar = false;
  navigator.serviceWorker.register('sw.js').catch(function () {});
  // versão nova: recarrega só quando o app estiver em segundo plano, para não atrapalhar quem está digitando
  navigator.serviceWorker.addEventListener('controllerchange', function () { if (tinhaSw) trocar = true; tinhaSw = true; });
  document.addEventListener('visibilitychange', function () { if (document.hidden && trocar) location.reload(); });
}

/* Lembrete criado por um plano do casal: usa os mesmos lembretes do calendário (e as mesmas notificações). */
function lembretePlano(antigo, novo) {
  function troca(k, fn) {
    var e = Object.assign({ period: false, flow: null, cramps: null, mood: null, sex: false }, entries[k] || {});
    e.reminders = fn(remindersOf(entries[k]).slice()); delete e.note;
    var vazio = !e.period && !e.flow && !e.cramps && !e.mood && !e.sex && !e.reminders.length;
    setEntry(k, vazio ? null : e);
  }
  if (antigo && novo && antigo.k === novo.k && antigo.t === novo.t && antigo.txt === novo.txt) return;
  if (antigo && entries[antigo.k]) troca(antigo.k, function (l) { return l.filter(function (r) { return !(r.t === antigo.t && r.txt === antigo.txt); }); });
  if (novo) troca(novo.k, function (l) { l.push({ t: novo.t, txt: novo.txt }); return l; });
}

window.MQ = {
  el: el, toast: toast, store: store, apiPost: apiPost, render: render, openDay: openDay, openCfg: openCfg, closeAll: closeAll,
  choosePerson: choosePerson, waterVal: waterVal, setWater: setWater, fmtMl: fmtMl, garrafas: garrafas, lembretePlano: lembretePlano,
  cfg: function () { return cfg; }, me: function () { return me; }, people: function () { return people; }
};
document.addEventListener('DOMContentLoaded', function () { render(); mirror(); loadWeather(); pull(); checkPush(); });
})();
