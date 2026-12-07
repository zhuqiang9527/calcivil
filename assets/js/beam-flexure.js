/* ============================================================
   T-03 单筋矩形截面受弯配筋  ·  GB 50010-2010
   ============================================================ */
(function () {
  'use strict';
  var CE = window.CE;

  // 混凝土：fc, ft（设计值，N/mm²）
  var FC = {
    20: [9.6, 1.10], 25: [11.9, 1.27], 30: [14.3, 1.43],
    35: [16.7, 1.57], 40: [19.1, 1.71], 45: [21.1, 1.80],
    50: [23.1, 1.89], 55: [25.3, 1.96], 60: [27.5, 2.04]
  };
  var FY = { HPB300: 270, HRB400: 360, HRB500: 435 };
  var XIB = { HPB300: 0.576, HRB400: 0.518, HRB500: 0.482 };
  var DIAS = [12, 14, 16, 18, 20, 22, 25, 28, 32];

  function area(d) { return Math.PI * d * d / 4; }

  function compute() {
    var grade = parseFloat(CE.byId('f_conc').value);
    var steel = CE.byId('f_steel').value;
    var b = CE.num(CE.byId('f_b').value, 250);
    var h = CE.num(CE.byId('f_h').value, 500);
    var as = CE.num(CE.byId('f_as').value, 40);
    var M = CE.num(CE.byId('f_M').value, 0);

    var fc = FC[grade][0], ft = FC[grade][1];
    var fy = FY[steel];

    // α1、β1：≤C50 取 1.0 / 0.8，C80 取 0.94 / 0.74，中间线性插值
    var a1 = grade <= 50 ? 1.0 : 1.0 - (grade - 50) / 30 * 0.06;
    var b1 = grade <= 50 ? 0.8 : 0.8 - (grade - 50) / 30 * 0.06;

    var xiB = grade <= 50 ? XIB[steel] : b1 / (1 + fy / (2e5 * 0.0033));
    var aMax = xiB * (1 - xiB / 2);

    var h0 = h - as;
    var aS = M * 1e6 / (a1 * fc * b * h0 * h0);

    var over = aS >= aMax || aS >= 0.5;
    var xi = over ? NaN : 1 - Math.sqrt(1 - 2 * aS);
    var x = over ? NaN : xi * h0;
    var AsCalc = over ? NaN : a1 * fc * b * x / fy;

    // 最小配筋率
    var rhoMin = Math.max(0.002, 0.45 * ft / fy);
    var AsMin = rhoMin * b * h;

    var As = over ? NaN : Math.max(AsCalc, AsMin);
    var byMin = !over && AsCalc < AsMin;
    var rho = over ? NaN : As / (b * h0);

    return {
      grade: grade, steel: steel, b: b, h: h, as: as, M: M, fc: fc, ft: ft, fy: fy,
      a1: a1, b1: b1, xiB: xiB, aMax: aMax, h0: h0, aS: aS, over: over,
      xi: xi, x: x, AsCalc: AsCalc, As: As, rho: rho, rhoMin: rhoMin, AsMin: AsMin, byMin: byMin
    };
  }

  function render(r) {
    CE.byId('hero-num').textContent = r.over ? '—' : CE.fmt(r.As, 0);
    CE.byId('hero-label').textContent = '纵向受拉钢筋面积 As';

    var kv = '';
    kv += CE.row('有效高度', CE.fmt(r.h0, 0), 'mm', '', 'h<sub>0</sub>');
    kv += CE.row('相对弯矩系数', CE.fmt(r.aS, 3), '', r.over ? 'bad' : '');
    kv += CE.row('相对受压区高度', r.over ? '—' : CE.fmt(r.xi, 3), '', '');
    kv += CE.row('受压区高度', r.over ? '—' : CE.fmt(r.x, 1), 'mm', '', 'x');
    kv += CE.row('所需钢筋面积', r.over ? '—' : CE.fmt(r.AsCalc, 0), 'mm²', '');
    kv += CE.row('计算配筋率', r.over ? '—' : CE.fmt(r.rho * 100, 2), '%');
    kv += CE.row('最小配筋率', CE.fmt(r.rhoMin * 100, 2), '%', '', 'ρ<sub>min</sub>');
    kv += CE.row('最小配筋面积', CE.fmt(r.AsMin, 0), 'mm²', '', 'ρ<sub>min</sub>·b·h');
    CE.byId('out-kv').innerHTML = kv;

    // 候选配筋
    var rows = '';
    if (!r.over) {
      var cand = [];
      DIAS.forEach(function (d) {
        var a1 = area(d);
        for (var n = 2; n <= 8; n++) {
          var ap = n * a1;
          if (ap < r.As) continue;
          var xx = r.fy * ap / (r.a1 * r.fc * r.b);
          if (xx > r.xiB * r.h0) continue;
          var mu = r.fy * ap * (r.h0 - xx / 2) / 1e6;
          cand.push({ d: d, n: n, ap: ap, mu: mu, rho: ap / (r.b * r.h0) });
        }
      });
      cand.sort(function (p, q) { return p.ap - q.ap; });
      cand = cand.slice(0, 7);
      cand.forEach(function (c, i) {
        var extra = (c.mu - r.M) / r.M * 100;
        rows += '<tr' + (i === 0 ? ' class="is-total"' : '') + '><td>' + c.n + 'Φ' + c.d + '</td><td>' +
          CE.fmt(c.ap, 0) + '</td><td>' + CE.fmt(c.rho * 100, 2) + '</td><td>' +
          CE.fmt(c.mu, 1) + '</td><td>' + (extra >= 0 ? '+' : '') + CE.fmt(extra, 1) + '%</td></tr>';
      });
    }
    CE.byId('out-table').innerHTML = rows
      ? '<table class="data-table"><thead><tr><th>配置</th><th>As mm²</th><th>ρ %</th><th>Mu kN·m</th><th>富余</th></tr></thead><tbody>' + rows + '</tbody></table>'
      : '<p class="table-caption" style="padding:8px 0">截面超限，无可用单筋方案。</p>';

    // 提示
    var msgs = [];
    if (r.over) {
      msgs.push({
        type: 'bad',
        html: 'αs = <b>' + CE.fmt(r.aS, 3) + '</b> 已超过限值 <b>' + CE.fmt(r.aMax, 3) + '</b>，属超筋破坏。请加大截面尺寸、提高混凝土强度等级，或按双筋截面计算。'
      });
    } else {
      msgs.push({ type: 'ok', html: 'ξ = ' + CE.fmt(r.xi, 3) + ' ≤ ξb = ' + CE.fmt(r.xiB, 3) + '，满足适筋梁条件。' });
      if (r.byMin) msgs.push({ type: 'warn', html: '计算所需钢筋小于最小配筋量，已按 <b>ρmin·b·h = ' + CE.fmt(r.AsMin, 0) + ' mm²</b> 取用，按构造配筋。' });
      if (r.rho > 0.025) msgs.push({ type: 'warn', html: '配筋率 ' + CE.fmt(r.rho * 100, 2) + '% 偏大（> 2.5%），建议加大截面或采用双筋截面。' });
      msgs.push({ type: 'info', html: '梁的裂缝宽度与挠度须另行验算；抗震设计时还应满足纵筋配筋率上下限与箍筋加密要求。' });
    }
    CE.messages(CE.byId('msgs'), msgs);

    // 公式
    var f = [];
    f.push('h0    = h − as = ' + r.h + ' − ' + r.as + ' = ' + CE.fmt(r.h0, 0) + ' mm');
    f.push('');
    f.push('αs    = M / (α1·fc·b·h0²)');
    f.push('      = ' + CE.fmt(r.M, 1) + '×10⁶ / (' + CE.fmt(r.a1, 2) + ' × ' + r.fc + ' × ' + r.b + ' × ' + CE.fmt(r.h0, 0) + '²)');
    f.push('      = ' + CE.fmt(r.aS, 4) + '   ≤   αs,max = ' + CE.fmt(r.aMax, 4));
    if (!r.over) {
      f.push('');
      f.push('ξ     = 1 − √(1 − 2αs) = 1 − √(1 − 2×' + CE.fmt(r.aS, 4) + ') = ' + CE.fmt(r.xi, 4));
      f.push('x     = ξ·h0 = ' + CE.fmt(r.xi, 4) + ' × ' + CE.fmt(r.h0, 0) + ' = ' + CE.fmt(r.x, 1) + ' mm');
      f.push('');
      f.push('As    = α1·fc·b·x / fy = ' + CE.fmt(r.a1, 2) + ' × ' + r.fc + ' × ' + r.b + ' × ' + CE.fmt(r.x, 1) + ' / ' + r.fy);
      f.push('      = ' + CE.fmt(r.AsCalc, 1) + ' mm²');
      f.push('As,min= ρmin·b·h = ' + CE.fmt(r.rhoMin * 100, 2) + '% × ' + r.b + ' × ' + r.h + ' = ' + CE.fmt(r.AsMin, 1) + ' mm²');
      f.push('As 取 = ' + CE.fmt(r.As, 1) + ' mm²' + (r.byMin ? '（构造控制）' : '（计算控制）'));
    } else {
      f.push('');
      f.push('→ αs > αs,max，截面尺寸不足，需按双筋截面或加大截面重新设计。');
    }
    CE.byId('formula-out').textContent = f.join('\n');

    CE.byId('copy-src').textContent = [
      '【单筋矩形截面受弯】' + r.b + '×' + r.h + '，' + r.grade + ' 混凝土 / ' + r.steel,
      'M = ' + r.M + ' kN·m，h0 = ' + r.h0 + ' mm',
      'As = ' + (r.over ? '超筋，需调整' : CE.fmt(r.As, 0) + ' mm²（ρ=' + CE.fmt(r.rho * 100, 2) + '%）')
    ].join('\n');
  }

  CE.live(CE.byId('form'), function () { render(compute()); });
})();
