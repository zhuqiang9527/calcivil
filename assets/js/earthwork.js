/* ============================================================
   T-06 基坑放坡土方量  ·  拟柱体公式
   ============================================================ */
(function () {
  'use strict';
  var CE = window.CE;

  function compute() {
    var a = CE.num(CE.byId('f_a').value, 20);
    var b = CE.num(CE.byId('f_b').value, 15);
    var h = CE.num(CE.byId('f_h').value, 4);
    var m = CE.num(CE.byId('f_m').value, 0.5);
    var c = CE.num(CE.byId('f_c').value, 0);
    var vf = CE.num(CE.byId('f_vf').value, 0);
    var ks = Math.max(1, CE.num(CE.byId('f_ks').value, 1.3));
    var truck = Math.max(1, CE.num(CE.byId('f_truck').value, 12));

    var a1 = a + 2 * c, b1 = b + 2 * c;
    var A1 = a1 * b1;
    var a2 = a1 + 2 * m * h, b2 = b1 + 2 * m * h;
    var A2 = a2 * b2;
    var Am = (a1 + m * h) * (b1 + m * h);

    var V = h / 6 * (A1 + A2 + 4 * Am);
    var Vbody = A1 * h;
    var Vslope = Math.max(V - Vbody, 0);

    var Vback = Math.max(V - vf, 0);
    var Vout = V - Vback;
    var VoutLoose = Vout * ks;
    var trips = Math.ceil(VoutLoose / truck);

    return {
      a: a, b: b, h: h, m: m, c: c, vf: vf, ks: ks, truck: truck,
      a1: a1, b1: b1, a2: a2, b2: b2, A1: A1, A2: A2, Am: Am,
      V: V, Vbody: Vbody, Vslope: Vslope, Vback: Vback, Vout: Vout, VoutLoose: VoutLoose, trips: trips
    };
  }

  function render() {
    var r = compute();

    CE.byId('hero-num').textContent = CE.fmt(r.V, 1);

    var kv = '';
    kv += CE.row('坑底尺寸', CE.fmt(r.a1, 2) + ' × ' + CE.fmt(r.b1, 2), 'm');
    kv += CE.row('顶口尺寸', CE.fmt(r.a2, 2) + ' × ' + CE.fmt(r.b2, 2), 'm');
    kv += CE.row('底面积 / 顶面积', CE.fmt(r.A1, 1) + ' / ' + CE.fmt(r.A2, 1), 'm²');
    kv += CE.row('边坡土方', CE.fmt(r.Vslope, 1), 'm³');
    kv += CE.row('回填量', CE.fmt(r.Vback, 1), 'm³');
    kv += CE.row('余土外运（虚方）', CE.fmt(r.VoutLoose, 1), 'm³', 'hi');
    kv += CE.row('运输车次', r.trips, '车 × ' + CE.fmt(r.truck, 0) + ' m³', 'hi');
    CE.byId('out-kv').innerHTML = kv;

    var rows = '';
    rows += '<tr><td>坑身（直壁）</td><td class="sub" style="text-align:left">A₁·h</td><td>' + CE.fmt(r.Vbody, 1) + '</td><td class="sub">m³</td></tr>';
    rows += '<tr><td>四面边坡</td><td class="sub" style="text-align:left">V − A₁·h</td><td>' + CE.fmt(r.Vslope, 1) + '</td><td class="sub">m³</td></tr>';
    rows += '<tr class="is-total"><td>开挖合计</td><td class="sub" style="text-align:left">h/6·(A₁+A₂+4Am)</td><td>' + CE.fmt(r.V, 1) + '</td><td class="sub">m³</td></tr>';
    CE.byId('out-table').innerHTML =
      '<table class="data-table"><thead><tr><th>分项</th><th style="text-align:left">计算式</th><th>数值</th><th>单位</th></tr></thead><tbody>' +
      rows + '</tbody></table>';

    var msgs = [];
    if (r.m === 0) {
      msgs.push({ type: 'warn', text: '坡率 m = 0 表示直立开挖。深度大于 1.5 m 且无支护时不得直立开挖，请复核支护设计。' });
    } else if (r.m < 0.5 && r.h > 2) {
      msgs.push({ type: 'info', text: '坡率 1:' + CE.fmt(r.m, 2) + ' 偏陡，砂性土或地下水位较高时应放缓至 1:1 以上，或改为支护开挖。' });
    }
    if (r.h > 5) {
      msgs.push({ type: 'warn', text: '开挖深度 ' + CE.fmt(r.h, 1) + ' m 超过 5 m，属危险性较大的分部分项工程，须编制专项方案并组织专家论证。' });
    }
    if (r.vf > r.V) {
      msgs.push({ type: 'bad', text: '基础体积大于开挖体积，回填量按 0 计，请核对参数。' });
    }
    msgs.push({ type: 'ok', text: '开挖 ' + CE.fmt(r.V, 1) + ' m³，其中边坡 ' + CE.fmt(r.Vslope, 1) + ' m³（占 ' + CE.fmt(r.Vslope / r.V * 100, 1) + '%）。' });
    CE.messages(CE.byId('msgs'), msgs);

    var f = [];
    f.push('a₁ = a + 2c = ' + r.a + ' + 2×' + r.c + ' = ' + CE.fmt(r.a1, 2) + ' m');
    f.push('b₁ = b + 2c = ' + r.b + ' + 2×' + r.c + ' = ' + CE.fmt(r.b1, 2) + ' m');
    f.push('a₂ = a₁ + 2mh = ' + CE.fmt(r.a1, 2) + ' + 2×' + r.m + '×' + r.h + ' = ' + CE.fmt(r.a2, 2) + ' m');
    f.push('b₂ = b₁ + 2mh = ' + CE.fmt(r.b1, 2) + ' + 2×' + r.m + '×' + r.h + ' = ' + CE.fmt(r.b2, 2) + ' m');
    f.push('');
    f.push('A₁ = ' + CE.fmt(r.a1, 2) + ' × ' + CE.fmt(r.b1, 2) + ' = ' + CE.fmt(r.A1, 2) + ' m²');
    f.push('A₂ = ' + CE.fmt(r.a2, 2) + ' × ' + CE.fmt(r.b2, 2) + ' = ' + CE.fmt(r.A2, 2) + ' m²');
    f.push('Am = ' + CE.fmt(r.a1 + r.m * r.h, 2) + ' × ' + CE.fmt(r.b1 + r.m * r.h, 2) + ' = ' + CE.fmt(r.Am, 2) + ' m²');
    f.push('');
    f.push('V  = h/6 · (A₁ + A₂ + 4Am)');
    f.push('   = ' + r.h + '/6 × (' + CE.fmt(r.A1, 2) + ' + ' + CE.fmt(r.A2, 2) + ' + 4×' + CE.fmt(r.Am, 2) + ')');
    f.push('   = ' + CE.fmt(r.V, 2) + ' m³');
    f.push('');
    f.push('回填 = V − Vf = ' + CE.fmt(r.V, 2) + ' − ' + CE.fmt(r.vf, 2) + ' = ' + CE.fmt(r.Vback, 2) + ' m³');
    f.push('外运 = ' + CE.fmt(r.Vout, 2) + ' × Ks(' + r.ks + ') = ' + CE.fmt(r.VoutLoose, 2) + ' m³ 虚方  →  ' + r.trips + ' 车');
    CE.byId('formula-out').textContent = f.join('\n');

    CE.byId('copy-src').textContent = [
      '【基坑土方】' + CE.fmt(r.a1, 2) + '×' + CE.fmt(r.b1, 2) + '×' + CE.fmt(r.h, 2) + ' m，坡率 1:' + r.m,
      '开挖 ' + CE.fmt(r.V, 1) + ' m³（顶口 ' + CE.fmt(r.a2, 2) + '×' + CE.fmt(r.b2, 2) + '）',
      '边坡 ' + CE.fmt(r.Vslope, 1) + ' m³，回填 ' + CE.fmt(r.Vback, 1) + ' m³',
      '外运 ' + CE.fmt(r.VoutLoose, 1) + ' m³ 虚方，约 ' + r.trips + ' 车'
    ].join('\n');
  }

  CE.live(CE.byId('form'), render);
})();
