import { MilestoneStatus, GoalMode, detectLanguage, isPathInsideOrEqual, getSafeCwd } from './goal-engine-constants.js';
import { isValidGitRef } from './engine-git-branch.js';
import { saveGoalArtifact, rollbackToCheckpoint } from './engine-reports.js';
import { getTemplatesCatalogue, instantiateTemplate } from './engine-templates.js';
import { initCompanionMilestones } from './milestone-manager.js';
import { dispatchGoalTelegramNotification } from './engine-release-notes.js';
import { formatOperatorAnswerPrompt } from './engine-operator-query.js';
import { buildCompanionSnapshot } from './companion-state.js';
import { spawnSubgoalAction, instantiateTemplateAction, exportReleaseNotesAction, notifyTelegramAction } from './routes-actions-extra.js';

/**
 * Dispatches and executes a goal action payload for POST /dsh-goal/action (#189).
 *
 * @param {object} data
 * @param {object} options
 * @returns {Promise<{ handled: boolean, result?: any }>}
 */
export function executeGoalAction(data, {
  req,
  res,
  sid,
  engine,
  goalsService,
  getConfig,
  stopRunningAgents,
  resumeActiveAgent,
  resolveAgent,
  sessionAgents,
  addonStore,
  budgetGuard,
  snapshotManager,
  milestoneManager,
  broadcastEvent,
  logger = console,
  ctx,
} = {}) {
  const { action, title, description, reason, milestoneId, status, notes } = data;
  let result = null;
  const modeNotSupported = (msg) => {
    res.statusCode = 501;
    res.end(JSON.stringify({ ok: false, error: msg, code: 'MODE_NOT_SUPPORTED' }));
    return { handled: true };
  };
  const activeAgent = (sessionId) => (typeof resolveAgent === 'function' ? resolveAgent(sessionId) : sessionAgents?.get?.(sessionId)) || null;
  const currentCoreGoal = (agent) => {
    if (!agent || !goalsService || typeof goalsService.get !== 'function') return null;
    try { return goalsService.get(agent) || null; } catch (err) { logger.warn?.('[dsh-goal] Failed to read core goal:', err?.message || err); return null; }
  };
  const coreRef = (goal) => ({ id: goal.id, revision: goal.revision });

              switch (action) {
                case 'start': {
                  const cleanTitle = typeof title === 'string' ? title.trim() : '';
                  if (!cleanTitle) {
                    res.statusCode = 400;
                    res.end(JSON.stringify({ error: 'Goal title cannot be empty' }));
                    return { handled: true };
                  }
                  const trustedRoots = [process.cwd()];
                  if (process.env.DSH_WORKSPACE_ROOT) {
                    trustedRoots.push(process.env.DSH_WORKSPACE_ROOT);
                  }
                  let safeStartCwd = undefined;
                  if (data.cwd) {
                    const validated = getSafeCwd(data.cwd, trustedRoots);
                    if (!validated) {
                      res.statusCode = 400;
                      res.end(JSON.stringify({ error: 'Invalid or unauthorized working directory' }));
                      return { handled: true };
                    }
                    safeStartCwd = validated;
                  }
                  const detectedLang = data.lang || detectLanguage(cleanTitle);
                  const conf = typeof getConfig === 'function' ? getConfig() : { maxIterations: 25 };

                  if (engine) {
                    result = engine.startGoal(cleanTitle, {
                      description: typeof description === 'string' ? description.trim() : '',
                      maxIterations: conf.maxIterations || 25,
                      lang: detectedLang,
                      cwd: safeStartCwd,
                      allowedRoots: trustedRoots,
                      issueBody: data.issueBody,
                      mode: data.mode,
                      maxCostBudget: data.maxCostBudget,
                      currency: data.currency,
                    }, sid);
                  } else {
                    if (data.mode === 'plan') return modeNotSupported('Plan Mode is only supported in standalone mode');
                    const agent = activeAgent(sid);
                    if (!goalsService || typeof goalsService.create !== 'function' || !agent) {
                      res.statusCode = 503;
                      res.end(JSON.stringify({ error: 'Core GoalService or a live agent is unavailable for this session' }));
                      return { handled: true };
                    }
                    const created = goalsService.create(agent, { objective: cleanTitle, maxGoalRounds: conf.maxIterations || 25 });
                    const goalId = created?.id || sid;
                    const parsedMilestones = initCompanionMilestones(data, goalId, milestoneManager);
                    result = { id: goalId, title: cleanTitle, sessionId: sid, runtimeMode: 'companion', hasActiveGoal: true, mode: 'act', planMode: false, state: 'RUNNING', status: 'RUNNING', milestones: parsedMilestones };
                  }

                  const isPlan = result?.mode === 'plan' || (engine && typeof engine.isPlanMode === 'function' && engine.isPlanMode(sid));
                  const startPrompt = isPlan
                    ? (detectedLang === 'zh'
                      ? `🎯 目标已确立（规划模式/Plan Mode）：“${cleanTitle}”。请通过 goal_milestones 制定工作计划并列出检查清单。在操作者批准前，请勿进行写文件等变更操作。`
                      : `🎯 Goal established in Plan Mode: "${cleanTitle}". Formulate milestones and checklist via goal_milestones and goal_checklist. Do not modify files until the operator approves the plan.`)
                    : (detectedLang === 'zh'
                      ? `🎯 目标已确立：“${cleanTitle}”。请立即通过 goal_milestones 制定工作计划并开始执行。`
                      : `🎯 Goal established: "${cleanTitle}". Formulate milestones via goal_milestones and proceed.`);

                  if (typeof resumeActiveAgent === 'function') {
                    resumeActiveAgent(startPrompt, sid);
                  }
                  break;
                }

                case 'nudge': {
                  const text = (typeof data.text === 'string' ? data.text : (data.notes || data.nudge || '')).trim();
                  if (!text) {
                    res.statusCode = 400;
                    res.end(JSON.stringify({ error: 'Nudge text cannot be empty' }));
                    return { handled: true };
                  }
                  if (engine) {
                    result = engine.nudge(text, sid);
                    if (data.resume) {
                      engine.resume(sid);
                      const prompt = engine.getStatePromptInjection(sid);
                      if (typeof resumeActiveAgent === 'function') {
                        resumeActiveAgent(prompt, sid);
                      }
                    }
                  } else {
                    if (typeof resumeActiveAgent === 'function') resumeActiveAgent(`[Operator Steering]: ${text}`, sid);
                    result = { nudged: true, text };
                  }
                  break;
                }

                case 'pause': {
                  if (engine) result = engine.pause(reason || 'Paused by user interface', sid);
                  else {
                    const agent = activeAgent(sid);
                    const current = currentCoreGoal(agent);
                    if (agent && current?.id && typeof goalsService?.pause === 'function') result = goalsService.pause(agent, coreRef(current));
                  }
                  if (typeof stopRunningAgents === 'function') stopRunningAgents(sid);
                  break;
                }

                case 'resume': {
                  if (engine) result = engine.resume(sid);
                  else {
                    const agent = activeAgent(sid);
                    const current = currentCoreGoal(agent);
                    if (agent && current?.id && typeof goalsService?.resume === 'function') result = goalsService.resume(agent, coreRef(current));
                  }
                  if (typeof resumeActiveAgent === 'function') resumeActiveAgent(undefined, sid);
                  break;
                }

                case 'cancel': {
                  if (engine) result = engine.cancel(reason || 'Goal cancelled by user', sid);
                  else {
                    const agent = activeAgent(sid);
                    const current = currentCoreGoal(agent);
                    if (agent && current?.id && typeof goalsService?.complete === 'function') goalsService.complete(agent, coreRef(current));
                  }
                  if (typeof stopRunningAgents === 'function') stopRunningAgents(sid);
                  break;
                }

                case 'clear': {
                  let coreGoalId = null;
                  if (engine) result = engine.clear(sid);
                  else {
                    const agent = activeAgent(sid);
                    const current = currentCoreGoal(agent);
                    coreGoalId = current?.id || null;
                    if (agent && current?.id && typeof goalsService?.clear === 'function') goalsService.clear(agent, coreRef(current));
                    result = { hasActiveGoal: false, sessionId: sid, state: 'IDLE', title: '', milestones: [] };
                  }
                  if (addonStore && typeof addonStore.removeGoalData === 'function') { addonStore.removeGoalData(sid); if (coreGoalId) addonStore.removeGoalData(coreGoalId); }
                  if (typeof stopRunningAgents === 'function') stopRunningAgents(sid);
                  if (sessionAgents) sessionAgents.delete(sid);
                  break;
                }

                case 'update_milestone': {
                  if (!milestoneId || !status) {
                    res.statusCode = 400;
                    res.end(JSON.stringify({ error: 'milestoneId and status are required' }));
                    return { handled: true };
                  }
                  const validStatuses = Object.values(MilestoneStatus);
                  if (!validStatuses.includes(status)) {
                    res.statusCode = 400;
                    res.end(JSON.stringify({ error: `Invalid status: ${status}. Must be one of: ${validStatuses.join(', ')}` }));
                    return { handled: true };
                  }
                  if (engine) {
                    const before = engine.getSnapshot(sid);
                    const norm = (v) => String(v).toLowerCase().replace(/[^a-z0-9]/g, '').replace(/^m+/, '');
                    const target = before?.milestones?.find((m) => String(m.id) === String(milestoneId) || m.title === milestoneId || norm(m.id) === norm(milestoneId));
                    if (!target) {
                      res.statusCode = 404;
                      res.end(JSON.stringify({ error: `Milestone with id "${milestoneId}" not found` }));
                      return { handled: true };
                    }
                    const ok = engine.updateMilestone(milestoneId, status, notes, sid, data.checklist, { verificationCommand: data.verificationCommand || data.verification_command });
                    if (!ok) {
                      const current = engine.getSnapshot(sid)?.milestones?.find((m) => String(m.id) === String(target.id));
                      res.statusCode = 409;
                      res.end(JSON.stringify({ error: current?.verificationError ? `Acceptance gate failed: ${current.verificationError}` : `Cannot update milestone "${milestoneId}" to "${status}"`, code: current?.verificationError ? 'VERIFICATION_FAILED' : 'MILESTONE_UPDATE_BLOCKED' }));
                      return { handled: true };
                    }
                    result = engine.getSnapshot(sid);
                  } else if (milestoneManager) {
                    const agent = activeAgent(sid);
                    const current = currentCoreGoal(agent);
                    const goalId = current?.id || sid;
                    const cwd = agent?.session?.cwd || data.cwd || undefined;
                    const ok = milestoneManager.updateMilestone(goalId, milestoneId, {
                      status, notes, cwd,
                      verificationCommand: data.verificationCommand || data.verification_command,
                    });
                    if (!ok) {
                      res.statusCode = 404;
                      res.end(JSON.stringify({ error: `Milestone with id "${milestoneId}" not found` }));
                      return { handled: true };
                    }
                    result = { ok: true, id: goalId, milestones: milestoneManager.getMilestones(goalId) };
                  }
                  break;
                }

                case 'toggle_checklist_item': {
                  if (!milestoneId || data.itemIndex === undefined) {
                    res.statusCode = 400;
                    res.end(JSON.stringify({ error: 'milestoneId and itemIndex are required' }));
                    return { handled: true };
                  }
                  if (engine) {
                    const ok = engine.toggleChecklistItem(milestoneId, data.itemIndex, data.done, sid);
                    if (!ok) {
                      res.statusCode = 404;
                      res.end(JSON.stringify({ error: `Milestone checklist item not found` }));
                      return { handled: true };
                    }
                    result = engine.getSnapshot(sid);
                  } else if (milestoneManager) {
                    const agent = activeAgent(sid);
                    const current = currentCoreGoal(agent);
                    const goalId = current?.id || sid;
                    const ok = milestoneManager.toggleChecklistItem(goalId, milestoneId, data.itemIndex, data.done);
                    if (!ok) {
                      res.statusCode = 404;
                      res.end(JSON.stringify({ error: `Milestone checklist item not found` }));
                      return { handled: true };
                    }
                    result = { ok: true, id: goalId, milestones: milestoneManager.getMilestones(goalId) };
                  }
                  break;
                }

                case 'extend_budget': {
                  const parsedAdd = Number(data.addTokens ?? 50000);
                  const addTokens = Number.isFinite(parsedAdd) && parsedAdd > 0 ? Math.floor(parsedAdd) : 50000;
                  if (engine) {
                    const ok = engine.extendBudget(addTokens, sid);
                    if (!ok) {
                      res.statusCode = 404;
                      res.end(JSON.stringify({ error: 'No active goal found to extend budget' }));
                      return { handled: true };
                    }
                    if (typeof resumeActiveAgent === 'function') {
                      resumeActiveAgent(undefined, sid);
                    }
                    result = engine.getSnapshot(sid);
                  } else if (budgetGuard) {
                    const agent = activeAgent(sid);
                    const current = currentCoreGoal(agent);
                    const goalId = current?.id || sid;
                    budgetGuard.extendBudget(goalId, addTokens);
                    if (typeof resumeActiveAgent === 'function') {
                      resumeActiveAgent(undefined, sid);
                    }
                    result = { ok: true, extendedBy: addTokens, budget: budgetGuard.getEffectiveBudget(goalId) };
                  }
                  break;
                }

                case 'rollback_milestone': {
                  const commit = data.commit || data.checkpointCommit;
                  if (!commit) {
                    res.statusCode = 400;
                    res.end(JSON.stringify({ error: 'commit hash is required for rollback' }));
                    return { handled: true };
                  }
                  const sessionGoal = engine ? engine.getGoal(sid) : null;
                  const allowedRoots = [process.cwd()];
                  if (process.env.DSH_WORKSPACE_ROOT) {
                    allowedRoots.push(process.env.DSH_WORKSPACE_ROOT);
                  }
                  if (sessionGoal?.cwd) {
                    const isCwdAllowed = allowedRoots.some((root) => isPathInsideOrEqual(root, sessionGoal.cwd));
                    if (isCwdAllowed) {
                      allowedRoots.push(sessionGoal.cwd);
                    }
                  }
                  const safeCwd = getSafeCwd(data.cwd, allowedRoots);
                  if (!safeCwd) {
                    res.statusCode = 400;
                    res.end(JSON.stringify({ error: 'Invalid or non-existent working directory' }));
                    return { handled: true };
                  }
                  const ok = rollbackToCheckpoint(commit, safeCwd);
                  if (!ok) {
                    res.statusCode = 500;
                    res.end(JSON.stringify({ error: `Failed to rollback to checkpoint ${commit}` }));
                    return { handled: true };
                  }
                  result = engine ? engine.getSnapshot(sid) : { ok: true, rolledBack: commit };
                  break;
                }

                case 'save_artifact': {
                  const agent = activeAgent(sid);
                  const coreGoal = engine ? null : currentCoreGoal(agent);
                  const snap = engine
                    ? engine.getSnapshot(sid)
                    : (coreGoal ? buildCompanionSnapshot({ goal: coreGoal, sid, milestones: milestoneManager?.getMilestones(coreGoal.id) || [], budget: budgetGuard ? budgetGuard.getEffectiveBudget(coreGoal.id) : 0, config: typeof getConfig === 'function' ? getConfig() : {} }) : null);
                  if (!snap || !snap.hasActiveGoal) {
                    res.statusCode = 404;
                    res.end(JSON.stringify({ error: 'No active goal to save artifact for' }));
                    return { handled: true };
                  }
                  const sessionGoal = engine ? engine.getGoal(sid) : { cwd: agent?.session?.cwd || null };
                  const allowedRoots = [process.cwd()];
                  if (process.env.DSH_WORKSPACE_ROOT) {
                    allowedRoots.push(process.env.DSH_WORKSPACE_ROOT);
                  }
                  if (sessionGoal?.cwd) {
                    const isCwdAllowed = allowedRoots.some((root) => isPathInsideOrEqual(root, sessionGoal.cwd));
                    if (isCwdAllowed) {
                      allowedRoots.push(sessionGoal.cwd);
                    }
                  }
                  const safeCwd = getSafeCwd(data.cwd, allowedRoots);
                  if (!safeCwd) {
                    res.statusCode = 400;
                    res.end(JSON.stringify({ error: 'Invalid or non-existent working directory' }));
                    return { handled: true };
                  }
                  const artifact = saveGoalArtifact(snap, safeCwd, { milestones: snap.milestones || [], snapshots: addonStore?.getSnapshots?.(snap.id || sid) || [] });
                  if (!artifact) {
                    res.statusCode = 500;
                    res.end(JSON.stringify({ error: 'Failed to write goal artifact to disk' }));
                    return { handled: true };
                  }
                  res.statusCode = 200;
                  res.end(JSON.stringify({ ok: true, artifact, state: snap }));
                  return { handled: true };
                }

                case 'intervene': {
                  if (engine) {
                    result = engine.intervene(data, sid);
                    if (data.resume !== false) {
                      engine.resume(sid);
                      const prompt = engine.getStatePromptInjection(sid);
                      if (typeof resumeActiveAgent === 'function') {
                        resumeActiveAgent(prompt, sid);
                      }
                    }
                  } else {
                    const directive = (typeof data.directive === 'string' ? data.directive : (data.text || data.instruction || '')).trim();
                    if (!directive) {
                      res.statusCode = 400;
                      res.end(JSON.stringify({ error: 'Directive text is required for intervention' }));
                      return { handled: true };
                    }
                    if (typeof resumeActiveAgent === 'function') resumeActiveAgent(`[Operator Intervention]: ${directive}`, sid);
                    result = { ok: true, intervened: true, directive };
                  }
                  break;
                }

                case 'preplan_approve': {
                  if (engine) {
                    result = engine.approvePreplan(sid);
                    const prompt = engine.getStatePromptInjection(sid);
                    if (typeof resumeActiveAgent === 'function') {
                      resumeActiveAgent(prompt, sid);
                    }
                  } else {
                    return modeNotSupported('Pre-planning approval is only supported in standalone mode');
                  }
                  break;
                }

                case 'set_mode': {
                  const targetMode = data.mode;
                  if (targetMode !== GoalMode.PLAN && targetMode !== GoalMode.ACT) {
                    res.statusCode = 400;
                    res.end(JSON.stringify({ error: `Invalid mode "${targetMode}". Must be "plan" or "act".` }));
                    return { handled: true };
                  }
                  if (engine) {
                    const snap = engine.getSnapshot(sid);
                    if (!snap || !snap.hasActiveGoal) {
                      res.statusCode = 404;
                      res.end(JSON.stringify({ error: 'No active goal found to set mode' }));
                      return { handled: true };
                    }
                    result = engine.setMode(targetMode, sid);
                    if (targetMode === GoalMode.ACT) {
                      const detectedLang = snap.lang || 'en';
                      const prompt = detectedLang === 'zh'
                        ? '⚡ 执行模式（Act Mode）已激活。请继续推进目标任务。'
                        : '⚡ Act Mode activated by operator. Proceed with task execution.';
                      if (typeof resumeActiveAgent === 'function') {
                        resumeActiveAgent(prompt, sid);
                      }
                    }
                  } else {
                    return modeNotSupported('Plan Mode is only supported in standalone mode');
                  }
                  break;
                }

                case 'answer_operator': {
                  const answer = typeof data.answer === 'string' ? data.answer.trim() : '';
                  const optionIndex = typeof data.optionIndex === 'number' ? data.optionIndex : (typeof data.option_index === 'number' ? data.option_index : null);
                  if (engine && typeof engine.answerOperator === 'function') {
                    const ansRes = engine.answerOperator({ answer, optionIndex }, sid);
                    if (!ansRes.ok) {
                      res.statusCode = 400;
                      res.end(JSON.stringify({ error: ansRes.error || 'Failed to submit operator answer' }));
                      return { handled: true };
                    }
                    result = { ok: true, answer: ansRes.answer, state: engine.getSnapshot(sid) };
                    const snap = engine.getSnapshot(sid);
                    const detectedLang = snap?.lang || 'en';
                    const goal = engine.goals?.get ? engine.goals.get(sid) : (engine.goal || snap);
                    const prompt = formatOperatorAnswerPrompt(goal, detectedLang) || (detectedLang === 'zh'
                      ? `✅ 操作员已答复你的提问: "${ansRes.answer}"。请继续执行任务。`
                      : `✅ Operator answered your query: "${ansRes.answer}". Proceed with task execution.`);
                    if (typeof resumeActiveAgent === 'function') {
                      resumeActiveAgent(prompt, sid);
                    }
                  } else {
                    if (!answer) {
                      res.statusCode = 400;
                      res.end(JSON.stringify({ error: 'Answer cannot be empty' }));
                      return { handled: true };
                    }
                    if (typeof resumeActiveAgent === 'function') {
                      resumeActiveAgent(`[Operator Answer]: ${answer}`, sid);
                      result = { ok: true, answer };
                    } else {
                      return modeNotSupported('Operator query response requires active agent session');
                    }
                  }
                  break;
                }

                case 'approve_plan': {
                  if (engine) {
                    const snap = engine.getSnapshot(sid);
                    if (!snap || !snap.hasActiveGoal) {
                      res.statusCode = 404;
                      res.end(JSON.stringify({ error: 'No active goal found to approve plan' }));
                      return { handled: true };
                    }
                    result = engine.approvePlan(sid);
                    const detectedLang = snap.lang || 'en';
                    const prompt = detectedLang === 'zh'
                      ? '✅ 操作者已批准计划。执行模式（Act Mode）已激活。请立即开始具体代码与任务实现。'
                      : '✅ Plan approved by operator. Act Mode activated. Proceed with implementation.';
                    if (typeof resumeActiveAgent === 'function') {
                      resumeActiveAgent(prompt, sid);
                    }
                  } else {
                    return modeNotSupported('Plan Mode approval is only supported in standalone mode');
                  }
                  break;
                }

                case 'branch_action': {
                  const op = String(data.operation || data.branchOperation || 'merge').toLowerCase();
                  const targetBranch = String(data.targetBranch || 'main');
                  if (!isValidGitRef(targetBranch)) {
                    res.statusCode = 400;
                    res.end(JSON.stringify({ error: `Invalid targetBranch ref: "${targetBranch}"` }));
                    return { handled: true };
                  }
                  if (op !== 'merge' && op !== 'discard') {
                    res.statusCode = 400;
                    res.end(JSON.stringify({ error: `Invalid branch operation: "${op}". Allowed: merge, discard` }));
                    return { handled: true };
                  }
                  if (engine) {
                    if (op === 'merge') {
                      const ok = engine.mergeGoalBranch(targetBranch, sid);
                      if (!ok) {
                        res.statusCode = 500;
                        res.end(JSON.stringify({ error: `Failed to merge goal branch into ${targetBranch}` }));
                        return { handled: true };
                      }
                    } else if (op === 'discard') {
                      const ok = engine.discardGoalBranch(targetBranch, sid);
                      if (!ok) {
                        res.statusCode = 500;
                        res.end(JSON.stringify({ error: 'Failed to discard goal branch' }));
                        return { handled: true };
                      }
                    }
                    result = engine.getSnapshot(sid);
                  }
                  break;
                }

                case 'templates':
                  res.statusCode = 200;
                  res.end(JSON.stringify({ ok: true, templates: getTemplatesCatalogue() }));
                  return { handled: true };

                case 'kanban_move': {
                  if (engine) {
                    result = engine.handleKanbanCardMove(data, sid);
                    if (!result.ok) res.statusCode = 400;
                  } else {
                    return modeNotSupported('Kanban card moves are only supported in standalone mode');
                  }
                  break;
                }

                case 'kanban_sync': {
                  if (engine) {
                    return (async () => {
                      const resVal = await engine.syncKanban(sid, { ctx });
                      if (!resVal.ok && !resVal.skipped) res.statusCode = 400;
                      return { handled: false, result: resVal };
                    })();
                  } else {
                    return modeNotSupported('Kanban board synchronization is only supported in standalone mode');
                  }
                }

                case 'spawn_subgoal':
                  return spawnSubgoalAction({ data, sid, res, engine, modeNotSupported });
                case 'instantiate_template':
                  return instantiateTemplateAction({ data, res, instantiateTemplate });
                case 'export_release_notes':
                  return exportReleaseNotesAction({ data, sid, res, engine, modeNotSupported });
                case 'notify_telegram':
                  return notifyTelegramAction({ sid, res, engine, ctx, modeNotSupported, dispatchGoalTelegramNotification });
                default:
                  res.statusCode = 400;
                  res.end(JSON.stringify({ error: `Unknown action: ${action}` }));
                  return { handled: true };
              }

  return { handled: false, result };
}
