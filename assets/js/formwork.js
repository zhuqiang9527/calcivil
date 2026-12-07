/* ============================================================
   T-05 模板与混凝土工程量
   ============================================================ */
(function () {
  'use strict';
  var CE = window.CE;

  var mode = 'beam';
  var MODE_TXT = { beam: '梁', slab: '板', column: '柱', wall: '墙' };
  // 常规单方模板含量经验区间 m²/m³
  var BENCH = { beam: [8, 15], slab: [2, 4.5], column: [7, 12], wall: [14, 20] };

  function v(id, dft) { return CE.num(CE.byId(id).value, dft); }

  function compute() {
    var lc = CE.num(CE.byId('f_lossc').value, 0) / 100;
    var lf = CE.num(CE.byId('f_lossf').value, 0) / 100;
    var V = 0, A = 0, err = '', detail = [];

    if (mode === 'beam') {
      var b = v('b_b', 300), h = v('b_h', 600), L = v('b_L', 6), t = v('b_t', 0);
      if (t >= h) { err = '板厚不小于梁高，请核对梁高与板厚。'; }
      var hw = Math.max(h - t, 0);
      V = b * hw / 1e6 * L;
      A = (b * L + 2 * hw * L) / 1000;
      detail = [
        ['混凝土体积', 'b·(h−t)·L', V, 'm³'],
        ['底模', 'b·L', b / 1000 * L, 'm²'],
        ['侧模', '2(h−t)·L', 2 * hw / 1000 * L, 'm²'],
        ['模板合计', '底模 + 侧模', A, 'm²']
      ];
    } else if (mode === 'slab') {
      var sL = v('s_L', 6), sB = v('s_B', 4), sh = v('s_h', 120);
      V = sL * sB * sh / 1000;
      A = sL * sB + 2 * (sL + sB) * sh / 1000;
      detail = [
        ['混凝土体积', 'L·B·h', V, 'm³'],
        ['底模', 'L·B', sL * sB, 'm²'],
        ['侧模', '2(L+B)·h', 2 * (sL + sB) * sh / 1000, 'm²'],
        ['模板合计', '底模 + 侧模', A, 'm²']
      ];
    } else if (mode === 'column') {
      var ca = v('c_a', 500), cb = v('c_b', 500), cH = v('c_H', 3.6);
      V = ca / 1000 * cb / 1000 * cH;
      A = 2 * (ca + cb) / 1000 * cH;
      detail = [
        ['混凝土体积', 'a·b·H', V, 'm³'],
        ['模板面积', '2(a+b)·H', A, 'm²']
      ];
    } else {
      var wL = v('w_L', 6), wH = v('w_H', 2.9), wt = v('w_t', 200);
      V = wL * wH * wt / 1000;
      A = 2 * wL * wH;
      detail = [
        ['混凝土体积', 'L·H·t', V, 'm³'],
        ['模板面积', '2·L·H', A, 'm²']
      ];
    }

    var V2 = V * (1 + lc), A2 = A * (1 + lf);
    var ratio = V > 0 ? A / V : 0;

    return {
      V: V, A: A, V2: V2, A2: A2, ratio: ratio, lc: lc, lf: lf,
      err: err, detail: detail
    };
  }

  function render() {
    var r = compute();

    CE.byId('hero-num').textContent = CE.fmt(r.V, 3);
    CE.byId('hero-label').textContent = MODE_TXT[mode] + ' 混凝土体积';

    var kv = '';
    kv += CE.row('模板面积', CE.fmt(r.A, 2), 'm²');
    kv += CE.row('混凝土（含损耗）', CE.fmt(r.V2, 3), 'm³', 'hi');
    kv += CE.row('模板（含损耗）', CE.fmt(r.A2, 2), 'm²', 'hi');
    kv += CE.row('模板含量', CE.fmt(r.ratio, 2), 'm²/m³');
    kv += CE.row('损耗率', CE.fmt(r.lc * 100, 1) + ' / ' + CE.fmt(r.lf * 100, 1), '%（混凝土 / 模板）');
    CE.byId('out-kv').innerHTML = kv;

    var rows = '';
    r.detail.forEach(function (d) {
      rows += '<tr><td>' + d[0] + '</td><td class="sub" style="text-align:left">' + d[1] + '</td><td>' +
        CE.fmt(d[2], 3) + '</td><td class="sub">' + d[3] + '</td></tr>';
    });
    CE.byId('out-table').innerHTML =
      '<table class="data-table"><thead><tr><th>项目</th><th style="text-align:left">计算式</th><th>数值</th><th>单位</th></tr></thead><tbody>' +
      rows + '</tbody></table>';

    var msgs = [];
    if (r.err) msgs.push({ type: 'bad', text: r.err });
    var bm = BENCH[mode];
    if (!r.err && r.V > 0) {
      if (r.ratio < bm[0]) msgs.push({ type: 'info', text: '模板含量 ' + CE.fmt(r.ratio, 2) + ' m²/m³ 低于常规区间 ' + bm[0] + '~' + bm[1] + '，请核对截面与长度是否取错。' });
      else if (r.ratio > bm[1]) msgs.push({ type: 'info', text: '模板含量 ' + CE.fmt(r.ratio, 2) + ' m²/m³ 高于常规区间 ' + bm[0] + '~' + bm[1] + '，构件偏薄或尺寸偏小，模板摊销成本会上升。' });
      else msgs.push({ type: 'ok', text: '模板含量 ' + CE.fmt(r.ratio, 2) + ' m²/m³，处于' + MODE_TXT[mode] + '的常规区间 ' + bm[0] + '~' + bm[1] + '。' });
    }
    msgs.push({ type: 'info', text: '未计入高支模增加费、对拉螺栓、阴阳角与洞口处理；模板周转次数折算请按当地定额。' });
    CE.messages(CE.byId('msgs'), msgs);

    var f = r.detail.map(function (d) {
      return d[0] + '：' + d[1] + ' = ' + CE.fmt(d[2], 3) + ' ' + d[3];
    });
    f.push('');
    f.push('含损耗混凝土 = ' + CE.fmt(r.V, 3) + ' × (1 + ' + CE.fmt(r.lc * 100, 1) + '%) = ' + CE.fmt(r.V2, 3) + ' m³');
    f.push('含损耗模板   = ' + CE.fmt(r.A, 2) + ' × (1 + ' + CE.fmt(r.lf * 100, 1) + '%) = ' + CE.fmt(r.A2, 2) + ' m²');
    CE.byId('formula-out').textContent = f.join('\n');

    CE.byId('copy-src').textContent = [
      '【' + MODE_TXT[mode] + '工程量】',
      '混凝土 ' + CE.fmt(r.V, 3) + ' m³（含损耗 ' + CE.fmt(r.V2, 3) + '）',
      '模板 ' + CE.fmt(r.A, 2) + ' m²（含损耗 ' + CE.fmt(r.A2, 2) + '）',
      '模板含量 ' + CE.fmt(r.ratio, 2) + ' m²/m³'
    ].join('\n');
  }

  var seg = CE.byId('mode-seg');
  if (seg) {
    seg.addEventListener('click', function (e) {
      var btn = e.target.closest('button[data-mode]');
      if (!btn) return;
      mode = btn.getAttribute('data-mode');
      Array.prototype.forEach.call(seg.querySelectorAll('button'), function (x) {
        x.classList.toggle('is-on', x === btn);
      });
      ['beam', 'slab', 'column', 'wall'].forEach(function (m) {
        CE.byId('mode-' + m).classList.toggle('hidden', m !== mode);
      });
      render();
    });
  }

  CE.live(CE.byId('form'), render);
})();
