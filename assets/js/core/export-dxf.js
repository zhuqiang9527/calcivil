/* ============================================================
   DXF 导出（R12 ASCII，AC1009）
   CE.DXF.section(model, opts) → DXF 文本
   opts: { unicode:true|false, title:{...}, layersOnly:false }
   ------------------------------------------------------------
   单位 mm；原点取图面左下角；中文以 \U+XXXX 转义输出，
   AutoCAD 2004+/中望/LibreCAD 可识别；如需纯英文标注把
   unicode 设为 false。
   ============================================================ */
(function (root) {
  'use strict';
  var CE = root.CE;

  var LAYERS = [
    ['RD-EDGE', 7], ['RD-PAVE', 30], ['RD-LANE', 4], ['RD-SHOULDER', 8],
    ['RD-MEDIAN', 3], ['RD-BIKE', 4], ['RD-SIDEWALK', 9], ['RD-VERGE', 3],
    ['RD-DITCH', 5], ['RD-SLOPE', 2], ['RD-CURB', 8], ['RD-MARK', 7],
    ['RD-CENTER', 2], ['RD-DIM', 1], ['RD-TEXT', 7], ['RD-TITLE', 7],
    ['RD-PV0', 34], ['RD-PV1', 35], ['RD-PV2', 36], ['RD-PV3', 37],
    ['RD-PV4', 38], ['RD-PV5', 39]
  ];

  var KIND_LAYER = {
    median: 'RD-MEDIAN', curbStrip: 'RD-LANE', lane: 'RD-LANE',
    emergency: 'RD-SHOULDER', shoulder: 'RD-SHOULDER', soilShoulder: 'RD-SHOULDER',
    bike: 'RD-BIKE', sideMedian: 'RD-VERGE', verge: 'RD-VERGE',
    facility: 'RD-SIDEWALK', sidewalk: 'RD-SIDEWALK',
    ditch: 'RD-DITCH', slope: 'RD-SLOPE'
  };

  function section(model, opts) {
    opts = opts || {};
    var uni = opts.unicode !== false;
    var bb = model.bbox;
    var baseY = bb.minY - 2.2;
    var baseX = bb.minX;
    var L = [];

    function pair(c, v) { L.push(String(c)); L.push(String(v)); }
    function fr(v) { return (Math.round(v * 1000) / 1000).toString(); }
    function mx(x) { return (x - baseX) * 1000; }
    function my(y) { return (y - baseY) * 1000; }

    function enc(s) {
      s = String(s == null ? '' : s);
      if (!uni) return s.replace(/[^\x20-\x7e]/g, '?');
      var out = '';
      for (var i = 0; i < s.length; i++) {
        var c = s.charCodeAt(i);
        if (c > 126) out += '\\U+' + ('000' + c.toString(16).toUpperCase()).slice(-4);
        else out += s[i];
      }
      return out;
    }

    /* ---------------- header ---------------- */
    pair(0, 'SECTION'); pair(2, 'HEADER');
    pair(9, '$ACADVER'); pair(1, 'AC1009');
    pair(9, '$INSBASE'); pair(10, '0.0'); pair(20, '0.0'); pair(30, '0.0');
    pair(9, '$EXTMIN'); pair(10, '0.0'); pair(20, '0.0'); pair(30, '0.0');
    pair(9, '$EXTMAX');
    pair(10, fr(mx(bb.maxX) + 2000)); pair(20, fr(my(bb.maxY) + 1500)); pair(30, '0.0');
    pair(9, '$LIMMIN'); pair(10, '0.0'); pair(20, '0.0');
    pair(9, '$LIMMAX'); pair(10, fr(mx(bb.maxX) + 2000)); pair(20, fr(my(bb.maxY) + 1500));
    pair(9, '$LTSCALE'); pair(40, '1.0');
    pair(9, '$TEXTSTYLE'); pair(7, 'STANDARD');
    pair(0, 'ENDSEC');

    /* ---------------- tables ---------------- */
    pair(0, 'SECTION'); pair(2, 'TABLES');

    pair(0, 'TABLE'); pair(2, 'LTYPE'); pair(70, '1');
    pair(0, 'LTYPE'); pair(2, 'CONTINUOUS'); pair(70, '64'); pair(3, 'Solid line');
    pair(72, '65'); pair(73, '0'); pair(40, '0.0');
    pair(0, 'ENDTAB');

    pair(0, 'TABLE'); pair(2, 'LAYER'); pair(70, String(LAYERS.length));
    LAYERS.forEach(function (l) {
      pair(0, 'LAYER'); pair(2, l[0]); pair(70, '0'); pair(62, String(l[1])); pair(6, 'CONTINUOUS');
    });
    pair(0, 'ENDTAB');

    pair(0, 'TABLE'); pair(2, 'STYLE'); pair(70, '1');
    pair(0, 'STYLE'); pair(2, 'STANDARD'); pair(70, '0'); pair(40, '0.0');
    pair(41, '1.0'); pair(50, '0.0'); pair(71, '0'); pair(42, '2.5');
    pair(3, 'txt'); pair(4, '');
    pair(0, 'ENDTAB');

    pair(0, 'ENDSEC');

    /* ---------------- entities ---------------- */
    pair(0, 'SECTION'); pair(2, 'ENTITIES');

    function line(layer, x1, y1, x2, y2) {
      pair(0, 'LINE'); pair(8, layer);
      pair(10, fr(mx(x1))); pair(20, fr(my(y1))); pair(30, '0.0');
      pair(11, fr(mx(x2))); pair(21, fr(my(y2))); pair(31, '0.0');
    }

    function poly(layer, pts, closed) {
      pair(0, 'POLYLINE'); pair(8, layer); pair(66, '1'); pair(70, closed ? '1' : '0');
      pair(10, '0.0'); pair(20, '0.0'); pair(30, '0.0');
      pts.forEach(function (p) {
        pair(0, 'VERTEX'); pair(8, layer);
        pair(10, fr(mx(p[0]))); pair(20, fr(my(p[1]))); pair(30, '0.0');
      });
      pair(0, 'SEQEND'); pair(8, layer);
    }

    /* SOLID 顶点顺序为 1-2-4-3 */
    function solid(layer, a, b, c, d) {
      pair(0, 'SOLID'); pair(8, layer);
      pair(10, fr(mx(a[0]))); pair(20, fr(my(a[1]))); pair(30, '0.0');
      pair(11, fr(mx(b[0]))); pair(21, fr(my(b[1]))); pair(31, '0.0');
      pair(12, fr(mx(d[0]))); pair(22, fr(my(d[1]))); pair(32, '0.0');
      pair(13, fr(mx(c[0]))); pair(23, fr(my(c[1]))); pair(33, '0.0');
    }

    function text(layer, x, y, h, s, rot, align) {
      pair(0, 'TEXT'); pair(8, layer);
      pair(10, fr(mx(x))); pair(20, fr(my(y))); pair(30, '0.0');
      pair(40, fr(h)); pair(1, enc(s));
      if (rot) pair(50, fr(rot));
      if (align) { pair(72, String(align)); pair(11, fr(mx(x))); pair(21, fr(my(y))); pair(31, '0.0'); }
      pair(7, 'STANDARD');
    }

    var fs = opts.fs || CE.clamp(model.width / 85, 0.16, 0.40);

    /* 1. 非铺装部件填充 */
    model.parts.forEach(function (p) {
      if (['lane', 'curbStrip', 'shoulder', 'emergency', 'bike'].indexOf(p.kind) >= 0) return;
      var layer = KIND_LAYER[p.kind] || 'RD-EDGE';
      if (p.poly) {
        poly(layer, p.poly, true);
        solid(layer, p.poly[0], p.poly[1], p.poly[2], p.poly[3]);
      } else {
        var d = { median: 0.5, sideMedian: 0.45, verge: 0.45, facility: 0.3, sidewalk: 0.35, soilShoulder: 0.35 }[p.kind] || 0.3;
        var pts = [[p.x0, p.y0], [p.x1, p.y1], [p.x1, p.y1 - d], [p.x0, p.y0 - d]];
        poly(layer, pts, true);
        solid(layer, pts[0], pts[1], pts[2], pts[3]);
      }
    });

    /* 2. 路面结构层 */
    var top = 0;
    model.pave.forEach(function (L2, i) {
      var layer = 'RD-PV' + Math.min(i, 5);
      model.parts.forEach(function (p) {
        if (['lane', 'curbStrip', 'shoulder', 'emergency', 'bike'].indexOf(p.kind) < 0) return;
        var a = [p.x0, p.y0 - top], b = [p.x1, p.y1 - top];
        var c = [p.x1, p.y1 - top - L2.t], d = [p.x0, p.y0 - top - L2.t];
        solid(layer, a, b, c, d);
        line('RD-PAVE', a[0], a[1], b[0], b[1]);
      });
      top += L2.t;
      /* 层底轮廓 */
      model.parts.forEach(function (p) {
        if (['lane', 'curbStrip', 'shoulder', 'emergency', 'bike'].indexOf(p.kind) < 0) return;
        line('RD-PAVE', p.x0, p.y0 - top, p.x1, p.y1 - top);
      });
    });

    /* 3. 缘石立面 */
    model.parts.forEach(function (p) {
      if (!(p.lift > 0)) return;
      var w = Math.min(0.15, p.w * 0.2);
      var rx = p.faceDir > 0 ? p.faceX : p.faceX - w;
      solid('RD-CURB', [rx, p.base], [rx + w, p.base], [rx + w, p.base + p.lift], [rx, p.base + p.lift]);
    });

    /* 4. 车道分隔线 / 中心线 */
    model.parts.forEach(function (p) {
      if (p.kind !== 'lane') return;
      for (var i = 1; i < p.count; i++) {
        var x = p.x0 + i * p.unit;
        var y = p.y0 - (i * p.unit) * p.slope;
        line('RD-MARK', x, y, x, y - 0.35);
      }
    });

    if (model.input.median > 0) {
      dash([0, model.bbox.maxY + 0.4], [0, model.bbox.minY + 0.1], 0.6, 0.15, 'RD-CENTER');
    } else {
      [-0.09, 0.09].forEach(function (dx) {
        line('RD-CENTER', dx, model.bbox.maxY + 0.4, dx, model.bbox.minY + 0.1);
      });
    }

    /* 5. 尺寸线 */
    var yD1 = model.bbox.minY - 0.55;
    var yD2 = model.bbox.minY - 1.15;
    var yD3 = model.bbox.minY - 1.55;

    model.parts.forEach(function (p) {
      if (p.kind === 'slope') return;
      if (Math.abs(p.x1 - p.x0) < 0.02) return;
      line('RD-DIM', p.x0, yD1, p.x1, yD1);
      line('RD-DIM', p.x0, yD1 + 0.12, p.x0, yD1 - 0.12);
      line('RD-DIM', p.x1, yD1 + 0.12, p.x1, yD1 - 0.12);
      var label = (p.kind === 'lane' && p.count > 1) ? p.count + 'x' + p.unit.toFixed(2) : p.w.toFixed(2);
      text('RD-TEXT', (p.x0 + p.x1) / 2, yD1 - 0.05, fs * 0.8, label, 0, 1);
    });

    line('RD-DIM', -model.halfWidth, yD2, model.halfWidth, yD2);
    line('RD-DIM', -model.halfWidth, yD2 + 0.15, -model.halfWidth, yD2 - 0.15);
    line('RD-DIM', model.halfWidth, yD2 + 0.15, model.halfWidth, yD2 - 0.15);
    text('RD-TEXT', 0, yD2 - 0.05, fs * 0.9, 'W=' + model.width.toFixed(2) + 'm', 0, 1);

    /* 6. 部件名称 */
    model.parts.forEach(function (p, i) {
      if (p.kind === 'slope' || p.kind === 'ditch' || p.kind === 'curbStrip') return;
      var cx = (p.x0 + p.x1) / 2;
      var yy = Math.max(p.y0, p.y1) + 0.35 + (i % 2 ? 0.45 : 0);
      text('RD-TEXT', cx, yy, fs * 0.9, p.label, 0, 1);
    });

    /* 7. 图签（置于图形上方右侧，避开尺寸链） */
    var tbW = Math.max(9000, model.width * 0.26 * 1000);
    var tbX = mx(bb.maxX) - tbW;
    var rowH = fs * 1.2 * 1000;
    var rows = [
      ['工程名称', (opts.title && opts.title.project) || '-'],
      ['图名', (opts.title && opts.title.name) || '标准横断面图'],
      ['图号', (opts.title && opts.title.no) || 'RD-SEC-01'],
      ['比例', (opts.title && opts.title.scale) || '1:100'],
      ['日期', (opts.title && opts.title.date) || CE.today()]
    ];
    var boxH = rowH * rows.length;
    var tbY = my(bb.maxY) + 500;
    line('RD-TITLE', tbX, tbY, tbX + tbW, tbY);
    line('RD-TITLE', tbX + tbW, tbY, tbX + tbW, tbY + boxH);
    line('RD-TITLE', tbX, tbY + boxH, tbX + tbW, tbY + boxH);
    line('RD-TITLE', tbX, tbY, tbX, tbY + boxH);
    line('RD-TITLE', tbX + 2900, tbY, tbX + 2900, tbY + boxH);
    rows.forEach(function (r, i) {
      var yy = tbY + boxH - rowH * (i + 1);
      if (i) line('RD-TITLE', tbX, yy, tbX + tbW, yy);
      text('RD-TEXT', tbX + 150, yy + rowH * 0.28, 250, r[0], 0, 0);
      text('RD-TEXT', tbX + 3050, yy + rowH * 0.28, 250, r[1], 0, 0);
    });

    pair(0, 'ENDSEC');
    pair(0, 'EOF');

    return L.join('\r\n') + '\r\n';

    /* 虚线辅助：沿线段分段 */
    function dash(p0, p1, on, off, layer, vertical) {
      var len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
      if (len <= 0) return;
      var ux = (p1[0] - p0[0]) / len, uy = (p1[1] - p0[1]) / len;
      var t = 0;
      while (t < len) {
        var e = Math.min(t + on, len);
        line(layer, p0[0] + ux * t, p0[1] + uy * t, p0[0] + ux * e, p0[1] + uy * e);
        t = e + off;
      }
    }
  }

  CE.DXF = { section: section, LAYERS: LAYERS };
})(window);
