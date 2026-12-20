/* AI capability star map — shared SVG renderer.
   Works on the home page and on the export/poster page. */
(() => {
  'use strict';

  const CX = 800, CY = 550;
  const TILT = -11 * Math.PI / 180;
  const CT = Math.cos(TILT), ST = Math.sin(TILT);
  const PAPER = '#f8f7f3';
  const GOLD = '#b18a38';
  const NODE = '#414541';

  const outer = { rx: 670, ry: 370 };
  const rings = [190, 272, 355, 438, 520, 603].map(rx => ({ rx, ry: rx * outer.ry / outer.rx }));

  // Ring labels are also links to the corresponding layer docs.
  const ringLabels = [
    { label: 'MODEL', href: 'docs/layer-model.html', title: '模型层：LLM 与模型微调' },
    { label: 'AGENTS', href: 'docs/layer-agents.html', title: 'Agent 与编排' },
    { label: 'KNOWLEDGE', href: 'docs/layer-knowledge.html', title: '知识与上下文' },
    { label: 'DATA', href: 'docs/layer-data.html', title: '数据底座' },
    { label: 'GOVERN', href: 'docs/layer-governance.html', title: '连接与治理' },
    { label: 'APPLICATION', href: 'docs/layer-entry.html', title: '工作场景' }
  ];

  // ring is 0-based, from the inner ring outward.
  const nodes = [
    // Model layer
    { ring: 0, angle: 315, r: 14, title: '模型微调', sub: 'SFT / LoRA / DPO / 私有化', side: 'right', href: 'docs/model-finetuning.html', halo: false },

    // Agent & orchestration
    { ring: 1, angle: 245, r: 21, title: 'Agent', sub: '角色 / 工具 / 记忆 / 权限', side: 'left', href: 'docs/agent.html', halo: false },
    { ring: 1, angle: 65, r: 26, title: 'Agent 编排', sub: '拆解 / 路由 / 并行 / 人审', side: 'right', href: 'docs/agent-orchestration.html', halo: true },
    { ring: 1, angle: 345, r: 14, title: '运行观测', sub: '看板 / Trace / 回执 / 重试', side: 'right', href: 'docs/agent-observability.html', halo: false },
    { ring: 1, angle: 165, r: 14, title: 'Agent 实验与测评', sub: '评测集 / 回放 / 回归 / 门禁', side: 'left', href: 'docs/agent-eval.html', halo: false },

    // Knowledge & context
    { ring: 2, angle: 115, r: 25, title: '知识库', sub: '文档 / 代码 / 需求 / 复盘 / 会议', side: 'left', href: 'docs/knowledge-base.html', halo: true },
    { ring: 2, angle: 330, r: 15, title: 'RAG 检索', sub: '切分 / 向量 / 混合检索 / 引用', side: 'right', href: 'docs/rag.html', halo: false },
    { ring: 2, angle: 200, r: 15, title: '团队记忆 / Skill', sub: '经验 / 口径 / 模板 / 评测集', side: 'left', href: 'docs/team-memory-skill.html', halo: false },

    // Data foundation
    { ring: 3, angle: 100, r: 24, title: '数据底座', sub: '数据源 / 集成 / 湖仓 / 指标 / 质量', side: 'right', href: 'docs/data-foundation.html', halo: true },
    { ring: 3, angle: 315, r: 14, title: '元数据与血缘', sub: '目录 / 口径 / 权限 / 追溯', side: 'right', href: 'docs/metadata-lineage.html', halo: false },
    { ring: 3, angle: 215, r: 15, title: '向量库 / 数据集', sub: '切片 / 索引 / 评测', side: 'left', href: 'docs/vector-db-datasets.html', halo: false },

    // Connection & governance
    { ring: 4, angle: 80, r: 17, title: '连接与工具', sub: 'MCP / API / Jira / Git', side: 'right', href: 'docs/connectors-tools.html', halo: false },
    { ring: 4, angle: 250, r: 23, title: '治理', sub: '权限 / 评测 / 审计 / 合规', side: 'left', href: 'docs/ai-governance.html', halo: true },
    { ring: 4, angle: 355, r: 14, title: '可观测', sub: '调用链 / 成本 / 延迟', side: 'left', href: 'docs/observability.html', halo: false },

    // Work scenarios
    { ring: 5, angle: 160, r: 24, title: 'AI 原生团队', sub: '人 / AI 同事 / Agent 团队', side: 'right', href: 'docs/ai-native-team.html', halo: true },
    { ring: 5, angle: 60, r: 15, title: '协作入口', sub: '群聊 / 文档 / 会议 / 手机', side: 'right', href: 'docs/collab-entry.html', halo: false },
    { ring: 5, angle: 300, r: 15, title: '研发场景', sub: '需求 → PRD / 设计 / 开发 / 测试 / 发布', side: 'right', href: 'docs/dev-scenarios.html', halo: false }
  ];

  // The 43 sub-capabilities under the four Agent & orchestration nodes.
  // They are rendered as tiny clickable satellites; labels appear on hover/focus.
  const subItems = {
    'docs/agent.html': [
      ['agent-role-goal', '角色与目标'],
      ['agent-instructions', '指令与工作协议'],
      ['agent-tools', '工具'],
      ['agent-skill', 'Skill'],
      ['agent-short-term-memory', '短期记忆'],
      ['agent-long-term-memory', '长期记忆'],
      ['agent-permissions', '权限与凭据'],
      ['agent-budget', '运行预算'],
      ['agent-guardrails', '护栏'],
      ['agent-versioning', '版本与配置']
    ],
    'docs/agent-orchestration.html': [
      ['orchestration-task-decomposition', '任务拆解'],
      ['orchestration-routing', '路由'],
      ['orchestration-parallel', '并行执行'],
      ['orchestration-merge', '汇合与冲突裁决'],
      ['orchestration-supervisor', '主管 Agent'],
      ['orchestration-handoff', '交接'],
      ['orchestration-human-approval', '人工审批'],
      ['orchestration-escalation', '异常升级'],
      ['orchestration-checkpoint', '状态与检查点'],
      ['orchestration-patterns', '协作模式选择'],
      ['orchestration-templates', '编排模板']
    ],
    'docs/agent-observability.html': [
      ['observability-board', '任务看板'],
      ['observability-trace', 'Trace'],
      ['observability-receipt', '回执'],
      ['observability-retry', '重试与恢复'],
      ['observability-cost-latency', '成本与延迟'],
      ['observability-quality-signals', '质量信号'],
      ['observability-alerting', '告警与归因'],
      ['observability-audit-log', '审计日志'],
      ['observability-failure-replay', '失败样本回流'],
      ['observability-data-retention', '数据保留与脱敏']
    ],
    'docs/agent-eval.html': [
      ['eval-datasets', '评测集'],
      ['eval-offline-replay', '离线回放'],
      ['eval-online-ab', '在线 A/B 实验'],
      ['eval-evaluators', '评估器'],
      ['eval-metrics', '质量指标'],
      ['eval-regression', '回归测试'],
      ['eval-release-gate', '发布门禁'],
      ['eval-red-team', '安全与红队'],
      ['eval-sample-feedback', '样本回流'],
      ['eval-human-labeling', '人工标注'],
      ['eval-experiments', '实验记录与对比'],
      ['eval-report', '评测报告']
    ]
  };

  nodes.forEach((node) => {
    node.children = subItems[node.href] || [];
  });

  // Deterministic pseudo-random numbers, so the poster is stable.
  let seed = 20261220;
  function rand() {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  function orbitPoint(r, deg) {
    const t = deg * Math.PI / 180;
    const x = r.rx * Math.cos(t);
    const y = r.ry * Math.sin(t);
    return { x: CX + x * CT - y * ST, y: CY + x * ST + y * CT, dx: x, dy: y };
  }

  function sunAnchor() {
    let rays = '';
    for (let deg = 0; deg < 360; deg += 2.5) {
      const t = deg * Math.PI / 180;
      const r1 = 82;
      const r2 = 82 + (Math.round(deg) % 15 === 0 ? 26 : (Math.round(deg) % 5 === 0 ? 18 : 11));
      rays += `<line x1="${(CX + Math.cos(t) * r1).toFixed(1)}" y1="${(CY + Math.sin(t) * r1).toFixed(1)}" x2="${(CX + Math.cos(t) * r2).toFixed(1)}" y2="${(CY + Math.sin(t) * r2).toFixed(1)}" stroke="${GOLD}" stroke-width="0.9" opacity=".8"/>`;
    }
    const layer = `<circle cx="${CX}" cy="${CY}" r="99" fill="none" stroke="${GOLD}" stroke-width="1" opacity=".22"/>`
      + `<g>${rays}</g>`
      + `<defs><radialGradient id="capstarSun" cx="38%" cy="32%" r="78%"><stop offset="0%" stop-color="#c49a44"/><stop offset="58%" stop-color="#b28631"/><stop offset="100%" stop-color="#9f7627"/></radialGradient></defs>`
      + `<circle cx="${CX}" cy="${CY}" r="76" fill="url(#capstarSun)" stroke="#d9b66a" stroke-width="1.3"/>`
      + `<circle cx="${CX}" cy="${CY}" r="64" fill="none" stroke="#e2c077" stroke-width="1" opacity=".28"/>`
      + `<text class="sun-label" x="${CX + 100}" y="${CY + 2}">LLM</text>`
      + `<text class="sun-sub" x="${CX + 101}" y="${CY + 18}">大模型 · 推理 · 代码 · 多模态</text>`;
    return `<a class="sun-link" href="docs/llm.html" aria-label="LLM：通用 / 推理 / 代码 / 多模态" tabindex="0"><title>LLM · 通用 / 推理 / 代码 / 多模态</title>${layer}</a>`;
  }

  function nodeAnchor(node) {
    const ring = rings[node.ring];
    const p = orbitPoint(ring, node.angle);
    let s = '';
    if (node.halo) {
      s += `<circle class="node-halo" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${node.r + 7}" fill="none" stroke="#5d615b" stroke-width="1" opacity=".26"/>`;
    }
    s += `<circle class="planet-circle" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${node.r}" fill="${NODE}" stroke="${PAPER}" stroke-width="1.5"/>`;
    s += `<circle cx="${(p.x - node.r * 0.35).toFixed(1)}" cy="${(p.y - node.r * 0.38).toFixed(1)}" r="${(node.r * 0.28).toFixed(1)}" fill="#5b5f5a" opacity=".55"/>`;
    const gap = node.r + 11;
    const x = node.side === 'right' ? p.x + gap : p.x - gap;
    const anchor = node.side === 'right' ? 'start' : 'end';
    s += `<text class="planet-label" x="${x.toFixed(1)}" y="${(p.y + 1).toFixed(1)}" text-anchor="${anchor}">${node.title}</text>`;
    s += `<text class="planet-sub" x="${x.toFixed(1)}" y="${(p.y + 14).toFixed(1)}" text-anchor="${anchor}">${node.sub}</text>`;
    return `<a class="capstar-link" href="${node.href}" aria-label="${node.title}：${node.sub}" tabindex="0"><title>${node.title} · ${node.sub}</title>${s}</a>`;
  }

  function satelliteAnchor(parent, parentPoint, slug, title, index, total) {
    const n = total;
    // Keep the cluster away from the parent's text label.
    const start = parent.side === 'right' ? 55 : -125;
    const end = parent.side === 'right' ? 305 : 125;
    const angle = n <= 1 ? start : start + (end - start) * (index / (n - 1));
    const rad = angle * Math.PI / 180;
    const sx = parent.r + 16 + (n > 11 ? 2 : 0);
    const sy = sx * 0.62;
    const jitter = index % 2 === 0 ? 1 : 1.07;
    const x = parentPoint.x + sx * jitter * Math.cos(rad);
    const y = parentPoint.y + sy * jitter * Math.sin(rad);
    const labelRight = Math.cos(rad) >= 0;
    const lx = x + (labelRight ? 5 : -5);
    const ly = y + 3;
    const anchor = labelRight ? 'start' : 'end';
    const href = `docs/${slug}.html`;
    const label = `${parent.title} · ${title}`;
    return `<a class="sat-link" href="${href}" aria-label="${label}" tabindex="0"><title>${label}</title>`
      + `<circle class="sat-circle" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.6"/>`
      + `<text class="sat-label" x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="${anchor}">${title}</text>`
      + `</a>`;
  }

  function satellitesMarkup(node) {
    const items = node.children || [];
    if (!items.length) return '';
    const p = orbitPoint(rings[node.ring], node.angle);
    return `<g class="sat-cluster">${items.map(([slug, title], i) => satelliteAnchor(node, p, slug, title, i, items.length)).join('')}</g>`;
  }

  function render(svg) {
    if (!svg) return;

    let markup = '';

    // Faint background guide lines.
    markup += `<g fill="none" stroke="#e9e7e0" stroke-width="1" opacity=".85">
      <line x1="120" y1="0" x2="1510" y2="1000"/>
      <line x1="1480" y1="0" x2="190" y2="1000"/>
      <line x1="0" y1="780" x2="1600" y2="330"/>
    </g>`;

    // Background stars.
    let stars = '';
    for (let i = 0; i < 150; i++) {
      const x = rand() * 1600;
      const y = rand() * 1000;
      const r = 0.5 + rand() * 1.45;
      const o = 0.14 + rand() * 0.4;
      stars += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(2)}" fill="#a7a69e" opacity="${o.toFixed(2)}"/>`;
    }
    markup += `<g>${stars}</g>`;

    // Orbit rings.
    let orbits = '';
    rings.forEach((r, i) => {
      const dash = i % 2 === 0 ? '2 6' : '5 6';
      const op = i === rings.length - 1 ? '.72' : '.58';
      orbits += `<ellipse cx="${CX}" cy="${CY}" rx="${r.rx}" ry="${r.ry}" transform="rotate(-11 ${CX} ${CY})" fill="none" stroke="#c8c6be" stroke-width="1" stroke-dasharray="${dash}" opacity="${op}"/>`;
    });
    markup += `<g>${orbits}</g>`;

    // Outer boundary and its tick marks.
    markup += `<ellipse cx="${CX}" cy="${CY}" rx="${outer.rx}" ry="${outer.ry}" transform="rotate(-11 ${CX} ${CY})" fill="none" stroke="#bfbdb5" stroke-width="1" opacity=".8"/>`;
    let ticks = '';
    for (let deg = 0; deg < 360; deg += 1.5) {
      const p = orbitPoint(outer, deg);
      const len = (Math.round(deg) % 9 === 0) ? 8 : (Math.round(deg) % 3 === 0 ? 5 : 3.5);
      const dx = p.dx * CT - p.dy * ST;
      const dy = p.dx * ST + p.dy * CT;
      const mag = Math.hypot(dx, dy) || 1;
      const ux = dx / mag, uy = dy / mag;
      ticks += `<line x1="${(p.x + ux * 2).toFixed(1)}" y1="${(p.y + uy * 2).toFixed(1)}" x2="${(p.x + ux * (2 + len)).toFixed(1)}" y2="${(p.y + uy * (2 + len)).toFixed(1)}" stroke="#9e9d95" stroke-width="0.8" opacity=".55"/>`;
    }
    markup += `<g>${ticks}</g>`;

    // Ring labels (links to layer docs).
    rings.forEach((r, i) => {
      const p = orbitPoint(r, 270);
      const label = ringLabels[i];
      markup += `<a class="ring-link" href="${label.href}" aria-label="${label.title}" tabindex="0"><title>${label.title}</title><text class="ring-label" x="${p.x.toFixed(1)}" y="${(p.y - 3).toFixed(1)}" text-anchor="start">${label.label}</text></a>`;
    });

    // The sun.
    markup += sunAnchor();

    // Capability planets, followed by their clickable sub-capability satellites.
    markup += `<g>${nodes.map(nodeAnchor).join('')}</g>`;
    markup += `<g>${nodes.map(satellitesMarkup).join('')}</g>`;

    // Decorative small satellites along the rings.
    let dots = '';
    nodes.forEach((node) => {
      const r = rings[node.ring];
      [node.angle + 17, node.angle - 23].forEach((a, j) => {
        const p = orbitPoint(r, a);
        dots += `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${j === 0 ? 2.2 : 1.6}" fill="#8a8b83" opacity="${j === 0 ? '.55' : '.38'}"/>`;
      });
    });
    markup += `<g>${dots}</g>`;

    svg.innerHTML = markup;
  }

  window.AI_CAPSTAR = { render };
})();
