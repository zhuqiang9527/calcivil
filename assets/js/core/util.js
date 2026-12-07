/* ============================================================
   筑算 CALCIVIL — 运行时扩展
   依赖 site.js 提供的 CE 基础对象；本文件只做增量。
   ============================================================ */
(function (root, doc) {
  'use strict';
  var CE = root.CE;
  if (!CE) { throw new Error('core/util.js 需要在 site.js 之后加载'); }

  /* ---------- 下载 ---------- */
  CE.download = function (filename, content, mime) {
    var blob = new Blob([content], { type: mime || 'application/octet-stream' });
    CE.downloadBlob(filename, blob);
  };

  CE.downloadBlob = function (filename, blob) {
    var url = URL.createObjectURL(blob);
    var a = doc.createElement('a');
    a.href = url;
    a.download = filename;
    a.rel = 'noopener';
    a.style.cssText = 'position:fixed;left:-9999px;top:0';
    doc.body.appendChild(a);
    a.click();
    setTimeout(function () {
      if (a.parentNode) a.parentNode.removeChild(a);
      URL.revokeObjectURL(url);
    }, 1500);
  };

  /**
   * 保存文件：优先调用系统「另存为」对话框（Chrome/Edge 支持），
   * 不可用时退回 a[download]。
   * @returns {Promise<'saved'|'downloaded'|'aborted'|'failed'>}
   */
  CE.saveFile = function (filename, data, mime) {
    var blob = (typeof Blob !== 'undefined' && data instanceof Blob)
      ? data : new Blob([data], { type: mime || 'application/octet-stream' });

    if (typeof root.showSaveFilePicker === 'function' && root.isSecureContext) {
      try {
        return root.showSaveFilePicker({ suggestedName: filename }).then(function (handle) {
          return handle.createWritable().then(function (w) {
            return w.write(blob).then(function () { return w.close(); });
          }).then(function () { return 'saved'; });
        }).catch(function (e) {
          if (e && (e.name === 'AbortError')) return 'aborted';
          /* 被策略拦截（如预览框）时退回普通下载 */
          try { CE.downloadBlob(filename, blob); return 'downloaded'; }
          catch (e2) { return 'failed'; }
        });
      } catch (e) { /* 继续走下载 */ }
    }

    try {
      CE.downloadBlob(filename, blob);
      return Promise.resolve('downloaded');
    } catch (e) {
      return Promise.resolve('failed');
    }
  };

  CE.fileSize = function (bytes) {
    if (!isFinite(bytes)) return '—';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / 1024 / 1024).toFixed(2) + ' MB';
  };

  CE.inFrame = function () {
    try { return root.self !== root.top; } catch (e) { return true; }
  };

  /** SVG 字符串 → PNG Blob（Promise） */
  CE.svgToPng = function (svgText, width, scale) {
    return new Promise(function (resolve, reject) {
      var blob = new Blob([svgText], { type: 'image/svg+xml;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var img = new Image();
      img.onload = function () {
        try {
          var ratio = img.height / img.width || 0.4;
          var canvas = doc.createElement('canvas');
          canvas.width = Math.round(width * (scale || 2));
          canvas.height = Math.round(width * (scale || 2) * ratio);
          var ctx = canvas.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          URL.revokeObjectURL(url);
          canvas.toBlob(function (b) { resolve(b); }, 'image/png');
        } catch (e) { reject(e); }
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('SVG 光栅化失败')); };
      img.src = url;
    });
  };

  /* ---------- 本地存储 ---------- */
  CE.store = {
    get: function (key, dft) {
      try {
        var raw = root.localStorage.getItem(key);
        return raw ? JSON.parse(raw) : dft;
      } catch (e) { return dft; }
    },
    set: function (key, val) {
      try { root.localStorage.setItem(key, JSON.stringify(val)); return true; }
      catch (e) { return false; }
    },
    del: function (key) {
      try { root.localStorage.removeItem(key); } catch (e) { /* ignore */ }
    }
  };

  /* ---------- 杂项 ---------- */
  CE.uid = function () {
    return 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  };

  CE.clone = function (o) { return JSON.parse(JSON.stringify(o)); };

  /** 日期 yyyy-mm-dd */
  CE.today = function () {
    var d = new Date();
    return d.getFullYear() + '-' + CE.pad(d.getMonth() + 1, 2) + '-' + CE.pad(d.getDate(), 2);
  };

  /** 文件名安全化 */
  CE.slug = function (s) {
    return String(s || 'untitled').replace(/[\\/:*?"<>|\s]+/g, '_').slice(0, 60);
  };

  /** 把数字四舍五入到 step，用于尺寸取整 */
  CE.roundTo = function (n, step) {
    step = step || 0.01;
    return Math.round(n / step) * step;
  };

  /* ---------- 简易 toast ---------- */
  CE.toast = function (msg, type) {
    var el = doc.createElement('div');
    el.className = 'ce-toast ce-toast-' + (type || 'ok');
    el.textContent = msg;
    doc.body.appendChild(el);
    setTimeout(function () { el.classList.add('is-out'); }, 1600);
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 2100);
  };
})(window, document);
