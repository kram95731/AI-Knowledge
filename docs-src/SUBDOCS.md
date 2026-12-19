# Agent 与编排层 · 小项文档（subdocs）

Agent 与编排层的 4 个大项各有 10–12 个小项；每个小项对应一篇文档。数据分别放在 4 个 `sub-*.json` 文件中，格式与主文档相同，额外带 `kind: "sub"` 与 `parent`（所属大项 slug）。

| 文件 | 大项（parent） | 小项（slug — 标题） |
|---|---|---|
| `sub-agent.json` | `agent` — Agent | `agent-role-goal` — 角色与目标；`agent-instructions` — 指令与工作协议；`agent-tools` — 工具；`agent-skill` — Skill；`agent-short-term-memory` — 短期记忆；`agent-long-term-memory` — 长期记忆；`agent-permissions` — 权限与凭据；`agent-budget` — 运行预算；`agent-guardrails` — 护栏；`agent-versioning` — 版本与配置 |
| `sub-agent-orchestration.json` | `agent-orchestration` — Agent 编排 | `orchestration-task-decomposition` — 任务拆解；`orchestration-routing` — 路由；`orchestration-parallel` — 并行执行；`orchestration-merge` — 汇合与冲突裁决；`orchestration-supervisor` — 主管 Agent；`orchestration-handoff` — 交接；`orchestration-human-approval` — 人工审批；`orchestration-escalation` — 异常升级；`orchestration-checkpoint` — 状态与检查点；`orchestration-patterns` — 协作模式选择；`orchestration-templates` — 编排模板 |
| `sub-agent-observability.json` | `agent-observability` — 运行观测 | `observability-board` — 任务看板；`observability-trace` — Trace；`observability-receipt` — 回执；`observability-retry` — 重试与恢复；`observability-cost-latency` — 成本与延迟；`observability-quality-signals` — 质量信号；`observability-alerting` — 告警与归因；`observability-audit-log` — 审计日志；`observability-failure-replay` — 失败样本回流；`observability-data-retention` — 数据保留与脱敏 |
| `sub-agent-eval.json` | `agent-eval` — Agent 实验与测评 | `eval-datasets` — 评测集；`eval-offline-replay` — 离线回放；`eval-online-ab` — 在线 A/B 实验；`eval-evaluators` — 评估器；`eval-metrics` — 质量指标；`eval-regression` — 回归测试；`eval-release-gate` — 发布门禁；`eval-red-team` — 安全与红队；`eval-sample-feedback` — 样本回流；`eval-human-labeling` — 人工标注；`eval-experiments` — 实验记录与对比；`eval-report` — 评测报告 |
