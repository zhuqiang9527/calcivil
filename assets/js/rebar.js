/* ============================================================
   T-02 钢筋截面面积与理论重量  ·  GB/T 1499.2-2018
   ============================================================ */
(function () {
  'use strict';
  var CE = window.CE;

  var DIAS = [6, 8, 10, 12, 14, 16, 18, 20, 22, 25, 28, 32, 36, 40];

  function area(d) { return Math.PI * d * d / 4; }
  function unitW(d) { return 0.00617 * d * d; }

  var mode = 'd';

  function calcD() {
    var grade = CE.byId('f_grade').value;
    var d = parseFloat(CE.byId('f_dia').value) || 20;
    var n = Math.max(1, Math.round(CE.num(CE.byId('f_n').value, 1)));
    var L = CE.num(CE.byId('f_len').value, 0);

    var a1 = area(d), as = n * a1, g = unitW(d);
    var total = n * L * g;

    CE.byId('hero-num').textContent = CE.fmt(as, 0);
    CE.byId('hero-unit').textContent = 'mm²';
    CE.byId('hero-label').textContent = n + 'Φ' + d + ' 总截面面积';

    var kv = '';
    kv += CE.row('单根面积', CE.fmt(a1, 1), 'mm²', '', 'A<sub>1</sub>');
    kv += CE.row('根数', n, '根');
    kv += CE.row('理论重量', CE.fmt(g, 3), 'kg/m');
    kv += CE.row('每米总重', CE.fmt(g * n, 2), 'kg/m');
    if (L > 0) kv += CE.row('总重量', CE.fmt(total, 1), 'kg', 'hi');
    CE.byId('out-kv').innerHTML = kv;

    CE.byId('table-title').textContent = '全规格对照（当前 d = ' + d + ' mm）';

    var rows = '';
    DIAS.forEach(function (dd) {
      var a = area(dd), w = unitW(dd);
      var sel = dd === d;
      rows += '<tr' + (sel ? ' class="is-total"' : '') + '><td>Φ' + dd + '</td><td>' +
        CE.fmt(a, 1) + '</td><td>' + CE.fmt(w, 3) + '</td><td>' +
        CE.fmt(a * n, 0) + '</td></tr>';
    });
    CE.byId('out-table').innerHTML =
      '<table class="data-table"><thead><tr><th>直径</th><th>单根面积 mm²</th><th>理论重量 kg/m</th><th>' +
      n + ' 根合计 mm²</th></tr></thead><tbody>' + rows + '</tbody></table>';

    CE.messages(CE.byId('msgs'), [
      { type: 'ok', text: grade + ' 钢筋，' + n + ' 根 Φ' + d + ' 共计 ' + CE.fmt(as, 0) + ' mm²，理论重量 ' + CE.fmt(g * n, 2) + ' kg/m。' }
    ]);

    var f = [];
    f.push('A1 = π·d² / 4 = π × ' + d + '² / 4 = ' + CE.fmt(a1, 2) + ' mm²');
    f.push('As = n · A1 = ' + n + ' × ' + CE.fmt(a1, 2) + ' = ' + CE.fmt(as, 1) + ' mm²');
    f.push('g  = 0.00617 · d² = 0.00617 × ' + d + '² = ' + CE.fmt(g, 3) + ' kg/m');
    if (L > 0) f.push('G  = n · L · g = ' + n + ' × ' + CE.fmt(L, 2) + ' × ' + CE.fmt(g, 3) + ' = ' + CE.fmt(total, 1) + ' kg');
    CE.byId('formula-out').textContent = f.join('\n');

    CE.byId('copy-src').textContent = grade + ' ' + n + 'Φ' + d + '\n截面面积 ' + CE.fmt(as, 0) + ' mm²\n理论重量 ' + CE.fmt(g * n, 2) + ' kg/m' + (L > 0 ? '\n总重 ' + CE.fmt(total, 1) + ' kg' : '');
  }

  function calcA() {
    var grade = CE.byId('f_grade2').value;
    var need = Math.max(1, CE.num(CE.byId('f_need').value, 1));
    var maxn = Math.max(1, Math.round(CE.num(CE.byId('f_maxn').value, 6)));

    var cand = DIAS.map(function (d) {
      var a1 = area(d);
      var n = Math.max(1, Math.ceil(need / a1));
      var as = n * a1;
      return { d: d, a1: a1, n: n, as: as, extra: (as - need) / need * 100, w: unitW(d), sumW: unitW(d) * n };
    });
    cand.sort(function (x, y) { return x.extra - y.extra || x.d - y.d; });

    var pool = cand.filter(function (c) { return c.n <= maxn; });
    var pick = pool.length ? pool[0] : cand[0];

    CE.byId('hero-num').textContent = pick.n + 'Φ' + pick.d;
    CE.byId('hero-unit').textContent = '';
    CE.byId('hero-label').textContent = '推荐配置 · 实配 ' + CE.fmt(pick.as, 0) + ' mm²';

    var kv = '';
    kv += CE.row('所需面积', CE.fmt(need, 0), 'mm²', '', 'A<sub>s</sub>');
    kv += CE.row('实配面积', CE.fmt(pick.as, 0), 'mm²', 'ok');
    kv += CE.row('富余率', '+' + CE.fmt(pick.extra, 1), '%');
    kv += CE.row('理论重量', CE.fmt(pick.sumW, 2), 'kg/m');
    CE.byId('out-kv').innerHTML = kv;

    CE.byId('table-title').textContent = '按富余率排序的候选配置';

    var rows = '';
    cand.forEach(function (c) {
      var rec = c === pick;
      rows += '<tr' + (rec ? ' class="is-total"' : '') + '><td>Φ' + c.d + ' × ' + c.n + '</td><td>' +
        CE.fmt(c.as, 0) + '</td><td>' + (c.extra >= 0 ? '+' : '') + CE.fmt(c.extra, 1) + '%</td><td>' +
        CE.fmt(c.sumW, 2) + '</td></tr>';
    });
    CE.byId('out-table').innerHTML =
      '<table class="data-table"><thead><tr><th>配置</th><th>实配 mm²</th><th>富余</th><th>重量 kg/m</th></tr></thead><tbody>' +
      rows + '</tbody></table>';

    var msgs = [{ type: 'ok', html: '推荐 <b>' + pick.n + 'Φ' + pick.d + '</b>：实配 ' + CE.fmt(pick.as, 0) + ' mm²，较所需面积富余 ' + CE.fmt(pick.extra, 1) + '%。' }];
    if (pick.n > maxn) msgs.push({ type: 'warn', text: '满足面积要求的最小配置根数超过单排上限，建议改用更大直径或双排布置。' });
    if (pick.extra > 25) msgs.push({ type: 'warn', text: '富余率偏大，可考虑减小直径或根数以控制用钢量。' });
    if (pick.d >= 28) msgs.push({ type: 'info', text: '直径 ≥ 28 mm 时锚固长度需按 1.1 倍修正，且不宜用于梁柱纵筋的搭接连接。' });
    CE.messages(CE.byId('msgs'), msgs);

    var f = [];
    f.push('A1 = π·d² / 4');
    f.push('n  = ⌈ As / A1 ⌉ = ⌈ ' + CE.fmt(need, 0) + ' / ' + CE.fmt(pick.a1, 2) + ' ⌉ = ' + pick.n);
    f.push('As\' = n · A1 = ' + pick.n + ' × ' + CE.fmt(pick.a1, 2) + ' = ' + CE.fmt(pick.as, 1) + ' mm²  ≥  ' + CE.fmt(need, 0) + ' mm²');
    f.push('富余 = (As\' − As) / As = ' + CE.fmt(pick.extra, 1) + '%');
    CE.byId('formula-out').textContent = f.join('\n');

    CE.byId('copy-src').textContent = grade + ' 配筋：' + pick.n + 'Φ' + pick.d + '（实配 ' + CE.fmt(pick.as, 0) + ' mm²，富余 ' + CE.fmt(pick.extra, 1) + '%）';
  }

  function calc() { if (mode === 'd') calcD(); else calcA(); }

  var seg = CE.byId('mode-seg');
  if (seg) {
    seg.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-mode]');
      if (!b) return;
      mode = b.getAttribute('data-mode');
      Array.prototype.forEach.call(seg.querySelectorAll('button'), function (x) {
        x.classList.toggle('is-on', x === b);
      });
      CE.byId('mode-d').classList.toggle('hidden', mode !== 'd');
      CE.byId('mode-a').classList.toggle('hidden', mode !== 'a');
      calc();
    });
  }

  // 切换直径时同步更新全规格表的高亮列标题
  CE.live(CE.byId('form'), calc);
})();
