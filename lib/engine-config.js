export function applyEngineConfig(engine, config = {}) {
  const rawMax = config.defaultMaxIterations ?? config.maxIterations;
  const maxVal = typeof rawMax === 'number' ? rawMax : (typeof rawMax?.value === 'number' ? rawMax.value : undefined);
  if (typeof maxVal === 'number' && maxVal >= 1) {
    const prev = engine.defaultMaxIterations;
    engine.defaultMaxIterations = maxVal;
    for (const [, goal] of engine.goals) {
      if (goal && (goal.maxIterations === prev || typeof goal.maxIterations !== 'number' || typeof goal.maxIterations === 'object')) goal.maxIterations = maxVal;
    }
  }
  const boolKeys = ['autoDrive', 'enableSound', 'enableBrowserNotifications', 'showQuickLaunchButton', 'autoCheckpointOnMilestone', 'enableLiveActivityFeed', 'enablePreplanning', 'autoBranchOnGoalStart', 'enablePostGoalRetrospective', 'autoScaleBudgetNearCompletion', 'enableTemplatesDrawer', 'enableMilestoneDependencies', 'enableVoiceAnnouncements', 'enableMilestoneCompaction'];
  for (const k of boolKeys) if (typeof config[k] === 'boolean') engine[k] = config[k];
  if (typeof config.consecutiveToolFailureLimit === 'number') engine.consecutiveToolFailureLimit = Math.max(0, config.consecutiveToolFailureLimit);
  if (typeof config.maxTokenBudget === 'number') engine.maxTokenBudget = Math.max(0, config.maxTokenBudget);
  if (typeof config.budgetWarningThreshold === 'number') engine.budgetWarningThreshold = Math.max(1, Math.min(100, config.budgetWarningThreshold));
  if (typeof config.soundScheme === 'string') engine.soundScheme = config.soundScheme;
  if (typeof config.maxCostBudget === 'number') engine.maxCostBudget = Math.max(0, config.maxCostBudget);
  if (typeof config.costWarningThreshold === 'number') engine.costWarningThreshold = Math.max(1, Math.min(100, config.costWarningThreshold));
  if (typeof config.enableTelegramNotifications === 'boolean') engine.enableTelegramNotifications = config.enableTelegramNotifications;
  if (typeof config.currency === 'string') engine.currency = config.currency;
  if (typeof config.activeModel === 'string') engine.activeModel = config.activeModel;
  engine.emit();
}
