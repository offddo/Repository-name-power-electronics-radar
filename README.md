<div align="center">

# ⚡ Power Electronics Radar

[![Pages](https://img.shields.io/badge/website-GitHub%20Pages-222?logo=github)](https://offddo.github.io/Repository-name-power-electronics-radar/)
[![Radar workflow](https://img.shields.io/github/actions/workflow/status/offddo/Repository-name-power-electronics-radar/radar.yml?label=资讯采集)](https://github.com/offddo/Repository-name-power-electronics-radar/actions/workflows/radar.yml)
[![Open source radar](https://img.shields.io/github/actions/workflow/status/offddo/Repository-name-power-electronics-radar/open-source-radar.yml?label=开源项目采集)](https://github.com/offddo/Repository-name-power-electronics-radar/actions/workflows/open-source-radar.yml)
[![QA](https://img.shields.io/github/actions/workflow/status/offddo/Repository-name-power-electronics-radar/qa.yml?label=QA)](https://github.com/offddo/Repository-name-power-electronics-radar/actions/workflows/qa.yml)

**面向电力电子工程的国内外资讯雷达 + 开源项目发现站**

追踪国内外行业新闻、企业动态、技术趋势和开源项目：**SST · SiC/GaN · GFM · PCS · DAB/CLLC/LLC · 800 V · AI Data Center**

[🌐 在线体验](https://offddo.github.io/Repository-name-power-electronics-radar/) · [⚙️ 自动采集](https://github.com/offddo/Repository-name-power-electronics-radar/actions) · [🐛 问题反馈](https://github.com/offddo/Repository-name-power-electronics-radar/issues)

</div>

---

## 项目定位

电力电子信息分散在期刊、企业技术公告、行业媒体和论文数据库。Power Electronics Radar 将技术发现、相关性筛选、原文核验、AI 摘要与学习跟踪放在一个轻量网站中。

它不是泛能源新闻聚合器：优先关注与电力电子设计、器件、拓扑、控制及工程应用直接相关的信息。

## 功能一览

| 模块 | 功能 |
|---|---|
| 📰 资讯雷达 | 国内资讯、国际资讯、国内论文分栏；时间筛选、关键词搜索 |
| 📚 AI 学术论文搜索 | OpenAlex + Crossref 实时检索、多词扩展、去重、年份与开放获取筛选、摘要查看、论文选择与 AI 综合分析 |
| 🧭 技术重点 | SST、SiC、GaN、GFM、PCS、DAB、CLLC、LLC、800 V、磁性器件等 |
| 🧹 去重与评分 | 规范化链接、标题相似度、主题匹配、多来源与新鲜度评分 |
| 📄 来源追溯 | 每条事件保留原始链接；抓取失败时使用有标记的 RSS 摘要回退 |
| 🤖 AI 技术分析 | 通俗版与技术版分开；结构化技术要点；原文事实与企业声明区分 |
| 🔎 开源项目雷达 | 控制、机器人、嵌入式、FPGA、科学计算、AI 工具六大领域 |
| 📚 学习管理 | 收藏、待学习、学习中、已复现；项目搜索与排序 |
| 🧠 项目 AI | README 总结、学习难度、活跃度、安装复现指南，支持 Markdown 格式输出 |
| 📱 PWA | 手机/平板可安装；部分静态资源和数据支持离线缓存 |\n| 🎨 UI 系统 | Light / Dark / System 主题、统一控件、响应式布局、键盘焦点样式、触控优化 |

## 资讯数据如何产生

```mermaid
flowchart TD
 A[RSS / Crossref] --> B[采集与主题匹配]
 B --> C[原文抓取]
 C -->|成功| D[原文内容作为 AI 依据]
 C -->|受限 / 超时| E[有限长度 RSS 摘要回退]
 D --> F[去重 / 分类 / 评分]
 E --> F
 F --> G[DeepSeek 结构化分析]
 G --> H[data.json]
 H --> I[GitHub Pages 展示]
```

为减少单一聚合器失效的影响，资讯采集还包含 **Power Electronics News、PV Magazine、Electrical Engineering Portal** 的直接 RSS 源；所有源仍经过电力电子关键词筛选。页面将区分已抓取原文、RSS 摘要与正文状态未知；“抓取成功”不代表内容已独立核验，技术参数仍需打开原始来源确认。

### 技术质量等级（前端实时计算）

每条事件显示 S/A/B/C 等级及 0–100 分，提供等级筛选。评分透明且仅作阅读优先级参考：技术深度 45%、相关度 30%、正文可得性 15%（已抓取文本 100、RSS 摘要 60、未知 35）、论文属性 10%。S ≥ 85，A ≥ 70，B ≥ 55，C < 55。等级不是同行评审或事实真实性认证；C 级也可能是值得关注的新线索，需结合原文判断。

**摘要回退说明：** RSS 摘要不等于全文。页面会标记摘要来源；AI 分析仅依据实际送入的原文或摘要，不应将摘要推断为全文事实。

## 技术方向

- **器件：** SiC、GaN、IGBT、宽禁带功率半导体
- **系统：** SST、800 V DC、AI 数据中心供电
- **拓扑：** DAB、CLLC、LLC、隔离型 DC/DC
- **电网与储能：** GFM、PCS、构网型变流器
- **磁件：** 高频磁性器件、磁集成与功率密度

## UI 与可访问性

网站使用统一 CSS 设计变量管理颜色、表面层级、边框、间距和控件尺寸。支持系统主题与手动浅色/深色切换，移动端采用独立的两行 Header、模块切换和横向滚动导航。交互控件提供键盘焦点轮廓、语义标签、选中状态与禁用状态；布局按手机、平板和桌面断点调整，并尊重减少动态效果设置。

## 使用

1. 打开 [在线雷达](https://offddo.github.io/Repository-name-power-electronics-radar/)。
2. 在「电力电子资讯雷达」中搜索关键词，切换时间范围和来源类别。
3. 点击资讯标题阅读原始来源。
4. 切换至「AI 学术论文搜索」，输入研究问题，查询 OpenAlex / Crossref，展开摘要、DOI 与来源，选择论文进行 AI 综合分析。
5. 切换至「GitHub 开源项目雷达」，按领域、Star、最近更新或关键词探索仓库。
6. 收藏项目并更新学习状态；需要时调用项目 AI 分析。

### 手机 / 平板安装

在 Android Chrome 打开网页，使用网页内「安装应用」按钮或浏览器菜单中的「添加到主屏幕 / 安装应用」（不同浏览器版本显示可能不同）。首次联网后，静态资源可缓存；离线时数据可能过期。

## 自动更新

| 工作流 | 计划时间（北京时间） | 用途 |
|---|---:|---|
| Power Electronics Radar | 每 6 小时 | 资讯、论文采集与 AI 结构化分析 |
| Open Source Project Radar | 每日 08:20 | GitHub 项目发现与元数据快照 |

两个工作流均可在 [GitHub Actions](https://github.com/offddo/Repository-name-power-electronics-radar/actions) 手动触发。采集失败或结果为空时，应保留上一版已发布数据，不把空结果覆盖成正常更新。

## AI 与密钥

- 学术检索由浏览器直接查询 OpenAlex 与 Crossref，不需要 API Key；支持年份筛选、排序、摘要、DOI 与开放获取优先。
- AI 文献综合分析调用本项目 Worker 和 Turnstile，依据所选论文摘要/元数据，不宣称读取未提供的全文。
- 中文论文覆盖受 API 元数据和语言标注限制，不能替代知网/万方完整检索。

- 新闻 AI 使用 GitHub Actions 环境中的 `DEEPSEEK_API_KEY` Secret。
- 开源项目 AI 通过 Cloudflare Worker 代理调用 DeepSeek；浏览器不应保存 API Key。
- 项目分析需要通过 Turnstile 验证；Worker 地址只保存在当前浏览器本地设置。
- AI 输出用于辅助阅读，不代替论文审查、工程计算、产品选型或安全评估。

## 本地运行

需要 Python 3.12：

```bash
git clone https://github.com/offddo/Repository-name-power-electronics-radar.git
cd Repository-name-power-electronics-radar
python -m pip install feedparser requests googlenewsdecoder
python -m http.server 8000
```

访问 `http://localhost:8000`。本地手动采集：

```bash
python scripts/radar_runner.py
python scripts/postprocess.py
```

运行采集需要配置 `DEEPSEEK_API_KEY`。不要将密钥提交到仓库。

## 目录结构

```text
.
├── index.html
├── data.json
├── manifest.webmanifest
├── pwa.js
├── sw.js
├── assets/
│   ├── project-radar.css
│   ├── radar-polish.css
│   └── academic-radar.css
├── scripts/
│   ├── academic-radar.js
│   ├── radar_runner.py
│   ├── radar_impl.py
│   ├── source_fetcher.py
│   ├── source_enrichment.py
│   ├── postprocess.py
│   └── collect_projects.py
└── .github/workflows/
    ├── radar.yml
    ├── open-source-radar.yml
    └── qa.yml
```

## 质量边界与已知限制

- RSS、期刊数据库及出版商的访问策略可能变化；部分来源只提供摘要。
- RSS 摘要标记为摘要来源，不能作为全文引用。
- Crossref 数据可能不完整，论文检索结果并不代表期刊收录完整。
- Star 增量是采集间隔内的差值，不是实时增速；最近推送也不等于高质量维护。
- 收藏和学习状态存储在本机浏览器，不跨设备同步。
- AI 可能误读内容；技术参数和工程结论请回到原始链接核对。

## Roadmap

- [ ] 更多独立 RSS / 直接来源，降低对单一聚合器的依赖
- [ ] 展示采集健康度、成功来源数、全文 / 摘要比例
- [x] 新增多源实时学术论文搜索（OpenAlex / Crossref）与摘要驱动 AI 文献分析\n- [ ] 加强论文来源验证和检索覆盖
- [ ] 可选跨设备学习清单同步
- [ ] 更完整的自动化采集、前端与 AI 回归测试

## 反馈与致谢

发现失效来源、错误摘要或 UI 问题，请提交 [Issue](https://github.com/offddo/Repository-name-power-electronics-radar/issues)，尽量附上链接和复现步骤。

原始文章、论文、图片、商标及其他内容的权利归各自作者或权利人。此项目用于个人学习与技术研究。
