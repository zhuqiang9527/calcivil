/* ============================================================
   筑算 CALCIVIL — 站点配置
   改品牌只改这里。所有页面在 site.js 之后加载。
   ============================================================ */
(function (root) {
  'use strict';
  var CE = root.CE || (root.CE = {});
  CE.CFG = {
    brand: '筑算',
    brandEn: 'CALCIVIL',
    tagline: '道路工程计算与设计',
    desc: '面向道路工程师的在线计算与设计工具：标准横断面、交通量、路面结构、交叉口。',
    email: '',                    // 例如 hi@example.com，留空则不显示
    domain: '',                   // 例如 calcivil.com，留空则 sitemap 用相对路径
    version: '2.0',
    updated: '2026-12-07',
    codes: [
      'JTG B01-2014', 'JTG D20-2017', 'JTG D50-2017', 'JTG D40-2011',
      'CJJ 37-2012', 'CJJ 169-2012', 'CJJ 152-2010'
    ]
  };
})(window);
