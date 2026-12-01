<div align="center">

# ⚡ Power Electronics Radar

**面向电力电子工程与研究的技术资讯雷达 + 开源项目发现站**

聚焦真正值得跟踪的技术：SST · SiC/GaN · GFM · PCS · DAB/CLLC/LLC · 800 V · AI Data Center

[在线体验](https://offddo.github.io/Repository-name-power-electronics-radar/) · [Issues](https://github.com/offddo/Repository-name-power-electronics-radar/issues) · [Actions](https://github.com/offddo/Repository-name-power-electronics-radar/actions)

</div>

---

## ✨ 为什么做这个项目？

电力电子资讯分散在新闻网站、厂商公告、技术媒体和论文数据库中。普通聚合器容易混入泛能源新闻，重复内容多，也缺少工程视角。

**Power Electronics Radar** 将资讯发现、相关性筛选、原文核验、AI摘要与学习跟踪整合到一个轻量网页。原始来源始终可点击，AI 只做辅助阅读，不替代原文。

## 📌 功能

### 电力电子资讯雷达
- **重点技术方向：** SST、SiC、GaN、GFM、PCS、DAB、CLLC、LLC、800 V、AI 数据中心电源、高频磁性器件。
- **国内 / 国际内容：** 国内产业资讯、国际技术动态与国内论文分开归类。
- **搜索与时间筛选：** 支持关键词、类别与日期范围筛选。
- **事件去重：** 基于规范化 URL、标题相似度及时间窗口进行聚合。
- **原文链接：** 每条记录保留可追溯来源。
- **技术视角：** 通俗摘要、工程摘要、关键参数和产业化信息（原文明确时）。

### GitHub 开源项目雷达
- 控制理论、机器人、嵌入式、FPGA、科学计算、AI 工具六大领域。
- Star / Fork / 最近更新 / Star 增量排序。
- 项目搜索、分类、收藏与学习状态。
- README 中文总结、学习难度、活跃度和复现指南 AI 分析。

### AI 辅助分析
- 新闻摘要和技术要点提炼。
- 项目 README 阅读与学习路线辅助。
- 优先依据来源内容；推测与来源声明分开。
- AI 失败时尽可能保留已采集的可核验内容，不将失败伪装成成功结果。

### PWA / 离线
- 支持添加到手机或桌面主屏幕。
- Service Worker 缓存静态页面资源。
- 最新数据网络优先，离线时回退到已缓存版本。
- 收藏与学习状态保存在本地浏览器。

## 🚀 使用

无需安装、无需登录：

1. 打开 [Power Electronics Radar](https://offddo.github.io/Repository-name-power-electronics-radar/)。
2. 切换「电力电子资讯雷达」或「GitHub 开源项目雷达」。
3. 搜索技术关键词，按类别筛选。
4. 需要深入阅读时打开原文或调用 AI 分析。

### 手机安装

在 Android Chrome 打开网站，使用页面内「安装应用」提示（若浏览器提供），或浏览器菜单中的「安装应用 / 添加到主屏幕」。首次联网打开后，部分页面和数据可供离线使用；离线内容可能不是最新版本。

## 🔄 数据更新机制

- 电力电子资讯：GitHub Actions 每天 08:00（北京时间）定时采集，并可手动触发。
- 开源项目：GitHub Actions 每天 08:20（北京时间）采集项目元数据，并可手动触发。
- RSS 负责发现线索。原文抓取失败时，自动回退到可用 RSS 摘要（至少 120 字），并在页面上标注“RSS摘要”；摘要回退与全文抓取状态分开存储，避免把摘要误认为全文。
- Crossref 用于辅助发现论文记录；API 限流时采集任务会降级并记录日志。

## 🧠 AI 事实边界

- 原文 / RSS 摘要作为输入来源，不用 AI 常识填补缺失参数。
- 论文结论以摘要或正文可确认内容为准。
- 厂商的性能、领先、量产等描述标为来源声称。
- AI 不应编造开关频率、效率、功率密度、控制算法或实验结果。
- AI API 由后端 Cloudflare Worker 代理；浏览器端不保存 DeepSeek API Key。

## 🏗️ 工作流

```mermaid
flowchart TD
  A[RSS / Crossref / GitHub API] --> B[抓取与解析]
  B --> C[关键词相关性筛选]
  C --> D[原文提取与摘要回退]
  D --> E[事件去重与排序]
  E --> F[DeepSeek 结构化分析]
  F --> G[data.json / project snapshots]
  G --> H[GitHub Pages]
  H --> I[搜索、筛选、收藏、学习与离线访问]
```

## 🛠️ 本地运行

本项目为静态前端 + Python 数据采集脚本。需要 Python 3.12。

```bash
git clone https://github.com/offddo/Repository-name-power-electronics-radar.git
cd Repository-name-power-electronics-radar
python -m pip install feedparser requests googlenewsdecoder
python -m http.server 8000
```

访问 `http://localhost:8000` 查看网页。直接用 `file://` 打开可能会导致部分数据加载、Service Worker 或跨域功能不可用。

### 手动运行资讯采集

```bash
python scripts/radar_runner.py
python scripts/postprocess.py
```

需要在环境中配置 `DEEPSEEK_API_KEY` 才能使用服务器侧 AI 摘要。GitHub Actions 运行时使用仓库 Secret，不要把密钥写入源码。

### GitHub Actions

- [Power Electronics Radar](https://github.com/offddo/Repository-name-power-electronics-radar/actions/workflows/radar.yml)
- [Open Source Project Radar](https://github.com/offddo/Repository-name-power-electronics-radar/actions/workflows/open-source-radar.yml)

两套采集流程相互独立。手动触发时可在 Actions 中选择对应 Workflow 并点击 Run workflow。

## 📂 项目结构

```text
.
├── index.html
├── data.json
├── manifest.webmanifest
├── pwa.js
├── sw.js
├── icons/
├── assets/
│   └── project-radar.css
├── scripts/
│   ├── radar_runner.py
│   ├── radar_impl.py
│   ├── source_fetcher.py
│   ├── postprocess.py
│   └── collect_projects.py
└── .github/workflows/
    ├── radar.yml
    └── open-source-radar.yml
```

## ⚠️ 已知限制

- RSS / 新闻站点的访问策略会变化；部分站点限制自动抓取或只提供摘要。
- AI 输出需人工判断，不构成工程设计、论文评审或产品选型结论。
- 项目 Star 增量是两次成功采集之间的差值，不是实时增长率。
- 收藏与学习状态仅保存于本机浏览器，换设备不会自动同步。
- 离线模式使用缓存数据，可能滞后。

## 🗺️ Roadmap

- [ ] 更稳定的直接 RSS / 站点源，减少单一聚合器依赖
- [ ] 采集状态可视化：成功源数、候选数、全文 / 摘要占比
- [ ] 新闻与论文来源质量评分
- [ ] 可选跨设备收藏同步
- [ ] 自动化前端与采集回归测试

## 🤝 贡献与反馈

欢迎提交 [Issue](https://github.com/offddo/Repository-name-power-electronics-radar/issues) 反馈数据源失效、错误摘要、重复事件、界面问题或建议。提交时尽量附上页面链接、复现步骤和截图（若有）。

## 📄 License & Attribution

项目代码和采集流程用于个人技术学习与研究。原始文章、论文、图片、商标等版权归各自作者或权利人。引用或展示原始内容时应遵守来源网站条款。
