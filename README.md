# 筑算 CALCIVIL · 道路工程计算与设计

一个纯静态、零依赖的道路工程工具站。蓝图工程风视觉（深藏青 + 琥珀色），
所有计算与出图都在浏览器本地完成，不上传任何数据。

## 站点结构

```
index.html                     首页：道路工具 + 通用计算 + 规范依据
tools/
  road-section.html            R-01 标准横断面设计 ★ 已上线（DXF / SVG / PNG）
  concrete-mix.html            T-01 混凝土配合比
  rebar.html                   T-02 钢筋截面面积与理论重量
  beam-flexure.html            T-03 单筋矩形截面受弯配筋
  anchor-length.html           T-04 钢筋锚固与搭接长度
  formwork.html                T-05 模板与混凝土工程量
  earthwork.html               T-06 基坑放坡土方量
  pile.html                    T-07 桩基竖向承载力
tests.html                     内核自测页（几何、导出、参数）
404.html                       404 页
DEPLOY.md                      部署手册
assets/
  css/main.css                 基础视觉系统
  css/road.css                 道路工具样式（含打印）
  js/site.js                   共享运行时 CE（格式化、DOM、实时计算）
  js/core/config.js            站点配置（品牌、域名、版本）
  js/core/util.js              下载、存储、toast、SVG→PNG
  js/core/standards.js         规范参数库（JTG + CJJ 双体系）
  js/core/section-model.js     横断面几何模型（纯函数）
  js/core/draw-svg.js          模型 → SVG
  js/core/export-dxf.js        模型 → DXF（R12 ASCII）
  js/data/presets.js           典型断面预设
  js/tools/road-section.js     横断面页面逻辑
```

## 快速开始

无需安装、无需构建：

- 双击 `index.html`（Chrome / Edge）；或
- `python -m http.server 8080` 起静态服务后访问 `http://localhost:8080`

自测：打开 `tests.html`，全部变绿说明内核正常。

## 部署

见 [DEPLOY.md](DEPLOY.md)。推荐 Cloudflare Pages：连仓库、构建命令留空、输出目录 `/`，
当天上线；国内优先再考虑备案 + 阿里云 OSS/CDN。

## 横断面工具怎么用

1. 选体系（公路 / 城市道路）与等级、速度。
2. 选预设或直接调参数——车道宽、分隔带、非机动车道、人行道、路肩、边沟、边坡。
3. 图面实时更新：尺寸链、坡度、车道线、图例、图签。
4. 导出 DXF（R12，单位 mm）进 CAD；或导出 SVG / PNG 贴进方案文本；或直接打印（A3 横向）。

**参数可信度**：每个取值带 `code`（规范值）或 `typical`（常用值）标记，页面上以颜色区分。
标「常用值」的在施工图阶段必须对照印刷版规范表格核对，工具不替代规范。

**DXF 说明**：R12 ASCII 兼容性最好；中文以 `\U+XXXX` 转义，AutoCAD 2004+ / 中望 / LibreCAD 可识别。
图层按部件拆分（RD-LANE / RD-MEDIAN / RD-PAVE / RD-TITLE …），可直接改线型与颜色。

## 技术约束

- **无构建**：没有打包器、没有 TypeScript，浏览器直接跑源码；`file://` 也能用。
- **无网络依赖**：不请求任何第三方脚本或字体，离线可用。
- **数据用 .js 不用 .json**：避免 `file://` 下 `fetch` 被 CORS 拦截。
- **纯函数内核**：`CE.SECTION.build()`、`CE.DXF.section()` 不碰 DOM，便于自测。

## 路线图

| 编号 | 工具 | 状态 |
|---|---|---|
| R-01 | 标准横断面设计 | 已上线 |
| R-02 | 交通量与通行能力 | 规划中 |
| R-03 | 路面结构计算 | 规划中 |
| R-04 | 交叉口设计分析 | 规划中 |

## 免责声明

计算结果依据现行国家与行业规范编制，仅供方案设计与技术参考，不能替代设计文件、
计算书与注册工程师审核。施工图阶段应以经审查合格的图纸、地勘报告及地方标准为准。
