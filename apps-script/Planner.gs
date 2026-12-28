/* Mon Quotidien — servidor do planner (planos do casal + área individual).
   Fica num arquivo separado e NÃO altera nada do código do ciclo.

   Instalação (uma vez):
   1) No projeto do Apps Script, crie um arquivo chamado Planner e cole tudo isto.
   2) No código que já existe, na primeira linha DENTRO de "function doPost(e) {", cole:
          var pl = plannerPost(e); if (pl) return pl;
   3) Escolha a função "configurarPlanner", clique em Executar e autorize.
   4) Implantar > Gerenciar implantações > lápis > Versão: Nova versão > Implantar.
      (assim o endereço continua o mesmo) */

var PL_ABA = 'Planner';
var PL_ACOES = { pl: plSync_, plst: plStatus_, plpin: plTrocarSenha_, plup: plEnviarArquivo_, pldown: plBaixarArquivo_ };

function configurarPlanner() {
  plAba_(); plPasta_();
  Logger.log('Pronto! Agora: Implantar > Gerenciar implantações > lápis > Nova versão > Implantar.');
}
// Esqueceu a senha? Execute a função da pessoa e crie outra senha no app.
function apagarSenhaAlberto() { plProps_().deleteProperty('pl_pin_0'); }
function apagarSenhaMarjory() { plProps_().deleteProperty('pl_pin_1'); }

function plannerPost(e) {
  var b;
  try { b = JSON.parse(e.postData.contents); } catch (x) { return null; }
  if (!b || !Object.prototype.hasOwnProperty.call(PL_ACOES, b.a)) return null;   // não é do planner
  var r;
  try {
    r = plChaveOk_(b.k) ? PL_ACOES[b.a](b) : { ok: false, error: 'senha' };
  } catch (err) { r = { ok: false, error: String((err && err.message) || err) }; }
  r.pl = 1;
  return ContentService.createTextOutput(JSON.stringify(r)).setMimeType(ContentService.MimeType.JSON);
}

/* ---------- acesso ---------- */
function plProps_() { return PropertiesService.getScriptProperties(); }
function plHash_(s) {
  return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8));
}
// A senha de conexão é conferida pelo próprio código do ciclo, que já sabe validá-la.
function plChaveOk_(k) {
  if (!k) return false;
  var c = CacheService.getScriptCache(), id = 'plk_' + plHash_(String(k));
  if (c.get(id)) return true;
  var r = JSON.parse(doGet({ parameter: { k: String(k), a: 'all' }, parameters: { k: [String(k)], a: ['all'] } }).getContent());
  if (!r.ok) return false;
  c.put(id, '1', 3600);
  return true;
}
function plPessoa_(p) { return p === 0 || p === 1; }
function plStatus_() {
  var pr = plProps_();
  return { ok: true, hasPin: [!!pr.getProperty('pl_pin_0'), !!pr.getProperty('pl_pin_1')] };
}
// Confere a senha individual. Na primeira vez da pessoa, a senha enviada passa a valer.
function plSenha_(p, pin) {
  if (!plPessoa_(p) || !pin) throw new Error('pin');
  var pr = plProps_(), c = CacheService.getScriptCache(), salva = pr.getProperty('pl_pin_' + p), h = plHash_('mq' + p + '|' + pin);
  if (!salva) { pr.setProperty('pl_pin_' + p, h); return; }
  var erros = Number(c.get('pl_err_' + p) || 0);
  if (erros >= 8) throw new Error('bloqueado');
  if (salva !== h) { c.put('pl_err_' + p, String(erros + 1), 600); throw new Error('pin'); }
}
function plTrocarSenha_(b) {
  plSenha_(b.p, b.pin);
  if (!b.novo) throw new Error('pin');
  plProps_().setProperty('pl_pin_' + b.p, plHash_('mq' + b.p + '|' + b.novo));
  return { ok: true };
}
// 'c' = do casal; '0' e '1' = só da própria pessoa, sempre com a senha dela.
function plEscopo_(b) {
  var s = String(b.s);
  if (s === 'c') return s;
  if (s !== String(b.p)) throw new Error('acesso');
  plSenha_(b.p, b.pin);
  return s;
}

/* ---------- dados ---------- */
function plPlanilha_() {
  var ss = SpreadsheetApp.getActive();
  if (ss) return ss;
  var id = plProps_().getProperty('pl_planilha');
  if (id) return SpreadsheetApp.openById(id);
  ss = SpreadsheetApp.create('Mon Quotidien - Planner');
  plProps_().setProperty('pl_planilha', ss.getId());
  return ss;
}
function plAba_() {
  var ss = plPlanilha_(), sh = ss.getSheetByName(PL_ABA);
  if (!sh) {
    sh = ss.insertSheet(PL_ABA);
    sh.getRange('A:B').setNumberFormat('@'); sh.getRange('D:D').setNumberFormat('@');
    sh.getRange(1, 1, 1, 4).setValues([['quem', 'id', 'alterado', 'dados']]);
    sh.setFrozenRows(1);
  }
  return sh;
}
function plSync_(b) {
  var escopos = ['c'];
  if (plPessoa_(b.p) && b.pin) { plSenha_(b.p, b.pin); escopos.push(String(b.p)); }
  var pr = plProps_(), desde = b.since || {}, docs = b.docs || [], rej = [], ts = {}, saida = [], conf = [], salvos = {};
  var trava = LockService.getScriptLock(); trava.waitLock(20000);
  try {
    escopos.forEach(function (s) { ts[s] = Number(pr.getProperty('pl_ts_' + s) || 0); });
    var precisa = docs.length || escopos.some(function (s) { return ts[s] > Number(desde[s] || 0); });
    if (precisa) {
      var sh = plAba_(), ult = sh.getLastRow();
      var linhas = ult > 1 ? sh.getRange(2, 1, ult - 1, 4).getValues() : [], mapa = {}, enviados = {}, novas = [];
      linhas.forEach(function (l, i) { mapa[l[0] + '|' + l[1]] = i; });
      docs.forEach(function (d) {
        var s = String(d.s), id = String(d.id), k = s + '|' + id, txt = d.d == null ? '' : JSON.stringify(d.d);
        if (escopos.indexOf(s) < 0 || !id || id.length > 80 || txt.length > 48000) { rej.push(k); return; }
        // alterado por outro aparelho desde a última leitura deste: devolve para o app juntar as duas versões
        if (k in mapa) {
          var at = linhas[mapa[k]];
          if (Number(at[2]) > Number(d.b || 0) && at[3] !== txt) {
            enviados[k] = 1; conf.push({ s: s, id: id, d: at[3] ? JSON.parse(at[3]) : null, t: Number(at[2]) }); return;
          }
        }
        var quando = ts[s] = Math.max(ts[s] + 1, Date.now());
        enviados[k] = 1; salvos[k] = quando;
        if (k in mapa) {
          var i = mapa[k];
          if (!txt) plApagarArquivoDe_(linhas[i][3], s);
          linhas[i][2] = quando; linhas[i][3] = txt;
          if (i < ult - 1) sh.getRange(i + 2, 3, 1, 2).setValues([[quando, txt]]);
        } else if (txt) { mapa[k] = linhas.length; var nova = [s, id, quando, txt]; linhas.push(nova); novas.push(nova); }
      });
      if (novas.length) sh.getRange(Math.max(ult, 1) + 1, 1, novas.length, 4).setValues(novas);
      escopos.forEach(function (s) { pr.setProperty('pl_ts_' + s, String(ts[s])); });
      linhas.forEach(function (l) {
        var s = String(l[0]);
        if (escopos.indexOf(s) < 0 || enviados[s + '|' + l[1]] || Number(l[2]) <= Number(desde[s] || 0)) return;
        saida.push({ s: s, id: String(l[1]), d: l[3] ? JSON.parse(l[3]) : null, t: Number(l[2]) });
      });
    }
  } finally { trava.releaseLock(); }
  return { ok: true, docs: saida, ts: ts, rej: rej, conf: conf, salvos: salvos };
}

/* ---------- arquivos (pasta privada no Google Drive) ---------- */
function plPasta_() {
  var id = plProps_().getProperty('pl_pasta');
  if (id) { try { var f = DriveApp.getFolderById(id); if (!f.isTrashed()) return f; } catch (e) {} }
  var nova = DriveApp.createFolder('Mon Quotidien - Arquivos');
  plProps_().setProperty('pl_pasta', nova.getId());
  return nova;
}
function plEnviarArquivo_(b) {
  var s = plEscopo_(b), blob = Utilities.newBlob(Utilities.base64Decode(b.b64), b.mime || 'application/octet-stream', b.name || 'arquivo');
  var f = plPasta_().createFile(blob);
  f.setDescription('mq:' + s);
  return { ok: true, fid: f.getId() };
}
function plArquivo_(fid, s) {
  var f = DriveApp.getFileById(String(fid));
  if (f.getDescription() !== 'mq:' + s) throw new Error('acesso');
  return f;
}
function plBaixarArquivo_(b) {
  var s = plEscopo_(b), blob = plArquivo_(b.fid, s).getBlob();
  return { ok: true, mime: blob.getContentType(), b64: Utilities.base64Encode(blob.getBytes()) };
}
function plApagarArquivoDe_(txt, s) {
  try { var d = JSON.parse(txt); if (d && d.fid) plArquivo_(d.fid, s).setTrashed(true); } catch (e) {}
}
