/* ============================================================
   T-04 钢筋锚固与搭接长度  ·  GB 50010-2010 / 22G101-1
   ============================================================ */
(function () {
  'use strict';
  var CE = window.CE;

  var FT = {
    20: 1.10, 25: 1.27, 30: 1.43, 35: 1.57, 40: 1.71,
    45: 1.80, 50: 1.89, 55: 1.96, 60: 2.04
  };
  var FY = { HPB300: 270, HRB400: 360, HRB500: 435 };
  var ALPHA = { HPB300: 0.16, HRB400: 0.14, HRB500: 0.14 };
  var ZAE = { '0': 1.00, '1': 1.15, '2': 1.15, '3': 1.05, '4': 1.00 };
  var ZL = { '25': 1.2, '50': 1.4, '100': 1.6 };
  var SEIS_TXT = { '0': '非抗震', '1': '一级', '2': '二级', '3': '三级', '4': '四级' };
  var DIAS = [12, 14, 16, 18, 20, 22, 25, 28, 32];

  function state() {
    return {
      grade: parseFloat(CE.byId('f_conc').value),
      steel: CE.byId('f_steel').value,
      d: CE.num(CE.byId('f_d').value, 20),
      seis: CE.byId('f_seis').value,
      cover: parseFloat(CE.byId('f_cover').value) || 0,
      lap: CE.byId('f_lap').value,
      d25: CE.byId('cb_d25').checked,
      epoxy: CE.byId('cb_epoxy').checked,
      disturb: CE.byId('cb_disturb').checked
    };
  }

  function calcOne(s, d) {
    var ft = FT[s.grade], fy = FY[s.steel];
    var lab = ALPHA[s.steel] * fy / ft * d;

    var other = 1;
    if (s.d25 && d > 25) other *= 1.10;
    if (s.epoxy) other *= 1.25;
    if (s.disturb) other *= 1.10;

    // 保护层 0.8 / 0.7 不与其它修正系数连乘
    var zetaA = s.cover > 0 ? s.cover : other;
    var la = Math.max(Math.ceil(zetaA * lab), 200);

    var zae = ZAE[s.seis];
    var laE = Math.ceil(zae * la);

    var zl = ZL[s.lap];
    var ll = Math.max(Math.ceil(zl * la), 300);
    var llE = Math.max(Math.ceil(zl * laE), 300);

    return {
      d: d, ft: ft, fy: fy, alpha: ALPHA[s.steel], lab: lab, other: other,
      zetaA: zetaA, la: la, zae: zae, laE: laE, zl: zl, ll: ll, llE: llE
    };
  }

  function render() {
    var s = state();
    var r = calcOne(s, s.d);
    var seismic = r.zae !== 1;

    CE.byId('hero-num').textContent = seismic ? r.laE : r.la;
    CE.byId('hero-label').textContent = seismic
      ? '抗震锚固长度 laE（' + SEIS_TXT[s.seis] + '）'
      : '锚固长度 la（非抗震）';

    var kv = '';
    kv += CE.row('基本锚固长度', CE.fmt(r.lab, 1), 'mm', '', 'l<sub>ab</sub>');
    kv += CE.row('修正系数', CE.fmt(r.zetaA, 2), '', '', 'ζ<sub>a</sub>');
    kv += CE.row('锚固长度', r.la, 'mm', '', 'l<sub>a</sub>');
    if (seismic) {
      kv += CE.row('抗震修正', CE.fmt(r.zae, 2), '', '', 'ζ<sub>aE</sub>');
      kv += CE.row('抗震锚固长度', r.laE, 'mm', 'hi', 'l<sub>aE</sub>');
    }
    kv += CE.row('搭接修正', CE.fmt(r.zl, 1), '', '', 'ζ<sub>l</sub>');
    kv += CE.row('搭接长度', seismic ? r.llE : r.ll, 'mm', 'hi', seismic ? 'l<sub>lE</sub>' : 'l<sub>l</sub>');
    if (seismic) kv += CE.row('非抗震搭接 ll', r.ll, 'mm');
    CE.byId('out-kv').innerHTML = kv;

    // 直径表
    var rows = '';
    DIAS.forEach(function (d) {
      var x = calcOne(s, d);
      var on = d === s.d;
      rows += '<tr' + (on ? ' class="is-total"' : '') + '><td>Φ' + d + '</td><td>' +
        CE.fmt(x.lab, 0) + '</td><td>' + x.la + '</td><td>' + x.laE + '</td><td>' + x.llE + '</td></tr>';
    });
    CE.byId('out-table').innerHTML =
      '<table class="data-table"><thead><tr><th>直径</th><th>lab</th><th>la</th><th>laE</th><th>llE</th></tr></thead><tbody>' +
      rows + '</tbody></table>';

    // 提示
    var msgs = [{ type: 'ok', html: 'la = ' + r.la + ' mm ≥ 200 mm；' + (seismic ? 'laE = ' + r.laE + ' mm' : '') + '，搭接长度 ' + (seismic ? r.llE : r.ll) + ' mm ≥ 300 mm。' }];
    if (s.d25 && s.d <= 25) msgs.push({ type: 'info', text: '当前直径未超过 25 mm，“d>25”修正项未生效（表中 Φ28 以上行已计入）。' });
    if (s.cover > 0 && r.other !== 1) msgs.push({ type: 'info', text: '已选用保护层修正系数 ' + CE.fmt(s.cover, 2) + '，按规范该项不与其它修正系数连乘。' });
    if (r.zetaA < 1) msgs.push({ type: 'info', text: '锚固长度被折减，须确保保护层厚度、箍筋约束与混凝土浇筑质量满足折减前提条件。' });
    if (s.steel === 'HPB300') msgs.push({ type: 'info', text: 'HPB300 光圆钢筋端部应设 180° 弯钩，本工具未计入弯钩长度。' });
    CE.messages(CE.byId('msgs'), msgs);

    // 公式
    var f = [];
    f.push('lab   = α · (fy / ft) · d');
    f.push('      = ' + r.alpha + ' × (' + r.fy + ' / ' + r.ft + ') × ' + r.d + ' = ' + CE.fmt(r.lab, 1) + ' mm');
    f.push('');
    f.push('ζa    = ' + (s.cover > 0
      ? CE.fmt(s.cover, 2) + '  （保护层修正，不与其它项连乘）'
      : CE.fmt(r.other, 2) + '  （' + [s.d25 && s.d > 25 ? 'd>25 ×1.10' : '', s.epoxy ? '涂层 ×1.25' : '', s.disturb ? '扰动 ×1.10' : ''].filter(Boolean).join('，') + (r.other === 1 ? '均为 1.00' : '') + '）'));
    f.push('la    = ζa · lab = ' + CE.fmt(r.zetaA, 2) + ' × ' + CE.fmt(r.lab, 1) + ' = ' + CE.fmt(r.zetaA * r.lab, 1) + ' mm  →  取 ' + r.la + ' mm（≥200）');
    if (seismic) {
      f.push('laE   = ζaE · la = ' + CE.fmt(r.zae, 2) + ' × ' + r.la + ' = ' + r.laE + ' mm');
    }
    f.push('ll    = ζl · l' + (seismic ? 'aE' : 'a') + ' = ' + CE.fmt(r.zl, 1) + ' × ' + (seismic ? r.laE : r.la) + ' = ' + (seismic ? r.llE : r.ll) + ' mm（≥300）');
    CE.byId('formula-out').textContent = f.join('\n');

    CE.byId('copy-src').textContent = [
      '【锚固长度】' + s.grade + ' 混凝土 / ' + s.steel + ' Φ' + s.d + ' / ' + SEIS_TXT[s.seis],
      'lab = ' + CE.fmt(r.lab, 0) + '，ζa = ' + CE.fmt(r.zetaA, 2) + '，la = ' + r.la + ' mm',
      (seismic ? 'laE = ' + r.laE + ' mm，' : '') + 'll = ' + (seismic ? r.llE : r.ll) + ' mm'
    ].join('\n');
  }

  CE.live(CE.byId('form'), render);
})();
