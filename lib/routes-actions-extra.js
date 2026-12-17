export function spawnSubgoalAction({ data, sid, res, engine, modeNotSupported }) {
  const subTitle = typeof data.title === 'string' ? data.title.trim() : '';
  if (!subTitle) {
    res.statusCode = 400;
    res.end(JSON.stringify({ error: 'Sub-goal title is required' }));
    return { handled: true };
  }
  if (!engine) return modeNotSupported('Sub-goals are only supported in standalone mode');
  const spawnRes = engine.spawnSubGoal({
    title: subTitle,
    prompt: data.prompt || data.description,
    maxIterations: data.maxIterations ?? data.max_iterations,
    inheritContext: data.inheritContext ?? data.inherit_context,
  }, sid);
  if (!spawnRes.ok) {
    res.statusCode = 400;
    res.end(JSON.stringify({ error: spawnRes.error || 'Failed to spawn sub-goal' }));
    return { handled: true };
  }
  return { handled: false, result: spawnRes };
}

export function instantiateTemplateAction({ data, res, instantiateTemplate }) {
  const tplId = data.templateId || data.id;
  if (!tplId) {
    res.statusCode = 400;
    res.end(JSON.stringify({ error: 'templateId is required' }));
    return { handled: true };
  }
  const instance = instantiateTemplate(tplId, data.inputs || {});
  if (!instance) {
    res.statusCode = 404;
    res.end(JSON.stringify({ error: `Template "${tplId}" not found` }));
    return { handled: true };
  }
  res.statusCode = 200;
  res.end(JSON.stringify({ ok: true, template: instance }));
  return { handled: true };
}
export function exportReleaseNotesAction({ data, sid, res, engine, modeNotSupported }) {
  if (!engine) return modeNotSupported('Release notes export is only supported in standalone mode');
  const snap = engine.getSnapshot(sid);
  if (!snap || !snap.hasActiveGoal) {
    res.statusCode = 404;
    res.end(JSON.stringify({ error: 'No active goal found to export release notes' }));
    return { handled: true };
  }
  const markdown = engine.exportReleaseNotes(sid, data.options || {});
  res.statusCode = 200;
  res.end(JSON.stringify({ ok: true, releaseNotes: markdown, state: snap }));
  return { handled: true };
}

export function notifyTelegramAction({ sid, res, engine, ctx, modeNotSupported, dispatchGoalTelegramNotification }) {
  if (!engine) return modeNotSupported('Telegram notifications are only supported in standalone mode');
  const snap = engine.getSnapshot(sid);
  if (!snap || !snap.hasActiveGoal) {
    res.statusCode = 404;
    res.end(JSON.stringify({ error: 'No active goal found to dispatch notification' }));
    return { handled: true };
  }
  return (async () => {
    const goal = engine.getGoal(sid);
    const notifyRes = await dispatchGoalTelegramNotification(goal, { engine, ctx });
    if (!notifyRes.ok) res.statusCode = 500;
    res.end(JSON.stringify(notifyRes));
    return { handled: true };
  })();
}
