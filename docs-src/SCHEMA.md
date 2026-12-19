# AI 能力全景 · 文档数据 Schema

本目录用于生成 `../docs/*.html` 以及首页文档模式。多数文档按以下顺序包含六块；Agent 文档可用 `landscape`、LLM 文档可用 `protocol` 替换第一块：

1. 为什么要（why）
2. 是什么（what）
3. 如何去实现（how）
4. 前五厂商的布局（vendors）
5. 我们要做的事情（actions）
6. 参考来源（sources）

## 背景（所有写作共享）

- 站点：`AI原生团队 · Playground`，面向中国研发团队，核心主张是「人 + AI 同事 + Agent 团队」的六层协作架构（工作场景 / Agent 与编排 / LLM / 知识与上下文 / 数据底座 / 连接与治理 + 基础设施）。
- 案例：Q3 迭代 PRD，从产品经理林岚在「Q3 版本需求群」@小艾开始，经过入口、运行、上下文、连接、模型、治理，最后回到群里签核并写回团队记忆。
- 「我们」= 正在做 AI 原生团队内部协作/研发平台的小团队。机会分析要具体落到：研发内部场景、Q3 迭代 PRD 这类真实任务、团队记忆与权限、可验证交付、人审与治理。
- 成文时间：2026-12。优先引用 2025–2026 年的公开资料；奠基性论文/标准可以更早。
- 语言：简体中文。语气专业、克制，不写空泛的「赋能/抓手/闭环」堆砌；每段要有判断。

## JSON 结构

每个分组的文件是一个 **JSON 数组**，每个元素是一篇文档：

```json
{
  "slug": "agent",
  "title": "Agent",
  "group": "layer-agents",
  "groupLabel": "Agent 与编排",
  "kicker": "02 / AGENTS · CAPABILITY",
  "tags": ["角色", "目标", "工具", "记忆", "权限"],
  "lede": "60–110 字：这项能力的一句话定义，供索引与页面 meta 使用。",
  "why": {
    "intro": "30–70 字：这一节回答「为什么现在必须做/关注这项能力」。",
    "points": [
      {
        "title": "原因标题（8–16 字）",
        "body": "90–180 字。必须至少含 1 个 Markdown 链接引用来源，例如 [来源标题](https://...)。"
      }
    ]
  },
  "what": {
    "intro": "30–70 字：这项能力的定义、范围与边界。",
    "points": [
      {
        "title": "构成/特征标题（8–16 字）",
        "body": "90–180 字。界定对象、组成、交付物或边界；涉及事实、标准、产品、数字时须带 Markdown 来源链接。"
      }
    ]
  },
  "how": {
    "intro": "30–60 字：这一节回答「怎么落地」。",
    "steps": [
      {
        "title": "步骤/原则标题（10–18 字）",
        "body": "100–220 字。必须至少含 1 个 Markdown 链接引用来源。"
      }
    ]
  },
  "vendors": {
    "basis": "选取口径：按公开产品能力、客户覆盖与 2025–2026 市场声量选五家代表性厂商，顺序为综合观察，非审计级营收排名。",
    "list": [
      { "name": "厂商名", "layout": "80–150 字：产品/平台布局、关键差异、面向谁。", "source": { "title": "来源标题", "url": "https://..." } }
    ]
  },
  "actions": {
    "intro": "30–60 字：我们准备怎么切入。",
    "items": [
      { "title": "行动标题", "body": "80–160 字；可内嵌来源链接。" }
    ]
  },
  "sources": [
    { "title": "来源标题", "url": "https://...", "publisher": "发布方", "date": "2025-10" }
  ],
  "related": ["layer-agents", "agent-orchestration"]
}
```

## 硬性要求

- `why.points` **恰好 3 条**；每条正文至少含 1 个 Markdown 来源链接。
- `what.points` **恰好 3 条**；涉及事实/标准/产品/数字时带来源链接。
- `how.steps` 至少 3 条；每条必须至少含一个来源链接。
- `vendors.list` **恰好 5 条**；每条必须有 `source.url`。
- `actions.items` **恰好 3 条**。
- `sources` 至少 3 条；**所有正文内嵌链接、厂商 source.url 都必须能在 `sources` 中找到**；不要保留没有任何引用的孤立来源（除非确为背景阅读，并在正文引用它）。
- 所有 URL 必须是真实可访问的公开页面：优先官方产品页/官方博客/官方文档、Gartner/Forrester/IDC 公开摘要或转载、arXiv、GitHub 官方仓库、标准组织页面。**禁止编造 URL、统计数字、发布时间和引用标题**；不确定就不写数字，改为定性判断。
- 正文所有外部来源都用 Markdown 链接 `[标题](https://...)` 的形式内嵌（生成器会转成 HTML），不要直接贴裸 URL。
- 不要使用 `][` 嵌套链接、HTML 标签、代码块或 Markdown 列表；正文是纯文本 + Markdown 链接。
- `slug` 必须与任务给定完全一致；`group`、`groupLabel`、`kicker`、`tags` 保持原值。
- `related` 保持 2–4 个同站文档 slug。
- 层文档（`layer-*`）用同一结构：`why` 讲这一层为什么需要、`what` 讲层内对象与边界、`how` 讲设计/落地方法；其余同样。

## 层文档的可选 `breakdown`（大项 → 小项）

层文档可以增加 `breakdown`，用于在「是什么」里展示本层的「大项 + 小项」能力分解。能力文档会自动从所属层文档的 `breakdown` 中读取同一 `slug` 的分组，在「是什么」里展示「包含的能力项」。

```json
"breakdown": {
  "intro": "30–70 字：这一层的能力如何分大项与小项。",
  "groups": [
    {
      "title": "Agent",
      "slug": "agent",
      "summary": "60–110 字：这一大项是什么、交付什么。",
      "items": [
        { "name": "角色与目标", "note": "10–40 字：这个小项负责什么。" }
      ]
    }
  ]
}
```

- `groups[].slug` 对应同层能力文档的 slug（可选；有则生成文档链接）。
- `groups[].items` 建议 8–12 条，`name` 不重复，`note` 用一句话说清这个小项。
- 目前只要求 Agent 与编排层（`layer-agents`）维护 `breakdown`，其他层可后续按同一格式补齐。

## 小项文档（subdocs）

Agent 与编排层的每个小项也对应一篇完整文档，存放在 `data/sub-*.json`（见 `SUBDOCS.md`）。除常规字段外，另加：

```json
{
  "kind": "sub",
  "parent": "agent"
}
```

- `slug`、`title`、`parent` 必须与 `SUBDOCS.md` 一致；`group` 为 `layer-agents`，`groupLabel` 为 `Agent 与编排`，`kicker` 为 `02 / AGENTS · SUB-CAPABILITY`。
- `tags` 填 1–3 个相关标签。
- 六个部分与主文档一致：`why`（3 条，每条带来源链接）、`what`（3 条）、`how`（至少 3 步，每步带来源链接）、`vendors`（恰好 5 家）、`actions`（3 条）、`sources`（至少 3 条）。
- 小项文档的 5 家厂商**复用所属大项文档的五家厂商与来源 URL**，只需把 `layout` 改写成该厂商在这个小项上的布局/能力；如确实需要换厂商，必须给出真实可访问的来源。
- 来源优先复用所属大项文档的 `sources`；所有正文链接与厂商 `source.url` 必须出现在 `sources` 中，不编造来源。
- `why`/`what` 每条正文 70–140 字，`how` 每步 80–160 字，厂商 `layout` 60–120 字，`actions` 每条 60–130 字，`intro` 25–55 字，`lede` 40–80 字。
- `related` 包含 2–4 个同站 slug，例如所属大项、层文档、相邻小项。

## 可选 `landscape`：Agent 产品全景表（目前仅 Agent 主文档使用）

Agent 文档可以用 `landscape` 替换第一部分「为什么要」，渲染为「Agent 产品全景」表格：

```json
"landscape": {
  "title": "Agent 产品全景",
  "intro": "50–110 字：这张表覆盖哪些领域、如何阅读。",
  "note": "选取口径：按 2026 年公开产品与官方页面，列举各领域代表性 Agent 类产品，非市场份额排名。",
  "rows": [
    {
      "domain": "通用办公与协作",
      "foreign": [
        { "vendor": "OpenAI", "product": "ChatGPT Agent", "icon": "OA", "color": "#10a37f", "url": "https://..." }
      ],
      "domestic": [
        { "vendor": "字节跳动", "product": "扣子空间", "icon": "扣", "color": "#3370ff", "url": "https://..." }
      ]
    }
  ]
}
```

- 当前要求 7 个领域行：通用办公与协作、研发与编程、浏览器与电脑操作、客服/销售与营销、数据分析与 BI、安全与 IT 运维、行业应用（金融/医疗/政务）。每行 `foreign` 与 `domestic` 各 2–4 个产品。
- 每个产品必须含 `vendor`、`product`、`icon`（1–3 个字符）、`color`（`#rrggbb`）、`url`（官方产品/公告页，真实可访问）。
- 使用 `landscape` 时可以不含 `why`；其余 `what`/`how`/`vendors`/`actions`/`sources` 保持不变。

## 可选 `protocol`：LLM 协议解读（目前仅 LLM 主文档使用）

LLM 文档可以用 `protocol` 替换第一部分「为什么要」，渲染为「LLM协议解读」：

```json
"protocol": {
  "title": "LLM协议解读",
  "intro": "40–80 字：这一节解释 LLM 调用协议的哪些层面。",
  "request": {
    "title": "一次完整的 LLM 调用 HTTP 请求",
    "meta": "POST /v1/messages · Anthropic Messages API",
    "code": "POST /v1/messages HTTP/1.1\nHost: api.anthropic.com\n...\n\n{\n  \"model\": \"...\"\n}"
  },
  "points": [
    {
      "title": "请求行与请求头：接口、凭据与协议版本",
      "lines": "1-8",
      "body": "100–180 字，含至少 1 个 Markdown 来源链接；正文里引用行号。"
    }
  ]
}
```

- `protocol.points` 至少 3 条；每条包含 `title` 和 `body`，正文至少含 1 个 Markdown 来源链接。
- 可选 `protocol.request`：会在解读列表上方渲染为带行号的完整代码示例（`title`、`meta`、`code` 均为字符串；`code` 用 `\n` 换行）。它用来承载一次完整请求，再由各条 `points` 逐段解读。
- 若提供 `protocol.request`，每条 `points` 可用可选 `lines` 标注对应行号（如 `"1-8"`、`"9-10,12-17"`）；渲染时会显示 `L1–L8` 标签，悬停高亮、点击可定位到代码块。行号必须在 `code` 行数范围内。
- 使用 `protocol` 时可以不含 `why`；其余 `what`/`how`/`vendors`/`actions`/`sources` 保持不变。

## 可选 `modelOverview`：模型产品全景与榜单（目前仅 LLM 层文档使用）

LLM 层文档可以用 `modelOverview` 替换第一部分「为什么要」，渲染为三块内容：国内外模型产品全景图、排名榜单图、开源榜单图。

```json
"modelOverview": {
  "title": "模型产品全景与榜单",
  "intro": "40–80 字",
  "panorama": {
    "title": "国内外模型产品全景图",
    "intro": "40–80 字",
    "rows": [
      {
        "domain": "前沿通用",
        "foreign": [{ "vendor": "OpenAI", "model": "GPT-6.3 Astra" }],
        "domestic": [{ "vendor": "DeepSeek", "model": "V4-Pro" }]
      }
    ],
    "note": "选取口径"
  },
  "ranking": {
    "title": "排名榜单图",
    "intro": "榜单说明",
    "columns": ["模型 / 厂商", "Intelligence Index v5.1", "分数", "任务成本"],
    "items": [{ "name": "Claude Fable 5.2 (max)", "vendor": "Anthropic", "score": 62, "meta": "$32.63 / task" }],
    "note": "榜单说明，可含 Markdown 来源链接"
  },
  "openRanking": {
    "title": "开源榜单图",
    "intro": "榜单说明",
    "columns": ["模型 / 厂商", "开源权重 Intelligence Index v5.1", "分数", "许可"],
    "items": [{ "name": "Kimi K3.1 Pro", "vendor": "Moonshot AI", "score": 70.3, "size": "2.8T total / 104B active", "context": "1.05M", "meta": "修改版 MIT（商用受限）" }],
    "note": "榜单说明，可含 Markdown 来源链接"
  }
}
```

- `panorama.rows` 至少 3 行；每行有 `domain`、`foreign` 与 `domestic` 数组，数组中每个 chip 包含 `vendor` 和 `model`。
- `ranking.items` 至少 3 条、`openRanking.items` 至少 20 条；每条包含 `name`、`vendor` 和数值 `score`，可选 `meta`、`metaClass`；`openRanking` 每条还应包含 `size`（参数规模）与 `context`（上下文窗口）。
- 使用 `modelOverview` 时可以不含 `why`；其余 `what`/`how`/`vendors`/`actions`/`sources` 保持不变。

## 可选视觉字段

- `whatVisual: "agent-parts"`：在「是什么」里渲染 Agent 组成与流转简图（目前仅 Agent 文档使用）。
- `turnVisual: "agent-turn"`：在「如何去实现」里渲染一次 turn 的对象、过程与携带信息示意图，附可点击/自动播放的步骤、协议标签、用户命令示例与协议明细（包括 ReAct 回路、子 Agent A2A、LLM Request/Response 与 SSE 事件；目前仅 Agent 文档使用）。
- `howVisual: "langgraph"`：在「如何去实现」里渲染 LangGraph 运行图、关键概念标签与精简代码示例（目前仅 Agent 文档使用）。

## 分组与 slug 清单

见 `GROUPS.md`。
