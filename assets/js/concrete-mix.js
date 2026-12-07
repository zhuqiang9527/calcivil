/* ============================================================
   T-01 混凝土配合比计算  ·  JGJ 55-2011
   ============================================================ */
(function () {
  'use strict';
  var CE = window.CE;

  var SIGMA = { 20: 4.0, 25: 5.0, 30: 5.0, 35: 5.0, 40: 5.0, 45: 5.0, 50: 6.0 };

  // 用水量 kg/m³：[坍落度档][20 / 31.5 / 40 mm]
  var WATER = {
    crushed: [[215, 195, 185], [225, 205, 195], [235, 215, 205], [245, 225, 215]],
    gravel: [[195, 175, 165], [205, 185, 175], [215, 195, 185], [225, 205, 195]]
  };
  var SIZE_IDX = { '20': 0, '31.5': 1, '40': 2 };
  var SLUMP_TXT = ['10~30', '35~50', '55~70', '75~90'];

  // 砂率（%）按水胶比 0.4 / 0.5 / 0.6 / 0.7 取值（规程表 5.3.2 组中值）
  var BS = {
    crushed: {
      '20': [32.5, 35.5, 38.5, 41.5],
      '31.5': [31.5, 34.5, 37.5, 40.5],
      '40': [29.5, 32.5, 35.5, 38.5]
    },
    gravel: {
      '20': [30.5, 33.5, 36.5, 39.5],
      '31.5': [29.5, 32.5, 35.5, 38.5],
      '40': [27.5, 30.5, 33.5, 36.5]
    }
  };
  var WB_X = [0.40, 0.50, 0.60, 0.70];

  var MAX_WB = { '1': 0.60, '2a': 0.55, '2b': 0.50, '3a': 0.45 };
  var MIN_BINDER = { '0.6': 260, '0.55': 280, '0.5': 300, '0.45': 320 };
  var ENV_TXT = { '1': '一类', '2a': '二 a 类', '2b': '二 b 类', '3a': '三 a 类' };

  // 胶凝材料强度影响系数
  var GAMMA_F = { x: [0, 10, 20, 30, 40], y: [1.00, 0.95, 0.85, 0.75, 0.65] };
  var GAMMA_S = { x: [0, 10, 20, 30, 40, 50], y: [1.00, 1.00, 0.95, 0.90, 0.85, 0.80] };

  function val(id) { var el = CE.byId(id); return el ? el.value : ''; }

  function compute() {
    var grade = parseFloat(val('f_grade')) || 30;
    var sigma = CE.num(val('f_sigma'), SIGMA[grade]);
    var fceg = parseFloat(val('f_cement')) || 42.5;
    var rock = val('f_rock') || 'crushed';
    var size = val('f_size') || '31.5';
    var slump = parseInt(val('f_slump'), 10) || 0;
    var wr = CE.clamp(CE.num(val('f_wr'), 0), 0, 40) / 100;
    var mineral = val('f_mineral') || 'none';
    var ratio = mineral === 'none' ? 0 : CE.clamp(CE.num(val('f_ratio'), 0), 0, 60);
    var env = val('f_env') || '1';
    var rho = CE.num(val('f_rho'), 2400);
    var bsManual = CE.num(val('f_bs'), 0);
    var batch = CE.num(val('f_batch'), 0.35);

    // ---- 1. 配制强度 ----
    var fcu0 = grade + 1.645 * sigma;

    // ---- 2. 胶凝材料强度 ----
    var gf = 1, gs = 1;
    if (mineral === 'flyash') gf = CE.interp(ratio, GAMMA_F.x, GAMMA_F.y);
    if (mineral === 'slag') gs = CE.interp(ratio, GAMMA_S.x, GAMMA_S.y);
    var fce = 1.16 * fceg;
    var fb = gf * gs * fce;

    // ---- 3. 水胶比 ----
    var aa = rock === 'crushed' ? 0.53 : 0.49;
    var ab = rock === 'crushed' ? 0.20 : 0.13;
    var wbCalc = (aa * fb) / (fcu0 + aa * ab * fb);
    var wbMax = MAX_WB[env];
    var wb = Math.min(wbCalc, wbMax);
    var wbCapped = wbCalc > wbMax + 1e-9;

    // ---- 4. 用水量 ----
    var mw0 = WATER[rock][slump][SIZE_IDX[size]];
    var mw = mw0 * (1 - wr);

    // ---- 5. 胶凝材料与砂石 ----
    var mb0 = mw / wb;
    var minBinder = MIN_BINDER[String(wbMax)];
    var bf = ratio / 100;

    // ---- 6. 取整（先定胶凝材料，再算砂石，保证单方总量闭合）----
    var mc = Math.round(mb0 * (1 - bf));
    var mf = Math.round(mb0 * bf);
    var mb = mc + mf;
    mw = Math.round(mw);

    var agg = rho - mb - mw;
    var bsAuto = CE.interp(CE.clamp(wb, 0.40, 0.70), WB_X, BS[rock][size]);
    var bs = bsManual > 0 ? bsManual : bsAuto;
    var ms = Math.round(agg * bs / 100);
    var mg = Math.round(agg) - ms;

    var total = mc + mf + ms + mg + mw;
    var base = mc > 0 ? mc : mb;

    return {
      grade: grade, sigma: sigma, fceg: fceg, fce: fce, fb: fb, gf: gf, gs: gs,
      fcu0: fcu0, aa: aa, ab: ab, wbCalc: wbCalc, wbMax: wbMax, wb: wb, wbCapped: wbCapped,
      rock: rock, size: size, slump: slump, wr: wr, mw0: mw0, mw: mw,
      mb: mb, mc: mc, mf: mf, mineral: mineral, ratio: ratio,
      bs: bs, bsAuto: bsAuto, bsManual: bsManual, ms: ms, mg: mg,
      rho: rho, total: total, base: base, batch: batch,
      env: env, minBinder: minBinder, agg: agg
    };
  }

  function render(r) {
    var min = CE.byId('msgs');
    var msgs = [];

    // hero
    CE.byId('hero-num').textContent = CE.fmt(r.wb, 2);
    CE.byId('hero-label').textContent = '水胶比 W/B';

    // kv
    var kv = '';
    kv += CE.row('配制强度', CE.fmt(r.fcu0, 1), 'MPa', '', 'f<sub>cu,0</sub>');
    kv += CE.row('胶凝材料强度', CE.fmt(r.fb, 1), 'MPa', '', 'f<sub>b</sub>');
    kv += CE.row('砂率', CE.fmt(r.bs, 1) + (r.bsManual > 0 ? ' <span class="tag">手动</span>' : ''), '%', '', 'β<sub>s</sub>');
    kv += CE.row('水胶比', CE.fmt(r.wb, 3), '', r.wbCapped ? 'bad' : 'ok');
    kv += CE.row('单方总质量', CE.fmt(r.total, 0), 'kg/m³');
    CE.byId('out-kv').innerHTML = kv;

    // 每方表
    var rows = '';
    rows += '<tr><td>水泥</td><td>' + CE.fmt(r.mc, 0) + '</td><td>' + CE.fmt(r.mc / r.base, 2) + '</td></tr>';
    if (r.mf > 0) {
      var mname = r.mineral === 'flyash' ? '粉煤灰' : '矿渣粉';
      rows += '<tr><td>' + mname + '</td><td>' + CE.fmt(r.mf, 0) + '</td><td>' + CE.fmt(r.mf / r.base, 2) + '</td></tr>';
    }
    rows += '<tr><td>砂</td><td>' + CE.fmt(r.ms, 0) + '</td><td>' + CE.fmt(r.ms / r.base, 2) + '</td></tr>';
    rows += '<tr><td>石</td><td>' + CE.fmt(r.mg, 0) + '</td><td>' + CE.fmt(r.mg / r.base, 2) + '</td></tr>';
    rows += '<tr><td>水</td><td>' + CE.fmt(r.mw, 0) + '</td><td>' + CE.fmt(r.mw / r.base, 2) + '</td></tr>';
    rows += '<tr class="is-total"><td>合计</td><td>' + CE.fmt(r.total, 0) + '</td><td>' + CE.fmt(r.total / r.base, 2) + '</td></tr>';

    CE.byId('out-table').innerHTML =
      '<table class="data-table"><thead><tr><th>材料</th><th>用量 kg/m³</th><th>比例（' +
      (r.mc > 0 ? '水泥' : '胶凝材料') + '=1）</th></tr></thead><tbody>' + rows + '</tbody></table>';

    // 每盘
    var b = r.batch;
    var brows = '<tr><td>水泥</td><td>' + CE.fmt(r.mc * b, 1) + '</td></tr>';
    if (r.mf > 0) brows += '<tr><td>' + (r.mineral === 'flyash' ? '粉煤灰' : '矿渣粉') + '</td><td>' + CE.fmt(r.mf * b, 1) + '</td></tr>';
    brows += '<tr><td>砂</td><td>' + CE.fmt(r.ms * b, 1) + '</td></tr>';
    brows += '<tr><td>石</td><td>' + CE.fmt(r.mg * b, 1) + '</td></tr>';
    brows += '<tr><td>水</td><td>' + CE.fmt(r.mw * b, 1) + '</td></tr>';
    brows += '<tr class="is-total"><td>每盘（' + CE.fmt(b, 2) + ' m³）</td><td>' + CE.fmt(r.total * b, 1) + '</td></tr>';
    CE.byId('out-batch').innerHTML = '<table class="data-table"><thead><tr><th>材料</th><th>投料量 kg</th></tr></thead><tbody>' + brows + '</tbody></table>';

    // 提示
    if (r.wbCapped) {
      msgs.push({
        type: 'warn',
        html: '水胶比计算值 <b>' + CE.fmt(r.wbCalc, 2) + '</b> 超过' + ENV_TXT[r.env] + '环境限值 <b>' + CE.fmt(r.wbMax, 2) + '</b>，已按限值取值，胶凝材料用量相应增加。'
      });
    }
    if (r.mb < r.minBinder) {
      msgs.push({ type: 'warn', html: '胶凝材料用量 <b>' + CE.fmt(r.mb, 0) + ' kg/m³</b> 低于规范最小值 <b>' + r.minBinder + ' kg/m³</b>，耐久性不足，应提高胶凝材料用量或降低水胶比。' });
    }
    if (r.mf > 0 && r.ratio > 40 && r.mineral === 'flyash') {
      msgs.push({ type: 'warn', html: '粉煤灰掺量 ' + CE.fmt(r.ratio, 0) + '% 已超过 40%，早期强度与抗碳化性能需专项验算。' });
    }
    if (r.slump === 3) {
      msgs.push({ type: 'info', html: '坍落度大于 90 mm 的泵送混凝土，用水量应以实测减水率为准，必要时应掺引气剂或增稠剂。' });
    }
    if (r.agg <= 0) {
      msgs.push({ type: 'bad', html: '假定表观密度过低，砂石总量为负，请调高 ρ 或核对胶凝材料用量。' });
    }
    if (!r.wbCapped && r.mb >= r.minBinder) {
      msgs.push({ type: 'ok', html: '水胶比与胶凝材料用量满足' + ENV_TXT[r.env] + '环境的耐久性要求。' });
    }
    msgs.push({ type: 'info', html: '此为<b>初步配合比</b>：须经试配测定坍落度与表观密度，再按规程 6.2 节调整至施工配合比（考虑砂石含水率）。' });

    CE.messages(min, msgs);

    // 计算过程
    var f = [];
    f.push('fcu,0 = fcu,k + 1.645σ');
    f.push('      = ' + r.grade + ' + 1.645 × ' + CE.fmt(r.sigma, 1) + ' = ' + CE.fmt(r.fcu0, 1) + ' MPa');
    f.push('');
    f.push('fb    = γf·γs·fce');
    f.push('      = ' + CE.fmt(r.gf, 2) + ' × ' + CE.fmt(r.gs, 2) + ' × ' + CE.fmt(r.fce, 1) + ' = ' + CE.fmt(r.fb, 1) + ' MPa');
    f.push('');
    f.push('W/B   = αa·fb / (fcu,0 + αa·αb·fb)');
    f.push('      = ' + r.aa + ' × ' + CE.fmt(r.fb, 1) + ' / (' + CE.fmt(r.fcu0, 1) + ' + ' + r.aa + ' × ' + r.ab + ' × ' + CE.fmt(r.fb, 1) + ')');
    f.push('      = ' + CE.fmt(r.wbCalc, 3) + (r.wbCapped ? '  →  取限值 ' + CE.fmt(r.wbMax, 2) : ''));
    f.push('');
    f.push('mw    = mw0 × (1 − β) = ' + r.mw0 + ' × (1 − ' + CE.fmt(r.wr * 100, 0) + '%) = ' + CE.fmt(r.mw, 1) + ' kg/m³');
    f.push('');
    f.push('mb    = mw / (W/B) = ' + CE.fmt(r.mw, 1) + ' / ' + CE.fmt(r.wb, 3) + ' = ' + CE.fmt(r.mb, 1) + ' kg/m³');
    f.push('mc    = mb(1 − βf) = ' + CE.fmt(r.mb, 1) + ' × (1 − ' + CE.fmt(r.ratio, 0) + '%) = ' + CE.fmt(r.mc, 1));
    if (r.mf > 0) f.push('mf    = mb·βf = ' + CE.fmt(r.mb, 1) + ' × ' + CE.fmt(r.ratio / 100, 2) + ' = ' + CE.fmt(r.mf, 1));
    f.push('');
    f.push('ms+mg = ρ − mb − mw = ' + r.rho + ' − ' + CE.fmt(r.mb, 1) + ' − ' + CE.fmt(r.mw, 1) + ' = ' + CE.fmt(r.agg, 1) + ' kg/m³');
    f.push('βs    = ' + CE.fmt(r.bs, 1) + '%' + (r.bsManual > 0 ? '（手动指定）' : '（按水胶比 ' + CE.fmt(r.wb, 2) + ' 插值）'));
    f.push('ms    = ' + CE.fmt(r.agg, 1) + ' × ' + CE.fmt(r.bs, 1) + '% = ' + CE.fmt(r.ms, 0) + ' kg/m³');
    f.push('mg    = ' + CE.fmt(r.agg, 1) + ' − ' + CE.fmt(r.ms, 0) + ' = ' + CE.fmt(r.mg, 0) + ' kg/m³');
    CE.byId('formula-out').textContent = f.join('\n');

    // 复制文本
    var txt = [
      '【混凝土配合比】' + r.grade + ' 级，' + (r.mineral === 'none' ? '无掺合料' : (r.mineral === 'flyash' ? '粉煤灰' : '矿渣粉') + ' ' + r.ratio + '%'),
      '水胶比 W/B = ' + CE.fmt(r.wb, 2) + '（配制强度 ' + CE.fmt(r.fcu0, 1) + ' MPa）',
      '水泥 ' + r.mc + ' / 砂 ' + r.ms + ' / 石 ' + r.mg + ' / 水 ' + r.mw + ' kg/m³',
      '砂率 ' + CE.fmt(r.bs, 1) + '%'
    ].join('\n');
    CE.byId('copy-src').textContent = txt;
  }

  function calc() { render(compute()); }

  // 强度等级变化时同步标准差默认值
  var g = CE.byId('f_grade');
  if (g) g.addEventListener('change', function () {
    var el = CE.byId('f_sigma');
    if (el) el.value = SIGMA[parseFloat(g.value)].toFixed(1);
  });

  var fm = CE.byId('f_mineral');
  if (fm) fm.addEventListener('change', function () {
    var el = CE.byId('f_ratio');
    if (!el) return;
    el.value = fm.value === 'flyash' ? 20 : fm.value === 'slag' ? 30 : 0;
    calc();
  });

  CE.live(CE.byId('form'), calc);
})();
