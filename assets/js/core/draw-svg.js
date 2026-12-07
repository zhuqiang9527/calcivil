/* ============================================================
   横断面 SVG 渲染
   CE.DRAW.section(model, opts) → SVG 字符串
   opts: { theme:'dark'|'paper', showDims, showLabels, showPave, id }
   ------------------------------------------------------------
   坐标：x 以中心线为 0；SVG 的 y 取负值（世界坐标 y 向上）
   ============================================================ */
(function (root) {
  'use strict';
  var CE = root.CE;

  var PAVE_KINDS = { lane: 1, curbStrip: 1, shoulder: 1, emergency: 1, bike: 1 };
  var DEPTH = { median: 0.50, sideMedian: 0.45, verge: 0.45, facility: 0.30, sidewalk: 0.35, soilShoulder: 0.35 };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function n(v) { return Math.round(v * 1000) / 1000; }
  function fmtW(v) { return (Math.round(v * 100) / 100).toFixed(2); }

  function themeColors(theme) {
    return theme === 'paper'
      ? { bg: '#ffffff', ink: '#1d2430', sub: '#4d5665', edge: '#2a3240', dim: '#7a8494',
          mark: '#ffffff', center: '#c8961e', curb: '#8a8f98' }
      : { bg: 'transparent', ink: '#dce8f4', sub: '#8ba3bc', edge: '#8fb4d6', dim: '#7f97b0',
          mark: '#e8f1fa', center: '#f0a84e', curb: '#9aa7b6' };
  }

  /* 部件名称排版：按碰撞分行，不用旋转，避免压住上方内容 */
  function layoutLabels(model, fs) {
    var items = [], rowEnd = [], maxRow = 0;
    model.parts.forEach(function (p) {
      if (p.kind === 'slope' || p.kind === 'ditch' || p.kind === 'curbStrip') return;
      var text = p.short || p.label;
      if (p.kind === 'lane' && p.count > 1) text = p.count + ' 车道';
      var est = text.length * fs * 0.95;
      var cx = (p.x0 + p.x1) / 2;
      var w = Math.abs(p.x1 - p.x0);
      var x0 = cx - est / 2, x1 = cx + est / 2;
      var row = 0;
      while (rowEnd[row] !== undefined && x0 < rowEnd[row] + fs * 0.25) row++;
      rowEnd[row] = x1;
      if (row > maxRow) maxRow = row;
      items.push({
        text: text, x: cx, row: row,
        y: Math.max(p.y0, p.y1),
        narrow: est > w * 0.95
      });
    });
    return { items: items, maxRow: maxRow };
  }

  function section(model, opts) {
    opts = opts || {};
    var T = themeColors(opts.theme);
    var uid = opts.id || ('s' + Math.random().toString(36).slice(2, 7));
    var W = model.width;
    var fs = CE.clamp(W / 70, 0.26, 0.80);
    var padX = Math.max(1.0, W * 0.04);
    var bb = model.bbox;

    var showLabels = opts.showLabels !== false;
    var lab = showLabels ? layoutLabels(model, fs) : { items: [], maxRow: 0 };
    var headerH = showLabels ? (fs * 1.2 + lab.maxRow * fs * 1.25 + 0.3) : 0.4;
    var dimH = CE.clamp(W * 0.045, 1.35, 1.8);

    var minX = bb.minX - padX, maxX = bb.maxX + padX;
    var topY = bb.maxY + headerH;
    var botY = bb.minY - dimH;
    var vbW = maxX - minX, vbH = topY - botY;

    var out = [];
    var pxW = 1500, pxH = Math.max(80, Math.round(pxW * vbH / vbW));
    out.push('<svg xmlns="http://www.w3.org/2000/svg" width="' + pxW + '" height="' + pxH +
      '" viewBox="' + [n(minX), n(-topY), n(vbW), n(vbH)].join(' ') +
      '" class="rs-svg rs-svg-' + (opts.theme || 'dark') + '" preserveAspectRatio="xMidYMid meet" role="img" aria-label="标准横断面图">');

    out.push('<defs><marker id="arw-' + uid + '" viewBox="0 0 10 10" refX="9" refY="5" markerUnits="userSpaceOnUse" markerWidth="0.26" markerHeight="0.26" orient="auto-start-reverse">' +
      '<path d="M0,0 L10,5 L0,10 z" fill="' + T.dim + '"/></marker></defs>');

    if (T.bg !== 'transparent') {
      out.push('<rect x="' + n(minX) + '" y="' + n(-topY) + '" width="' + n(vbW) + '" height="' + n(vbH) + '" fill="' + T.bg + '"/>');
    }

    /* ---------- 部件填充 ---------- */
    out.push('<g class="rs-parts">');
    model.parts.forEach(function (p) {
      if (PAVE_KINDS[p.kind]) {
        if (model.paveT > 0 && opts.showPave !== false) return;
        var pv = [[p.x0, p.y0], [p.x1, p.y1], [p.x1, p.y1 - 0.06], [p.x0, p.y0 - 0.06]];
        out.push(poly(pv, opts.theme === 'paper' ? '#d8d8d8' : '#3a4653', 'none', 0));
        return;
      }
      if (p.poly) {
        out.push(poly(p.poly, fill(p), T.edge, 0.012));
      } else {
        var d = DEPTH[p.kind] || 0.3;
        out.push(poly([[p.x0, p.y0], [p.x1, p.y1], [p.x1, p.y1 - d], [p.x0, p.y0 - d]], fill(p), 'none', 0));
      }
    });
    out.push('</g>');

    /* ---------- 路面结构层 ---------- */
    if (opts.showPave !== false && model.paveT > 0) {
      out.push('<g class="rs-pave">');
      model.parts.forEach(function (p) {
        if (!PAVE_KINDS[p.kind]) return;
        var top = 0;
        model.pave.forEach(function (L) {
          var pts = [[p.x0, p.y0 - top], [p.x1, p.y1 - top], [p.x1, p.y1 - top - L.t], [p.x0, p.y0 - top - L.t]];
          out.push(poly(pts, opts.theme === 'paper' ? (L.colorPaper || L.color) : L.color, 'none', 0));
          top += L.t;
        });
        out.push('<line x1="' + n(p.x0) + '" y1="' + n(-(p.y0 - model.paveT)) + '" x2="' + n(p.x1) + '" y2="' + n(-(p.y1 - model.paveT)) +
          '" stroke="' + T.edge + '" stroke-width="0.02" opacity="0.85"/>');
      });
      out.push('</g>');
    }

    /* ---------- 缘石 ---------- */
    out.push('<g class="rs-curb">');
    model.parts.forEach(function (p) {
      if (!(p.lift > 0)) return;
      var w = Math.min(0.14, p.w * 0.2);
      var rx = p.faceDir > 0 ? p.faceX : p.faceX - w;
      out.push('<rect x="' + n(rx) + '" y="' + n(-(p.base + p.lift)) + '" width="' + n(w) + '" height="' + n(p.lift) +
        '" fill="' + T.curb + '"/>');
    });
    out.push('</g>');

    /* ---------- 车道线 ---------- */
    out.push('<g class="rs-marks">');
    model.parts.forEach(function (p) {
      if (p.kind !== 'lane' || p.count < 2) return;
      for (var i = 1; i < p.count; i++) {
        var x = p.x0 + i * p.unit;
        var yy = p.y0 - (i * p.unit) * p.slope;
        out.push('<line x1="' + n(x) + '" y1="' + n(-yy) + '" x2="' + n(x) + '" y2="' + n(-(yy - 0.25)) +
          '" stroke="' + T.mark + '" stroke-width="0.05" opacity="0.8"/>');
      }
    });
    out.push('</g>');

    /* ---------- 中心线 ---------- */
    if (model.input.median > 0) {
      out.push('<line x1="0" y1="' + n(-(bb.maxY + 0.35)) + '" x2="0" y2="' + n(-(bb.minY + 0.05)) +
        '" stroke="' + T.center + '" stroke-width="0.025" stroke-dasharray="0.5,0.18,0.08,0.18"/>');
    } else {
      [-0.09, 0.09].forEach(function (dx) {
        out.push('<line x1="' + n(dx) + '" y1="' + n(-(bb.maxY + 0.3)) + '" x2="' + n(dx) + '" y2="' + n(-(bb.minY + 0.05)) +
          '" stroke="' + T.center + '" stroke-width="0.06"/>');
      });
    }

    /* ---------- 尺寸 ---------- */
    if (opts.showDims !== false) {
      var yD1 = bb.minY - 0.40;
      var yD2 = bb.minY - 0.88;
      var yD3 = bb.minY - 1.22;

      model.parts.forEach(function (p) {
        if (p.kind === 'slope') return;
        if (Math.abs(p.x1 - p.x0) < 0.02) return;
        out.push(dimLine(p.x0, p.x1, yD1, T));
        var label = (p.kind === 'lane' && p.count > 1) ? p.count + '×' + fmtW(p.unit) : fmtW(p.w);
        out.push(dimText((p.x0 + p.x1) / 2, yD1, label, Math.abs(p.x1 - p.x0), fs, T));
      });

      out.push(dimLine(-model.halfWidth, model.halfWidth, yD2, T));
      out.push(dimText(0, yD2, '总宽 ' + fmtW(model.width) + ' m', model.width, fs * 1.05, T));

      var car = carriagewayRange(model);
      if (car) {
        out.push(dimLine(car[0], car[1], yD3, T));
        out.push(dimText((car[0] + car[1]) / 2, yD3, '车行道 ' + fmtW(car[1] - car[0]) + ' m', car[1] - car[0], fs, T));
      }
    }

    /* ---------- 部件名称 ---------- */
    if (showLabels) {
      out.push('<g class="rs-labels">');
      lab.items.forEach(function (it) {
        var y = -(bb.maxY + fs * 1.15 + it.row * fs * 1.25);
        out.push('<text x="' + n(it.x) + '" y="' + n(y) + '" text-anchor="middle" font-size="' + n(fs * (it.narrow ? 0.86 : 1)) +
          '" fill="' + T.sub + '">' + esc(it.text) + '</text>');
      });
      out.push('</g>');
    }

    /* ---------- 坡度 ---------- */
    out.push('<g class="rs-slope">');
    var seen = {};
    model.parts.forEach(function (p) {
      if (!(p.slope > 0)) return;
      if (!(PAVE_KINDS[p.kind] || p.kind === 'soilShoulder')) return;
      var key = (p.x0 < 0 ? 'L' : 'R') + p.kind;
      if (seen[key]) return;
      seen[key] = 1;
      var cx = (p.x0 + p.x1) / 2;
      var yy = (p.y0 + p.y1) / 2;
      var w = Math.abs(p.x1 - p.x0);
      var grad = w > 0.01 ? (p.y1 - p.y0) / (p.x1 - p.x0) : 0;
      var len = Math.min(1.0, w * 0.55);
      out.push('<line x1="' + n(cx - len / 2) + '" y1="' + n(-yy) + '" x2="' + n(cx + len / 2) + '" y2="' + n(-(yy + grad * len)) +
        '" stroke="' + T.dim + '" stroke-width="0.014" marker-end="url(#arw-' + uid + ')"/>');
      out.push('<text x="' + n(cx) + '" y="' + n(-yy - fs * 0.28) + '" text-anchor="middle" font-size="' + n(fs * 0.76) +
        '" fill="' + T.dim + '">' + (p.slope * 100).toFixed(1) + '%</text>');
    });
    out.push('</g>');

    out.push('</svg>');
    return out.join('');

    function fill(p) {
      return opts.theme === 'paper' ? (p.colorPaper || p.color) : p.color;
    }
  }

  function poly(pts, fillColor, strokeColor, sw) {
    return '<polygon points="' + pts.map(function (pt) { return n(pt[0]) + ',' + n(-pt[1]); }).join(' ') +
      '" fill="' + fillColor + '" stroke="' + strokeColor + '" stroke-width="' + (sw || 0) + '"/>';
  }

  function dimLine(x0, x1, y, T) {
    if (Math.abs(x1 - x0) < 0.02) return '';
    return '<g class="rs-dim"><line x1="' + n(x0) + '" y1="' + n(-y) + '" x2="' + n(x1) + '" y2="' + n(-y) +
      '" stroke="' + T.dim + '" stroke-width="0.012"/>' +
      '<line x1="' + n(x0) + '" y1="' + n(-y + 0.11) + '" x2="' + n(x0) + '" y2="' + n(-y - 0.11) + '" stroke="' + T.dim + '" stroke-width="0.02"/>' +
      '<line x1="' + n(x1) + '" y1="' + n(-y + 0.11) + '" x2="' + n(x1) + '" y2="' + n(-y - 0.11) + '" stroke="' + T.dim + '" stroke-width="0.02"/>' +
      '</g>';
  }

  function dimText(cx, y, label, w, fs, T) {
    var t = String(label);
    var est = t.length * fs * 0.62;
    if (est > Math.abs(w) * 0.9 && Math.abs(w) < 1.0) {
      return '<text transform="translate(' + n(cx) + ',' + n(-y - 0.08) + ') rotate(-90)" text-anchor="start" ' +
        'font-size="' + n(fs * 0.76) + '" fill="' + T.dim + '">' + esc(t) + '</text>';
    }
    return '<text x="' + n(cx) + '" y="' + n(-y - 0.06) + '" text-anchor="middle" font-size="' + n(fs * 0.84) +
      '" fill="' + T.dim + '">' + esc(t) + '</text>';
  }

  function carriagewayRange(model) {
    var xs = [];
    model.parts.forEach(function (p) {
      if (p.kind === 'lane' || p.kind === 'curbStrip' || p.kind === 'emergency') xs.push([p.x0, p.x1]);
    });
    if (!xs.length) return null;
    return [
      Math.min.apply(null, xs.map(function (r) { return r[0]; })),
      Math.max.apply(null, xs.map(function (r) { return r[1]; }))
    ];
  }

  CE.DRAW = { section: section, themeColors: themeColors, fmtW: fmtW, layoutLabels: layoutLabels };
})(window);
