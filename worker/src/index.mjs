// SPDX-License-Identifier: Apache-2.0
import {
  createMcpWorkerHandler,
  createServerCardHandler,
  jsonResponse,
} from '@colorado-startups/character-kit/worker';
import {
  createGameMcpTools,
  createGameSession,
} from '@colorado-startups/character-kit/game';

export const QUEST_DEFINITIONS = [
  {
    "id": "vocalrie-q1",
    "title": "Synthesize a multilingual announcement from a preset voice",
    "xp": 120
  },
  {
    "id": "vocalrie-q2",
    "title": "Hand narration to Vidionys or Legallas for disclosure review",
    "xp": 115
  }
];
export const BOSS_DEFINITIONS = [
  {
    "id": "siren-secrets",
    "title": "Siren of Secrets",
    "shield": "Shield 1: Clean Hull",
    "category": "secrets-csp",
    "xp": 180
  },
  {
    "id": "hydra-bloat",
    "title": "Hydra of Bloat",
    "shield": "Shield 2: Lean Rig",
    "category": "bundle-budget",
    "xp": 260
  },
  {
    "id": "kraken-edge",
    "title": "Kraken of Drift",
    "shield": "Shield 3: Zero-Card Edge",
    "category": "free-edge",
    "xp": 320
  },
  {
    "id": "warden-glb",
    "title": "Warden of Meshes",
    "shield": "Shield 4: 3D Stage Budget",
    "category": "glb-budget",
    "xp": 400
  },
  {
    "id": "titan-mcp",
    "title": "Titan of Specs",
    "shield": "Shield 5: MCP Conformance",
    "category": "mcp-conformance",
    "xp": 500
  }
];

export function createAppState() {
  return createGameSession({
    quests: QUEST_DEFINITIONS,
    bosses: BOSS_DEFINITIONS,
    stage: { mode: 'sample' },
  });
}

export function createWorkerHandler(opts = {}) {
  const state = createAppState();
  const gameTools = createGameMcpTools({
    getState: () => state.snapshot(),
    previewAction: (args) => ({
      ok: true,
      dryRun: true,
      action: args.action,
      targetId: args.targetId ?? null,
    }),
    performAction: (args, ctx) => {
      if (ctx?.auth?.via === 'none') {
        return {
          ok: false,
          error: 'Live mutations require configured auth; use dryRun: true in public sample mode.',
        };
      }
      if (args.action === 'complete_quest' && args.targetId && args.evidence) {
        return { ok: true, result: state.completeQuest(String(args.targetId), String(args.evidence)) };
      }
      if (args.action === 'record_boss_audit' && args.targetId && args.evidence) {
        return {
          ok: true,
          result: state.recordBossAudit(String(args.targetId), {
            passed: typeof args.passed === 'boolean' ? args.passed : true,
            evidence: String(args.evidence),
          }),
        };
      }
      if (args.action === 'toggle_sample_mode') {
        const mode = state.toggleSampleMode();
        return { ok: true, mode };
      }
      return { ok: false, error: 'unsupported action' };
    },
  });

  const domainTools = [
  {
    name: "plan_narration_script",
    description: "Vocalrie domain tool: plan_narration_script",
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    annotations: {
      title: "Vocalrie: plan_narration_script",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    handler: async () => ({
      character: "vocalrie",
      archetype: "workflow",
      tool: "plan_narration_script",
      mode: 'sample',
    }),
  },
  {
    name: "check_consent_gate",
    description: "Vocalrie domain tool: check_consent_gate",
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    annotations: {
      title: "Vocalrie: check_consent_gate",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    handler: async () => ({
      character: "vocalrie",
      archetype: "workflow",
      tool: "check_consent_gate",
      mode: 'sample',
    }),
  }
  ];

  const cardHandlers = new Map();
  const maxCardHandlers = 32;
  const defaultRemoteUrl = "https://vocalrie-mcp.workers.dev/mcp";

  function resolveRemoteUrl(url, runtimeCtx) {
    if (opts.remoteUrl) return opts.remoteUrl;
    let envUrl = typeof runtimeCtx?.env?.MCP_REMOTE_URL === 'string'
      ? runtimeCtx.env.MCP_REMOTE_URL.trim()
      : '';
    while (envUrl.endsWith('/')) {
      envUrl = envUrl.slice(0, -1);
    }
    if (envUrl) return envUrl;
    if (url.protocol === 'https:') return `${url.origin}/mcp`;
    return defaultRemoteUrl;
  }

  function getServerCardHandler(remoteUrl) {
    let handler = cardHandlers.get(remoteUrl);
    if (handler) {
      cardHandlers.delete(remoteUrl);
      cardHandlers.set(remoteUrl, handler);
      return handler;
    }
    if (cardHandlers.size >= maxCardHandlers) {
      const oldestKey = cardHandlers.keys().next().value;
      cardHandlers.delete(oldestKey);
    }
    handler = createServerCardHandler({
      default: {
        name: "io.github.Colorado-Startups/vocalrie",
        title: "Vocalrie",
        description: "Multilingual preset narration (43 languages, 27 presets, Apache-2.0) with Zyphra ZONOS3-Mini on Crus",
        version: '0.1.0',
        remoteUrl,
      },
    });
    cardHandlers.set(remoteUrl, handler);
    return handler;
  }

  return createMcpWorkerHandler({
    server: {
      name: "Colorado-Startups/vocalrie",
      version: '0.1.0',
    },
    tools: [...gameTools, ...domainTools],
    auth: opts.auth ?? { mode: 'none' },
    fallback: async (request, runtimeCtx) => {
      const url = new URL(request.url);
      if (request.method === 'GET' && (url.pathname === '/api/health' || url.pathname === '/health')) {
        return jsonResponse({ ok: true, character: "vocalrie", version: '0.1.0' });
      }
      if (url.pathname === '/mcp/server-card' || url.pathname.startsWith('/mcp/')) {
        const cardRes = await getServerCardHandler(resolveRemoteUrl(url, runtimeCtx))(request, runtimeCtx);
        if (cardRes) return cardRes;
      }
      return null;
    },
  });
}

const defaultHandler = createWorkerHandler();

export default {
  fetch(request, env, ctx) {
    return defaultHandler(request, { env, ctx });
  },
};
