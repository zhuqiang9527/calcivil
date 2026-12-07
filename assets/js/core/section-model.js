/* ============================================================
   横断面几何模型
   build(input) → 纯数据模型，渲染 / DXF / 计算书都只读它
   ------------------------------------------------------------
   坐标：x 以中心线为 0，向右为正（m）；y 为高程（m），
        行车道中心表面为 0，向下为负。
   ============================================================ */
(function (root) {
  'use strict';
  var CE = root.CE;

  /* 部件样式：深色蓝图主题 / 白纸出图主题 */
  var KIND = {
    median:      { name: '中央分隔带', short: '中分带', dark: '#35583c', paper: '#b9d6b0', hatch: true },
    curbStrip:   { name: '路缘带',     short: '路缘带', dark: '#28333f', paper: '#e2e2e2', hatch: false },
    lane:        { name: '行车道',     short: '行车道', dark: '#26313d', paper: '#eaeaea', hatch: false },
    emergency:   { name: '应急车道',   short: '应急车道', dark: '#2e3a47', paper: '#dcdcdc', hatch: false },
    shoulder:    { name: '硬路肩',     short: '硬路肩', dark: '#2e3a47', paper: '#dcdcdc', hatch: false },
    soilShoulder:{ name: '土路肩',     short: '土路肩', dark: '#4a3c2c', paper: '#d8c9a8', hatch: true },
    bike:        { name: '非机动车道', short: '非机动车', dark: '#2b4340', paper: '#cfe0d8', hatch: false },
    sideMedian:  { name: '两侧带',     short: '两侧带', dark: '#3a6242', paper: '#c2d8b8', hatch: true },
    verge:       { name: '绿化带',     short: '绿化带', dark: '#3a6242', paper: '#c2d8b8', hatch: true },
    facility:    { name: '设施带',     short: '设施带', dark: '#3a4450', paper: '#d6d6d6', hatch: false },
    sidewalk:    { name: '人行道',     short: '人行道', dark: '#43434c', paper: '#dedede', hatch: false },
    ditch:       { name: '边沟',       short: '边沟', dark: '#22323f', paper: '#cfe0ea', hatch: false },
    slope:       { name: '路堤边坡',   short: '边坡', dark: '#3a4a38', paper: '#cddfc0', hatch: true }
  };

  var DEFAULT_PAVE = [
    { name: 'AC-13C', t: 0.04, color: '#3b3428', colorPaper: '#4a4a4a' },
    { name: 'AC-20C', t: 0.06, color: '#4a4133', colorPaper: '#5c5c5c' },
    { name: '水泥稳定碎石', t: 0.20, color: '#5d5a4c', colorPaper: '#9c9c92' },
    { name: '级配碎石', t: 0.20, color: '#6e6a58', colorPaper: '#b3ad9a' }
  ];

  function kindMeta(kind) {
    return KIND[kind] || { name: kind, dark: '#333', paper: '#ccc', hatch: false };
  }

  /**
   * 生成半幅部件序列（中心线 → 右侧）
   * 每个部件：x0/x1/y0/y1 为路面（或地表）线，lift 为抬高量（缘石高度）
   */
  function buildHalf(inp) {
    var P = [];
    var y = 0, x = 0;
    var curbH = inp.curbH == null ? 0.15 : inp.curbH;
    var slopeLane = inp.slopeLane || 0.02;
    var slopeSh = inp.slopeShoulder || 0.03;
    var slopeWalk = inp.slopeSidewalk || 0.02;
    var warnings = [];

    function push(kind, w, opt) {
      opt = opt || {};
      if (!(w > 0.0001)) return null;
      var count = opt.count || 1;
      var total = w * count;
      var lift = opt.lift || 0;
      var slope = opt.slope == null ? 0 : opt.slope;

      var base = y;
      var top = base + lift;
      var x0 = x, x1 = x + total;
      var y0 = top, y1 = top - total * slope;
      var p = {
        kind: kind,
        label: opt.label || kindMeta(kind).name,
        short: opt.short || kindMeta(kind).short || kindMeta(kind).name,
        group: opt.group || kind,
        x0: x0, x1: x1, w: total, unit: w, count: count,
        base: base, lift: lift, y0: y0, y1: y1,
        slope: slope, color: kindMeta(kind).dark, colorPaper: kindMeta(kind).paper,
        hatch: kindMeta(kind).hatch,
        /* 缘石立面位置：中央分隔带朝外，其余朝内（朝车行道） */
        faceX: (kind === 'median') ? x1 : x0,
        faceDir: (kind === 'median') ? -1 : 1,
        sub: opt.sub || null
      };
      P.push(p);
      x = x1;
      y = y1 - lift;      // 抬高部分的外侧回到地面线
      return p;
    }

    var half = inp.lanes / 2;

    /* 1 中央分隔带 */
    if (inp.median > 0) {
      push('median', inp.median / 2, { lift: curbH, slope: 0, group: 'median' });
    }

    /* 2 车行道：内路缘带 + 车道 + 外路缘带 */
    if (inp.curbIn > 0) push('curbStrip', inp.curbIn, { slope: slopeLane, group: 'carriageway' });
    if (half > 0) {
      push('lane', inp.laneW, { count: half, slope: slopeLane, group: 'carriageway', sub: 'lane' });
    }
    if (inp.curbOut > 0) push('curbStrip', inp.curbOut, { slope: slopeLane, group: 'carriageway' });

    /* 3 应急车道 / 硬路肩 / 土路肩 */
    if (inp.emergency > 0) push('emergency', inp.emergency, { slope: slopeLane, group: 'shoulder' });
    if (inp.shoulder > 0) push('shoulder', inp.shoulder, { slope: slopeSh, group: 'shoulder' });
    if (inp.soilShoulder > 0) push('soilShoulder', inp.soilShoulder, { slope: slopeSh, group: 'shoulder' });

    /* 4 两侧带（三幅 / 四幅） */
    if (inp.sideMedian > 0) {
      push('sideMedian', inp.sideMedian, { lift: curbH, slope: 0, group: 'side' });
    }

    /* 5 非机动车道 */
    if (inp.bike > 0) push('bike', inp.bike, { slope: 0.015, group: 'bike' });

    /* 6 路侧带：绿化带 + 设施带 + 人行道（同一抬高平台） */
    var lifted = false;
    if (inp.verge > 0) { push('verge', inp.verge, { lift: curbH, slope: 0.01, group: 'roadside' }); lifted = true; }
    if (inp.facility > 0) { push('facility', inp.facility, { lift: lifted ? 0 : curbH, slope: 0.01, group: 'roadside' }); lifted = true; }
    if (inp.sidewalk > 0) { push('sidewalk', inp.sidewalk, { lift: lifted ? 0 : curbH, slope: slopeWalk, group: 'roadside' }); }

    /* 7 边沟（梯形） */
    if (inp.ditch > 0) {
      var w = inp.ditch, d = inp.ditchDepth || 0.6;
      var inset = Math.min(w * 0.25, 0.35);
      P.push({
        kind: 'ditch', label: '边沟', short: '边沟', group: 'ditch',
        x0: x, x1: x + w, w: w, unit: w, count: 1,
        base: y, lift: 0, y0: y, y1: y, slope: 0,
        faceX: x, faceDir: 1,
        color: kindMeta('ditch').dark, colorPaper: kindMeta('ditch').paper, hatch: false,
        poly: [[x, y], [x + inset, y - d], [x + w - inset, y - d], [x + w, y]]
      });
      x += w;
    }

    /* 8 路堤边坡（示意，固定高度 2 m） */
    if (inp.slopeM > 0) {
      var m = inp.slopeM, h = 2.0;
      var runW = m * h;
      P.push({
        kind: 'slope', label: '路堤边坡 1:' + m, short: '边坡', group: 'slope',
        x0: x, x1: x + runW, w: runW, unit: runW, count: 1,
        base: y, lift: 0, y0: y, y1: y - h, slope: 1 / m,
        faceX: x, faceDir: 1,
        color: kindMeta('slope').dark, colorPaper: kindMeta('slope').paper, hatch: true,
        poly: [[x, y], [x + runW, y - h], [x + runW, y - h - 0.6], [x, y - 0.6]]
      });
      x += runW;
      y -= h;
    }

    return { parts: P, halfWidth: x, warnings: warnings };
  }

  /** 主入口 */
  function build(inp) {
    inp = normalize(inp);
    var half = buildHalf(inp);
    var parts = [];

    /* 右幅 */
    half.parts.forEach(function (p) { parts.push(p); });

    /* 左幅：以 x=0 镜像，按由外向中心的顺序插到前面 */
    var left = [];
    for (var i = half.parts.length - 1; i >= 0; i--) {
      var p = half.parts[i];
      var q = {
        kind: p.kind, label: p.label, short: p.short, group: p.group,
        x0: -p.x1, x1: -p.x0, w: p.w, unit: p.unit, count: p.count,
        base: p.base, lift: p.lift, y0: p.y1, y1: p.y0,
        slope: p.slope, color: p.color, colorPaper: p.colorPaper,
        hatch: p.hatch, sub: p.sub,
        faceX: -p.faceX, faceDir: -p.faceDir
      };
      if (p.poly) {
        q.poly = p.poly.map(function (pt) { return [-pt[0], pt[1]]; }).reverse();
        q.y0 = p.y1; q.y1 = p.y0;
      }
      left.push(q);
    }
    parts = left.concat(parts);

    var width = half.halfWidth * 2;

    /* 统计 */
    var stats = {
      carriageway: 0, median: 0, side: 0, bike: 0, sidewalk: 0,
      verge: 0, facility: 0, shoulder: 0, soilShoulder: 0,
      emergency: 0, ditch: 0, slope: 0
    };
    half.parts.forEach(function (p) {
      if (p.kind === 'lane' || p.kind === 'curbStrip') stats.carriageway += p.w;
      else if (p.kind === 'median') stats.median += p.w;
      else if (p.kind === 'sideMedian') stats.side += p.w;
      else if (p.kind === 'bike') stats.bike += p.w;
      else if (p.kind === 'sidewalk') stats.sidewalk += p.w;
      else if (p.kind === 'verge') stats.verge += p.w;
      else if (p.kind === 'facility') stats.facility += p.w;
      else if (p.kind === 'shoulder') stats.shoulder += p.w;
      else if (p.kind === 'soilShoulder') stats.soilShoulder += p.w;
      else if (p.kind === 'emergency') stats.emergency += p.w;
      else if (p.kind === 'ditch') stats.ditch += p.w;
      else if (p.kind === 'slope') stats.slope += p.w;
    });
    Object.keys(stats).forEach(function (k) { stats[k] = stats[k] * 2; });
    stats.total = width;
    stats.roadbed = width - stats.ditch - stats.slope;   // 路基宽度（不含边沟、边坡）
    stats.land = width;                                   // 占地宽度（含边沟、边坡）

    /* 路面结构层 */
    var pave = (inp.pave && inp.pave.length ? inp.pave : DEFAULT_PAVE).filter(function (l) { return l.t > 0; });
    var paveT = pave.reduce(function (s, l) { return s + l.t; }, 0);

    /* 包围盒 */
    var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    parts.forEach(function (p) {
      var pts = p.poly || [[p.x0, p.y0], [p.x1, p.y1]];
      pts.forEach(function (pt) {
        if (pt[0] < minX) minX = pt[0];
        if (pt[0] > maxX) maxX = pt[0];
        if (pt[1] < minY) minY = pt[1];
        if (pt[1] > maxY) maxY = pt[1];
      });
    });
    minY = Math.min(minY, -paveT - 0.45);

    /* 校验 */
    var warns = [];
    if (inp.sidewalk > 0 && inp.sidewalk < 2.0) warns.push('人行道 ' + inp.sidewalk.toFixed(2) + ' m 小于规范最小 2.0 m');
    if (inp.bike > 0 && inp.bike < 2.5) warns.push('非机动车道 ' + inp.bike.toFixed(2) + ' m 小于 2.5 m');
    if (inp.laneW < 3.0) warns.push('车道宽 ' + inp.laneW.toFixed(2) + ' m 小于 3.0 m');
    if (inp.median > 0 && inp.median < 1.5) warns.push('中央分隔带 ' + inp.median.toFixed(2) + ' m 偏窄');
    if (inp.emergency > 0 && inp.emergency < 3.0) warns.push('应急车道 ' + inp.emergency.toFixed(2) + ' m 小于 3.0 m');
    if (inp.redLine > 0 && width > inp.redLine + 0.001) {
      warns.push('断面总宽 ' + width.toFixed(2) + ' m 超出红线宽 ' + inp.redLine.toFixed(2) + ' m');
    }
    if (inp.lanes % 2 !== 0) warns.push('双向车道数为奇数，按 ' + Math.ceil(inp.lanes / 2) + ' 条/单向 布置');
    if (!(paveT > 0)) warns.push('未设置路面结构层厚度');

    return {
      input: inp,
      parts: parts,
      half: half.parts,
      width: width,
      halfWidth: half.halfWidth,
      stats: stats,
      pave: pave,
      paveT: paveT,
      bbox: { minX: minX, maxX: maxX, minY: minY, maxY: maxY },
      warnings: warns
    };
  }

  function normalize(inp) {
    var o = CE.clone(inp || {});
    if (o._norm) return o;

    /* 缺省值必须按体系区分：公路没有两侧带/非机动车道/人行道，
       否则会把城市断面的默认值加到公路上（曾导致路基宽多出 19 m） */
    var hw = o.system === 'hw';
    var d = {
      system: 'ur',
      level: hw ? '高速公路' : '主干路',
      speed: hw ? 120 : 60,
      form: hw ? '整体式' : '三幅',
      lanes: hw ? 4 : 6,
      laneType: 'mixed',
      laneW: hw ? 3.75 : 3.5,
      curbIn: hw ? 0.75 : 0.25,
      curbOut: hw ? 0 : 0.25,
      median: hw ? 2.0 : 3.0,
      medianType: 'green',
      sideMedian: hw ? 0 : 2.0,
      bike: hw ? 0 : 3.5,
      sidewalk: hw ? 0 : 4.0,
      verge: 0,
      facility: 0,
      shoulder: hw ? 3.0 : 0,
      soilShoulder: hw ? 0.75 : 0,
      emergency: 0,
      ditch: hw ? 1.8 : 0,
      ditchDepth: 0.6,
      slopeM: hw ? 1.5 : 0,
      curbH: 0.15,
      slopeLane: 2.0,
      slopeShoulder: 3.0,
      slopeSidewalk: 2.0,
      redLine: hw ? 0 : 40
    };
    Object.keys(d).forEach(function (k) {
      if (o[k] === undefined || o[k] === null || o[k] === '') o[k] = d[k];
    });
    ['laneW', 'curbIn', 'curbOut', 'median', 'sideMedian', 'bike', 'sidewalk', 'verge', 'facility',
      'shoulder', 'soilShoulder', 'emergency', 'ditch', 'ditchDepth', 'slopeM', 'curbH',
      'slopeLane', 'slopeShoulder', 'slopeSidewalk', 'redLine', 'lanes', 'speed'].forEach(function (k) {
        o[k] = Number(o[k]);
        if (!isFinite(o[k])) o[k] = d[k];
      });
    o.slopeLane = o.slopeLane / 100;
    o.slopeShoulder = o.slopeShoulder / 100;
    o.slopeSidewalk = o.slopeSidewalk / 100;
    o._norm = 1;
    return o;
  }

  CE.SECTION = { KIND: KIND, DEFAULT_PAVE: DEFAULT_PAVE, build: build, normalize: normalize };
})(window);
