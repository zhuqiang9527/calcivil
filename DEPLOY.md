# 筑算 · 道路工程工具箱 — 部署手册

整站是**纯静态文件**，没有构建步骤、没有后端、没有数据库。
把仓库根目录原样发布即可。

---

## 一、先本地确认

直接双击 `index.html` 就能用（Chrome / Edge 最新版）。
所有计算与导出都在浏览器里完成，不需要本地服务器。

如果要局域网给同事看，可临时起一个静态服务：

```bash
python -m http.server 8080      # 打开 http://localhost:8080
```

---

## 二、托管方案对比

| 方案 | 成本 | 国内访问 | 备案 | 上手难度 | 说明 |
|---|---|---|---|---|---|
| **Cloudflare Pages**（推荐） | 免费 | 中等 | 不需要 | 最低 | 连 GitHub 仓库，构建命令留空，全球 CDN |
| GitHub Pages | 免费 | 时快时慢 | 不需要 | 最低 | 最省事，国内偶有波动 |
| Vercel / Netlify | 免费额度 | 不稳定 | 不需要 | 低 | 海外访问为主时更合适 |
| 阿里云 OSS + CDN | 约几十元/月起 | 快 | **需要** | 中 | 面向国内用户的正规方案 |
| 腾讯云 COS / EdgeOne | 同上 | 快 | 需要 | 中 | 同上 |
| 自有服务器 + Nginx | 服务器成本 | 看带宽 | 需要 | 高 | 已有服务器时可用 |

**建议路径**：先用 Cloudflare Pages 当天上线，拿到反馈；
如果访问量起来且主要用户在国内，再考虑「域名备案 + 国内对象存储/CDN」，代码零改动。

---

## 三、Cloudflare Pages 部署步骤

1. 在 GitHub 新建仓库，把本目录推上去：

   ```bash
   git init
   git add .
   git commit -m "init calcivil road"
   git branch -M main
   git remote add origin git@github.com:<你的账号>/calcivil.git
   git push -u origin main
   ```

2. 打开 Cloudflare Dashboard → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**。
3. 选择仓库，配置：
   - Framework preset：`None`
   - Build command：**留空**
   - Build output directory：`/`
4. 点 **Save and Deploy**，一两分钟后得到 `https://<项目名>.pages.dev`。
5. 绑定自定义域名：Pages → Custom domains → 添加域名，按提示在 DNS 加 CNAME。
6. 打开 **Always Use HTTPS**；建议开启 Brotli 与 Early Hints。

### GitHub Pages 备选

仓库 Settings → Pages → Source 选 `Deploy from a branch` → 分支 `main`、目录 `/` → Save。
几十秒后可通过 `https://<账号>.github.io/<仓库名>/` 访问。

---

## 四、上线前检查清单

- [ ] 首页、4 个道路工具入口、7 个通用计算器逐个点开，控制台无报错
- [ ] 横断面：换 3 个预设、切公路/城市、导出 DXF，在 CAD 里打开确认图层与颜色
- [ ] 手机（375 px 宽）打开首页与横断面页，布局不溢出
- [ ] 打印预览：横断面白底、尺寸完整、A3 横向
- [ ] 404 页面可访问（随便输一个不存在的路径）
- [ ] 把 `sitemap.xml`、`robots.txt` 里的 `https://example.com` 换成真实域名
- [ ] 页脚免责声明保留

---

## 五、日常更新

- 改内容：直接改 HTML，push 即自动部署。
- 改参数库：`assets/js/core/standards.js`，每个值都带 `src`（`code` 规范值 / `typical` 常用值）与条文号。
- 改预设断面：`assets/js/data/presets.js`。
- 新增工具：复制 `tools/road-section.html` 的结构，在 `assets/js/tools/` 下写同名脚本，
  复用 `CE.SECTION / CE.DRAW / CE.DXF`。

## 六、回滚

Cloudflare Pages 保留每次部署记录，Deployments 里点 **Rollback** 即可；
代码侧建议每次上线打 tag：

```bash
git tag v2.0 && git push --tags
```

---

## 七、备案提示（仅国内方案需要）

若使用阿里云/腾讯云等境内节点并绑定自己的域名，需要：

1. 域名实名认证；
2. 在主机服务商处提交 ICP 备案（个人可备，通常 10~20 个工作日）；
3. 备案通过后域名才能解析到境内节点。

纯静态站不涉及前置审批，备案材料主要是主体证件与网站信息。
