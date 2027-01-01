# ⚡ Power Electronics Radar

[![Pages](https://img.shields.io/badge/website-GitHub%20Pages-222?logo=github)](https://offddo.github.io/Repository-name-power-electronics-radar/)
[![News workflow](https://img.shields.io/github/actions/workflow/status/offddo/Repository-name-power-electronics-radar/radar.yml?label=资讯采集)](https://github.com/offddo/Repository-name-power-electronics-radar/actions/workflows/radar.yml)
[![Project workflow](https://img.shields.io/github/actions/workflow/status/offddo/Repository-name-power-electronics-radar/open-source-radar.yml?label=开源项目采集)](https://github.com/offddo/Repository-name-power-electronics-radar/actions/workflows/open-source-radar.yml)
[![QA](https://img.shields.io/github/actions/workflow/status/offddo/Repository-name-power-electronics-radar/qa.yml?label=QA)](https://github.com/offddo/Repository-name-power-electronics-radar/actions/workflows/qa.yml)

**面向电力电子学习与工程实践的资讯雷达、开源项目发现工具。**

[在线网站](https://offddo.github.io/Repository-name-power-electronics-radar/) · [Actions](https://github.com/offddo/Repository-name-power-electronics-radar/actions) · [Issues](https://github.com/offddo/Repository-name-power-electronics-radar/issues)

## 从 Buck 开始

打开[学习路线](https://offddo.github.io/Repository-name-power-electronics-radar/?view=projects)或[行业资讯](https://offddo.github.io/Repository-name-power-electronics-radar/?view=power)。首次打开默认进入学习路线，之后记住上次模块。阶段与验收清单保存在当前浏览器，清除站点数据会重置进度。

1. **平均模型**。下载 [buck_ccm.m](examples/buck_ccm.m)，在 MATLAB 中运行。使用理想连续导通模型，输入 24 V、负载 20 Ω。核对 12 V、0.60 A 和占空比阶跃响应。
2. **小信号与闭环**。有 Control System Toolbox 时脚本还会绘制功率级 Bode 图。运行 [buck_feedback.m](examples/buck_feedback.m) 在当前可写目录生成独立的 Simulink 模型并比较开环与闭环负载阶跃。
3. **开关与纹波**。脚本用精确离散化的状态方程比较平均输入与逐周期开关输入。100 kHz、330 μH、100 μF 下，初始电感电流纹波约 0.182 A 峰峰值。脚本在 R2024b 验证，未验证第三方示例的版本兼容性。
   [buck_pwm.cir](examples/buck_pwm.cir) 可用 LTspice 打开，通过 SPICE Error Log 读取测量结果。
4. **磁件与损耗**。运行 `power_studies('loss')` 比较三种频率下的铜损和电容损耗。
5. **隔离与谐振**。运行 `power_studies('llc')`，复核基波近似下的谐振腔增益。
6. **并网与构网**。运行 `power_studies('grid')` 核对等幅 Park 变换。从三相坐标变换开始，再检查电流跟踪和相角来源。

后三个练习共用 [power_studies.m](examples/power_studies.m)。示例在 MATLAB / Simulink R2024b 和 LTspice 26.0.1 分别测试。示例结果只覆盖列明的仿真条件。

- 在[课程资料](https://offddo.github.io/Repository-name-power-electronics-radar/?view=projects&panel=reading)按阶段访问南航、MIT、CU Boulder、APEC 课程及厂商资料。RIS 可导入 Zotero，保存来源链接。
- 在[仿真实验](https://offddo.github.io/Repository-name-power-electronics-radar/?view=projects&panel=sim)查看运行方式、输出和提交材料。切换学习阶段会切换配套实验。
- [MIT 6.622 任务书](https://offddo.github.io/Repository-name-power-electronics-radar/?view=projects&panel=mit)是独立的 14 V 进阶设计。对照[原版任务书](https://ocw.mit.edu/courses/6-622-power-electronics-spring-2023/mit6_622_s23_designproj.pdf)记录最差工况，数值核对不等同于完整设计验证。
- 在“我的记录”保存每阶段的推导、仿真、仓库和文献链接，导出 Markdown。笔记不参与 AI 请求，不自动同步 GitHub 或 Zotero。

推荐优先考虑本阶段正在学习的匹配项目，其次为人工指定的示例、电力电子与阶段关键词共同命中的 MATLAB/Simulink 项目、其他匹配项。发现分用于同档排序，已复现和忽略项目排在末尾。切换阶段会恢复学习排序，点击“查看推荐项目”会清除其他项目筛选。推荐不保证项目可运行。

资讯按北京时间默认显示昨天，可切换近七天或整月。同一事件仅在月度列表中展示一次，每次显示 12 条。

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
| 主题 | 系统 / 浅色 / 深色切换，响应式移动端布局 |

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

默认代理为 `https://github-trending.offddo.workers.dev`。由 `offddo/github-trending` 的 `master` 分支部署 Worker，两个页面在同一浏览器、同一来源和相同代理地址下共享最长 8 小时的验证会话。切换地址时不转发已有会话。旧版单次验证请求仍可使用。

- `GET /health` 仅显示部署版本、模型名与配置是否齐备，不调用模型，不代表密钥、余额或 Turnstile 验证已通过。
- `POST /session` 校验 Turnstile，随后用会话调用摘要接口。服务端使用 `deepseek-flash` 非思考模式。页面“测试连接”会实际调用一次 AI。
- 运行 `node tests/ai-session.mjs` 离线测试新旧请求兼容和会话复用，无需密钥。修改共享客户端和 Worker 时，请同步两仓库的对应文件。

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
node --check scripts/study.js
node --check scripts/lab.js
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
