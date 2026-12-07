/* ============================================================
   T-07 桩基竖向承载力估算  ·  JGJ 94-2008
   ============================================================ */
(function () {
  'use strict';
  var CE = window.CE;

  var rowsEl = CE.byId('layer-rows');
  if (!rowsEl) return;

  var DEFAULT_LAYERS = [
    ['粉质黏土', 8, 40],
    ['黏土', 6, 55],
    ['中砂', 5, 70],
    ['圆砾', 3, 110]
  ];

  function makeRow(name, h, q) {
    var row = CE.$('#row-tpl').content.firstElementChild.cloneNode(true);
    var iName = row.querySelector('.l-name');
    var iH = row.querySelector('.l-h');
    var iQ = row.querySelector('.l-q');
    iName.value = name; iH.value = h; iQ.value = q;
    // 同步为默认值，便于表单重置
    iName.setAttribute('value', name);
    iH.setAttribute('value', h);
    iQ.setAttribute('value', q);
    row.querySelector('.row-del').addEventListener('click', function () {
      if (rowsEl.querySelectorAll('[data-row]').length <= 1) return;
      row.remove();
      calc();
    });
    return row;
  }

  function buildDefaults() {
    rowsEl.innerHTML = '';
    DEFAULT_LAYERS.forEach(function (l) { rowsEl.appendChild(makeRow(l[0], l[1], l[2])); });
  }

  function readRows() {
    return Array.prototype.map.call(rowsEl.querySelectorAll('[data-row]'), function (row) {
      return {
        el: row,
        name: row.querySelector('.l-name').value || '土层',
        h: CE.num(row.querySelector('.l-h').value, 0),
        q: CE.num(row.querySelector('.l-q').value, 0)
      };
    });
  }

  function calc() {
    var d = CE.num(CE.byId('f_d').value, 800) / 1000;
    var qpk = CE.num(CE.byId('f_qpk').value, 0);
    var bp = Math.max(1, CE.num(CE.byId('f_bp').value, 1));

    var layers = readRows();
    var u = Math.PI * d;
    var Ap = Math.PI * d * d / 4;

    var Qsk = 0, L = 0, cum = 0;
    layers.forEach(function (l) {
      var qs = u * l.q * l.h;
      l.qs = qs;
      l.cum = (cum += qs);
      Qsk += qs;
      L += l.h;
      var span = l.el.querySelector('.l-r');
      if (span) span.textContent = CE.fmt(qs, 0);
    });

    var Qpk = bp * qpk * Ap;
    var Quk = Qsk + Qpk;
    var Ra = Quk / 2;

    CE.byId('hero-num').textContent = CE.fmt(Ra, 0);
    CE.byId('hero-label').textContent = '单桩竖向承载力特征值 Ra（Φ' + CE.fmt(d * 1000, 0) + '，L=' + CE.fmt(L, 1) + ' m）';

    var kv = '';
    kv += CE.row('桩身周长', CE.fmt(u, 3), 'm', '', 'u');
    kv += CE.row('桩端面积', CE.fmt(Ap, 3), 'm²', '', 'A<sub>p</sub>');
    kv += CE.row('桩长合计', CE.fmt(L, 1), 'm');
    kv += CE.row('总侧阻力', CE.fmt(Qsk, 0), 'kN', '', 'Q<sub>sk</sub>');
    kv += CE.row('总端阻力', CE.fmt(Qpk, 0), 'kN', '', 'Q<sub>pk</sub>');
    kv += CE.row('极限承载力', CE.fmt(Quk, 0), 'kN', 'hi', 'Q<sub>uk</sub>');
    kv += CE.row('特征值', CE.fmt(Ra, 0), 'kN', 'ok', 'R<sub>a</sub> = Q<sub>uk</sub>/2');
    CE.byId('out-kv').innerHTML = kv;

    // 构成条
    var bars = '';
    bars += CE.bar('桩侧摩阻力 Qsk', Qsk, Quk, CE.fmt(Qsk, 0) + ' kN（' + CE.fmt(Qsk / Quk * 100, 0) + '%）');
    bars += CE.bar('桩端阻力 Qpk', Qpk, Quk, CE.fmt(Qpk, 0) + ' kN（' + CE.fmt(Qpk / Quk * 100, 0) + '%）');
    CE.byId('out-bars').innerHTML = bars;

    // 分层表
    var rows = '';
    layers.forEach(function (l) {
      rows += '<tr><td>' + CE.esc(l.name) + '</td><td>' + CE.fmt(l.h, 1) + '</td><td>' +
        CE.fmt(l.q, 0) + '</td><td>' + CE.fmt(l.qs, 0) + '</td><td>' + CE.fmt(l.cum, 0) + '</td></tr>';
    });
    rows += '<tr class="is-total"><td>合计</td><td>' + CE.fmt(L, 1) + '</td><td>—</td><td>' +
      CE.fmt(Qsk, 0) + '</td><td>' + CE.fmt(Qsk, 0) + '</td></tr>';
    CE.byId('out-table').innerHTML =
      '<table class="data-table"><thead><tr><th>土层</th><th>li m</th><th>qsik kPa</th><th>侧阻 kN</th><th>累计 kN</th></tr></thead><tbody>' +
      rows + '</tbody></table>';

    // 提示
    var msgs = [];
    if (L <= 0) msgs.push({ type: 'bad', text: '请至少输入一层有效土层（层厚 > 0）。' });
    if (L > 0 && L < 6) msgs.push({ type: 'warn', text: '桩长 ' + CE.fmt(L, 1) + ' m 较短，摩擦桩承载力较低，需复核是否满足沉降与承载要求。' });
    if (Qsk / Quk > 0.8) msgs.push({ type: 'info', text: '侧阻力占比 ' + CE.fmt(Qsk / Quk * 100, 0) + '%，属摩擦型桩；端阻占比低，桩端持力层选择可进一步优化。' });
    if (bp > 1) msgs.push({ type: 'info', text: '已计入桩端后注浆增强系数 βp = ' + CE.fmt(bp, 2) + '，施工须落实注浆量与注浆压力控制。' });
    if (L > 0) msgs.push({ type: 'ok', text: 'Quk = ' + CE.fmt(Quk, 0) + ' kN，Ra = ' + CE.fmt(Ra, 0) + ' kN（安全系数 2）。' });
    msgs.push({ type: 'warn', text: '经验参数法估算值离散性较大，正式设计须以静载荷试验或地区经验修正，并按 JGJ 94 进行桩身强度与沉降验算。' });
    CE.messages(CE.byId('msgs'), msgs);

    // 公式
    var f = [];
    f.push('u   = π·d = π × ' + CE.fmt(d, 3) + ' = ' + CE.fmt(u, 3) + ' m');
    f.push('Ap  = π·d²/4 = ' + CE.fmt(Ap, 4) + ' m²');
    f.push('');
    f.push('Qsk = u · Σ(qsik·li)');
    f.push('    = ' + CE.fmt(u, 3) + ' × ' + CE.fmt(Qsk / u, 0) + ' = ' + CE.fmt(Qsk, 0) + ' kN');
    f.push('Qpk = βp · qpk · Ap = ' + CE.fmt(bp, 2) + ' × ' + CE.fmt(qpk, 0) + ' × ' + CE.fmt(Ap, 4) + ' = ' + CE.fmt(Qpk, 0) + ' kN');
    f.push('');
    f.push('Quk = Qsk + Qpk = ' + CE.fmt(Qsk, 0) + ' + ' + CE.fmt(Qpk, 0) + ' = ' + CE.fmt(Quk, 0) + ' kN');
    f.push('Ra  = Quk / 2 = ' + CE.fmt(Ra, 0) + ' kN');
    CE.byId('formula-out').textContent = f.join('\n');

    CE.byId('copy-src').textContent = [
      '【桩基承载力】Φ' + CE.fmt(d * 1000, 0) + ' 桩，桩长 ' + CE.fmt(L, 1) + ' m',
      'Qsk = ' + CE.fmt(Qsk, 0) + ' kN，Qpk = ' + CE.fmt(Qpk, 0) + ' kN',
      'Quk = ' + CE.fmt(Quk, 0) + ' kN，Ra = ' + CE.fmt(Ra, 0) + ' kN'
    ].join('\n');
  }

  buildDefaults();

  var add = CE.byId('add-layer');
  if (add) add.addEventListener('click', function () {
    rowsEl.appendChild(makeRow('新土层', 2, 50));
    calc();
  });

  var reset = CE.$('[data-reset]');
  if (reset) reset.addEventListener('click', function () {
    buildDefaults();
    setTimeout(calc, 0);
  });

  CE.live(CE.byId('form'), calc);
})();
