# ⚡ Power Electronics Radar

[![Pages](https://img.shields.io/badge/website-GitHub%20Pages-222?logo=github)](https://offddo.github.io/Repository-name-power-electronics-radar/)
[![News workflow](https://img.shields.io/github/actions/workflow/status/offddo/Repository-name-power-electronics-radar/radar.yml?label=资讯采集)](https://github.com/offddo/Repository-name-power-electronics-radar/actions/workflows/radar.yml)
[![Project workflow](https://img.shields.io/github/actions/workflow/status/offddo/Repository-name-power-electronics-radar/open-source-radar.yml?label=开源项目采集)](https://github.com/offddo/Repository-name-power-electronics-radar/actions/workflows/open-source-radar.yml)
[![QA](https://img.shields.io/github/actions/workflow/status/offddo/Repository-name-power-electronics-radar/qa.yml?label=QA)](https://github.com/offddo/Repository-name-power-electronics-radar/actions/workflows/qa.yml)

**面向电力电子学习与工程实践的资讯雷达、开源项目发现工具。**

[在线网站](https://offddo.github.io/Repository-name-power-electronics-radar/) · [Actions](https://github.com/offddo/Repository-name-power-electronics-radar/actions) · [Issues](https://github.com/offddo/Repository-name-power-electronics-radar/issues)

## 项目目标

将分散的产业资讯与开源工程项目整合到个人技术发现流程中：
- 跟踪国内、国际电力电子行业动态与技术资讯
- 聚焦 SiC/GaN、变流器、储能 PCS、GFM、SST、DAB/CLLC/LLC、高频磁件、数据中心供电
- 搜索控制、嵌入式、FPGA、仿真、科学计算、机器人相关开源仓库
- 收藏项目、记录学习状态、按需使用 AI 阅读辅助

> 本站不提供学术论文搜索模块。资讯雷达聚焦国内外产业资讯与技术动态；论文研究请使用专业文献数据库和出版商平台。

## 功能

| 模块 | 说明 |
|---|---|
| 国内资讯 | 国内企业、行业、技术发布与动态 |
| 国际资讯 | 国际行业媒体、企业发布与技术趋势 |
| 重点事件 | 主题相关性、技术质量启发式排序 |
| 开源项目雷达 | 电力电子、控制理论、嵌入式、FPGA、仿真、机器人、科学计算、AI工具等分类 |
| 项目筛选 | 领域、语言、Star、活跃度、搜索、收藏与学习状态 |
| AI 中文总结 | 基于 README 的按需总结；明确不等于源码审计 |
| AI 资讯分析 | 对实际采集到的原文或 RSS 摘要辅助理解 |
| PWA | 支持安装体验；离线数据可能过期 |
| 主题 | Light / Dark / System，响应式移动端布局 |

## 数据质量边界

### 资讯
RSS 和行业来源仅用于发现。正文抓取可能受访问限制；回退摘要不等于全文。AI 分析只依据实际提供的文本，不自动证明参数、结论或宣传真实性。关键事实应回到原始链接核验。

### 开源项目
候选来自 GitHub Search API，搜索结果非全量覆盖，仓库可能跨分类重复。

**发现分**依据 Star、近期推送、描述/Topic、License、Fork 等元数据的启发式算法，仅用于筛选排序，不代表代码质量、安全性、维护者可信度或学习适配性的认证。请查看源码、文档、Issue、Release、License 和运行结果后再判断。

Star 增量是两次成功采集之间的差值，不是实时速度；首次发现项目无历史增量。长期未更新的项目也可能有学习价值。

## 自动更新

- 资讯采集：GitHub Actions 每 6 小时运行。
- 开源项目采集：每日定时运行。
- 工作流支持手动触发。
- 采集失败或结果为空时，应失败而不发布空快照。

## AI 与密钥

- API 密钥仅保存在 GitHub Actions Secrets 或 Cloudflare Worker 服务端。
- 浏览器不得保存 API Key。
- AI 输出用于辅助阅读，不代替技术审查、工程计算、器件选型、标准查阅或安全验证。
- README 总结不是源码审查；深度审查需检查代码、依赖、测试和运行环境。

## 本地运行

Python 3.12：

```bash
git clone https://github.com/offddo/Repository-name-power-electronics-radar.git
cd Repository-name-power-electronics-radar
python -m pip install -r requirements.txt
python -m http.server 8000
```

访问 `http://localhost:8000`。

手动资讯采集：

```bash
python scripts/radar_runner.py
python scripts/postprocess.py
```

采集需配置 `DEEPSEEK_API_KEY`，不要提交密钥。

## QA

```bash
python -m py_compile scripts/radar_impl.py scripts/source_fetcher.py scripts/source_enrichment.py scripts/radar_runner.py scripts/postprocess.py scripts/collect_projects.py scripts/ui_smoke.py
node --check scripts/project-radar.js
node --check pwa.js
node --check sw.js
python scripts/ui_smoke.py
python -m unittest discover -s tests -v
```

## Roadmap

- [x] Separate news and open-source project discovery
- [x] Explainable metadata discovery score
- [x] Empty-result guard and atomic snapshot writes
- [x] Engineering contributor/AI-agent guidance
- [ ] More collector integration tests and data schema validation
- [ ] Browser-based accessibility and responsive regression tests
- [ ] Learning tasks and project reproduction notes
- [ ] Source health dashboard
- [ ] Optional cross-device learning-state sync

## License and content

Third-party articles, code, trademarks, and media remain owned by their respective rights holders. Respect each repository's license before using or redistributing content.
