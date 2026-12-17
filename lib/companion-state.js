import { detectLanguage, formatElapsed, GoalMode } from './goal-engine-constants.js';

const PHASE_STATE = { active: 'RUNNING', paused: 'PAUSED', blocked: 'PAUSED', complete: 'COMPLETED', completed: 'COMPLETED' };

export function companionStateForPhase(phase) {
  return PHASE_STATE[String(phase || '').toLowerCase()] || 'IDLE';
}

export function buildCompanionSnapshot({ goal = null, sid = 'default', milestones = [], budget = 0, config = {} } = {}) {
  const flags = {
    runtimeMode: 'companion',
    showQuickLaunchButton: config.showQuickLaunchButton ?? true,
    enableSound: config.enableSound ?? true,
    enableBrowserNotifications: config.enableBrowserNotifications ?? true,
    soundScheme: config.soundScheme ?? 'default',
    enableVoiceAnnouncements: config.enableVoiceAnnouncements ?? false,
    autoDrive: config.autoDrive ?? true,
    maxTokenBudget: budget || config.maxTokenBudget || 0,
    budgetWarningThreshold: config.budgetWarningThreshold ?? 80,
  };
  if (!goal) {
    return { sessionId: sid, hasActiveGoal: false, mode: GoalMode.ACT, state: 'IDLE', status: 'IDLE', title: '', milestones: [], ...flags };
  }
  const list = Array.isArray(milestones) ? milestones : [];
  const done = list.filter((m) => m && (m.completed || m.status === 'completed')).length;
  const start = goal.createdAt || goal.startedAt || Date.now();
  const end = goal.updatedAt || goal.completedAt || Date.now();
  const elapsed = Math.max(0, Math.floor((end - start) / 1000));
  const state = companionStateForPhase(goal.phase);
  return {
    sessionId: sid, hasActiveGoal: true, id: goal.id,
    title: goal.objective || goal.title || '', description: goal.description || '',
    state, status: state, phase: goal.phase || 'active', mode: GoalMode.ACT, planMode: false,
    lang: goal.lang || detectLanguage(goal.objective || goal.title || ''),
    startedAt: start, createdAt: start, updatedAt: end, completedAt: state === 'COMPLETED' ? end : null,
    elapsedSeconds: elapsed, formattedElapsed: formatElapsed(elapsed),
    milestones: list, progressPercent: list.length > 0 ? Math.round((done / list.length) * 100) : 0,
    iterationsCount: goal.roundsStarted || 0, maxIterations: goal.maxGoalRounds || config.maxIterations || 25,
    tokensUsage: { promptTokens: 0, completionTokens: 0, totalTokens: 0 }, budget,
    blockedReason: goal.blockedReason || null, logs: [], ...flags,
  };
}
