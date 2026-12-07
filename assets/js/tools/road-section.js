/* ============================================================
   R-01 标准横断面设计 — 页面逻辑
   ============================================================ */
(function () {
  'use strict';
  var CE = window.CE;
  var STD = CE.STD;
  var SEC = CE.SECTION;

  if (!STD || !SEC) { console.error('核心模块未加载'); return; }

  /* 把运行时错误显式暴露在页面上，避免「点了没反应」 */
  window.addEventListener('error', function (e) {
    var bar = CE.byId('export-bar');
    if (!bar) return;
    CE.byId('export-name').textContent = '页面脚本错误：' + (e.message || '未知错误');
    CE.byId('export-hint').textContent = '按 F12 打开控制台可查看堆栈';
    bar.hidden = false;
  });

  /* ---------------- 状态 ---------------- */
  var st = {
    system: 'ur', level: '主干路', speed: 60, form: '三幅',
    lanes: 6, laneType: 'mixed', laneW: 3.5,
    curbIn: 0.25, curbOut: 0.25, median: 2.0, sideMedian: 1.5,
    bike: 3.0, sidewalk: 3.5, verge: 0, facility: 0,
    shoulder: 0, soilShoulder: 0, emergency: 0,
    ditch: 0, ditchDepth: 0.6, slopeM: 1.5,
    curbH: 0.15, slopeLane: 2.0, slopeShoulder: 3.0, slopeSidewalk: 2.0,
    redLine: 40,
    pave: CE.clone(SEC.DEFAULT_PAVE),
    title: { project: '', no: 'RD-SEC-01', scale: '1:100', date: CE.today() }
  };
  var theme = 'dark';
  var model = null;

  var el = {
    canvas: CE.byId('canvas'),
    stats: CE.byId('stats'),
    msgs: CE.byId('msgs'),
    note: CE.byId('std-note'),
    tag: CE.byId('std-tag'),
    paveRows: CE.byId('pave-rows'),
    paveTotal: CE.byId('pave-total'),
    paveSum: CE.byId('pave-sum')
  };

  var NUM_MAP = {
    f_laneW: 'laneW', f_curbIn: 'curbIn', f_median: 'median', f_sideMedian: 'sideMedian',
    f_bike: 'bike', f_sidewalk: 'sidewalk', f_verge: 'verge', f_facility: 'facility',
    f_shoulder: 'shoulder', f_soil: 'soilShoulder', f_emergency: 'emergency',
    f_ditch: 'ditch', f_slopeM: 'slopeM', f_redLine: 'redLine', f_curbH: 'curbH',
    f_slopeLane: 'slopeLane', f_slopeSh: 'slopeShoulder', f_slopeWalk: 'slopeSidewalk'
  };

  /* ---------------- 表单 ---------------- */
  function readForm() {
    var lv = CE.byId('f_level').value;
    var sp = CE.byId('f_speed').value;
    var fm = CE.byId('f_form').value;
    var ln = CE.byId('f_lanes').value;
    var lt = CE.byId('f_laneType').value;

    if (lv) st.level = lv;
    if (sp) st.speed = Number(sp);
    if (fm) st.form = fm;
    if (ln) st.lanes = Number(ln);
    if (lt) st.laneType = lt;

    Object.keys(NUM_MAP).forEach(function (id) {
      var node = CE.byId(id);
      if (!node) return;
      var v = CE.num(node.value, st[NUM_MAP[id]]);
      st[NUM_MAP[id]] = v;
    });

    st.title.project = (CE.byId('f_project') || {}).value || '';
    st.title.no = (CE.byId('f_no') || {}).value || 'RD-SEC-01';
    st.title.scale = (CE.byId('f_scale') || {}).value || '1:100';
    return st;
  }

  function writeForm() {
    Object.keys(NUM_MAP).forEach(function (id) {
      var node = CE.byId(id);
      if (node) node.value = st[NUM_MAP[id]];
    });
    CE.byId('f_lanes').value = String(st.lanes);
    CE.byId('f_laneType').value = st.laneType;
    if (CE.byId('f_form')) CE.byId('f_form').value = st.form;
    CE.byId('f_project').value = st.title.project || '';
    CE.byId('f_no').value = st.title.no;
    CE.byId('f_scale').value = st.title.scale;
  }

  /* ---------------- 选项 ---------------- */
  function buildLevels() {
    var sel = CE.byId('f_level');
    var levels = STD[st.system].levels;
    sel.innerHTML = levels.map(function (l) {
      return '<option value="' + l.name + '">' + l.name + '</option>';
    }).join('');
    if (!levels.some(function (l) { return l.name === st.level; })) st.level = levels[Math.min(1, levels.length - 1)].name;
    sel.value = st.level;
  }

  function buildSpeeds() {
    var sel = CE.byId('f_speed');
    var lv = STD[st.system].levels.filter(function (l) { return l.name === st.level; })[0];
    var speeds = lv ? lv.speeds : [60];
    sel.innerHTML = speeds.map(function (s) { return '<option value="' + s + '">' + s + '</option>'; }).join('');
    if (speeds.indexOf(st.speed) < 0) st.speed = speeds[0];
    sel.value = String(st.speed);
  }

  function buildForms() {
    var sel = CE.byId('f_form');
    var list = st.system === 'hw' ? ['整体式', '分离式'] : ['单幅', '两幅', '三幅', '四幅'];
    sel.innerHTML = list.map(function (f) { return '<option value="' + f + '">' + f + '</option>'; }).join('');
    if (list.indexOf(st.form) < 0) st.form = list[0];
    sel.value = st.form;
  }

  function buildPresets() {
    var sel = CE.byId('f_preset');
    sel.innerHTML = '<option value="">— 选择预设 —</option>' + CE.PRESETS.map(function (p) {
      return '<option value="' + p.id + '">' + p.name + '</option>';
    }).join('');
  }

  /* ---------------- 应用规范默认值 ---------------- */
  function dv(obj, key, dft) {
    var m = obj[key];
    return m && typeof m.v === 'number' ? m.v : dft;
  }

  function applyDefaults() {
    var carOnly = st.laneType === 'car';
    var d = STD[st.system].defaults(st.level, st.speed, carOnly);

    st.laneW = dv(d, 'laneW', 3.5);
    st.curbIn = dv(d, 'curbIn', 0.25);
    st.curbOut = dv(d, 'curbOut', 0.25);
    st.median = dv(d, 'median', 0);
    st.sideMedian = dv(d, 'sideMedian', 0);
    st.bike = dv(d, 'bike', 0);
    st.sidewalk = dv(d, 'sidewalk', 0);
    st.verge = dv(d, 'verge', 0);
    st.facility = dv(d, 'facility', 0);
    st.shoulder = st.system === 'hw' ? dv(d, 'hardShoulder', 0) : 0;
    st.soilShoulder = st.system === 'hw' ? dv(d, 'soilShoulder', 0) : 0;
    st.ditch = st.system === 'hw' ? dv(d, 'ditchTop', 0) : 0;
    st.slopeM = dv(d, 'slopeM', 1.5);
    st.slopeLane = Math.round(dv(d, 'slopeLane', 2) * 10) / 10;
    st.slopeShoulder = Math.round(dv(d, 'slopeShoulder', 3) * 10) / 10;
    st.slopeSidewalk = Math.round(dv(d, 'slopeSidewalk', 2) * 10) / 10;
    st.emergency = 0;

    if (st.system === 'ur') {
      st.emergency = (st.level === '快速路' && st.lanes / 2 < 3) ? dv(d, 'emergency', 3) : 0;
    } else {
      st.emergency = 0;
      st.form = '整体式';
    }

    /* 分隔带与断面形式匹配 */
    if (st.system === 'ur') {
      if (st.form === '单幅' || st.form === '两幅') {
        st.sideMedian = 0;
        if (st.form === '单幅') st.median = 0;
      }
    }
  }

  /* ---------------- 渲染 ---------------- */
  function render() {
    readForm();
    model = SEC.build(st);

    var showDims = CE.byId('cb-dims').checked;
    var showLabels = CE.byId('cb-labels').checked;
    var showPave = CE.byId('cb-pave').checked;

    var svg = CE.DRAW.section(model, {
      theme: theme,
      showDims: showDims,
      showLabels: showLabels,
      showPave: showPave,
      title: { project: st.title.project || '—', name: '标准横断面图', no: st.title.no, scale: st.title.scale, date: CE.today() },
      id: 'main'
    });

    el.canvas.innerHTML = svg;
    el.canvas.classList.toggle('is-paper', theme === 'paper');
    lastSvg = svg;

    renderStats();
    renderMsgs();
    renderStdNote();
    renderTitlebar();
    renderLegend();
  }

  var lastSvg = '';

  function renderTitlebar() {
    var box = CE.byId('titlebar');
    if (!box) return;
    var rows = [
      ['工程名称', st.title.project || '—'],
      ['图名', '标准横断面图（' + st.level + '）'],
      ['图号', st.title.no || 'RD-SEC-01'],
      ['比例', st.title.scale],
      ['日期', CE.today()]
    ];
    box.innerHTML = rows.map(function (r) {
      return '<div>' + CE.esc(r[0]) + '<b>' + CE.esc(r[1]) + '</b></div>';
    }).join('');
  }

  function renderLegend() {
    var box = CE.byId('legend');
    if (!box) return;
    var seen = {}, items = [];
    model.half.forEach(function (p) {
      if (seen[p.kind]) return;
      seen[p.kind] = 1;
      items.push('<span><i style="background:' + p.color + '"></i>' + CE.esc(p.label) + '</span>');
    });
    model.pave.forEach(function (L) {
      items.push('<span><i style="background:' + L.color + '"></i>' + CE.esc(L.name) + ' ' + Math.round(L.t * 100) + ' cm</span>');
    });
    box.innerHTML = items.join('');
  }

  function renderStats() {
    var s = model.stats;
    var items = [
      ['路基宽度', CE.fmt(s.roadbed, 2), 'm'],
      ['占地宽度', CE.fmt(s.land, 2), 'm'],
      ['机动车道', CE.fmt(s.carriageway, 2), 'm'],
      ['中央分隔带', CE.fmt(s.median, 2), 'm'],
      ['非机动车道·双侧', CE.fmt(s.bike, 2), 'm'],
      ['人行道·双侧', CE.fmt(s.sidewalk, 2), 'm'],
      ['路面结构', CE.fmt(model.paveT * 100, 0), 'cm'],
      ['车道', st.lanes + ' × ' + CE.fmt(st.laneW, 2), 'm']
    ];
    el.stats.innerHTML = items.map(function (it) {
      return '<div class="rs-stat"><b>' + it[1] + '<small>' + it[2] + '</small></b><span>' + it[0] + '</span></div>';
    }).join('');
  }

  function renderMsgs() {
    var list = model.warnings.map(function (w) { return { type: 'warn', text: w }; });

    /* 断面形式与组成的一致性 */
    if (st.system === 'ur') {
      if ((st.form === '三幅' || st.form === '四幅') && st.sideMedian <= 0) {
        list.push({ type: 'info', text: '三幅/四幅路应设两侧带，当前两侧带为 0，请补充或改为单幅/两幅。' });
      }
      if ((st.form === '单幅') && st.sideMedian > 0) {
        list.push({ type: 'info', text: '单幅路一般不设两侧带，当前已设置 ' + CE.fmt(st.sideMedian, 2) + ' m。' });
      }
    }
    if (st.system === 'hw' && st.sidewalk > 0) {
      list.push({ type: 'info', text: '公路断面中出现人行道/非机动车道，请确认是否位于城镇路段。' });
    }
    if (!list.length) list.push({ type: 'ok', text: '断面组成与规范常用值一致，未发现明显超限。' });

    CE.messages(el.msgs, list);
  }

  function renderStdNote() {
    var d = STD[st.system].defaults(st.level, st.speed, st.laneType === 'car');
    var lw = d.laneW || {};
    el.note.innerHTML = '车道宽 ' + CE.fmt(st.laneW, 2) + ' m；<span class="src-tag ' +
      (lw.src === 'code' ? 'src-code' : 'src-typical') + '">' + STD.srcLabel(lw.src) + '</span> ' +
      CE.esc(lw.clause || '');
    el.tag.textContent = STD[st.system].code;
  }

  /* ---------------- 路面结构编辑 ---------------- */
  function renderPave() {
    el.paveRows.innerHTML = st.pave.map(function (l, i) {
      return '<div class="pave-row">' +
        '<input data-pave="name" data-i="' + i + '" value="' + CE.esc(l.name) + '" aria-label="结构层名称">' +
        '<input data-pave="t" data-i="' + i + '" type="number" step="1" min="0" value="' + Math.round(l.t * 100) + '" aria-label="厚度 cm">' +
        '<span class="pave-swatch" style="background:' + l.color + '" title="颜色"></span>' +
        '</div>';
    }).join('');
    updatePaveTotal();
  }

  function updatePaveTotal() {
    var total = st.pave.reduce(function (s, l) { return s + (Number(l.t) || 0); }, 0);
    if (el.paveTotal) el.paveTotal.textContent = CE.fmt(total * 100, 0) + ' cm';
    if (el.paveSum) el.paveSum.textContent = CE.fmt(total * 100, 0) + 'cm';
  }

  /* ---------------- 导出 ---------------- */
  function fileName(ext) {
    var nm = (st.title.project ? st.title.project + '_' : '') + st.level + '_' + model.width.toFixed(2) + 'm';
    return CE.slug(nm) + '.' + ext;
  }

  function paperSvg() {
    return CE.DRAW.section(model, {
      theme: 'paper', showDims: true, showLabels: true, showPave: true,
      title: { project: st.title.project || '—', name: '标准横断面图', no: st.title.no, scale: st.title.scale, date: CE.today() },
      id: 'export'
    });
  }

  var exportUrl = null;

  function showExport(name, blob, copyText) {
    var bar = CE.byId('export-bar');
    if (!bar) return;
    if (exportUrl) { try { URL.revokeObjectURL(exportUrl); } catch (e) { } }
    exportUrl = URL.createObjectURL(blob);

    CE.byId('export-name').textContent = name + '  ·  ' + CE.fileSize(blob.size);
    var link = CE.byId('export-link');
    link.href = exportUrl;
    link.setAttribute('download', name);
    link.textContent = '保存文件';

    var copyBtn = CE.byId('export-copy');
    if (copyText) {
      copyBtn.hidden = false;
      copyBtn.onclick = function () { CE.copy(copyText, copyBtn); };
    } else {
      copyBtn.hidden = true;
    }

    CE.byId('export-hint').textContent = CE.inFrame()
      ? '页面在预览框内，浏览器可能拦截下载：请点「保存文件」，或在新标签页打开本页再导出'
      : '若浏览器未弹出保存框、也没自动下载，请点「保存文件」';
    bar.hidden = false;
  }

  function failExport(e) {
    if (window.console) console.error(e);
    var bar = CE.byId('export-bar');
    if (bar) {
      CE.byId('export-name').textContent = '导出失败：' + ((e && e.message) || e);
      CE.byId('export-hint').textContent = '详情见浏览器控制台（F12）';
      bar.hidden = false;
    }
    CE.toast('导出失败', 'bad');
  }

  function exportStatus(status, name) {
    var hint = CE.byId('export-hint');
    if (status === 'saved') {
      if (hint) hint.textContent = '已保存到所选位置';
      CE.toast('已保存：' + name);
    } else if (status === 'downloaded') {
      if (hint) hint.textContent = '已交给浏览器下载（默认在「下载」文件夹）';
      CE.toast('已开始下载：' + name);
    } else if (status === 'aborted') {
      CE.toast('已取消保存');
    } else {
      CE.toast('浏览器阻止了下载，请点「保存文件」', 'bad');
    }
  }

  function exportDxf() {
    try {
      var dxf = CE.DXF.section(model, {
        unicode: true,
        title: { project: st.title.project || '—', name: '标准横断面图', no: st.title.no, scale: st.title.scale, date: CE.today() }
      });
      var name = fileName('dxf');
      var type = 'application/dxf;charset=utf-8';
      var blob = new Blob([dxf], { type: type });

      showExport(name, blob, dxf);
      CE.saveFile(name, blob, type).then(function (status) { exportStatus(status, name); });
    } catch (e) { failExport(e); }
  }

  function exportSvg() {
    try {
      var svg = paperSvg();
      var name = fileName('svg');
      var type = 'image/svg+xml;charset=utf-8';
      var blob = new Blob([svg], { type: type });

      showExport(name, blob, svg);
      CE.saveFile(name, blob, type).then(function (status) { exportStatus(status, name); });
    } catch (e) { failExport(e); }
  }

  function exportPng() {
    try {
      CE.svgToPng(paperSvg(), 2400, 1.5).then(function (blob) {
        var name = fileName('png');
        showExport(name, blob, null);
        /* 光栅化是异步的，此时用户手势已失效，只能走普通下载 */
        CE.downloadBlob(name, blob);
        CE.toast('PNG 已生成：' + name);
      }).catch(failExport);
    } catch (e) { failExport(e); }
  }

  /* ---------------- 事件绑定 ---------------- */
  function bind() {
    /* 导出（优先绑定，避免后续代码异常导致按钮失效） */
    CE.byId('btn-dxf').addEventListener('click', exportDxf);
    CE.byId('btn-svg').addEventListener('click', exportSvg);
    CE.byId('btn-png').addEventListener('click', exportPng);

    var closeExp = CE.byId('export-close');
    if (closeExp) closeExp.addEventListener('click', function () {
      CE.byId('export-bar').hidden = true;
      if (exportUrl) { try { URL.revokeObjectURL(exportUrl); } catch (e) { } exportUrl = null; }
    });

    /* 体系切换 */
    var seg = CE.byId('sys-seg');
    seg.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-sys]');
      if (!b) return;
      var sys = b.getAttribute('data-sys');
      if (sys === st.system) return;
      st.system = sys;
      Array.prototype.forEach.call(seg.querySelectorAll('button'), function (x) {
        x.classList.toggle('is-on', x === b);
      });
      st.level = sys === 'hw' ? '高速公路' : '主干路';
      st.lanes = sys === 'hw' ? 4 : 6;
      st.form = sys === 'hw' ? '整体式' : '三幅';
      buildLevels(); buildSpeeds(); buildForms(); applyDefaults(); writeForm(); render();
    });

    /* 主题 */
    var tseg = CE.byId('theme-seg');
    tseg.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-theme]');
      if (!b) return;
      theme = b.getAttribute('data-theme');
      Array.prototype.forEach.call(tseg.querySelectorAll('button'), function (x) {
        x.classList.toggle('is-on', x === b);
      });
      render();
    });

    /* 预设 */
    CE.byId('f_preset').addEventListener('change', function () {
      var id = this.value;
      if (!id) return;
      var p = CE.PRESETS.filter(function (x) { return x.id === id; })[0];
      if (!p) return;
      st.system = p.system;
      st.level = p.level;
      st.speed = p.speed;
      Array.prototype.forEach.call(CE.$$('#sys-seg button'), function (x) {
        x.classList.toggle('is-on', x.getAttribute('data-sys') === p.system);
      });
      Object.keys(p.input).forEach(function (k) { st[k] = p.input[k]; });
      buildLevels(); buildSpeeds(); buildForms();
      writeForm(); render();
      CE.toast('已套用：' + p.name);
    });

    /* 等级 / 速度 / 车道类型变化 → 重新取规范默认值 */
    ['f_level', 'f_speed', 'f_laneType'].forEach(function (id) {
      CE.byId(id).addEventListener('change', function () {
        readForm();
        if (id === 'f_level') buildSpeeds();
        applyDefaults();
        writeForm(); render();
      });
    });

    /* 其余输入实时重算 */
    var side = CE.$('.rs-side');
    var run = CE.debounce(function () { render(); }, 70);
    side.addEventListener('input', function (e) {
      if (e.target.id === 'f_project' || e.target.id === 'f_no') return;
      if (e.target.id === 'f_scale') return;
      run();
    });

    /* 标注开关 */
    ['cb-dims', 'cb-labels', 'cb-pave'].forEach(function (id) {
      CE.byId(id).addEventListener('change', render);
    });

    /* 路面结构行 */
    el.paveRows.addEventListener('input', function (e) {
      var i = Number(e.target.getAttribute('data-i'));
      var field = e.target.getAttribute('data-pave');
      if (isNaN(i) || !st.pave[i]) return;
      if (field === 'name') st.pave[i].name = e.target.value || '结构层';
      if (field === 't') st.pave[i].t = CE.clamp(CE.num(e.target.value, 0), 0, 100) / 100;
      updatePaveTotal();
      run();
    });

    /* 图签输入 */
    ['f_project', 'f_no'].forEach(function (id) {
      CE.byId(id).addEventListener('input', run);
    });
    CE.byId('f_scale').addEventListener('change', run);

    /* 打印：切白底出图 */
    var prevTheme = null;
    window.addEventListener('beforeprint', function () {
      if (theme !== 'paper') { prevTheme = theme; theme = 'paper'; render(); }
    });
    window.addEventListener('afterprint', function () {
      if (prevTheme) { theme = prevTheme; prevTheme = null; render(); }
    });
    CE.byId('btn-print').addEventListener('click', function () { window.print(); });
  }

  /* ---------------- 启动 ---------------- */
  buildPresets();
  buildLevels();
  buildSpeeds();
  buildForms();
  applyDefaults();
  writeForm();
  renderPave();
  bind();
  render();
})();
