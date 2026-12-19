# 分组与 slug 清单

| 分组文件 | group | 文档（slug — 标题） |
|---|---|---|
| `group-1.json` | `layer-entry` | `layer-entry` — 工作场景（层）；`ai-native-team` — AI 原生团队；`collab-entry` — 协作入口；`dev-scenarios` — 研发场景 |
| `group-2.json` | `layer-agents` | `layer-agents` — Agent 与编排（层）；`agent` — Agent；`agent-orchestration` — Agent 编排；`agent-observability` — 运行观测；`agent-eval` — Agent 实验与测评 |
| `group-3.json` | `layer-model` | `layer-model` — LLM（层）；`llm` — LLM；`model-finetuning` — 模型微调 |
| `group-4.json` | `layer-knowledge` | `layer-knowledge` — 知识与上下文（层）；`knowledge-base` — 知识库；`rag` — RAG 检索；`team-memory-skill` — 团队记忆 / Skill |
| `group-5.json` | `layer-data` | `layer-data` — 数据底座（层）；`data-foundation` — 数据底座；`metadata-lineage` — 元数据与血缘；`vector-db-datasets` — 向量库 / 数据集 |
| `group-6.json` | `layer-governance` | `layer-governance` — 连接与治理（层）；`connectors-tools` — 连接与工具；`ai-governance` — 治理；`observability` — 可观测 |
| `group-7.json` | `layer-infra` | `layer-infra` — 基础设施（层）；`gpu-compute` — GPU / 算力；`model-serving` — 模型服务；`vector-database` — 向量数据库；`storage-network` — 存储 / 网络；`infra-observability` — 运行观测（基础设施） |

说明：每篇文档各对应一个可点击项或一个大项；Agent 与编排层新增「Agent 实验与测评」大项，共 30 篇。层文档的 `group` 用本表 group 值；层文档 `related` 指向本层卡片文档。

## 首页各组 kicker 约定

- 工作场景：`01 / APPLICATION`
- Agent 与编排：`02 / AGENTS`
- LLM：`03 / MODEL`
- 知识与上下文：`04 / KNOWLEDGE`
- 数据底座：`05 / DATA`
- 连接与治理：`06 / CONNECT & GOVERN`
- 基础设施：`BASE / INFRA`

卡片文档的 kicker 用「层 kicker · CAPABILITY」，层文档用「层 kicker · LAYER」。
