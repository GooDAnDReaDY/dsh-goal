import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import z from '@deepseek-ai/schemastery';
// Polyfill volatile schema modifier if running against schemastery < 3.18.4
if (typeof z.Schema?.prototype?.volatile !== 'function') {
  const proto = z.Schema ? z.Schema.prototype : (typeof z === 'function' ? Object.getPrototypeOf(z.string?.() || {}) : null);
  if (proto && typeof proto.extra === 'function' && typeof proto.volatile !== 'function') {
    proto.volatile = function volatile() {
      if (this.meta?.volatile) throw new TypeError('volatile schema is already wrapped');
      return this.extra('volatile', true);
    };
  }
}

import { AddonStore } from './addon-store.js';
import { TokenBudgetGuard } from './token-budget-guard.js';
import { GitSnapshotManager } from './git-snapshot-manager.js';
import { MilestoneManager } from './milestone-manager.js';
import { registerRoutes } from './routes.js';
import { registerTools } from './tools.js';
import { registerPlanModeGuard, createPlanModeGuard, isPermittedInPlanMode } from './tool-guard.js';
import { saveGoalReportFile } from './engine-reports.js';
import { registerPluginUpdater, setUpdaterLogger } from './updater.js';
import { GoalEngine, GoalState } from './goal-engine.js';
import { sessionIdOf } from './goal-engine-constants.js';
import { resolveStoragePaths, migrateLegacyEngineState } from './storage-paths.js';

export const name = '@goodandready/dsh-goal';
// Cordis `Inject` is either an array of service names or a map of
// service name -> intercept config. A { required, optional } descriptor is not
// part of that contract: the loader reads its keys as service names and the
// plugin stays pending forever (#211). Optional services are resolved at
// runtime through safeService() instead.
export const inject = ['webServer', 'settings'];

const NS = 'dsh-goal';

export const Config = z.object({
  maxIterations: z.number().default(25).volatile().description('Safety limit: max autonomous iterations per goal'),
  autoDrive: z.boolean().default(true).volatile().description('Automatically continue the loop after each turn'),
  enableSound: z.boolean().default(true).volatile().description('Play synthesized audio chime on goal completion or failure'),
  showQuickLaunchButton: z.boolean().default(true).volatile().description('Show quick launch goal button above composer dock'),
  consecutiveToolFailureLimit: z.number().default(3).volatile().description('Auto-pause goal if N consecutive turns encounter tool execution errors (0 to disable)'),
  enableBrowserNotifications: z.boolean().default(true).volatile().description('Show desktop notifications on goal completion or failure'),
  maxTokenBudget: z.number().default(0).volatile().description('Maximum token budget per goal session (0 to disable)'),
  budgetWarningThreshold: z.number().default(80).volatile().description('Percentage of token budget consumed before model warning injection (e.g. 80)'),
  autoCheckpointOnMilestone: z.boolean().default(false).volatile().description('Automatically create git commit checkpoint upon milestone completion'),
  enableLiveActivityFeed: z.boolean().default(true).volatile().description('Display compact recent tool and control activity feed in details modal'),
  enablePreplanning: z.boolean().default(true).volatile().description('Generate initial draft plan for approval before launching autonomous turns'),
  autoBranchOnGoalStart: z.boolean().default(true).volatile().description('Automatically create dedicated isolated git branch for goal execution'),
  enablePostGoalRetrospective: z.boolean().default(true).volatile().description('Generate structured retrospective and analytics card upon goal completion'),
  autoScaleBudgetNearCompletion: z.boolean().default(false).volatile().description('Automatically grant token buffer extension if budget reaches 100% near completion'),
  enableTemplatesDrawer: z.boolean().default(true).volatile().description('Provide pre-configured engineering goal templates in UI drawer'),
  enableMilestoneDependencies: z.boolean().default(true).volatile().description('Enforce milestone dependency ordering and block premature execution'),
  soundScheme: z.string().default('default').volatile().description('Audio theme for status and milestone notifications'),
  enableVoiceAnnouncements: z.boolean().default(false).volatile().description('Use Web Speech API for voice announcements on milestone events'),
  standaloneMode: z.boolean().default(false).volatile().description('Force standalone GoalEngine execution instead of native core GoalService addon'),
  storagePath: z.string().default('').volatile().description('Custom filesystem path for persistent state storage'),
});

// DSH serves a namespace's settings form from the volatile fields of its profile
// entry schema, and a volatile field holds a Volatile box rather than its value.
// Unwrap before any caller reads one, and read lazily: the Loader mutates the
// boxes in place and re-announces them with loader/volatile-update.
export function plainConfig(value) {
  if (value === null || typeof value !== 'object') return value
  if (Array.isArray(value)) return value.map(plainConfig)
  if (typeof value.get === 'function') return plainConfig(value.get())
  return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, plainConfig(v)]))
}

/**
 * Safely access a service from Cordis context without throwing if un-injected.
 * @param {any} ctx
 * @param {string} name
 * @returns {any}
 */
export function safeService(ctx, name) {
  if (!ctx) return null;
  try {
    if (ctx.reflect && typeof ctx.reflect.get === "function") {
      return ctx.reflect.get(name, false) || null;
    }
    return ctx[name] || null;
  } catch (err) {
    return null;
  }
}

export function apply(ctx, config = {}) {
  const sseClients = new Map();
  const cfg = plainConfig(config || {});

  let currentSettings = {
    maxIterations: cfg?.maxIterations ?? 25,
    autoDrive: cfg?.autoDrive ?? true,
    enableSound: cfg?.enableSound ?? true,
    showQuickLaunchButton: cfg?.showQuickLaunchButton ?? true,
    consecutiveToolFailureLimit: cfg?.consecutiveToolFailureLimit ?? 3,
    enableBrowserNotifications: cfg?.enableBrowserNotifications ?? true,
    maxTokenBudget: cfg?.maxTokenBudget ?? 0,
    budgetWarningThreshold: cfg?.budgetWarningThreshold ?? 80,
    autoCheckpointOnMilestone: cfg?.autoCheckpointOnMilestone ?? false,
    enableLiveActivityFeed: cfg?.enableLiveActivityFeed ?? true,
    enablePreplanning: cfg?.enablePreplanning ?? true,
    autoBranchOnGoalStart: cfg?.autoBranchOnGoalStart ?? true,
    enablePostGoalRetrospective: cfg?.enablePostGoalRetrospective ?? true,
    autoScaleBudgetNearCompletion: cfg?.autoScaleBudgetNearCompletion ?? false,
    enableTemplatesDrawer: cfg?.enableTemplatesDrawer ?? true,
    enableMilestoneDependencies: cfg?.enableMilestoneDependencies ?? true,
    soundScheme: cfg?.soundScheme ?? 'default',
    enableVoiceAnnouncements: cfg?.enableVoiceAnnouncements ?? false,
    standaloneMode: cfg?.standaloneMode ?? false,
    storagePath: cfg?.storagePath,
  };

  const defaultStorageDir = process.env.DSH_HOME || path.join(os.homedir(), '.dsh');
  const customStorage = typeof currentSettings.storagePath === 'string' && currentSettings.storagePath.trim()
    ? currentSettings.storagePath.trim()
    : null;
  const isTest = process.env.NODE_ENV === 'test' || Boolean(process.env.NODE_TEST_CONTEXT);
  const storagePaths = resolveStoragePaths({ customStorage, defaultStorageDir, isTest });
  const addonStoragePath = storagePaths.addonPath;
  const engineStoragePath = storagePaths.enginePath;
  const storagePath = addonStoragePath;
  const logger = ctx.logger ? ctx.logger('goal') : console;

  migrateLegacyEngineState({ legacyPath: storagePaths.legacyPath, enginePath: engineStoragePath, logger });

  // Initialize addon modules
  const addonStore = new AddonStore(addonStoragePath, logger);
  const gitSnapshotManager = new GitSnapshotManager(addonStore, { logger });
  const milestoneManager = new MilestoneManager(addonStore, {
    gitSnapshotManager,
    enforceDependencies: currentSettings.enableMilestoneDependencies,
    approvalGate: safeService(ctx, "approvalGate"),
    logger,
  });
  const tokenBudgetGuard = new TokenBudgetGuard({
    maxTokenBudget: currentSettings.maxTokenBudget,
    warningThreshold: currentSettings.budgetWarningThreshold,
    autoScaleNearCompletion: currentSettings.autoScaleBudgetNearCompletion,
    logger,
  });

  // Attempt migration of legacy state if present (never in tests or with custom storage)
  if (!isTest && !customStorage) {
    try {
      const legacyStatePath = storagePaths.defaultBase;
      if (fs.existsSync(legacyStatePath)) {
        const agentsSvc = safeService(ctx, "agents");
        const firstAgent = agentsSvc?.get?.(agentsSvc?.keys?.()?.next()?.value);
        addonStore.migrateLegacyState(legacyStatePath, safeService(ctx, "goals"), firstAgent);
      }
    } catch (migErr) {
      logger.warn?.('[dsh-goal] Legacy migration check failed:', migErr.message);
    }
  }

  // Mode selection:
  // - If standaloneMode is explicitly set -> Standalone mode (GoalEngine)
  // - Else if core ctx.goals is available -> Companion mode (Addon over native GoalService)
  // - Else (test runner or isolated CLI without core goals) -> Fallback Standalone mode
  const forceStandalone = Boolean(currentSettings.standaloneMode);
  const coreGoalsAvailable = Boolean(safeService(ctx, "goals"));
  const isCompanionMode = !forceStandalone && coreGoalsAvailable;

  if (isCompanionMode) {
    logger.info?.('[dsh-goal] Runtime mode: companion (addon over core ctx.goals)');
  } else if (forceStandalone) {
    logger.info?.('[dsh-goal] Runtime mode: standalone (standaloneMode configured true)');
  } else {
    logger.info?.('[dsh-goal] Runtime mode: standalone fallback (ctx.goals not detected)');
  }
  if (!safeService(ctx, 'tokenMeter')) {
    logger.info?.('[dsh-goal] Optional ctx.tokenMeter not detected; using internal budget tracking');
  }

  let fallbackEngine = null;
  if (!isCompanionMode) {
    fallbackEngine = new GoalEngine({
      storagePath: engineStoragePath,
      allowedRoots: [process.cwd(), process.env.DSH_WORKSPACE_ROOT].filter(Boolean),
      enableSound: currentSettings.enableSound,
      showQuickLaunchButton: currentSettings.showQuickLaunchButton,
      enableBrowserNotifications: currentSettings.enableBrowserNotifications,
      soundScheme: currentSettings.soundScheme,
      enableVoiceAnnouncements: currentSettings.enableVoiceAnnouncements,
      defaultMaxIterations: currentSettings.maxIterations,
      autoDrive: currentSettings.autoDrive,
      consecutiveToolFailureLimit: currentSettings.consecutiveToolFailureLimit,
      maxTokenBudget: currentSettings.maxTokenBudget,
      budgetWarningThreshold: currentSettings.budgetWarningThreshold,
      autoCheckpointOnMilestone: currentSettings.autoCheckpointOnMilestone,
      enableLiveActivityFeed: currentSettings.enableLiveActivityFeed,
      enablePreplanning: currentSettings.enablePreplanning,
      autoBranchOnGoalStart: currentSettings.autoBranchOnGoalStart,
      enablePostGoalRetrospective: currentSettings.enablePostGoalRetrospective,
      autoScaleBudgetNearCompletion: currentSettings.autoScaleBudgetNearCompletion,
      enableTemplatesDrawer: currentSettings.enableTemplatesDrawer,
      enableMilestoneDependencies: currentSettings.enableMilestoneDependencies,
      enableMilestoneCompaction: currentSettings.enableMilestoneCompaction,
      approvalGate: safeService(ctx, "approvalGate"),
      logger,
    });
    registerPlanModeGuard(ctx, { engine: fallbackEngine, logger });
  }

  // Register addon tools: goal_milestones, goal_checklist, goal_spawn_subgoal
  registerTools(ctx, {
    milestoneManager,
    goalsService: safeService(ctx, "goals"),
    engine: fallbackEngine,
    logger,
  });

  setUpdaterLogger(logger)
  // 1. One-click auto-updater registration (Issue #99)
  if (ctx?.webServer?.register) {
    if (typeof ctx?.effect === 'function') {
      ctx.effect(() => {
        let unreg = null;
        try {
          unreg = registerPluginUpdater(ctx, {
            packageName: '@goodandready/dsh-goal',
            endpoint: '/api/dsh-goal/update',
            manifestUrl: new URL('../package.json', import.meta.url),
          });
        } catch (err) {
          logger.warn?.('Failed to register plugin updater:', err.message);
        }
        return () => {
          if (typeof unreg === 'function') unreg();
        };
      }, 'dsh-goal: plugin auto-updater');
    } else {
      registerPluginUpdater(ctx, {
        packageName: '@goodandready/dsh-goal',
        endpoint: '/api/dsh-goal/update',
        manifestUrl: new URL('../package.json', import.meta.url),
      });
    }
  }

  const sessionAgents = new Map();
  const autoDriveScheduled = new Set();

  const resolveAgent = (sessionId = 'default') => {
    const sid = sessionId || 'default';
    const cached = sessionAgents.get(sid);
    if (cached) return cached;
    try {
      const agentsSvc = safeService(ctx, 'agents');
      const agent = agentsSvc?.get?.(sid) || agentsSvc?.get?.(agentsSvc?.keys?.()?.next()?.value) || null;
      if (agent) sessionAgents.set(sid, agent);
      return agent;
    } catch (err) {
      logger.warn?.('[dsh-goal] Failed to resolve agent:', err?.message || err);
      return null;
    }
  };

  const stopRunningAgents = (sessionId = 'default') => {
    try {
      const agentsSvc = safeService(ctx, "agents");
      const agent = sessionAgents.get(sessionId) || agentsSvc?.get?.(sessionId) || agentsSvc?.get?.(agentsSvc?.keys?.()?.next()?.value);
      if (agent && typeof agent.abort === 'function') {
        agent.abort();
      } else if (agent && typeof agent.cancel === 'function') {
        agent.cancel();
      } else if (agent && typeof agent.stop === 'function') {
        agent.stop();
      }
    } catch (err) {
      logger.warn?.('[dsh-goal] Failed to stop agent:', err?.message || err);
    }
  };

  const resumeActiveAgent = (prompt, sessionId = 'default') => {
    try {
      const agentsSvc = safeService(ctx, "agents");
      const agent = sessionAgents.get(sessionId) || agentsSvc?.get?.(sessionId) || agentsSvc?.get?.(agentsSvc?.keys?.()?.next()?.value);
      if (agent) {
        if (typeof agent.resume === 'function') {
          agent.resume(prompt);
        } else if (typeof agent.step === 'function') {
          agent.step(prompt);
        } else if (typeof agent.send === 'function' && prompt) {
          agent.send(prompt);
        }
      }
    } catch (err) {
      logger.warn?.('[dsh-goal] Failed to resume agent:', err?.message || err);
    }
  };

  // 2. WebServer HTTP & SSE routes (registered after updater so it remains primary)
  const { broadcastEvent } = registerRoutes(ctx, {
    engine: fallbackEngine,
    milestoneManager,
    snapshotManager: gitSnapshotManager,
    gitSnapshotManager,
    budgetGuard: tokenBudgetGuard,
    tokenBudgetGuard,
    addonStore,
    goalsService: safeService(ctx, "goals"),
    stopRunningAgents,
    resumeActiveAgent,
    resolveAgent,
    sessionAgents,
    getConfig: () => currentSettings,
    sseClients,
    logger,
  });

  // 3. Listen to core goal/changed events if ctx.on exists
  if (typeof ctx?.on === 'function') {
    ctx.on('goal/changed', async ({ agent, change }) => {
      if (!change) return;
      const op = change.operation;
      const goal = change.goal;
      const goalId = goal?.id || change.ref?.id;
      const sid = agent ? sessionIdOf(agent, 'default') : 'default';
      if (agent) sessionAgents.set(sid, agent);

      if (op === 'create') {
        tokenBudgetGuard.resetGoal(goalId);
        broadcastEvent('goal_status', { op, goalId, goal }, sid);
      } else if (op === 'resume') {
        tokenBudgetGuard.blockedGoals.delete(goalId);
        tokenBudgetGuard.warnedGoals.delete(goalId);
        broadcastEvent('goal_status', { op, goalId, goal }, sid);
      }

      if (op === 'complete' || op === 'clear') {
        try {
          const milestones = milestoneManager.getMilestones(goalId);
          const snapshots = addonStore.getSnapshots(goalId);
          const savedPath = saveGoalReportFile(goal || { id: goalId, objective: 'Completed Goal' }, {
            milestones,
            snapshots,
          });
          if (savedPath) {
            logger.info?.(`[dsh-goal] Saved goal report to "${savedPath}"`);
          }
        } catch (err) {
          logger.warn?.('[dsh-goal] Failed to save goal report on completion:', err.message);
        }
        broadcastEvent('goal_status', { op, goalId, goal }, sid);
      }

      if (op === 'block') {
        logger.info?.(`[dsh-goal] Goal "${goalId}" blocked: ${goal?.blockedReason?.message || 'Policy block'}`);
        broadcastEvent('goal_status', { op, goalId, goal }, sid);
      }
      if (op === 'pause' || op === 'edit') broadcastEvent('goal_status', { op, goalId, goal }, sid);
    });

    // Inject milestone prompts and check budget during agent turns
    ctx.on('agent/pre-step', async ({ agent, messages, step, signal }, next) => {
      const sid = sessionIdOf(agent, 'default');
      if (agent) sessionAgents.set(sid, agent);
      if (fallbackEngine && Array.isArray(messages)) {
        const snap = fallbackEngine.getSnapshot(sid);
        if (snap?.hasActiveGoal && snap.state === GoalState.RUNNING) {
          const injection = fallbackEngine.getStatePromptInjection(sid);
          if (injection) messages.push({ role: 'system', content: injection });
        }
      }
      const goalsSvc = safeService(ctx, "goals");
      if (goalsSvc && typeof goalsSvc.get === "function" && agent) {
        try {
          const currentGoal = goalsSvc.get(agent);
          if (currentGoal && currentGoal.phase === 'active') {
            const goalId = currentGoal.id;

            // 1. Budget check
            const milestones = milestoneManager.getMilestones(goalId);
            const budgetCheck = tokenBudgetGuard.checkBudget({
              agent,
              goal: currentGoal,
              tokenMeter: safeService(ctx, "tokenMeter"),
              goalsService: goalsSvc,
              milestones,
            });

            // 2. Active milestone prompt guidance
            const milestonePrompt = milestoneManager.getActiveMilestonePrompt(goalId);
            if (milestonePrompt && Array.isArray(messages)) {
              let promptText = milestonePrompt;
              if (budgetCheck.status === 'warning') {
                promptText += `\n${budgetCheck.message}`;
              } else if (budgetCheck.status === 'auto_scaled') {
                promptText += `\n${budgetCheck.message}`;
              }
              messages.push({
                role: 'system',
                content: promptText,
              });
            }
          }
        } catch (err) {
          logger.warn?.('[dsh-goal] agent/pre-step error:', err.message);
        }
      }
      return next ? next() : undefined;
    });

    // Compatibility events for turn/end and approval/asked
    ctx.on('turn/end', (event) => {
      if (!fallbackEngine || !event) return;
      const sid = sessionIdOf(event?.agent || event, 'default');
      if (event?.agent) sessionAgents.set(sid, event.agent);
      const usage = event?.usage || event?.tokenUsage || event?.tokens || event?.response?.usage;
      if (usage) fallbackEngine.addTokenUsage({ ...usage, modelName: event?.model || event?.modelName || event?.response?.model || '' }, sid);
      const before = fallbackEngine.getSnapshot(sid);
      if (!before?.hasActiveGoal || before.state !== GoalState.RUNNING) return;
      if (!fallbackEngine.incrementIteration(sid)) return;
      const stalls = fallbackEngine.incrementStallCount(sid);
      if (stalls >= 3) { fallbackEngine.pause('Smart Progress Guard: no milestone progress for 3 consecutive turns', sid); return; }
      const snap = fallbackEngine.getSnapshot(sid);
      if (snap.state !== GoalState.RUNNING || !snap.autoDrive || autoDriveScheduled.has(sid)) return;
      autoDriveScheduled.add(sid);
      const schedule = typeof setImmediate === 'function' ? setImmediate : (fn) => setTimeout(fn, 0);
      schedule(() => {
        autoDriveScheduled.delete(sid);
        const latest = fallbackEngine.getSnapshot(sid);
        if (!latest?.hasActiveGoal || latest.state !== GoalState.RUNNING || !latest.autoDrive) return;
        resumeActiveAgent(fallbackEngine.getStatePromptInjection(sid), sid);
      });
    });

    ctx.on('approval/asked', (event) => {
      const sid = sessionIdOf(event, 'default');
      if (fallbackEngine) {
        const snap = fallbackEngine.getSnapshot(sid);
        if (snap && snap.hasActiveGoal && snap.state === GoalState.RUNNING) {
          fallbackEngine.pause('Waiting for operator confirmation/approval', sid);
        }
        return;
      }
      const goalsSvc = safeService(ctx, 'goals');
      const agent = resolveAgent(sid);
      let current = null;
      try { current = agent && goalsSvc?.get ? goalsSvc.get(agent) : null; } catch (err) { logger.warn?.('[dsh-goal] approval goal read failed:', err?.message || err); }
      if (agent && current?.id && current.phase === 'active' && typeof goalsSvc?.pause === 'function') {
        try { goalsSvc.pause(agent, { id: current.id, revision: current.revision }); } catch (err) { logger.warn?.('[dsh-goal] approval pause failed:', err?.message || err); }
      }
    });

    ctx.on('tools/result', (exec, result) => {
      if (!fallbackEngine || !exec || !result) return;
      const sid = sessionIdOf(exec.agent || exec, 'default');
      if (exec.agent) sessionAgents.set(sid, exec.agent);
      const snap = fallbackEngine.getSnapshot(sid);
      if (!snap?.hasActiveGoal || snap.state !== GoalState.RUNNING) return;
      if (result.isError) {
        const count = fallbackEngine.incrementToolFailureCount(sid);
        const limit = fallbackEngine.consecutiveToolFailureLimit;
        if (limit > 0 && count >= limit) fallbackEngine.pause(`Tool failure breaker: ${count} consecutive tool errors`, sid);
      } else {
        fallbackEngine.resetToolFailureCount(sid);
      }
    });
  }

  // Settings synchronization
  const applySettings = (patch) => {
    if (!patch || typeof patch !== 'object') return;
    currentSettings = { ...currentSettings, ...patch };
    tokenBudgetGuard.updateConfig({
      maxTokenBudget: currentSettings.maxTokenBudget,
      warningThreshold: currentSettings.budgetWarningThreshold,
      autoScaleNearCompletion: currentSettings.autoScaleBudgetNearCompletion,
    });
    milestoneManager.enforceDependencies = Boolean(currentSettings.enableMilestoneDependencies);
    if (typeof patch.storagePath === 'string' && patch.storagePath.trim()) {
      const nextPaths = resolveStoragePaths({ customStorage: patch.storagePath.trim(), defaultStorageDir, isTest });
      addonStore.setStoragePath(nextPaths.addonPath);
      if (fallbackEngine && typeof fallbackEngine.storagePath !== 'undefined') fallbackEngine.storagePath = nextPaths.enginePath;
    }
    if (patch.standaloneMode !== undefined) {
      currentSettings.standaloneMode = Boolean(patch.standaloneMode);
    }
    if (fallbackEngine && typeof fallbackEngine.updateConfig === 'function') {
      fallbackEngine.updateConfig({
        defaultMaxIterations: currentSettings.maxIterations,
        autoDrive: currentSettings.autoDrive,
        enableSound: currentSettings.enableSound,
        showQuickLaunchButton: currentSettings.showQuickLaunchButton,
        enableBrowserNotifications: currentSettings.enableBrowserNotifications,
        soundScheme: currentSettings.soundScheme,
        enableVoiceAnnouncements: currentSettings.enableVoiceAnnouncements,
        consecutiveToolFailureLimit: currentSettings.consecutiveToolFailureLimit,
        maxTokenBudget: currentSettings.maxTokenBudget,
        budgetWarningThreshold: currentSettings.budgetWarningThreshold,
        autoCheckpointOnMilestone: currentSettings.autoCheckpointOnMilestone,
        enableLiveActivityFeed: currentSettings.enableLiveActivityFeed,
        enablePreplanning: currentSettings.enablePreplanning,
        autoBranchOnGoalStart: currentSettings.autoBranchOnGoalStart,
        enablePostGoalRetrospective: currentSettings.enablePostGoalRetrospective,
        autoScaleBudgetNearCompletion: currentSettings.autoScaleBudgetNearCompletion,
        enableTemplatesDrawer: currentSettings.enableTemplatesDrawer,
        enableMilestoneDependencies: currentSettings.enableMilestoneDependencies,
      });
    }
  };

  // DSH hands the plugin the entry config, whose .volatile() fields hold Volatile
  // boxes. The settings service re-merges that config and announces it with
  // loader/volatile-update, which both 0.1.7-rc.2 and 0.2.0 emit. settings.register
  // exists in neither release, so the scope it returned never existed and every
  // setting changed in the card had no effect on the running engine.
  const readEntrySettings = () => plainConfig(config || {});
  applySettings(readEntrySettings());

  if (typeof ctx?.on === 'function') {
    try {
      ctx.on('loader/volatile-update', () => {
        try {
          applySettings(readEntrySettings());
        } catch (err) {
          logger.warn?.('dsh-goal: settings refresh failed:', err?.message || err);
        }
      });
    } catch (err) {
      logger.warn?.('dsh-goal: volatile-update subscription failed:', err?.message || err);
    }
  }

  if (typeof ctx?.effect === 'function') {
    ctx.effect(() => () => {
      try {
        addonStore.flushSync();
      } catch (e) { if (e) { /* best-effort */ } /* ignore */ }
    }, 'dsh-goal: teardown');
  }

  return {
    addonStore,
    milestoneManager,
    tokenBudgetGuard,
    gitSnapshotManager,
    engine: fallbackEngine,
  };
}

export { registerPlanModeGuard, createPlanModeGuard, isPermittedInPlanMode };
