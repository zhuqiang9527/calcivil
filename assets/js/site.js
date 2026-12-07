/* ============================================================
   筑算 CALCIVIL — 共享运行时
   无依赖、无构建，直接以 file:// 打开亦可运行
   ============================================================ */
(function (root, doc) {
  'use strict';

  var CE = {};

  /* ---------- DOM ---------- */
  CE.$ = function (sel, ctx) { return (ctx || doc).querySelector(sel); };
  CE.$$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel)); };
  CE.byId = function (id) { return doc.getElementById(id); };

  /* ---------- numbers ---------- */
  CE.num = function (v, dft) {
    if (v === null || v === undefined || v === '') return dft;
    var n = parseFloat(String(v).replace(/[，,\s]/g, ''));
    return isFinite(n) ? n : dft;
  };

  /** 固定小数位 + 千分位，默认保留 2 位 */
  CE.fmt = function (n, d, sep) {
    if (n === null || n === undefined || !isFinite(n)) return '—';
    d = (d === undefined) ? 2 : d;
    var s = Math.abs(n).toFixed(d);
    var p = s.split('.');
    if (sep !== false) p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return (n < 0 ? '-' : '') + p.join('.');
  };

  /** 去掉多余的尾随零，用于简洁展示 */
  CE.trim = function (n, d) {
    if (!isFinite(n)) return '—';
    var s = CE.fmt(n, d === undefined ? 3 : d, false).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '');
    return s;
  };

  CE.clamp = function (n, a, b) { return Math.min(b, Math.max(a, n)); };

  /** 线性插值：在 xs / ys 之间取值，超出范围取端点 */
  CE.interp = function (x, xs, ys) {
    if (x <= xs[0]) return ys[0];
    var last = xs.length - 1;
    if (x >= xs[last]) return ys[last];
    for (var i = 0; i < last; i++) {
      if (x >= xs[i] && x <= xs[i + 1]) {
        var t = (x - xs[i]) / (xs[i + 1] - xs[i]);
        return ys[i] + t * (ys[i + 1] - ys[i]);
      }
    }
    return ys[last];
  };

  /** 向上取整到 step 的倍数 */
  CE.ceilTo = function (n, step) { return Math.ceil(n / step) * step; };

  /* ---------- strings ---------- */
  CE.pad = function (n, w) { var s = String(n); while (s.length < w) s = '0' + s; return s; };

  CE.esc = function (s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };

  /* ---------- events ---------- */
  CE.debounce = function (fn, ms) {
    var t;
    return function () {
      var a = arguments, self = this;
      clearTimeout(t);
      t = setTimeout(function () { fn.apply(self, a); }, ms || 90);
    };
  };

  /**
   * 绑定表单实时计算
   * @param {HTMLFormElement} form
   * @param {Function} calc 每次输入变化时调用
   */
  CE.live = function (form, calc) {
    if (!form) return;
    var run = CE.debounce(function () { calc(); }, 60);
    form.addEventListener('input', run);
    form.addEventListener('change', run);
    form.addEventListener('submit', function (e) { e.preventDefault(); calc(); });
    var reset = form.querySelector('[data-reset]');
    if (reset) {
      reset.addEventListener('click', function () {
        form.reset();
        calc();
      });
    }
    calc();
  };

  /* ---------- 结果渲染 ---------- */
  CE.setHero = function (numId, unitId, value, digits, label) {
    var n = CE.byId(numId);
    if (n) n.textContent = value;
    if (unitId) { var u = CE.byId(unitId); if (u) u.textContent = digits || ''; }
    if (label) { var l = CE.byId('hero-label'); if (l) l.textContent = label; }
  };

  CE.messages = function (el, list) {
    if (!el) return;
    if (!list || !list.length) { el.innerHTML = ''; return; }
    el.innerHTML = list.map(function (m) {
      var ic = { ok: '✓', warn: '!', bad: '×', info: 'i' }[m.type || 'info'];
      return '<li class="msg ' + (m.type || 'info') + '"><span class="ic">' + ic + '</span><span>' +
        (m.html || CE.esc(m.text)) + '</span></li>';
    }).join('');
  };

  CE.row = function (label, value, unit, cls, sub) {
    return '<div class="kv-row"><span class="kv-k">' + label +
      (sub ? '<small>' + sub + '</small>' : '') + '</span>' +
      '<span class="kv-v ' + (cls || '') + '">' + value +
      (unit ? '<span class="u">' + unit + '</span>' : '') + '</span></div>';
  };

  CE.bar = function (label, value, max, text) {
    var pct = max > 0 ? CE.clamp(value / max * 100, 0, 100) : 0;
    return '<div class="bar-row"><div class="bar-top"><span>' + label + '</span>' +
      '<b>' + (text || value) + '</b></div>' +
      '<div class="bar-track"><div class="bar-fill" style="width:' + pct.toFixed(1) + '%"></div></div></div>';
  };

  /* ---------- 复制 ---------- */
  CE.copy = function (text, btn) {
    var ok = function () {
      if (!btn) return;
      var old = btn.textContent;
      btn.textContent = '已复制';
      setTimeout(function () { btn.textContent = old; }, 1400);
    };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(ok, function () { CE.copyFallback(text, ok); });
    } else {
      CE.copyFallback(text, ok);
    }
  };
  CE.copyFallback = function (text, cb) {
    var ta = doc.createElement('textarea');
    ta.value = text;
    ta.style.cssText = 'position:fixed;top:-999px;opacity:0';
    doc.body.appendChild(ta);
    ta.select();
    try { doc.execCommand('copy'); cb && cb(); } catch (e) { /* ignore */ }
    doc.body.removeChild(ta);
  };

  /* ---------- 页面初始化 ---------- */
  doc.addEventListener('DOMContentLoaded', function () {
    // 年份
    CE.$$('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });

    // 移动端导航
    var toggle = CE.$('.nav-toggle');
    var nav = CE.$('.nav');
    if (toggle && nav) {
      toggle.addEventListener('click', function () {
        nav.classList.toggle('is-open');
        toggle.setAttribute('aria-expanded', nav.classList.contains('is-open') ? 'true' : 'false');
      });
    }

    // 工具筛选
    var chips = CE.$$('.chip[data-filter]');
    if (chips.length) {
      chips.forEach(function (chip) {
        chip.addEventListener('click', function () {
          chips.forEach(function (c) { c.classList.remove('is-on'); });
          chip.classList.add('is-on');
          var f = chip.getAttribute('data-filter');
          CE.$$('.tool-card').forEach(function (card) {
            var show = f === 'all' || card.getAttribute('data-cat') === f;
            card.classList.toggle('hidden', !show);
          });
        });
      });
    }

    // 复制按钮
    CE.$$('[data-copy]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var t = CE.byId(btn.getAttribute('data-copy'));
        if (t) CE.copy(t.textContent, btn);
      });
    });
  });

  root.CE = CE;
})(window, document);
