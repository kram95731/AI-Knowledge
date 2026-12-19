#!/usr/bin/env node
/**
 * 生成 AI 能力全景文档页。
 * 用法：node docs-src/build-docs.mjs
 * 输入：docs-src/data/group-*.json
 * 输出：docs/<slug>.html、docs/index.html
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const dataDir = path.join(here, 'data');
const outDir = path.join(root, 'docs');

const GROUPS = [
  {
    key: 'layer-entry', file: 'group-1.json', layerSlug: 'layer-entry', label: '工作场景', kicker: '01 / APPLICATION',
    color: '#2b5945',
    slugs: ['layer-entry', 'ai-native-team', 'collab-entry', 'dev-scenarios']
  },
  {
    key: 'layer-agents', file: 'group-2.json', layerSlug: 'layer-agents', label: 'Agent 与编排', kicker: '02 / AGENTS',
    color: '#3f6d59',
    slugs: ['layer-agents', 'agent', 'agent-orchestration', 'agent-observability', 'agent-eval']
  },
  {
    key: 'layer-model', file: 'group-3.json', layerSlug: 'layer-model', label: 'LLM', kicker: '03 / MODEL',
    color: '#3f566d',
    slugs: ['layer-model', 'llm', 'model-finetuning']
  },
  {
    key: 'layer-knowledge', file: 'group-4.json', layerSlug: 'layer-knowledge', label: '知识与上下文', kicker: '04 / KNOWLEDGE',
    color: '#5b6b5e',
    slugs: ['layer-knowledge', 'knowledge-base', 'rag', 'team-memory-skill']
  },
  {
    key: 'layer-data', file: 'group-5.json', layerSlug: 'layer-data', label: '数据底座', kicker: '05 / DATA',
    color: '#4f6574',
    slugs: ['layer-data', 'data-foundation', 'metadata-lineage', 'vector-db-datasets']
  },
  {
    key: 'layer-governance', file: 'group-6.json', layerSlug: 'layer-governance', label: '连接与治理', kicker: '06 / CONNECT & GOVERN',
    color: '#75534d',
    slugs: ['layer-governance', 'connectors-tools', 'ai-governance', 'observability']
  },
  {
    key: 'layer-infra', file: 'group-7.json', layerSlug: 'layer-infra', label: '基础设施', kicker: 'BASE / INFRA',
    color: '#3b3f43',
    slugs: ['layer-infra', 'gpu-compute', 'model-serving', 'vector-database', 'storage-network', 'infra-observability']
  }
];

const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function inlineMd(text) {
  let s = esc(text);
  s = s.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, (_, label, url) =>
    `<a href="${url}" target="_blank" rel="noopener noreferrer">${label}</a>`);
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
  return s;
}

function isHttpUrl(value) {
  return typeof value === 'string' && /^https?:\/\/\S+$/.test(value);
}

function validateDoc(doc, expected, group) {
  const errs = [];
  const need = (cond, msg) => { if (!cond) errs.push(msg); };
  need(doc && typeof doc === 'object', 'not an object');
  if (!doc) return errs;
  need(doc.slug === expected.slug, `slug mismatch: ${doc.slug} != ${expected.slug}`);
  need(typeof doc.title === 'string' && doc.title.trim(), 'missing title');
  need(typeof doc.group === 'string' && doc.group === group.key, `group mismatch: ${doc.group} != ${group.key}`);
  need(typeof doc.lede === 'string' && doc.lede.trim(), 'missing lede');
  need(Array.isArray(doc.tags) && doc.tags.length > 0, 'missing tags');
  if (doc.landscape) {
    need(typeof doc.landscape.title === 'string' && doc.landscape.title.trim(), 'landscape.title missing');
    need(typeof doc.landscape.intro === 'string' && doc.landscape.intro.trim(), 'landscape.intro missing');
    need(Array.isArray(doc.landscape.rows) && doc.landscape.rows.length === 7, `landscape.rows must be 7 (got ${doc.landscape.rows?.length})`);
    for (const [ri, row] of (doc.landscape.rows || []).entries()) {
      need(row && row.domain, `landscape.rows[${ri}] missing domain`);
      for (const side of ['foreign', 'domestic']) {
        const list = row?.[side];
        need(Array.isArray(list) && list.length >= 2 && list.length <= 4, `landscape.rows[${ri}].${side} must be 2–4 (got ${list?.length})`);
        for (const [pi, product] of (list || []).entries()) {
          need(product && product.vendor && product.product && product.icon, `landscape.rows[${ri}].${side}[${pi}] missing vendor/product/icon`);
          need(/^#[0-9a-fA-F]{6}$/.test(product?.color || ''), `landscape.rows[${ri}].${side}[${pi}] invalid color`);
          need(isHttpUrl(product?.url), `landscape.rows[${ri}].${side}[${pi}] invalid url`);
        }
      }
    }
  } else if (doc.modelOverview) {
    const overview = doc.modelOverview;
    need(typeof overview.title === 'string' && overview.title.trim(), 'modelOverview.title missing');
    need(typeof overview.intro === 'string' && overview.intro.trim(), 'modelOverview.intro missing');
    need(overview.panorama && typeof overview.panorama.title === 'string' && overview.panorama.title.trim(), 'modelOverview.panorama.title missing');
    need(overview.panorama && typeof overview.panorama.intro === 'string' && overview.panorama.intro.trim(), 'modelOverview.panorama.intro missing');
    need(Array.isArray(overview.panorama?.rows) && overview.panorama.rows.length >= 3, 'modelOverview.panorama.rows must be >= 3');
    for (const [ri, row] of (overview.panorama?.rows || []).entries()) {
      need(row && row.domain, `modelOverview.panorama.rows[${ri}] missing domain`);
      need(Array.isArray(row?.foreign) && row.foreign.length > 0, `modelOverview.panorama.rows[${ri}].foreign empty`);
      need(Array.isArray(row?.domestic) && row.domestic.length > 0, `modelOverview.panorama.rows[${ri}].domestic empty`);
      for (const side of ['foreign', 'domestic']) {
        for (const [ci, chip] of (row?.[side] || []).entries()) {
          need(chip && chip.vendor && chip.model, `modelOverview.panorama.rows[${ri}].${side}[${ci}] missing vendor/model`);
        }
      }
    }
    for (const [key, min] of [['ranking', 3], ['openRanking', 20]]) {
      const chart = overview[key];
      need(chart && typeof chart.intro === 'string' && chart.intro.trim(), `modelOverview.${key}.intro missing`);
      need(Array.isArray(chart?.items) && chart.items.length >= min, `modelOverview.${key}.items must be >= ${min}`);
      for (const [i, item] of (chart?.items || []).entries()) {
        need(item && item.name && item.vendor, `modelOverview.${key}.items[${i}] missing name/vendor`);
        need(typeof item?.score === 'number', `modelOverview.${key}.items[${i}] score must be number`);
        if (key === 'openRanking') {
          need(item?.size, `modelOverview.openRanking.items[${i}] size missing`);
          need(item?.context, `modelOverview.openRanking.items[${i}] context missing`);
        }
      }
    }
  } else if (doc.protocol) {
    need(typeof doc.protocol.title === 'string' && doc.protocol.title.trim(), 'protocol.title missing');
    need(typeof doc.protocol.intro === 'string' && doc.protocol.intro.trim(), 'protocol.intro missing');
    need(Array.isArray(doc.protocol.points) && doc.protocol.points.length >= 3, `protocol.points must be >= 3 (got ${doc.protocol.points?.length})`);
    for (const [i, point] of (doc.protocol.points || []).entries()) {
      need(point && point.title && point.body, `protocol.points[${i}] missing title/body`);
      need(/\[[^\]]+\]\(https?:\/\/[^\s)]+\)/.test(point?.body || ''), `protocol.points[${i}] has no markdown source link`);
    }
    if (doc.protocol.request !== undefined) {
      const request = doc.protocol.request;
      need(request && typeof request.title === 'string' && request.title.trim(), 'protocol.request.title missing');
      need(request && typeof request.code === 'string' && request.code.trim(), 'protocol.request.code missing');
      const lineCount = request && typeof request.code === 'string' ? request.code.split('\n').length : 0;
      const rangePattern = /^\d+(-\d+)?(,\d+(-\d+)?)*$/;
      for (const [i, point] of (doc.protocol.points || []).entries()) {
        if (!point || point.lines === undefined) continue;
        const text = String(point.lines).trim();
        need(rangePattern.test(text), `protocol.points[${i}].lines invalid "${point.lines}"`);
        if (!rangePattern.test(text)) continue;
        for (const part of text.split(',')) {
          const [start, end] = part.split('-').map(Number);
          const hi = Number.isFinite(end) ? end : start;
          need(start >= 1 && start <= hi && hi <= lineCount, `protocol.points[${i}].lines out of request range 1-${lineCount}`);
        }
      }
    }
  } else {
    need(typeof doc.why?.intro === 'string' && doc.why.intro.trim(), 'why.intro missing');
    need(Array.isArray(doc.why?.points) && doc.why.points.length === 3, `why.points must be 3 (got ${doc.why?.points?.length})`);
    for (const [i, point] of (doc.why?.points || []).entries()) {
      need(point && point.title && point.body, `why.points[${i}] missing title/body`);
      need(/\[[^\]]+\]\(https?:\/\/[^\s)]+\)/.test(point?.body || ''), `why.points[${i}] has no markdown source link`);
    }
  }
  need(typeof doc.what?.intro === 'string' && doc.what.intro.trim(), 'what.intro missing');
  need(Array.isArray(doc.what?.points) && doc.what.points.length === 3, `what.points must be 3 (got ${doc.what?.points?.length})`);
  for (const [i, point] of (doc.what?.points || []).entries()) {
    need(point && point.title && point.body, `what.points[${i}] missing title/body`);
  }
  need(Array.isArray(doc.how?.steps) && doc.how.steps.length >= 3, 'how.steps < 3');
  for (const [i, step] of (doc.how?.steps || []).entries()) {
    need(step && step.title && step.body, `how.steps[${i}] missing title/body`);
    need(/\[[^\]]+\]\(https?:\/\/[^\s)]+\)/.test(step?.body || ''), `how.steps[${i}] has no markdown source link`);
  }
  need(Array.isArray(doc.vendors?.list) && doc.vendors.list.length === 5, `vendors.list must be 5 (got ${doc.vendors?.list?.length})`);
  for (const [i, v] of (doc.vendors?.list || []).entries()) {
    need(v && v.name && v.layout, `vendors.list[${i}] missing name/layout`);
    need(isHttpUrl(v?.source?.url), `vendors.list[${i}] source.url invalid`);
  }
  need(Array.isArray(doc.actions?.items) && doc.actions.items.length === 3, `actions.items must be 3 (got ${doc.actions?.items?.length})`);
  for (const [i, o] of (doc.actions?.items || []).entries()) {
    need(o && o.title && o.body, `actions.items[${i}] missing title/body`);
  }
  need(Array.isArray(doc.sources) && doc.sources.length >= 3, `sources < 3 (got ${doc.sources?.length})`);
  for (const [i, s] of (doc.sources || []).entries()) {
    need(s && s.title && isHttpUrl(s.url), `sources[${i}] missing title or invalid url`);
  }
  if (doc.breakdown) {
    need(typeof doc.breakdown.intro === 'string' && doc.breakdown.intro.trim(), 'breakdown.intro missing');
    need(Array.isArray(doc.breakdown.groups) && doc.breakdown.groups.length > 0, 'breakdown.groups empty');
    for (const [gi, groupItem] of (doc.breakdown.groups || []).entries()) {
      need(groupItem && groupItem.title && groupItem.summary, `breakdown.groups[${gi}] missing title/summary`);
      need(Array.isArray(groupItem?.items) && groupItem.items.length >= 8 && groupItem.items.length <= 12, `breakdown.groups[${gi}].items must be 8–12 (got ${groupItem?.items?.length})`);
      for (const [ii, item] of (groupItem?.items || []).entries()) {
        need(item && item.name && item.note, `breakdown.groups[${gi}].items[${ii}] missing name/note`);
      }
    }
  }
  const sourceUrls = new Set((doc.sources || []).map((s) => s.url));
  const usedUrls = new Set();
  const collect = (text) => {
    for (const match of String(text || '').matchAll(/\]\((https?:\/\/[^\s)]+)\)/g)) usedUrls.add(match[1]);
  };
  collect(doc.lede);
  for (const section of ['why', 'what', 'how', 'actions']) {
    collect(doc[section]?.intro);
    for (const item of doc[section]?.points || doc[section]?.steps || doc[section]?.items || []) {
      collect(item?.title);
      collect(item?.body);
    }
  }
  collect(doc.vendors?.basis);
  for (const v of doc.vendors?.list || []) {
    collect(v?.layout);
    if (v?.source?.url) usedUrls.add(v.source.url);
  }
  for (const g of doc.breakdown?.groups || []) {
    collect(g.summary);
    for (const item of g.items || []) {
      collect(item?.name);
      collect(item?.note);
    }
  }
  const missing = [...usedUrls].filter((url) => !sourceUrls.has(url));
  need(missing.length === 0, `inline URLs missing from sources: ${missing.join(', ')}`);
  return errs;
}

function topbar(active, ctaHref, ctaLabel) {
  return `<header class="topbar">
  <div class="topbar-inner">
    <a class="brand" href="../index.html" aria-label="AI 原生团队首页">
      <span class="brand-mark">AI</span>
      <span class="brand-name">AI 原生团队</span>
      <span class="brand-slash">/</span>
      <span class="brand-sub">PLAYGROUND</span>
    </a>
    <nav class="nav" aria-label="主导航">
      <a href="../index.html">首页</a>
      <a href="../playground.html"${active === 'playground' ? ' class="is-active"' : ''}>Playground</a>
    </nav>
    <div class="topbar-right">
      <a class="topbar-cta" href="${ctaHref}">${ctaLabel}</a>
    </div>
  </div>
</header>`;
}

function footer() {
  return `<footer class="footer">
  <div class="f-brand">AI 原生团队 · Playground　/　AI 能力文档</div>
  <div class="f-links">
    <a href="../index.html">AI 能力全景</a>
    <a href="index.html">全部文档</a>
    <a href="../playground.html">Playground</a>
  </div>
</footer>`;
}

function renderAgentPartsDiagram() {
  return `<figure class="doc-figure doc-figure-parts">
  <div class="doc-figure-scroll">
    <svg viewBox="0 0 1120 520" role="img" aria-label="Agent 组成与流转简图" font-family="Geist, 'Microsoft YaHei', 'PingFang SC', sans-serif">
      <defs>
        <marker id="arrow-agent-parts" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#2b5945"/></marker>
      </defs>
      <rect x="20" y="110" width="150" height="110" fill="#ffffff" stroke="#d8d6ce"/>
      <text x="34" y="128" fill="#2b5945" font-family="Geist Mono, Consolas, monospace" font-size="9" letter-spacing="1">01</text>
      <text x="95" y="150" text-anchor="middle" fill="#1e2124" font-size="15" font-weight="500">任务输入</text>
      <text x="34" y="176" fill="#636363" font-size="10.5">目标 / 约束</text>
      <text x="34" y="196" fill="#636363" font-size="10.5">验收标准 / 截止</text>

      <rect x="200" y="90" width="190" height="150" fill="#ffffff" stroke="#d8d6ce"/>
      <text x="214" y="108" fill="#2b5945" font-family="Geist Mono, Consolas, monospace" font-size="9" letter-spacing="1">02</text>
      <text x="295" y="132" text-anchor="middle" fill="#1e2124" font-size="15" font-weight="500">上下文装配</text>
      <text x="214" y="158" fill="#636363" font-size="10.5">角色与目标</text>
      <text x="214" y="178" fill="#636363" font-size="10.5">指令与工作协议</text>
      <text x="214" y="198" fill="#636363" font-size="10.5">Skill · 记忆 · 知识</text>
      <text x="214" y="218" fill="#636363" font-size="10.5">权限与凭据</text>

      <rect x="430" y="110" width="150" height="110" fill="#eef3f0" stroke="#c8d8cf"/>
      <rect x="430" y="110" width="3" height="110" fill="#2b5945"/>
      <text x="444" y="128" fill="#2b5945" font-family="Geist Mono, Consolas, monospace" font-size="9" letter-spacing="1">03</text>
      <text x="505" y="150" text-anchor="middle" fill="#1e2124" font-size="15" font-weight="500">模型决策</text>
      <text x="444" y="176" fill="#636363" font-size="10.5">规划 / 选择工具</text>
      <text x="444" y="196" fill="#636363" font-size="10.5">何时停止</text>

      <rect x="650" y="110" width="160" height="110" fill="#ffffff" stroke="#d8d6ce"/>
      <text x="664" y="128" fill="#2b5945" font-family="Geist Mono, Consolas, monospace" font-size="9" letter-spacing="1">04</text>
      <text x="730" y="150" text-anchor="middle" fill="#1e2124" font-size="15" font-weight="500">工具与动作</text>
      <text x="664" y="176" fill="#636363" font-size="10.5">工具 / MCP</text>
      <text x="664" y="196" fill="#636363" font-size="10.5">系统读取与写入</text>

      <rect x="870" y="110" width="180" height="110" fill="#ffffff" stroke="#d8d6ce"/>
      <text x="884" y="128" fill="#2b5945" font-family="Geist Mono, Consolas, monospace" font-size="9" letter-spacing="1">05</text>
      <text x="960" y="150" text-anchor="middle" fill="#1e2124" font-size="15" font-weight="500">观察与回执</text>
      <text x="884" y="176" fill="#636363" font-size="10.5">结果 / 错误</text>
      <text x="884" y="196" fill="#636363" font-size="10.5">回执 / 证据</text>

      <line x1="170" y1="165" x2="200" y2="165" stroke="#2b5945" stroke-width="1.4" marker-end="url(#arrow-agent-parts)"/>
      <line x1="390" y1="165" x2="430" y2="165" stroke="#2b5945" stroke-width="1.4" marker-end="url(#arrow-agent-parts)"/>
      <line x1="580" y1="165" x2="650" y2="165" stroke="#2b5945" stroke-width="1.4" marker-end="url(#arrow-agent-parts)"/>
      <text x="615" y="153" text-anchor="middle" fill="#636363" font-size="9">tool_call</text>
      <line x1="810" y1="165" x2="870" y2="165" stroke="#2b5945" stroke-width="1.4" marker-end="url(#arrow-agent-parts)"/>
      <text x="840" y="153" text-anchor="middle" fill="#636363" font-size="9">结果</text>

      <path d="M960 220 V290 H505 V220" fill="none" stroke="#2b5945" stroke-width="1.4" marker-end="url(#arrow-agent-parts)"/>
      <text x="732" y="282" text-anchor="middle" fill="#636363" font-size="10.5">观察回填 → 更新状态 → 下一轮决策</text>

      <rect x="820" y="18" width="250" height="78" fill="#ffffff" stroke="#2b5945"/>
      <text x="945" y="45" text-anchor="middle" fill="#1e2124" font-size="14" font-weight="500">停止条件满足 → 交付</text>
      <text x="834" y="68" fill="#636363" font-size="10.5">产物 / 回执 / 记忆写回 / 审计</text>
      <path d="M505 110 V56 H815" fill="none" stroke="#2b5945" stroke-width="1.4" marker-end="url(#arrow-agent-parts)"/>
      <text x="660" y="48" text-anchor="middle" fill="#636363" font-size="10.5">无 tool_calls / 达预算 / 人审通过</text>

      <rect x="20" y="330" width="1050" height="160" fill="#f7f6f2" stroke="#d8d6ce" stroke-dasharray="5 4"/>
      <text x="36" y="354" fill="#2b5945" font-family="Geist Mono, Consolas, monospace" font-size="9.5" letter-spacing=".06em">RUNTIME CONSTRAINTS</text>
      <text x="36" y="374" fill="#1e2124" font-size="13" font-weight="500">运行时约束（作用于整条回路）</text>
      <rect x="40" y="392" width="230" height="78" fill="#ffffff" stroke="#d8d6ce"/>
      <text x="54" y="416" fill="#1e2124" font-size="13" font-weight="500">权限与凭据</text>
      <text x="54" y="438" fill="#636363" font-size="10.5">身份 / 最小权限 / 会话授权</text>
      <rect x="290" y="392" width="230" height="78" fill="#ffffff" stroke="#d8d6ce"/>
      <text x="304" y="416" fill="#1e2124" font-size="13" font-weight="500">护栏</text>
      <text x="304" y="438" fill="#636363" font-size="10.5">输入输出过滤 / 工具拦截</text>
      <rect x="540" y="392" width="230" height="78" fill="#ffffff" stroke="#d8d6ce"/>
      <text x="554" y="416" fill="#1e2124" font-size="13" font-weight="500">运行预算</text>
      <text x="554" y="438" fill="#636363" font-size="10.5">步数 / token / 时长 / 成本</text>
      <rect x="790" y="392" width="250" height="78" fill="#ffffff" stroke="#d8d6ce"/>
      <text x="804" y="416" fill="#1e2124" font-size="13" font-weight="500">版本与配置</text>
      <text x="804" y="438" fill="#636363" font-size="10.5">提示 / 模型 / 工具 / 权限版本</text>
    </svg>
  </div>
  <figcaption>图 1：Agent 的组成与流转。任务进入后先装配上下文，运行时在「模型决策 → 工具与动作 → 观察与回执 → 更新状态」之间循环；满足停止条件后交付，并把结果写回记忆与审计。</figcaption>
</figure>`;
}

﻿﻿function renderAgentTurnDiagram() {
  const steps = [
    {
      num: 1,
      title: '发命令',
      card: '林岚在「Q3 版本需求群」@小艾。携带：消息文本、发送人、群 ID、附件《Q3 需求池》。',
      detailTitle: '用户输入一条命令，运行时开始一个 turn',
      detail: '协作入口把消息包装成一次 run；运行时按 thread_id 找到或创建会话，把用户消息放进 messages，并通过 SSE 返回 RUN_STARTED。',
      info: `{
  "thread_id": "q3-prd-2026",
  "run_id": "run-01",
  "sender": {"name": "林岚", "role": "产品经理"},
  "channel": "Q3 版本需求群",
  "message": {
    "role": "user",
    "content": "把 Q3 迭代需求整理成 PRD 初稿，周五 10:00 评审用。"
  },
  "attachments": ["Q3 需求池.xlsx"]
}`,
      protocols: [
        {
          title: 'AG-UI Request',
          meta: 'HTTP + SSE',
          code: `POST /agent/run HTTP/1.1
Host: agent.internal
Accept: text/event-stream
Content-Type: application/json

{
  "threadId": "q3-prd-2026",
  "runId": "run-01",
  "messages": [
    {
      "id": "msg-01",
      "role": "user",
      "content": "把 Q3 迭代需求整理成 PRD 初稿，周五 10:00 评审用。"
    }
  ],
  "context": [
    {"description": "群聊", "value": "Q3 版本需求群"},
    {"description": "附件", "value": "Q3 需求池.xlsx"}
  ],
  "tools": ["read_requirements", "write_doc"]
}`
        },
        {
          title: 'AG-UI Response',
          meta: 'SSE events',
          code: `event: RUN_STARTED
data: {"type":"RUN_STARTED","threadId":"q3-prd-2026","runId":"run-01"}`
        }
      ]
    },
    {
      num: 2,
      title: '装任务卡',
      card: '运行时生成任务卡：目标=PRD 初稿；截止=周五 10:00；验收=优先级 + 验收标准；权限=读需求池、写飞书文档；上下文=Q3 模板 v2 + 历史复盘 3 条。',
      detailTitle: '运行时把命令变成可执行的任务卡',
      detail: '在调用模型前，运行时完成权限检查、预算设置和上下文检索：从记忆、知识库与 Skill 里取出 PRD 模板、历史复盘、接口约束和写作步骤；这一步不访问模型，但会更新 State，并让 Checkpointer 保存快照。',
      info: `{
  "task": {
    "goal": "PRD 初稿",
    "deadline": "周五 10:00",
    "acceptance": ["优先级", "验收标准"]
  },
  "permissions": ["read:requirements", "write:feishu.doc"],
  "budget": {"max_steps": 12, "max_cost_usd": 0.8},
  "retrieval": {
    "query": "Q3 迭代 PRD 需求 优先级 验收标准",
    "memory_hits": 2,
    "knowledge_docs": 5,
    "skills_loaded": ["PRD 写作 Skill"]
  },
  "context": {
    "memory": ["Q3 模板 v2", "历史复盘 3 条"],
    "knowledge": ["接口约束 5 项"],
    "skills": ["PRD 写作 Skill"]
  }
}`,
      protocols: [
        {
          title: '运行时 State / Checkpointer',
          meta: '内部状态 · thread_id = q3-prd-2026',
          code: `{
  "thread_id": "q3-prd-2026",
  "checkpoint": {
    "step": 1,
    "messages": ["...user message..."],
    "task": {"goal": "PRD 初稿"},
    "receipts": []
  }
}`
        }
      ]
    },
    {
      num: 3,
      title: 'ReAct 决策',
      card: '模型收到系统指令、历史消息、检索结果和工具清单，输出 tool_call: read_requirements(project="Q3")。',
      detailTitle: 'ReAct 第一轮：Thought → Action',
      detail: '模型先产出 Thought（先读取 Q3 需求池，再生成 PRD），再输出 Action（tool_use read_requirements）；请求通过 HTTPS 发送，工具用 JSON Schema 声明，开启 stream 后服务端用 SSE 逐事件返回。一次 turn 可以经历多轮 Thought → Action → Observation，直到模型给出最终回答、达到步数/预算上限或触发人工升级。',
      info: `{
  "request": {
    "model": "claude-sonnet-4-6",
    "system": "你是产品需求 Agent...",
    "messages": ["...用户命令..."],
    "tools": ["read_requirements", "delegate_to_agent"],
    "stream": true
  },
  "response": {
    "stop_reason": "tool_use",
    "tool_call": {
      "name": "read_requirements",
      "input": {"project": "Q3"}
    }
  },
  "react": {
    "iteration": 1,
    "thought": "先读取 Q3 需求池，再生成 PRD",
    "action": "read_requirements(project=Q3)",
    "observation": null
  }
}`,
      protocols: [
        {
          title: 'LLM Request',
          meta: 'HTTPS + JSON（Anthropic Messages API 示例）',
          code: `POST /v1/messages HTTP/1.1
Host: api.anthropic.com
x-api-key: $ANTHROPIC_API_KEY
anthropic-version: 2023-06-01
content-type: application/json

{
  "model": "claude-sonnet-4-6",
  "max_tokens": 2048,
  "system": "你是产品需求 Agent。先调用工具取数，不要编造需求。",
  "messages": [
    {
      "role": "user",
      "content": "把 Q3 迭代需求整理成 PRD 初稿，周五 10:00 评审用。"
    }
  ],
  "tools": [
    {
      "name": "read_requirements",
      "description": "读取指定项目的需求池",
      "input_schema": {
        "type": "object",
        "properties": {
          "project": {"type": "string"}
        },
        "required": ["project"]
      }
    },
    {
      "name": "delegate_to_agent",
      "description": "通过 A2A 把子任务委派给子 Agent",
      "input_schema": {
        "type": "object",
        "properties": {
          "agent": {"type": "string"},
          "task": {"type": "string"}
        },
        "required": ["agent", "task"]
      }
    }
  ],
  "stream": true
}`
        },
        {
          title: 'LLM Response',
          meta: 'JSON（流结束后由事件拼接）',
          code: `{
  "id": "msg_01...",
  "type": "message",
  "role": "assistant",
  "model": "claude-sonnet-4-6",
  "content": [
    {
      "type": "tool_use",
      "id": "toolu_01...",
      "name": "read_requirements",
      "input": {"project": "Q3"}
    }
  ],
  "stop_reason": "tool_use",
  "usage": {"input_tokens": 1820, "output_tokens": 64}
}`
        },
        {
          title: 'LLM Streaming Events',
          meta: 'SSE · text/event-stream',
          code: `event: message_start
data: {"type":"message_start","message":{"id":"msg_01...","role":"assistant"}}

event: content_block_start
data: {"type":"content_block_start","index":0,"content_block":{"type":"tool_use","id":"toolu_01...","name":"read_requirements","input":{}}}

event: message_delta
data: {"type":"message_delta","delta":{"stop_reason":"tool_use"}}`
        }
      ]
    },
    {
      num: 4,
      title: '门禁与审批',
      card: '执行工具前，运行时检查权限、护栏与预算；写 Jira、写文档、发布等低可逆动作需要人工签核。',
      detailTitle: '执行动作前的门禁：权限、护栏、预算与人审',
      detail: '运行时在真正调用工具或写回前做检查：权限是否足够、输入输出是否触发护栏、预算是否超限。读操作可以直接放行；写 Jira、写文档、发布等低可逆动作必须暂停，等人审通过后再继续。',
      info: `{
  "agent": "prd-agent",
  "action": "tools/call",
  "tool": "read_requirements",
  "permission": "read:requirements",
  "guardrail": "pass",
  "budget": {"steps_used": 2, "max_steps": 12, "cost_usd": 0.03},
  "decision": "allow"
}`,
      protocols: [
        {
          title: '门禁检查结果',
          meta: '运行时内部判断',
          code: `{
  "action": "write_doc",
  "required": "human_approval",
  "decision": "pending",
  "reason": "写飞书文档属于低可逆操作"
}`
        },
        {
          title: '人工审批（LangGraph interrupt）',
          meta: '暂停后由 Command(resume=...) 继续',
          code: `approval = interrupt({
  "action": "write_doc",
  "target": "Q3 迭代 PRD 初稿",
  "requested_by": "小艾"
})

# 人审返回后
# Command(resume={"approved": true, "by": "林岚"})`
        }
      ]
    },
    {
      num: 5,
      title: '观察结果',
      card: '运行时通过 MCP 调用需求池，拿到 14 条需求、5 个依赖、3 个 P0，并生成执行回执。',
      detailTitle: 'ReAct 的 Observation：工具返回观察结果',
      detail: '运行时根据 tool_use 生成 tools/call；read_requirements 返回 14 条需求、5 个依赖、3 个 P0，运行时把它写回 messages（tool_result），作为下一轮 Thought 的观察结果。MCP 使用 JSON-RPC 2.0，本地工具走 stdio，远程工具走 Streamable HTTP；如果超时或失败，运行时按预算重试，连续失败则升级给人。',
      info: `{
  "tool_call": {
    "name": "read_requirements",
    "arguments": {"project": "Q3"}
  },
  "result": {
    "count": 14,
    "dependencies": 5,
    "p0": 3
  },
  "receipt": {
    "status": "ok",
    "latency_ms": 240,
    "trace_id": "4bf9..."
  },
  "react": {
    "iteration": 1,
    "observation": "14 条需求 / 5 个依赖 / 3 个 P0",
    "next": "继续 Thought"
  }
}`,
      protocols: [
        {
          title: 'MCP Request',
          meta: 'JSON-RPC 2.0 · Streamable HTTP',
          code: `POST /mcp HTTP/1.1
Host: mcp.internal
Accept: application/json, text/event-stream
Content-Type: application/json

{
  "jsonrpc": "2.0",
  "id": 17,
  "method": "tools/call",
  "params": {
    "name": "read_requirements",
    "arguments": {"project": "Q3"}
  }
}`
        },
        {
          title: 'MCP Response',
          meta: 'JSON-RPC result',
          code: `{
  "jsonrpc": "2.0",
  "id": 17,
  "result": {
    "content": [
      {"type": "text", "text": "14 条需求，5 个依赖，3 个 P0"}
    ],
    "structuredContent": {
      "count": 14,
      "dependencies": 5,
      "p0": 3
    },
    "isError": false
  }
}`
        },
        {
          title: 'MCP Error（超时 / 失败时）',
          meta: 'JSON-RPC error',
          code: `{
  "jsonrpc": "2.0",
  "id": 17,
  "error": {
    "code": -32001,
    "message": "upstream timeout",
    "data": {"retryable": true}
  }
}`
        }
      ]
    },
    {
      num: 6,
      title: '子 Agent',
      card: '主 Agent 在观察到需求池后，通过 A2A 把 P0 需求复核委派给需求分析 Agent，并接收任务状态与产物。',
      detailTitle: 'ReAct 第二轮 Action：通过 A2A 委派子 Agent',
      detail: '主 Agent 判断还需要复核 3 个 P0 需求与验收标准，于是读取子 Agent 的 Agent Card，发送 A2A 任务并等待完成；子 Agent 在隔离的上下文里独立完成，只把状态与产物返回给主 Agent，结果进入下一轮 Thought。',
      info: `{
  "a2a": {
    "agent": "需求分析 Agent",
    "task": "复核 Q3 的 3 个 P0 需求与验收标准",
    "input": {"p0": 3, "dependencies": 5},
    "artifact": {"type": "json", "p0": 3, "acceptance_draft": 3},
    "status": "completed"
  }
}`,
      protocols: [
        {
          title: 'A2A Agent Card',
          meta: 'GET .well-known/agent-card.json',
          code: `GET /requirement-analyst/.well-known/agent-card.json HTTP/1.1
Host: agents.internal

{
  "name": "需求分析 Agent",
  "description": "复核 P0 需求与验收标准",
  "capabilities": {"streaming": true},
  "skills": [{"id": "p0-review", "name": "P0 需求复核"}]
}`
        },
        {
          title: 'A2A SendMessage Request',
          meta: 'JSON-RPC 2.0 · A2A-Version: 1.0',
          code: `POST /a2a HTTP/1.1
Host: agents.internal
A2A-Version: 1.0
Content-Type: application/json

{
  "jsonrpc": "2.0",
  "id": "a2a-1",
  "method": "SendMessage",
  "params": {
    "message": {
      "role": "user",
      "parts": [{"kind": "text", "text": "复核 Q3 的 3 个 P0 需求与验收标准"}]
    }
  }
}`
        },
        {
          title: 'A2A SendMessage Response',
          meta: '任务状态 + 产物',
          code: `{
  "jsonrpc": "2.0",
  "id": "a2a-1",
  "result": {
    "task": {
      "id": "task-p0-review",
      "status": "completed",
      "artifacts": [
        {
          "name": "P0 需求复核",
          "parts": [{"kind": "text", "text": "3 个 P0 需求与验收标准已复核"}]
        }
      ]
    }
  }
}`
        }
      ]
    },
    {
      num: 7,
      title: '生成交付',
      card: '模型基于观察结果和子 Agent 产物生成 PRD 初稿；运行时把产物、文档链接和回执发回群里，并把优先级口径写入团队记忆、操作写入审计。',
      detailTitle: 'ReAct 第二轮：Observation → Thought → 最终回答',
      detail: '模型收到工具结果和子 Agent 产物后完成第二轮 Thought，输出最终 Action（PRD 初稿）；运行时通过 AG-UI 事件流把内容送回群里，并把产物、回执和记忆写回。如果涉及写操作，先经过第 4 步的门禁与人工审批；模型调用、工具调用、A2A 交接和审批都记录在同一条 trace 中。',
      info: `{
  "artifact": {
    "type": "feishu.doc",
    "title": "Q3 迭代 PRD 初稿",
    "url": "https://feishu.cn/docx/...",
    "version": "v1"
  },
  "receipt": {
    "status": "delivered",
    "approved_by": "林岚",
    "at": "2026-12-19T11:20:00+08:00"
  },
  "memory_write": {"key": "PRD 优先级口径", "version": "v3"},
  "audit": {"action": "write_doc", "result": "ok"},
  "react": {
    "iteration": 2,
    "thought": "结合需求池与子 Agent 复核，生成 PRD 初稿",
    "action": "final_answer(PRD 初稿)",
    "observation": null
  }
}`,
      protocols: [
        {
          title: 'LLM Request（第二轮）',
          meta: 'HTTPS + JSON',
          code: `{
  "model": "claude-sonnet-4-6",
  "max_tokens": 4096,
  "system": "你是产品需求 Agent...",
  "messages": [
    {"role": "user", "content": "把 Q3 迭代需求整理成 PRD 初稿，周五 10:00 评审用。"},
    {"role": "assistant", "content": [{"type": "tool_use", "id": "toolu_01...", "name": "read_requirements", "input": {"project": "Q3"}}]},
    {"role": "user", "content": [{"type": "tool_result", "tool_use_id": "toolu_01...", "content": "14 条需求，5 个依赖，3 个 P0"}]},
    {"role": "assistant", "content": [{"type": "tool_use", "id": "a2a-1", "name": "delegate_to_agent", "input": {"agent": "需求分析 Agent", "task": "复核 P0 需求与验收标准"}}]},
    {"role": "user", "content": [{"type": "tool_result", "tool_use_id": "a2a-1", "content": "3 个 P0 需求与验收标准已复核"}]}
  ],
  "stream": true
}`
        },
        {
          title: 'LLM Response（最终）',
          meta: 'JSON（流结束后由事件拼接）',
          code: `{
  "id": "msg_02...",
  "type": "message",
  "role": "assistant",
  "content": [
    {"type": "text", "text": "Q3 迭代 PRD 初稿"}
  ],
  "stop_reason": "end_turn",
  "usage": {"input_tokens": 3620, "output_tokens": 780}
}`
        },
        {
          title: 'AG-UI Response',
          meta: 'SSE events',
          code: `event: TEXT_MESSAGE_START
data: {"type":"TEXT_MESSAGE_START","messageId":"msg-02","role":"assistant"}

event: TEXT_MESSAGE_CONTENT
data: {"type":"TEXT_MESSAGE_CONTENT","messageId":"msg-02","delta":"Q3 迭代 PRD 初稿"}

event: RUN_FINISHED
data: {"type":"RUN_FINISHED","threadId":"q3-prd-2026","runId":"run-01"}`
        }
      ]
    }
  ];
  const stepChanges = {
    1: [
      { label: 'thread / run', change: '新建 thread_id=q3-prd-2026、run_id=run-01' },
      { label: 'messages', change: '[] → [user：小艾，把 Q3 迭代需求整理成 PRD 初稿，周五 10:00 评审用。]' },
      { label: 'task / context', change: 'null → 待第 2 步装配' },
      { label: 'checkpoint', change: 'step-01（RUN_STARTED 已返回）' }
    ],
    2: [
      { label: 'task', change: 'null → {goal: PRD 初稿, deadline: 周五 10:00, acceptance: [优先级, 验收标准]}' },
      { label: 'context', change: '[] → memory ×2 / knowledge ×5 / skill ×1' },
      { label: 'permissions', change: '[] → [read:requirements, write:feishu.doc]' },
      { label: 'budget', change: '{max_steps: 12, max_cost_usd: 0.8}' },
      { label: 'checkpoint', change: 'step-02' }
    ],
    3: [
      { label: 'messages', change: '追加 assistant tool_use：read_requirements(project="Q3")' },
      { label: 'react', change: 'Thought：先读取 Q3 需求池 → Action：read_requirements' },
      { label: 'budget', change: 'steps_used 2 → 3；tokens input/output 1820 / 64' },
      { label: 'checkpoint', change: 'step-03' }
    ],
    4: [
      { label: 'gate.read_requirements', change: 'decision = allow（权限 / 护栏 / 预算均通过）' },
      { label: 'gate.write_doc', change: 'required = human_approval，decision = pending，签核人 林岚' },
      { label: 'tool', change: '尚未执行，等待第 5 步' },
      { label: 'checkpoint', change: 'step-04' }
    ],
    5: [
      { label: 'messages', change: '追加 user tool_result：14 条需求 / 5 个依赖 / 3 个 P0' },
      { label: 'receipts', change: '+ rcpt_read_01（latency 240ms）' },
      { label: 'react', change: 'Observation 已写回，进入下一轮 Thought' },
      { label: 'checkpoint', change: 'step-05' }
    ],
    6: [
      { label: 'messages', change: '追加 assistant tool_use：delegate_to_agent → 需求分析 Agent' },
      { label: 'messages', change: '追加 user tool_result：3 个 P0 需求与验收标准已复核' },
      { label: 'a2a', change: 'task-p0-review：completed；artifact = P0 需求复核' },
      { label: 'checkpoint', change: 'step-06' }
    ],
    7: [
      { label: 'messages', change: '追加 assistant 最终回答：Q3 迭代 PRD 初稿已生成' },
      { label: 'artifact', change: '+ 飞书文档《Q3 迭代 PRD 初稿》v1' },
      { label: 'memory / audit', change: '+ PRD 优先级口径 v3；write_doc ok' },
      { label: 'receipt', change: 'delivered / approved_by 林岚' },
      { label: 'checkpoint', change: 'step-07 · RUN_FINISHED' }
    ]
  };
  const stepReply = {
    7: {
      channel: 'Q3 版本需求群 · AG-UI SSE',
      text: '已整理好《Q3 迭代 PRD 初稿》：P0 需求 3 条、P1 需求 8 条、P2 需求 3 条；初稿已写入飞书文档《Q3 迭代 PRD 初稿》v1，请周五 10:00 评审前重点确认 P0 范围与验收标准。'
    }
  };
  const markerAnchors = {
    user: [172, 176],
    session: [412, 210],
    context: [560, 210],
    state: [412, 290],
    gate: [560, 290],
    exception: [412, 370],
    output: [560, 370],
    model: [972, 146],
    tools: [972, 256],
    subagent: [972, 366],
    memory: [572, 496]
  };
  const stepAnnotations = {
    1: { targets: ['session', 'state'], lines: ['messages：[] → [user 命令]', 'thread / run 新建 · checkpoint step-01'] },
    2: { targets: ['session', 'context', 'state'], lines: ['task：PRD 初稿', 'context：memory×2 / knowledge×5 / skill×1 · checkpoint step-02'] },
    3: { targets: ['model', 'state'], lines: ['messages：+ assistant tool_use', 'budget：2→3 · checkpoint step-03'] },
    4: { targets: ['gate', 'state'], lines: ['read：allow；write_doc：pending 人审', 'checkpoint step-04'] },
    5: { targets: ['tools', 'session', 'state'], lines: ['messages：+ tool_result 14/5/3', 'receipt +1 · checkpoint step-05'] },
    6: { targets: ['subagent', 'session', 'state'], lines: ['messages：+ delegate_to_agent', 'A2A：completed · checkpoint step-06'] },
    7: { targets: ['output', 'session', 'memory', 'user'], lines: ['messages：+ 最终回答；artifact：PRD v1', '最终回复已发回群 · memory v3 · RUN_FINISHED'] }
  };
  const stepsHtml = steps.map((step) => `<li>
    <button type="button" class="turn-step" data-turn-step="${step.num}" aria-pressed="false">
      <span class="turn-step-num">${String(step.num).padStart(2, '0')}</span>
      <span class="turn-step-copy"><b>${esc(step.title)}</b></span>
    </button>
  </li>`).join('');
  const detailHtml = steps.map((step) => {
    const changes = stepChanges[step.num] || [];
    const reply = stepReply[step.num];
    const changesHtml = changes.length ? `<div class="turn-delta">
      <div class="turn-delta-head"><span>本步变化</span><span>相对上一步</span></div>
      <ul>${changes.map((change) => `<li><b>${esc(change.label)}</b><span>${esc(change.change)}</span></li>`).join('')}</ul>
    </div>` : '';
    const replyHtml = reply ? `<div class="turn-reply">
      <div class="turn-reply-head"><span>最终回复</span><span>${esc(reply.channel)}</span></div>
      <p>${esc(reply.text)}</p>
    </div>` : '';
    return `<div class="turn-detail-panel" data-turn-panel="${step.num}" hidden>
    <div class="turn-detail-head">
      <span class="turn-detail-step">STEP ${String(step.num).padStart(2, '0')}</span>
      <h4>${esc(step.detailTitle)}</h4>
      <p>${esc(step.detail)}</p>
    </div>
    ${changesHtml}
    ${replyHtml}
    <div class="code-head"><span>携带的信息</span><span>JSON</span></div>
    <pre class="code-block"><code>${esc(step.info)}</code></pre>
    ${step.protocols.map((protocol) => `<div class="turn-proto"><div class="code-head"><span>${esc(protocol.title)}</span><span>${esc(protocol.meta)}</span></div><pre class="code-block"><code>${esc(protocol.code)}</code></pre></div>`).join('')}
  </div>`;
  }).join('');
  const annotationsHtml = Object.entries(stepAnnotations).map(([stepNum, annotation]) => {
    const markers = annotation.targets.map((key) => {
      const anchor = markerAnchors[key];
      if (!anchor) return '';
      return `<span class="turn-anno-marker" data-change-step="${stepNum}" style="left:${((anchor[0] / 1120) * 100).toFixed(2)}%;top:${((anchor[1] / 660) * 100).toFixed(2)}%">Δ</span>`;
    }).join('');
    const lines = annotation.lines.map((line) => `<span>${esc(line)}</span>`).join('');
    return `${markers}<div class="turn-anno-legend" data-change-step="${stepNum}"><div class="turn-anno-head"><b>本步变化</b><span>Δ = 已更新</span></div>${lines}</div>`;
  }).join('');
  return `<div class="turn-lab" data-turn-lab>
  <div class="turn-lab-bar">
    <span class="visual-kicker">TURN LAB</span>
    <button type="button" class="turn-max-btn" data-turn-max>⤢ 最大化</button>
  </div>
  <div class="turn-lab-body">
  <div class="turn-lab-visual">
  <figure class="doc-figure doc-figure-turn">
    <div class="doc-figure-scroll">
      <div class="turn-graph-wrap">
      <svg class="turn-svg" viewBox="0 0 1120 660" role="img" aria-label="一次 Agent turn 的对象、过程与携带信息简图" font-family="Geist, 'Microsoft YaHei', 'PingFang SC', sans-serif">
        <defs>
          <marker id="arrow-agent-turn" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#2b5945"/></marker>
          <style>text.halo { paint-order: stroke; stroke: #ffffff; stroke-width: 3px; }</style>
        </defs>

        <g class="turn-el" data-step="1 7" data-tip-title="用户 / 工作场景" data-tip="发送人：林岚（产品经理）&#10;工作现场：Q3 版本需求群&#10;消息：小艾，把 Q3 迭代需求整理成 PRD 初稿，周五 10:00 评审用。&#10;附件：Q3 需求池.xlsx&#10;入口：AG-UI（HTTP + SSE）">
          <rect x="20" y="170" width="160" height="160" fill="#ffffff" stroke="#d8d6ce"/>
          <text class="halo" x="100" y="200" text-anchor="middle" fill="#1e2124" font-size="14" font-weight="500">用户 / 工作场景</text>
          <text class="halo" x="100" y="224" text-anchor="middle" fill="#636363" font-size="10.5">群聊 / 文档 / 会议 / 手机</text>
          <text class="halo" x="100" y="248" text-anchor="middle" fill="#636363" font-size="10.5">说一句话 / 发一个文件</text>
          <text class="halo" x="100" y="314" text-anchor="middle" fill="#2b5945" font-family="Geist Mono, Consolas, monospace" font-size="9">AG-UI · HTTP / SSE</text>
        </g>

        <g>
          <rect x="270" y="120" width="310" height="350" fill="#eef3f0" stroke="#c8d8cf"/>
          <rect x="270" y="120" width="3" height="350" fill="#2b5945"/>
          <text class="halo" x="286" y="143" fill="#2b5945" font-family="Geist Mono, Consolas, monospace" font-size="9" letter-spacing=".06em">RUNTIME</text>
          <text class="halo" x="286" y="166" fill="#1e2124" font-size="14" font-weight="500">Agent 运行时</text>
          <text class="halo" x="286" y="186" fill="#636363" font-size="10.5">一次 turn 的控制中枢</text>
          <text class="halo" x="286" y="452" fill="#2b5945" font-family="Geist Mono, Consolas, monospace" font-size="9">State / Checkpointer · 每步保存</text>
        </g>

        <g class="turn-el" data-step="1 2 7" data-tip-title="会话 / 任务卡" data-tip="thread_id = q3-prd-2026&#10;messages = [用户命令：整理 Q3 PRD 初稿]&#10;任务卡 = {目标: PRD 初稿, 截止: 周五 10:00, 验收: 优先级 / 验收标准}&#10;权限 = read:requirements / write:feishu.doc&#10;预算 = {max_steps: 12, max_cost_usd: 0.8}">
          <rect x="284" y="204" width="136" height="70" fill="#ffffff" stroke="#d8d6ce"/>
          <text class="halo" x="294" y="225" fill="#1e2124" font-size="12.5" font-weight="500">会话 / 任务卡</text>
          <text class="halo" x="294" y="246" fill="#636363" font-size="10.2">thread_id · messages</text>
          <text class="halo" x="294" y="264" fill="#636363" font-size="10.2">目标 / 验收 / 截止</text>
        </g>
        <g class="turn-el" data-step="2 3 6 7" data-tip-title="上下文装配" data-tip="system = 你是产品需求 Agent，先取数再写 PRD&#10;memory = [Q3 模板 v2, 历史复盘 3 条]&#10;knowledge = [接口约束 5 项]&#10;skills = [PRD 写作 Skill]&#10;tools = [read_requirements, write_doc, delegate_to_agent]">
          <rect x="432" y="204" width="136" height="70" fill="#ffffff" stroke="#d8d6ce"/>
          <text class="halo" x="442" y="225" fill="#1e2124" font-size="12.5" font-weight="500">上下文装配</text>
          <text class="halo" x="442" y="246" fill="#636363" font-size="10.2">角色 / 指令</text>
          <text class="halo" x="442" y="264" fill="#636363" font-size="10.2">记忆 / 知识 / Skill</text>
        </g>
        <g class="turn-el" data-step="1 2 3 4 5 6 7" data-tip-title="状态 / 检查点" data-tip="State = {step: 2, task: PRD 初稿, retrieval: {memory_hits: 2, knowledge_docs: 5}, receipts: [], budget: {steps_used: 2, cost_usd: 0.03}}&#10;thread_id = q3-prd-2026&#10;Checkpoint：每一步保存快照，可恢复到最近一次状态">
          <rect x="284" y="284" width="136" height="70" fill="#ffffff" stroke="#d8d6ce"/>
          <text class="halo" x="294" y="305" fill="#1e2124" font-size="12.5" font-weight="500">状态 / 检查点</text>
          <text class="halo" x="294" y="326" fill="#636363" font-size="10.2">State · 预算</text>
          <text class="halo" x="294" y="344" fill="#636363" font-size="10.2">每步 Checkpoint</text>
        </g>
        <g class="turn-el" data-step="4 7" data-tip-title="门禁 / 审批" data-tip="read_requirements：permission=read:requirements，guardrail=pass，budget=2/12，decision=allow&#10;write_doc：required=human_approval，decision=pending，签核人=林岚&#10;写操作会触发 interrupt()，等待 Command(resume=...) 后继续">
          <rect x="432" y="284" width="136" height="70" fill="#ffffff" stroke="#2b5945"/>
          <text class="halo" x="442" y="305" fill="#1e2124" font-size="12.5" font-weight="500">门禁 / 审批</text>
          <text class="halo" x="442" y="326" fill="#636363" font-size="10.2">权限 / 护栏 / 预算</text>
          <text class="halo" x="442" y="344" fill="#636363" font-size="10.2">人审 interrupt()</text>
        </g>
        <g class="turn-el" data-step="5 6" data-tip-title="异常处理" data-tip="本次未触发&#10;策略：MCP 超时/失败 → 按预算重试；可降级则降级；连续失败或超预算 → 升级给陈工 / 人工接管&#10;示例错误：JSON-RPC -32001（retryable=true）">
          <rect x="284" y="364" width="136" height="70" fill="#ffffff" stroke="#d8d6ce"/>
          <text class="halo" x="294" y="385" fill="#1e2124" font-size="12.5" font-weight="500">异常处理</text>
          <text class="halo" x="294" y="406" fill="#636363" font-size="10.2">重试 / 降级</text>
          <text class="halo" x="294" y="424" fill="#636363" font-size="10.2">升级给人</text>
        </g>
        <g class="turn-el" data-step="5 7" data-tip-title="输出 / 回执" data-tip="产物 = 《Q3 迭代 PRD 初稿》v1（飞书文档链接）&#10;回答 = 群消息卡片：PRD 初稿摘要 + 文档链接&#10;回执 = {status: delivered, approved_by: 林岚}&#10;审计 = {action: write_doc, result: ok}">
          <rect x="432" y="364" width="136" height="70" fill="#ffffff" stroke="#d8d6ce"/>
          <text class="halo" x="442" y="385" fill="#1e2124" font-size="12.5" font-weight="500">输出 / 回执</text>
          <text class="halo" x="442" y="406" fill="#636363" font-size="10.2">回答 / 产物</text>
          <text class="halo" x="442" y="424" fill="#636363" font-size="10.2">回执 / 审计</text>
        </g>

        <g class="turn-el" data-step="2 7" data-tip-title="记忆 / 知识 / Skill" data-tip="读取：Q3 模板 v2、历史复盘 3 条、接口约束 5 项、PRD 写作 Skill&#10;写回：优先级口径 v3、PRD 模板经验&#10;生命周期：装配上下文时检索，任务完成后写回">
          <rect x="270" y="490" width="310" height="70" fill="#ffffff" stroke="#d8d6ce"/>
          <text class="halo" x="286" y="516" fill="#1e2124" font-size="13" font-weight="500">记忆 / 知识 / Skill</text>
          <text class="halo" x="286" y="538" fill="#636363" font-size="10.5">装配上下文；完成后写回经验</text>
          <line x1="425" y1="470" x2="425" y2="490" stroke="#2b5945" stroke-width="1.4" marker-start="url(#arrow-agent-turn)" marker-end="url(#arrow-agent-turn)"/>
          <text class="halo" x="438" y="481" fill="#636363" font-size="9">读 / 写</text>
        </g>

        <g class="turn-el" data-step="1 2 3 4 5 6 7" data-tip-title="ReAct 循环" data-tip="1. Thought：先读取 Q3 需求池，再生成 PRD&#10;2. Action：tool_use read_requirements{project: Q3}&#10;3. Observation：14 条需求 / 5 个依赖 / 3 个 P0&#10;4. Thought：还需要复核 P0 范围，委派子 Agent&#10;5. Action：A2A SendMessage 给需求分析 Agent&#10;6. Observation：3 个 P0 需求与验收标准已复核&#10;7. Thought → 最终 Action：生成 PRD 初稿">
          <rect x="720" y="48" width="260" height="68" fill="#f7f6f2" stroke="#d8d6ce" stroke-dasharray="5 4"/>
          <text class="halo" x="734" y="68" fill="#2b5945" font-family="Geist Mono, Consolas, monospace" font-size="9" letter-spacing=".06em">REACT LOOP</text>
          <text class="halo" x="734" y="88" fill="#1e2124" font-size="11.5">Thought → Action → Observation</text>
          <text class="halo" x="734" y="104" fill="#636363" font-size="9.5">再 Thought，直到最终回答或触发停止条件</text>
        </g>

        <g class="turn-el" data-step="3 7" data-tip-title="模型" data-tip="第一轮 Request：model=claude-sonnet-4-6，system=产品需求 Agent，tools=[read_requirements, delegate_to_agent]，stream=true&#10;第一轮 Response：tool_use read_requirements{project: Q3}，stop_reason=tool_use，tokens=1820/64&#10;第二轮 Request：追加 tool_result 与子 Agent 复核结果，继续 ReAct&#10;第二轮 Response：PRD 初稿文本，stop_reason=end_turn，tokens=3620/780">
          <rect x="720" y="140" width="260" height="90" fill="#ffffff" stroke="#d8d6ce"/>
          <text class="halo" x="734" y="166" fill="#1e2124" font-size="14" font-weight="500">模型</text>
          <text class="halo" x="734" y="188" fill="#636363" font-size="10.5">理解 / 规划 / 选工具 / 生成</text>
          <text class="halo" x="734" y="214" fill="#2b5945" font-family="Geist Mono, Consolas, monospace" font-size="9">HTTPS JSON / SSE · JSON Schema</text>
        </g>

        <g class="turn-el" data-step="5" data-tip-title="工具 / MCP Server" data-tip="本次调用：MCP tools/call read_requirements{project: Q3}&#10;返回：14 条需求、5 个依赖、3 个 P0；isError=false&#10;回执：latency_ms=240，trace_id=4bf9...&#10;失败时返回 JSON-RPC error，可按预算重试">
          <rect x="720" y="250" width="260" height="90" fill="#ffffff" stroke="#d8d6ce"/>
          <text class="halo" x="734" y="276" fill="#1e2124" font-size="14" font-weight="500">工具 / MCP Server</text>
          <text class="halo" x="734" y="298" fill="#636363" font-size="10.5">读需求池 / 写文档 / 调接口</text>
          <text class="halo" x="734" y="320" fill="#2b5945" font-family="Geist Mono, Consolas, monospace" font-size="9">MCP · JSON-RPC 2.0</text>
          <text class="halo" x="734" y="334" fill="#2b5945" font-family="Geist Mono, Consolas, monospace" font-size="9">stdio / Streamable HTTP</text>
        </g>

        <g class="turn-el" data-step="6" data-tip-title="子 Agent" data-tip="本例：需求分析 Agent&#10;任务 = 复核 Q3 的 3 个 P0 需求与验收标准&#10;输入 = {p0: 3, dependencies: 5}；产物 = {p0: 3, acceptance_draft: 3}&#10;协议 = A2A · Agent Card + SendMessage（JSON-RPC 2.0）">
          <rect x="720" y="360" width="260" height="90" fill="#ffffff" stroke="#d8d6ce"/>
          <text class="halo" x="734" y="386" fill="#1e2124" font-size="14" font-weight="500">子 Agent</text>
          <text class="halo" x="734" y="408" fill="#636363" font-size="10.5">本例：需求分析 Agent</text>
          <text class="halo" x="734" y="430" fill="#2b5945" font-family="Geist Mono, Consolas, monospace" font-size="9">A2A · Agent Card / SSE</text>
        </g>

        <g class="turn-el" data-step="1">
          <line x1="180" y1="215" x2="270" y2="215" stroke="#2b5945" stroke-width="1.4" marker-end="url(#arrow-agent-turn)"/>
          <text class="halo" x="225" y="204" text-anchor="middle" fill="#1e2124" font-size="9.5">发：命令 + 附件</text>
        </g>
        <g class="turn-el" data-step="7">
          <line x1="270" y1="285" x2="180" y2="285" stroke="#2b5945" stroke-width="1.4" marker-end="url(#arrow-agent-turn)"/>
          <text class="halo" x="225" y="274" text-anchor="middle" fill="#1e2124" font-size="9.5">回：回答 + 卡片 + 回执</text>
        </g>
        <g class="turn-el" data-step="3 7">
          <line x1="580" y1="165" x2="720" y2="165" stroke="#2b5945" stroke-width="1.4" marker-end="url(#arrow-agent-turn)"/>
          <text class="halo" x="650" y="154" text-anchor="middle" fill="#1e2124" font-size="9.5">输入：上下文包</text>
        </g>
        <g class="turn-el" data-step="3 7">
          <line x1="720" y1="205" x2="580" y2="205" stroke="#2b5945" stroke-width="1.2" stroke-dasharray="5 4" marker-end="url(#arrow-agent-turn)"/>
          <text class="halo" x="650" y="194" text-anchor="middle" fill="#1e2124" font-size="9.5">Action：tool_call 或最终回答</text>
        </g>
        <g class="turn-el" data-step="5">
          <line x1="580" y1="275" x2="720" y2="275" stroke="#2b5945" stroke-width="1.4" marker-end="url(#arrow-agent-turn)"/>
          <text class="halo" x="650" y="264" text-anchor="middle" fill="#1e2124" font-size="9.5">Action：调工具（工具名 + 参数）</text>
        </g>
        <g class="turn-el" data-step="5">
          <line x1="720" y1="315" x2="580" y2="315" stroke="#2b5945" stroke-width="1.2" stroke-dasharray="5 4" marker-end="url(#arrow-agent-turn)"/>
          <text class="halo" x="650" y="304" text-anchor="middle" fill="#1e2124" font-size="9.5">Observation：结果 + 回执</text>
        </g>
        <g class="turn-el" data-step="6">
          <line x1="580" y1="385" x2="720" y2="385" stroke="#2b5945" stroke-width="1.4" marker-end="url(#arrow-agent-turn)"/>
          <text class="halo" x="650" y="374" text-anchor="middle" fill="#1e2124" font-size="9.5">委派子 Agent：目标 + 上下文</text>
          <line x1="720" y1="425" x2="580" y2="425" stroke="#2b5945" stroke-width="1.2" stroke-dasharray="5 4" marker-end="url(#arrow-agent-turn)"/>
          <text class="halo" x="650" y="414" text-anchor="middle" fill="#1e2124" font-size="9.5">回：状态 + 产物</text>
        </g>

        <g class="turn-el" data-step="1 2 3 4 5 6 7" data-tip-title="Trace / 可观测" data-tip="trace_id = 4bf9...，root run_id = run-01&#10;spans：AG-UI run → LLM call ×2 → MCP tools/call ×1 → A2A SendMessage ×1 → 门禁/审批 ×1&#10;token：1820/64 + 3620/780；成本、延迟、回执随 span 记录">
          <rect x="20" y="575" width="1080" height="72" fill="#f7f6f2" stroke="#d8d6ce" stroke-dasharray="5 4"/>
          <text class="halo" x="36" y="598" fill="#2b5945" font-family="Geist Mono, Consolas, monospace" font-size="9.5" letter-spacing=".06em">TRACE</text>
          <text class="halo" x="36" y="620" fill="#1e2124" font-size="11.5">OpenTelemetry GenAI + W3C Trace Context</text>
          <text class="halo" x="36" y="640" fill="#636363" font-size="10.5">模型调用 / 工具调用 / Agent 交接 → 同一条 trace；State / Checkpointer 每步保存</text>
        </g>
      </svg>
      <div class="turn-anno-layer" aria-hidden="true">${annotationsHtml}</div>
      </div>
    </div>
    <figcaption>图 2：一次 turn 的对象、过程与携带的信息。点击下方步骤，图中的对象和高亮连线会同步变化，并显示该步的协议细节；示例是 Q3 迭代 PRD。</figcaption>
  </figure>
  <div class="visual-pills" aria-label="协议速览">
    <span class="visual-pill">AG-UI · HTTP / SSE</span>
    <span class="visual-pill">Model API · HTTPS JSON / SSE</span>
    <span class="visual-pill">MCP · JSON-RPC 2.0</span>
    <span class="visual-pill">A2A · Agent Card</span>
    <span class="visual-pill">OTel GenAI · traceparent</span>
  </div>
  </div>
  <div class="turn-lab-player">
  <div class="turn-player" data-turn-player>
    <div class="turn-player-bar">
      <div>
        <div class="visual-kicker">STEP THROUGH</div>
        <h4>用户输入一条命令之后发生了什么</h4>
      </div>
      <div class="turn-player-actions">
        <button type="button" class="turn-btn" data-turn-prev>← 上一步</button>
        <span class="turn-counter" data-turn-counter>1 / 7</span>
        <button type="button" class="turn-btn" data-turn-next>下一步 →</button>
        <button type="button" class="turn-btn turn-btn-play" data-turn-play>▶ 自动播放</button>
        <label class="turn-speed">
          <span>速度</span>
          <select data-turn-speed aria-label="自动播放速度">
            <option value="0.5">0.5×</option>
            <option value="1" selected>1×</option>
            <option value="1.5">1.5×</option>
            <option value="2">2×</option>
          </select>
        </label>
      </div>
    </div>
    <div class="turn-command">“小艾，把 Q3 迭代需求整理成 PRD 初稿，周五 10:00 评审用。”</div>
    <ol class="turn-steps" data-turn-steps>${stepsHtml}</ol>
    <div class="turn-detail" data-turn-detail aria-live="polite">${detailHtml}</div>
  </div>
  </div>
  </div>
</div>`;
}
function renderLangGraphDiagram() {
  return `<figure class="doc-figure doc-figure-langgraph">
  <div class="doc-figure-scroll">
    <svg viewBox="0 0 1120 560" role="img" aria-label="LangGraph 实现 Agent 的运行图" font-family="Geist, 'Microsoft YaHei', 'PingFang SC', sans-serif">
      <defs>
        <marker id="arrow-langgraph" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#2b5945"/></marker>
      </defs>
      <rect x="20" y="18" width="1080" height="58" fill="#f7f6f2" stroke="#d8d6ce"/>
      <text x="36" y="42" fill="#2b5945" font-family="Geist Mono, Consolas, monospace" font-size="9.5" letter-spacing=".06em">STATE</text>
      <text x="36" y="63" fill="#636363" font-size="10.5">messages · task · plan · receipts · approval · budget</text>

      <rect x="24" y="160" width="86" height="50" fill="#ffffff" stroke="#2b5945"/>
      <text x="67" y="190" text-anchor="middle" fill="#2b5945" font-family="Geist Mono, Consolas, monospace" font-size="11">START</text>
      <rect x="140" y="135" width="180" height="100" fill="#ffffff" stroke="#d8d6ce"/>
      <text x="154" y="160" fill="#2b5945" font-family="Geist Mono, Consolas, monospace" font-size="10">assemble_context</text>
      <text x="154" y="184" fill="#1e2124" font-size="14" font-weight="500">上下文装配</text>
      <text x="154" y="207" fill="#636363" font-size="10.5">任务 / 记忆 / 权限</text>
      <rect x="360" y="135" width="150" height="100" fill="#eef3f0" stroke="#c8d8cf"/>
      <rect x="360" y="135" width="3" height="100" fill="#2b5945"/>
      <text x="374" y="160" fill="#2b5945" font-family="Geist Mono, Consolas, monospace" font-size="10">agent</text>
      <text x="374" y="184" fill="#1e2124" font-size="14" font-weight="500">LLM 决策</text>
      <text x="374" y="207" fill="#636363" font-size="10.5">tool_calls / 最终回答</text>
      <rect x="560" y="135" width="150" height="100" fill="#ffffff" stroke="#d8d6ce"/>
      <text x="574" y="160" fill="#2b5945" font-family="Geist Mono, Consolas, monospace" font-size="10">tools</text>
      <text x="574" y="184" fill="#1e2124" font-size="14" font-weight="500">工具执行</text>
      <text x="574" y="207" fill="#636363" font-size="10.5">ToolNode / 回执</text>
      <rect x="760" y="235" width="190" height="100" fill="#ffffff" stroke="#2b5945"/>
      <text x="774" y="260" fill="#2b5945" font-family="Geist Mono, Consolas, monospace" font-size="10">approval</text>
      <text x="774" y="284" fill="#1e2124" font-size="14" font-weight="500">人工审批</text>
      <text x="774" y="306" fill="#636363" font-size="10.5">interrupt() / Command(resume)</text>
      <rect x="995" y="260" width="80" height="50" fill="#ffffff" stroke="#2b5945"/>
      <text x="1035" y="290" text-anchor="middle" fill="#2b5945" font-family="Geist Mono, Consolas, monospace" font-size="11">END</text>

      <line x1="110" y1="185" x2="140" y2="185" stroke="#2b5945" stroke-width="1.4" marker-end="url(#arrow-langgraph)"/>
      <line x1="320" y1="185" x2="360" y2="185" stroke="#2b5945" stroke-width="1.4" marker-end="url(#arrow-langgraph)"/>
      <line x1="510" y1="185" x2="560" y2="185" stroke="#2b5945" stroke-width="1.4" marker-end="url(#arrow-langgraph)"/>
      <text x="535" y="175" text-anchor="middle" fill="#636363" font-size="9">tool_calls</text>
      <path d="M635 135 V98 H435 V135" fill="none" stroke="#2b5945" stroke-width="1.4" marker-end="url(#arrow-langgraph)"/>
      <text x="535" y="90" text-anchor="middle" fill="#636363" font-size="9.5">ToolMessage / 观察回填</text>
      <path d="M435 235 V280 H755" fill="none" stroke="#2b5945" stroke-width="1.4" marker-end="url(#arrow-langgraph)"/>
      <text x="590" y="270" text-anchor="middle" fill="#636363" font-size="10">无 tool_calls → 人工审批</text>
      <line x1="950" y1="285" x2="995" y2="285" stroke="#2b5945" stroke-width="1.4" marker-end="url(#arrow-langgraph)"/>

      <rect x="20" y="390" width="1080" height="140" fill="#f7f6f2" stroke="#d8d6ce" stroke-dasharray="5 4"/>
      <text x="36" y="416" fill="#2b5945" font-family="Geist Mono, Consolas, monospace" font-size="9.5" letter-spacing=".06em">CHECKPOINTER</text>
      <text x="36" y="438" fill="#1e2124" font-size="13" font-weight="500">Checkpointer + thread_id（每一步保存 State）</text>
      <text x="36" y="460" fill="#636363" font-size="10.5">生产环境使用持久化 checkpointer；thread_id 是恢复时的游标。</text>
      <text x="36" y="482" fill="#636363" font-size="10.5">写操作 → interrupt() 挂起 → 人审 → Command(resume=...) 继续同一 thread。</text>
      <text x="36" y="504" fill="#636363" font-size="10.5">失败/重启后从最近检查点恢复；评测与审计依赖同一条 trace。</text>
    </svg>
  </div>
  <figcaption>图 3：用 LangGraph 实现 Agent 的运行图。StateGraph 把状态、节点和条件边显式建模；checkpointer 保存每一步状态，interrupt() 在写操作前暂停，人工通过 Command(resume=...) 恢复同一 thread。</figcaption>
</figure>
  <div class="visual-pills" aria-label="LangGraph 关键概念">
    <span class="visual-pill">StateGraph</span>
    <span class="visual-pill">State</span>
    <span class="visual-pill">Node</span>
    <span class="visual-pill">Conditional edge</span>
    <span class="visual-pill">Checkpointer</span>
    <span class="visual-pill">interrupt()</span>
    <span class="visual-pill">Command(resume=...)</span>
  </div>`;
}

function renderLangGraphCode() {
  const code = `# 省略：模型、工具、HumanMessage 的导入与定义
from typing import Annotated, Literal, TypedDict
import operator
from langgraph.graph import StateGraph, START, END
from langgraph.checkpoint.memory import InMemorySaver
from langgraph.types import Command, interrupt

class State(TypedDict):
    messages: Annotated[list, operator.add]
    receipts: list[str]
    approved: bool | None

def agent(state: State):
    # 模型依据 messages 选择工具；没有 tool_calls 就准备交付
    return {"messages": [llm_with_tools.invoke(state["messages"])]}

def tools(state: State):
    # 执行 tool_calls，把观察结果与回执写回 State
    ...
    return {"messages": tool_messages, "receipts": receipts}

def approval(state: State):
    # 写 Jira / 发布前暂停，等待人审
    ok = interrupt({"action": "write_jira", "receipts": state["receipts"]})
    return {"approved": ok}

def route(state: State) -> Literal["tools", "approval", END]:
    last = state["messages"][-1]
    if getattr(last, "tool_calls", None):
        return "tools"
    if state.get("approved") is None:
        return "approval"
    return END

builder = StateGraph(State)
builder.add_node("agent", agent)
builder.add_node("tools", tools)
builder.add_node("approval", approval)
builder.add_edge(START, "agent")
builder.add_conditional_edges("agent", route, ["tools", "approval", END])
builder.add_edge("tools", "agent")
builder.add_edge("approval", END)

graph = builder.compile(checkpointer=InMemorySaver())
config = {"configurable": {"thread_id": "q3-prd"}}
graph.invoke({"messages": [HumanMessage(content="整理 Q3 迭代 PRD")]}, config=config, version="v2")
graph.invoke(Command(resume=True), config=config, version="v2")`;
  return `<div class="code-head"><span>LangGraph · 精简示例</span><span>省略模型、工具与导入定义</span></div>
  <pre class="code-block"><code>${esc(code)}</code></pre>`;
}

function renderModelOverview(overview) {
  const renderChips = (items) => `<div class="agent-products model-chips">${(items || []).map((item) => `<span class="model-chip"><b>${esc(item.vendor)}</b>${esc(item.model)}</span>`).join('')}</div>`;
  const panoramaRows = overview.panorama.rows.map((row) => `<tr>
            <th scope="row">${esc(row.domain)}</th>
            <td data-label="国外厂商 / 模型">${renderChips(row.foreign)}</td>
            <td data-label="国内厂商 / 模型">${renderChips(row.domestic)}</td>
          </tr>`).join('');
  const renderRankChart = (chart, extraClass = '') => {
    const max = Math.max(...chart.items.map((item) => Number(item.score) || 0), 1);
    const columns = chart.columns || ['模型 / 厂商', 'Intelligence Index v5.1', '分数', '成本 / 许可'];
    const rows = chart.items.map((item, index) => {
      const width = ((Number(item.score) || 0) / max * 100).toFixed(1);
      return `<div class="rank-row${index === 0 ? ' is-top' : ''}">
              <div class="rank-name"><b>${esc(item.name)}</b><span>${esc(item.vendor)}</span>${item.size ? `<em class="rank-spec">${esc(item.size)}${item.context ? ` · ${esc(item.context)}` : ''}</em>` : ''}</div>
              <div class="rank-track"><div class="rank-bar" style="width:${width}%"></div></div>
              <div class="rank-score">${esc(item.score)}</div>
              <div class="rank-meta${item.metaClass ? ` ${esc(item.metaClass)}` : ''}">${esc(item.meta || '—')}</div>
            </div>`;
    }).join('');
    return `<div class="rank-chart${extraClass ? ` ${esc(extraClass)}` : ''}">
          <div class="rank-chart-head">${columns.map((label) => `<span>${esc(label)}</span>`).join('')}</div>
          ${rows}
          ${chart.note ? `<p class="model-note">${inlineMd(chart.note)}</p>` : ''}
        </div>`;
  };
  return `<section class="doc-section" id="model-overview">
      <div class="section-head">
        <span class="section-num">01</span>
        <div>
          <h2>${esc(overview.title)}</h2>
          <p>${inlineMd(overview.intro)}</p>
        </div>
      </div>
      <div class="model-visuals">
        <div class="model-visual">
          <div class="model-visual-head">
            <h3>${esc(overview.panorama.title)}</h3>
            <p>${inlineMd(overview.panorama.intro)}</p>
          </div>
          <div class="agent-table-wrap">
            <table class="agent-table model-map-table">
              <thead><tr><th>能力类别</th><th>国外厂商 / 模型</th><th>国内厂商 / 模型</th></tr></thead>
              <tbody>${panoramaRows}</tbody>
            </table>
          </div>
          ${overview.panorama.note ? `<p class="model-note">${inlineMd(overview.panorama.note)}</p>` : ''}
        </div>
        <div class="model-visual">
          <div class="model-visual-head">
            <h3>${esc(overview.ranking.title || '排名榜单图')}</h3>
            <p>${inlineMd(overview.ranking.intro)}</p>
          </div>
          ${renderRankChart(overview.ranking)}
        </div>
        <div class="model-visual">
          <div class="model-visual-head">
            <h3>${esc(overview.openRanking.title || '开源榜单图')}</h3>
            <p>${inlineMd(overview.openRanking.intro)}</p>
          </div>
          ${renderRankChart(overview.openRanking, 'rank-chart-open')}
        </div>
      </div>
    </section>`;
}

function renderDocContent(doc, group, docsBySlug, embedded = false) {
  const isLayer = doc.slug === group.layerSlug;
  const layerHref = embedded ? `#doc/${group.layerSlug}` : `${group.layerSlug}.html`;
  const layerLinkAttr = embedded ? ` data-doc="${group.layerSlug}"` : '';
  const relatedSlugs = new Set();
  if (!isLayer) relatedSlugs.add(group.layerSlug);
  for (const slug of doc.related || []) {
    if (slug !== doc.slug && docsBySlug.has(slug)) relatedSlugs.add(slug);
  }
  const related = [...relatedSlugs].slice(0, 5).map((slug) => embedded
    ? `<a href="#doc/${slug}" data-doc="${slug}">${esc(docsBySlug.get(slug).title)}</a>`
    : `<a href="${slug}.html">${esc(docsBySlug.get(slug).title)}</a>`).join('');

  const renderPoints = (points) => points.map((point) => `
        <li>
          <h3>${esc(point.title)}</h3>
          <p>${inlineMd(point.body)}</p>
        </li>`).join('');
  const renderProtocolPoints = (points) => points.map((point) => {
    const refs = String(point.lines || '').split(',').map((part) => part.trim()).filter(Boolean).map((part) => {
      const [start, end] = part.split('-').map((value) => value.trim());
      return end ? `L${start}–L${end}` : `L${start}`;
    }).join(' / ');
    return `
        <li class="proto-point" data-proto-point${point.lines ? ` data-lines="${esc(point.lines)}"` : ''}>
          <h3>${esc(point.title)}${refs ? ` <button type="button" class="proto-ref" data-proto-jump title="在完整请求中高亮这段行">${esc(refs)}</button>` : ''}</h3>
          <p>${inlineMd(point.body)}</p>
        </li>`;
  }).join('');
  const hasLandscape = Boolean(doc.landscape);
  const whyPoints = doc.why ? renderPoints(doc.why.points) : '';
  const protocolPoints = doc.protocol ? renderProtocolPoints(doc.protocol.points) : '';
  const whatPoints = renderPoints(doc.what.points);
  const howSteps = renderPoints(doc.how.steps);

  const renderProduct = (product) => `<a class="agent-product" href="${esc(product.url)}" target="_blank" rel="noopener noreferrer" title="${esc(product.vendor)} · ${esc(product.product)} 官网">
            <span class="agent-product-ico" style="--pc:${esc(product.color)}" aria-hidden="true">${esc(product.icon)}</span>
            <span class="agent-product-text"><b>${esc(product.product)}</b><em>${esc(product.vendor)}</em></span>
          </a>`;
  const landscapeHtml = hasLandscape ? `<div class="agent-table-wrap">
      <table class="agent-table">
        <thead><tr><th>领域</th><th>国外厂商 / 产品</th><th>国内厂商 / 产品</th></tr></thead>
        <tbody>
          ${doc.landscape.rows.map((row) => `<tr>
            <th scope="row">${esc(row.domain)}</th>
            <td data-label="国外厂商 / 产品"><div class="agent-products">${(row.foreign || []).map(renderProduct).join('')}</div></td>
            <td data-label="国内厂商 / 产品"><div class="agent-products">${(row.domestic || []).map(renderProduct).join('')}</div></td>
          </tr>`).join('')}
        </tbody>
      </table>
    </div>
    <p class="agent-table-note">${inlineMd(doc.landscape.note || '')}</p>` : '';

  const vendors = doc.vendors.list.map((v, i) => `
        <li class="vendor">
          <div class="vendor-rank">#${String(i + 1).padStart(2, '0')}</div>
          <div>
            <h3>${esc(v.name)}</h3>
            <p>${inlineMd(v.layout)}</p>
            <div class="vendor-source">来源：<a href="${esc(v.source.url)}" target="_blank" rel="noopener noreferrer">${esc(v.source.title || v.source.url)} ↗</a></div>
          </div>
        </li>`).join('');

  const opportunities = doc.actions.items.map((o, i) => `
        <article class="opp">
          <div class="opp-num">ACTION ${String(i + 1).padStart(2, '0')}</div>
          <h3>${esc(o.title)}</h3>
          <p>${inlineMd(o.body)}</p>
        </article>`).join('');

  const sources = doc.sources.map((s) => {
    const meta = [s.publisher, s.date].filter(Boolean).map(esc).join(' · ');
    return `
        <li><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.title)}</a>${meta ? `<span class="src-meta">${meta}</span>` : ''}</li>`;
  }).join('');

  const tags = (doc.tags || []).map((t) => `<span class="tag">${esc(t)}</span>`).join('');
  const groupCrumb = isLayer
    ? `<span class="current">${esc(group.label)}</span>`
    : `<a href="${layerHref}"${layerLinkAttr}>${esc(group.label)}</a>`;
  const crumbs = embedded ? '' : `
    <div class="crumbs">
      <a href="../index.html">首页</a><span class="sep">/</span>
      <a href="../index.html#capmapTitle">AI 能力全景</a><span class="sep">/</span>
      ${groupCrumb}<span class="sep">/</span>
      <span class="current">${esc(doc.title)}</span>
    </div>`;
  const foot = embedded
    ? `<div class="doc-foot">
      <a class="back-link" href="index.html" data-action="back-map">← 返回 AI 能力全景</a>
      <div class="related">
        <span class="related-label">相关文档</span>
        ${related}
      </div>
    </div>`
    : `<div class="doc-foot">
      <a class="back-link" href="../index.html">← 返回 AI 能力全景</a>
      <div class="related">
        <span class="related-label">相关文档</span>
        ${related}
      </div>
    </div>`;

  const linkAttrs = (slug) => embedded ? `href="#doc/${esc(slug)}" data-doc="${esc(slug)}"` : `href="${esc(slug)}.html"`;
  const renderGroupItems = (items) => `<ul class="breakdown-items">${(items || []).map((item) => `
          <li><b>${item.slug && docsBySlug.has(item.slug) ? `<a class="breakdown-item-link" ${linkAttrs(item.slug)}>${esc(item.name)}</a>` : esc(item.name)}</b><span>${inlineMd(item.note)}</span></li>`).join('')}
        </ul>`;
  let breakdownHtml = '';
  const layerDoc = docsBySlug.get(group.layerSlug);
  const breakdown = layerDoc?.breakdown;
  if (breakdown && Array.isArray(breakdown.groups) && breakdown.groups.length) {
    if (isLayer) {
      breakdownHtml = `<div class="breakdown" id="breakdown">
      <div class="breakdown-head">
        <div class="breakdown-kicker">LAYER BREAKDOWN</div>
        <h3>本层能力分解（大项 → 小项）</h3>
        <p>${inlineMd(breakdown.intro)}</p>
      </div>
      <div class="breakdown-groups">${breakdown.groups.map((groupItem) => `
        <section class="breakdown-group">
          <div class="breakdown-group-head">
            <div>
              <h4>${groupItem.slug && docsBySlug.has(groupItem.slug) ? `<a class="breakdown-title-link" ${linkAttrs(groupItem.slug)}>${esc(groupItem.title)}</a>` : esc(groupItem.title)}</h4>
              <p>${inlineMd(groupItem.summary)}</p>
            </div>
            ${groupItem.slug && docsBySlug.has(groupItem.slug) ? `<a class="breakdown-doc-link" ${linkAttrs(groupItem.slug)}>查看文档 →</a>` : ''}
          </div>
          ${renderGroupItems(groupItem.items)}
        </section>`).join('')}
      </div>
    </div>`;
    }
  }
  const breakdownMeta = breakdownHtml ? `<span><a href="#breakdown">${isLayer ? '层内小项 ↓' : '包含的小项 ↓'}</a></span>` : '';
  let protocolRequestHtml = '';
  if (doc.protocol?.request) {
    const request = doc.protocol.request;
    const requestLines = request.code.split('\n').map((line, index) => `<span class="proto-line" data-proto-line="${index + 1}">${esc(line) || ' '}</span>`).join('');
    protocolRequestHtml = `<div class="proto-lab" data-proto-lab>
      <div class="code-head"><span>${esc(request.title || '完整 HTTP 请求')}</span><span>${esc(request.meta || '')}</span></div>
      <pre class="code-block proto-code" aria-label="${esc(request.title || '完整 HTTP 请求')}"><code>${requestLines}</code></pre>
      <p class="proto-hint">下面按行号逐段解读：悬停任意一条会高亮对应行，点击行号标签可固定高亮并回到完整请求。</p>
      <ol class="steps proto-points">${protocolPoints}
      </ol>
    </div>`;
  }
  const firstSection = hasLandscape
    ? `<section class="doc-section" id="landscape">
      <div class="section-head">
        <span class="section-num">01</span>
        <div>
          <h2>${esc(doc.landscape.title || 'Agent 产品全景')}</h2>
          <p>${inlineMd(doc.landscape.intro || '')}</p>
        </div>
      </div>
      ${landscapeHtml}
    </section>`
    : doc.modelOverview
    ? renderModelOverview(doc.modelOverview)
    : doc.protocol
    ? `<section class="doc-section" id="protocol">
      <div class="section-head">
        <span class="section-num">01</span>
        <div>
          <h2>${esc(doc.protocol.title)}</h2>
          <p>${inlineMd(doc.protocol.intro)}</p>
        </div>
      </div>
      ${protocolRequestHtml || `<ol class="steps">${protocolPoints}
      </ol>`}
    </section>`
    : `<section class="doc-section" id="why">
      <div class="section-head">
        <span class="section-num">01</span>
        <div>
          <h2>为什么要</h2>
          <p>${inlineMd(doc.why.intro)}</p>
        </div>
      </div>
      <ol class="steps">${whyPoints}
      </ol>
    </section>`;

  return `<div class="doc-head">
    ${crumbs}
    <div class="eyebrow">${esc(doc.kicker || group.kicker)}</div>
    <h1>${esc(doc.title)}</h1>
    <p class="lede">${inlineMd(doc.lede)}</p>
    <div class="doc-meta">
      <span>所属层：<a href="${layerHref}"${layerLinkAttr}>${esc(group.label)}</a></span>
      <span>文档更新：2026-12</span>
      ${breakdownMeta}
      <div class="tags">${tags}</div>
    </div>
  </div>

  <nav class="doc-toc" aria-label="本文目录">
    ${hasLandscape ? '<a href="#landscape"><span>01</span>产品全景</a>' : doc.modelOverview ? '<a href="#model-overview"><span>01</span>模型全景</a>' : doc.protocol ? `<a href="#protocol"><span>01</span>${esc(doc.protocol.title)}</a>` : '<a href="#why"><span>01</span>为什么要</a>'}
    <a href="#what"><span>02</span>是什么</a>
    <a href="#how"><span>03</span>如何去实现</a>
    <a href="#vendors"><span>04</span>前五厂商的布局</a>
    <a href="#actions"><span>05</span>我们要做的事情</a>
    <a href="#sources"><span>S</span>参考来源</a>
  </nav>

  <div class="doc-body">
    ${firstSection}

    <section class="doc-section" id="what">
      <div class="section-head">
        <span class="section-num">02</span>
        <div>
          <h2>是什么</h2>
          <p>${inlineMd(doc.what.intro)}</p>
        </div>
      </div>
      ${doc.whatVisual === 'agent-parts' ? renderAgentPartsDiagram() : ''}
      ${breakdownHtml}
      <ol class="steps">${whatPoints}
      </ol>
    </section>

    <section class="doc-section" id="how">
      <div class="section-head">
        <span class="section-num">03</span>
        <div>
          <h2>如何去实现</h2>
          <p>${inlineMd(doc.how.intro)}</p>
        </div>
      </div>
      ${doc.turnVisual === 'agent-turn' ? renderAgentTurnDiagram() : ''}
      ${doc.howVisual === 'langgraph' ? renderLangGraphDiagram() : ''}
      <ol class="steps">${howSteps}
      </ol>
      ${doc.howVisual === 'langgraph' ? renderLangGraphCode() : ''}
    </section>

    <section class="doc-section" id="vendors">
      <div class="section-head">
        <span class="section-num">04</span>
        <div>
          <h2>前五厂商的布局</h2>
          <p>${inlineMd(doc.vendors.basis)}</p>
        </div>
      </div>
      <ol class="vendors">${vendors}
      </ol>
    </section>

    <section class="doc-section" id="actions">
      <div class="section-head">
        <span class="section-num">05</span>
        <div>
          <h2>我们要做的事情</h2>
          <p>${inlineMd(doc.actions.intro)}</p>
        </div>
      </div>
      <div class="opps">${opportunities}
      </div>
    </section>

    <section class="doc-section sources" id="sources">
      <div class="section-head">
        <span class="section-num">S</span>
        <div>
          <h2>参考来源</h2>
          <p>以下链接为本文引用到的公开资料，访问时间 2026-12。厂商能力与市场信息会持续变化，阅读时请以来源页面为准。</p>
        </div>
      </div>
      <ol>${sources}
      </ol>
    </section>

    ${foot}
  </div>
</div>`;
}

function renderDoc(doc, group, docsBySlug) {
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(doc.title)} · AI 能力全景文档｜AI 原生团队</title>
<meta name="description" content="${esc(doc.lede)}">
<meta name="theme-color" content="#ffffff">
<link rel="stylesheet" href="doc.css?v=20261219-21">
</head>
<body>
${topbar('docs', '../index.html', '返回全景图')}

<main class="doc">
${renderDocContent(doc, group, docsBySlug, false)}
</main>

${footer()}
<script src="doc-interactive.js?v=20261219-18"></script>
</body>
</html>
`;
}

function renderDocsData(allDocs, docsByGroup) {
  const groups = GROUPS.map((group) => ({
    key: group.key,
    label: group.label,
    kicker: group.kicker,
    color: group.color,
    layerSlug: group.layerSlug,
    docs: group.slugs.map((slug) => {
      const doc = allDocs.get(slug);
      const layerDoc = allDocs.get(group.layerSlug);
      const breakdownGroup = layerDoc?.breakdown?.groups?.find((g) => g.slug === slug);
      const children = breakdownGroup
        ? (breakdownGroup.items || []).filter((item) => item.slug && allDocs.has(item.slug)).map((item) => ({ slug: item.slug, title: item.name }))
        : [];
      return { slug, title: doc.title, isLayer: slug === group.layerSlug, children };
    })
  }));
  const docs = {};
  for (const [slug, doc] of allDocs) {
    const group = docsByGroup.get(slug);
    docs[slug] = {
      slug,
      title: doc.title,
      group: group.key,
      groupLabel: group.label,
      parent: doc.parent || null,
      parentTitle: doc.parent && allDocs.get(doc.parent) ? allDocs.get(doc.parent).title : null,
      html: renderDocContent(doc, group, allDocs, true)
    };
  }
  return `/* 由 docs-src/build-docs.mjs 自动生成；修改 docs-src/data 后重新运行生成脚本。 */\nwindow.AI_CAPABILITY_DOCS = ${JSON.stringify({ updated: '2026-12', groups, docs })};\n`;
}

function renderIndex(allDocs) {
  const groups = GROUPS.map((group) => {
    const docs = group.slugs.map((slug) => allDocs.get(slug)).filter(Boolean);
    const layer = allDocs.get(group.layerSlug);
    const cards = docs.map((doc) => {
      const breakdownGroup = layer?.breakdown?.groups?.find((g) => g.slug === doc.slug);
      const children = breakdownGroup
        ? (breakdownGroup.items || []).filter((item) => item.slug && allDocs.has(item.slug))
        : [];
      const subs = children.length ? `
          <div class="index-subs">${children.map((item) => `<a href="${item.slug}.html">${esc(item.name)}</a>`).join('')}</div>` : '';
      return `
        <div class="index-doc-wrap">
          <a class="index-doc" href="${doc.slug}.html">
            <b>${esc(doc.title)}</b>
            <span>${esc(doc.kicker || '')}</span>
          </a>${subs}
        </div>`;
    }).join('');
    return `
    <section class="index-group" id="${group.key}">
      <div>
        <div class="index-group-kicker">${esc(group.kicker)}</div>
        <h2><a href="${group.layerSlug}.html">${esc(group.label)}</a></h2>
        <p class="index-group-desc">${layer ? inlineMd(layer.lede) : ''}</p>
      </div>
      <div class="index-docs">${cards}
      </div>
    </section>`;
  }).join('');

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>全部文档 · AI 能力全景｜AI 原生团队</title>
<meta name="description" content="AI 能力全景文档索引：按层列出为什么要、是什么、如何去实现、前五厂商布局与我们要做的事情。">
<meta name="theme-color" content="#ffffff">
<link rel="stylesheet" href="doc.css?v=20261219-21">
</head>
<body>
${topbar('docs', '../index.html', '返回全景图')}

<main class="docs-index">
  <div class="index-head">
    <div class="crumbs">
      <a href="../index.html">首页</a><span class="sep">/</span>
      <a href="../index.html#capmapTitle">AI 能力全景</a><span class="sep">/</span>
      <span class="current">全部文档</span>
    </div>
    <div class="eyebrow">AI CAPABILITY DOCS</div>
    <h1>全部文档</h1>
<p>首页全景图里的每个能力卡片、层名与基础设施标签，都对应这里的一篇文档。多数文档按「为什么要 · 是什么 · 如何去实现 · 前五厂商的布局 · 我们要做的事情」展开；Agent 文档首块为产品全景，LLM 文档首块为协议解读，LLM 层文档首块为模型产品全景与榜单，并在文末列出参考来源。</p>
  </div>
${groups}

  <div class="doc-foot">
    <a class="back-link" href="../index.html">← 返回 AI 能力全景</a>
    <div class="related"><span class="related-label">共 ${allDocs.size} 篇</span></div>
  </div>
</main>

${footer()}
</body>
</html>
`;
}

// ---------- load & validate ----------
const allDocs = new Map();
const docsByGroup = new Map();
const problems = [];

for (const group of GROUPS) {
  const file = path.join(dataDir, group.file);
  if (!fs.existsSync(file)) {
    problems.push(`missing ${group.file}`);
    continue;
  }
  let json;
  try {
    json = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (err) {
    problems.push(`${group.file}: invalid JSON: ${err.message}`);
    continue;
  }
  if (!Array.isArray(json)) {
    problems.push(`${group.file}: top level must be an array`);
    continue;
  }
  for (const expectedSlug of group.slugs) {
    const doc = json.find((d) => d && d.slug === expectedSlug);
    if (!doc) {
      problems.push(`${group.file}: missing doc ${expectedSlug}`);
      continue;
    }
    const errs = validateDoc(doc, { slug: expectedSlug }, group);
    if (errs.length) problems.push(`${group.file}/${expectedSlug}: ${errs.join('; ')}`);
    if (!doc.groupLabel) doc.groupLabel = group.label;
    if (!doc.kicker) doc.kicker = `${group.kicker} · ${expectedSlug === group.layerSlug ? 'LAYER' : 'CAPABILITY'}`;
    allDocs.set(doc.slug, doc);
    docsByGroup.set(doc.slug, group);
  }
  const extra = json.map((d) => d && d.slug).filter((slug) => slug && !group.slugs.includes(slug));
  if (extra.length) problems.push(`${group.file}: unexpected docs: ${extra.join(', ')}`);
  for (const d of json) {
    if (d && d.slug && allDocs.has(d.slug)) docsByGroup.set(d.slug, group);
  }
}

// ---------- load subdocs (Agent 与编排层小项) ----------
const subFiles = fs.readdirSync(dataDir).filter((name) => /^sub-.*\.json$/.test(name)).sort();
for (const filename of subFiles) {
  const file = path.join(dataDir, filename);
  let json;
  try {
    json = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (err) {
    problems.push(`${filename}: invalid JSON: ${err.message}`);
    continue;
  }
  if (!Array.isArray(json)) {
    problems.push(`${filename}: top level must be an array`);
    continue;
  }
  for (const doc of json) {
    if (!doc || !doc.slug) {
      problems.push(`${filename}: doc missing slug`);
      continue;
    }
    if (allDocs.has(doc.slug)) {
      problems.push(`${filename}: duplicate slug ${doc.slug}`);
      continue;
    }
    if (doc.kind !== 'sub') problems.push(`${filename}/${doc.slug}: kind must be "sub"`);
    const parentGroup = GROUPS.find((g) => g.key === doc.group);
    if (!parentGroup) {
      problems.push(`${filename}/${doc.slug}: unknown group ${doc.group}`);
      continue;
    }
    const errs = validateDoc(doc, { slug: doc.slug }, parentGroup);
    if (errs.length) problems.push(`${filename}/${doc.slug}: ${errs.join('; ')}`);
    if (!doc.groupLabel) doc.groupLabel = parentGroup.label;
    if (!doc.kicker) doc.kicker = `${parentGroup.kicker} · SUB-CAPABILITY`;
    allDocs.set(doc.slug, doc);
    docsByGroup.set(doc.slug, parentGroup);
  }
}

const topSlugs = new Set(GROUPS.flatMap((group) => group.slugs));
for (const [slug, doc] of allDocs) {
  if (topSlugs.has(slug)) continue;
  if (doc.kind !== 'sub') problems.push(`${slug}: extra doc must have kind "sub"`);
  if (!doc.parent || !topSlugs.has(doc.parent)) {
    problems.push(`${slug}: invalid parent ${doc.parent}`);
  } else if (docsByGroup.get(slug) !== docsByGroup.get(doc.parent)) {
    problems.push(`${slug}: group differs from parent`);
  }
}

for (const group of GROUPS) {
  const layerDoc = allDocs.get(group.layerSlug);
  if (!layerDoc?.breakdown) continue;
  for (const breakdownGroup of layerDoc.breakdown.groups || []) {
    for (const item of breakdownGroup.items || []) {
      if (!item.slug) {
        problems.push(`${group.layerSlug}: breakdown item "${item.name}" missing slug`);
        continue;
      }
      const subDoc = allDocs.get(item.slug);
      if (!subDoc) {
        problems.push(`${group.layerSlug}: breakdown item "${item.name}" has no doc ${item.slug}`);
        continue;
      }
      if (subDoc.parent !== breakdownGroup.slug) {
        problems.push(`${group.layerSlug}: item ${item.slug} parent should be ${breakdownGroup.slug}`);
      }
    }
  }
}

if (problems.length) {
  console.error('文档数据校验失败：');
  for (const p of problems) console.error('  - ' + p);
  process.exit(1);
}

fs.mkdirSync(outDir, { recursive: true });
for (const [slug, doc] of allDocs) {
  const group = docsByGroup.get(slug);
  fs.writeFileSync(path.join(outDir, `${slug}.html`), renderDoc(doc, group, allDocs), 'utf8');
}
fs.writeFileSync(path.join(outDir, 'index.html'), renderIndex(allDocs), 'utf8');
fs.writeFileSync(path.join(outDir, 'docs-data.js'), renderDocsData(allDocs, docsByGroup), 'utf8');
console.log(`Generated ${allDocs.size} docs + index + docs-data.js into ${outDir}`);
