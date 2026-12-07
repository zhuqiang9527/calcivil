/* ============================================================
   规范参数库 · 公路（JTG）与城市道路（CJJ）双体系
   ------------------------------------------------------------
   每条参数带 src：
     code    —— 直接取自规范条文，clause 给出条号
     typical —— 常用取值/方案默认值，施工图须按规范表格核对
   页面会按 src 显示不同颜色的小标记，用户改过后变成 custom。
   ============================================================ */
(function (root) {
  'use strict';
  var CE = root.CE;

  function m(v, src, clause, note) {
    return { v: v, src: src || 'typical', clause: clause || '', note: note || '' };
  }

  var TYP = '方案默认值，施工图请按规范表格核对';

  /* ============================================================
     公路 JTG B01-2014 / JTG D20-2017
     ============================================================ */
  var HW_LEVELS = [
    { id: 'express', name: '高速公路', speeds: [120, 100, 80] },
    { id: 'first', name: '一级公路', speeds: [100, 80, 60] },
    { id: 'second', name: '二级公路', speeds: [80, 60] },
    { id: 'third', name: '三级公路', speeds: [40, 30] },
    { id: 'fourth', name: '四级公路', speeds: [20] }
  ];

  function hwLaneW(speed) {
    if (speed >= 80) return 3.75;
    if (speed >= 40) return 3.50;
    if (speed >= 30) return 3.25;
    return 3.00;
  }

  function hwDefaults(level, speed) {
    var lane = hwLaneW(speed);
    var isExpress = level === '高速公路';
    var isFirst = level === '一级公路';
    var isSecond = level === '二级公路';

    var curbIn = (speed >= 100) ? 0.75 : 0.50;         // 左侧路缘带
    var median = isExpress ? (speed >= 100 ? 3.0 : 2.0) : (isFirst ? 2.0 : 0);
    var hard = isExpress ? (speed >= 100 ? 3.0 : 2.5) : (isFirst ? 2.5 : (isSecond ? 1.5 : 0.75));
    var soil = (isExpress || isFirst || isSecond) ? 0.75 : 0.50;

    return {
      laneW: m(lane, 'code', 'JTG B01-2014 表 4.0.3：设计速度 120/100/80 取 3.75，60/40 取 3.50，30 取 3.25，20 取 3.00'),
      curbIn: m(curbIn, 'typical', 'JTG D20-2017 左侧路缘带', TYP + '（常用 0.75 / 0.50）'),
      curbOut: m(0, 'typical', 'JTG D20-2017 右侧路缘带', '公路右侧路缘带已计入硬路肩，此处取 0，避免重复计算'),
      median: m(median, 'typical', 'JTG D20-2017 中央分隔带', TYP + '（常用 2.0~3.0）'),
      hardShoulder: m(hard, 'typical', 'JTG D20-2017 右侧硬路肩', TYP),
      soilShoulder: m(soil, 'typical', 'JTG D20-2017 土路肩', TYP),
      ditchTop: m(1.8, 'typical', '排水边沟（梯形）', '底宽 0.6 m、深 0.6 m、边坡 1:1 时顶宽约 1.8 m'),
      ditchDepth: m(0.6, 'typical', '', ''),
      slopeM: m(1.5, 'typical', 'JTG D30-2015 路基边坡', '路堤边坡常用 1:1.5，视填土高度与土质调整'),
      slopeLane: m(2.0, 'code', 'JTG D20-2017 路拱横坡', '一般 1.5%~2.0%'),
      slopeShoulder: m(3.0, 'typical', '', '硬路肩横坡宜比路面大 1%')
    };
  }

  /* ============================================================
     城市道路 CJJ 37-2012（2016 年版）
     ============================================================ */
  var UR_LEVELS = [
    { id: 'express', name: '快速路', speeds: [100, 80, 60] },
    { id: 'arterial', name: '主干路', speeds: [80, 60, 50, 40] },
    { id: 'secondary', name: '次干路', speeds: [50, 40, 30] },
    { id: 'branch', name: '支路', speeds: [40, 30, 20] }
  ];

  function urLaneW(speed, carOnly) {
    if (speed > 60) return carOnly ? 3.50 : 3.75;
    return carOnly ? 3.25 : 3.50;
  }

  function urDefaults(level, speed, carOnly) {
    var lane = urLaneW(speed, carOnly);
    var fast = speed > 60;
    var curb = fast ? 0.50 : 0.25;
    var median = (level === '快速路' || level === '主干路') ? 2.0 : (level === '次干路' ? 2.0 : 0);
    var side = (level === '快速路' || level === '主干路') ? 1.5 : (level === '次干路' ? 1.2 : 0);
    var bike = (level === '快速路') ? 3.5 : (level === '主干路' ? 3.0 : (level === '次干路' ? 3.0 : 2.5));
    var walk = (level === '快速路' || level === '主干路') ? 3.5 : (level === '次干路' ? 3.0 : 2.5);

    return {
      laneW: m(lane, 'code',
        'CJJ 37-2012 5.3.2 及条文说明：设计速度 >60 km/h 时大型车/混行 3.75、小客车专用 3.50；≤60 km/h 时 3.50 / 3.25'),
      curbIn: m(curb, 'code', 'CJJ 37-2012 5.3.5 及条文说明：路缘带宽度以 60 km/h 为界取 0.50 / 0.25'),
      curbOut: m(curb, 'code', 'CJJ 37-2012 5.3.5'),
      median: m(median, 'typical', 'CJJ 37-2012 5.3.5 表 5.3.5 分车带最小宽度', TYP + '（含两侧路缘带与设施带）'),
      sideMedian: m(side, 'typical', 'CJJ 37-2012 5.3.5 表 5.3.5', TYP),
      bike: m(bike, 'code',
        'CJJ 37-2012 5.3.3：自行车道 1.0 m/条、三轮车道 2.0 m/条；机非合并单向不应小于 2 条且不小于 2.5 m'),
      sidewalk: m(walk, 'typical', 'CJJ 37-2012 5.3.4 表 5.3.4 人行道最小宽度',
        '常用值：快速路/主干路 3.0、次干路 2.5、支路 2.0；须按规范表核对'),
      verge: m(0, 'typical', 'CJJ 37-2012 5.3.4 条文说明', '路侧带内的绿化带，种单排行道树时最小 1.5 m；不需要时填 0'),
      facility: m(0, 'typical', 'CJJ 37-2012 5.3.4 条文说明', '设施带常用 1.0 m，可与绿化带合并设置；不需要时填 0'),
      emergency: m(3.0, 'code', 'CJJ 37-2012 5.3.6：快速路单向机动车道数小于 3 条时应设不小于 3.0 m 的应急车道'),
      soilShoulder: m(0, 'code', 'CJJ 37-2012 5.3.7 保护性路肩：快速路 ≥0.75、其他 ≥0.50、有行人 ≥1.50'),
      ditchTop: m(1.2, 'typical', '城市道路边沟', ''),
      ditchDepth: m(0.5, 'typical', '', ''),
      slopeM: m(0, 'typical', '路堤边坡', '城市道路一般以人行道外缘为红线，无边坡；有挡墙/护坡时填 0'),
      slopeLane: m(2.0, 'code', 'CJJ 37-2012 5.4.1：路拱横坡宜采用 1.0%~2.0%，快速路及多雨地区 1.5%~2.0%'),
      slopeSidewalk: m(2.0, 'code', 'CJJ 37-2012 5.4.2：人行道宜采用单向横坡，坡向雨水设施'),
      slopeShoulder: m(3.0, 'typical', 'CJJ 37-2012 5.4.1 条文说明：路肩横坡可比路面加大 1%')
    };
  }

  /** 断面形式推荐（CJJ 37-2012 5.2.2 / 5.2.3） */
  function urForm(level, hasAux) {
    if (level === '快速路') return hasAux ? '四幅' : '两幅';
    if (level === '主干路') return hasAux ? '四幅' : '三幅';
    if (level === '次干路') return '两幅';
    return '单幅';
  }

  /** 各部件最小宽度检查（超出给提示，不阻断） */
  function check(kind, w, ctx) {
    var out = [];
    if (kind === 'sidewalk' && w < 2.0) out.push('人行道宽度 ' + w.toFixed(2) + ' m 小于规范最小 2.0 m');
    if (kind === 'bike' && w > 0 && w < 2.5) out.push('非机动车道 ' + w.toFixed(2) + ' m 小于 2.5 m（机非合并时不应小于 2 条且不小于 2.5 m）');
    if (kind === 'lane' && ctx && ctx.laneW < 3.0) out.push('车道宽 ' + ctx.laneW.toFixed(2) + ' m 小于 3.0 m');
    if (kind === 'median' && w > 0 && w < 1.5) out.push('中央分隔带 ' + w.toFixed(2) + ' m 偏窄，设施带布置困难');
    if (kind === 'emergency' && w > 0 && w < 3.0) out.push('应急车道 ' + w.toFixed(2) + ' m 小于 3.0 m');
    return out;
  }

  CE.STD = {
    hw: { key: 'hw', name: '公路', code: 'JTG B01-2014 / JTG D20-2017', levels: HW_LEVELS, defaults: hwDefaults, form: function () { return '整体式'; } },
    ur: { key: 'ur', name: '城市道路', code: 'CJJ 37-2012（2016 年版）', levels: UR_LEVELS, defaults: urDefaults, form: urForm },
    check: check,
    srcLabel: function (s) {
      return { code: '规范值', typical: '常用值', custom: '自定义' }[s] || '常用值';
    }
  };
})(window);
