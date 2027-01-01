## 0.2.58 (2027-01-01)

### Fixed
- Goal start/nudge/resume/intervene no longer crashes the DSH Host on DSH 0.4 (`TypeError: Cannot read properties of undefined (reading 'provider')`): `resumeActiveAgent` delivers prompts through the agent inbox API (`steer()` → `followup()` → `send(message, 'next-turn', true)`) as a well-formed `UserMessage` instead of calling the private `step(prompt)`; empty prompts are a no-op (#274, GitHub #3).
- Added `lib/agent-inbox.js` prompt-message helpers and regression tests for inbox delivery, fallbacks, unsupported agents, and start/nudge/resume actions.

## 0.2.57 (2026-12-27)

### Compatibility
- DSH `0.4.0-rc.1`: `engines.dsh` and DSH `@deepseek-ai/dsh-*` peer ranges extended with `>=0.4.0-rc.1 <0.5.0-0` while preserving 0.2/0.3 support (#272).
- Verified DSH 0.4 runtime/UI contracts and added semver regression coverage.

## [0.2.56] - 2026-12-24

### Added
- Vendored internal dsh-plugin-kit 0.2.0 into lib/kit/ (no runtime package dependency).
- Standard files and scripts/dsh-plugin-check.mjs; npm run check:self.

## 0.2.55 (2026-12-22)

### Fixed
- Updater CLI working directory fallback honors DSH_HOME instead of always using ~/.dsh.

## 0.2.54 (2026-12-22)

### Fixed
- Retrospective section no longer dropped by `completionTokens` ReferenceError (#242).

# Changelog
## 0.2.53 (2026-12-19)

- DSH 0.3 Desktop (#239): one-click updater read/update guards honor the admitted owner Peer from WebServer, accepting shell-forwarded requests without Origin/Referer/Sec-Fetch-Site; legacy loopback/token/header checks remain.
- Tests: added Desktop peer cases.

## 0.2.52 (2026-12-17)

- Fix: ????????? ????? ????????? AddonStore (`dsh-goal-state.json`) ? GoalEngine (`dsh-goal-engine-state.json`); legacy sessions ????????? ???????????, ???????? ???????? ?????????.
- Fix: ????????? ?????????? ReferenceError ? ??????? ? ??????? ???????, ?????????? merge/discard ???????? ?????, ???? ?????????????, SSE refresh ? ??????????? ?? ????? ?????????? ???????????.
- Fix: standalone-??????????? `goal_*` ????????? GoalEngine, `goal_finish` ????????? ????; companion-????? ???????? ? ??????????? ?????????? `GoalService` ? ?????? `goal.id` ??? milestones.
- Fix: ?????????? autoDrive, maxIterations, Smart Progress Guard ? Tool-Failure Breaker; ????????? prompt injection standalone-??????.
- Security: ?????????? ???????? host/loopback ?????? DNS-rebinding, ?????? Plan Mode guard (`git branch`, `find`, ???????? git-?????), cwd ??????????? ? ?????? symlink, ????????? ???????? ??????? ???????.
- Fix: ????????? ?????/???????????/quick launch ??????? ?? ?????? ? ??????; ???????? ???????? ?????????? ??? ??????????? ????; zh-??????? ??????????????? ? en.
- Fix: ?????????? issueBody-??????? milestones, ????? cost-warning ? zh, ??????????? userDirective, release notes ??? ?????? claims, tool schemas ? ???????.
- Docs: README/DESIGN/index/AGENTS ????????? ? ???????????? ? ??????????? ??????????; ?????????? pnpm-lock ??????.
- Tests: ????????? ???????? (238+ ??????), ????????? companion mocks ? ???????? storage/security/cwd/hooks.

## 0.2.51 (2026-12-14)

- Chore (#227): `.worktrees/` добавлен в `.gitignore` — локальные рабочие копии больше не делают `git status` грязным и не попадают в `git add -A`. Канонический checkout содержит только основной worktree; семь старых worktree остались в устаревшем дубликате `dhsplugins/dsh-goal` и не удалялись без отдельного подтверждения владельца.

# Changelog
## 0.2.50 (2026-12-12)

- Fix:  теперь покрывает предрелизы 0.3 явно (`>=0.2.1-rc.2 <0.4.0-0 || >=0.3.0-alpha.1 <0.4.0-0`). Прежний диапазон не включал `0.3.0-rc.1` по правилам semver для prerelease, из-за чего загрузчик dsh 0.3.0-rc.1 отсекал бандл.

## 0.2.49 (2026-12-12)

- Fix:  теперь покрывает предрелизы 0.3 явно (`>=0.2.1-rc.2 <0.4.0-0 || >=0.3.0-alpha.1 <0.4.0-0`). Прежний диапазон не включал `0.3.0-rc.1` по правилам semver для prerelease, из-за чего загрузчик dsh 0.3.0-rc.1 отсекал бандл.

## 0.2.48 (2026-12-12)

- Compat: диапазоны совместимости с ядром расширены до `>=0.2.1-rc.2 <0.4.0-0`, пиры `@deepseek-ai/dsh-*` — `>=0.3.0-alpha.1 <0.4.0-0`. Проверено установкой tgz в чистый профиль dsh 0.3.0-alpha.1.

## 0.2.47

- Fix(logging): серверная половина больше не использует `console.*` — ошибки апдейтера идут через инжектированный `ctx.logger` (`setUpdaterLogger`), поэтому preflight/канон логирования соблюдены (Fixes: #221).

## [0.2.46] - 2026-11-19

### Fixed
- **Updater GET access guard (#215)**:
  - `isTrustedUpdateReadRequest` read `ctx.connection` directly, and Cordis throws `cannot get property "connection" without inject` for an undeclared service. Every `GET /api/dsh-goal/update` therefore ended in the handler's 503 branch.
  - The connection service is now resolved through `ctx.reflect.get('connection', false)` inside a guard that tolerates a throwing getter.
  - Added `test/updater-connection.test.mjs` covering a throwing `connection` getter with and without `reflect`.

## [0.2.45] - 2026-11-19

### Fixed
- **Updater stays available when the manifest is unreadable (#215)**:
  - `status()` no longer fails the whole request when the current version cannot be resolved: it returns `currentVersion: null` and `updateAvailable: false` instead of HTTP 503.
  - Failure details are written to stderr (`console.error`) so they appear in the service journal; the namespaced logger remains for the UI.
  - Added a regression test for a missing manifest.

## [0.2.44] - 2026-11-19

### Fixed
- **Updater manifest resolution (#215)**:
  - `GET /api/dsh-goal/update` returned 503 after activation because `currentVersion()` read `new URL('../package.json', import.meta.url)`, which does not resolve to the installed package under the DSH loader.
  - The version is now resolved through a fallback chain: `manifestPath`, `fileURLToPath(manifestUrl)`, `<profileDir>/node_modules/<pkg>/package.json`, and `createRequire(<profile>/package.json).resolve(...)`.
  - Updater failures are logged through the namespaced `ctx.logger('goal')` instead of an unavailable `.warn` on the logger function.
  - Added `test/updater-manifest.test.mjs` with a temporary profile and an unusable `manifestUrl`.

## [0.2.43] - 2026-11-19

### Fixed
- **Cordis activation on DSH 0.2.2 (#211)**:
  - Removed the direct `ctx.goalEngine` assignment. Cordis 4 refuses to set an undeclared context property (`cannot set property "goalEngine" without provide`), which aborted activation once the inject contract was fixed.
  - `registerTools` now receives the GoalEngine explicitly; the operator and sub-goal tools no longer read `ctx.goalEngine`.
  - Added `test/cordis-activation.test.mjs` with a sealed context and updated the mode-parity test to assert the engine returned by `apply()`.

## [0.2.42] - 2026-11-19

### Fixed
- **Republish after npm staged-publish residue**: 0.2.41 could not be published because npm returned `409 Cannot publish over previously staged version "0.2.41"` while the version was absent from the registry and `npm stage list` was empty (npm/cli#9889). No code changes; the release artifacts are identical to 0.2.41.

## [0.2.41] - 2026-11-19

### Fixed
- **Plugin Activation Contract (#211)**:
  - Restored the Cordis dependency declaration: `inject` is an array of service names. The previous `{ required, optional }` object was read by the loader as two service names, so DSH reported `pending (waiting for services: required, optional)` and the plugin never activated.
  - Optional services (`goals`, `agents`, `tokenMeter`, `approvalGate`, `connection`) remain resolved at runtime through `safeService()`; `standaloneMode` still selects the standalone engine explicitly.
  - Added `test/inject-contract.test.mjs` to pin the array shape and prevent the regression.

## [0.2.40] - 2026-11-17

### Fixed
- **Client Bundle Size Budget & Modularity (#203)**:
  - Enforced client bundle size limits in `scripts/build-client.mjs --check`: warning at >180 KB, failure at >200 KB.
  - Added strict per-fragment line limit check (<600 lines) across all `src/client/*.js` files.
  - Decomposed monolithic UI files into modular views (`src/client/49-modal-details-views.js`, `src/client/69-dock-banner-views.js`), compacted `20-styles.js` and `90-settings-card.js`. All 14 client fragments are now strictly below 570 lines (total lines reduced from 6,479 to 4,253).
- **Design Token Consistency & Automated Audit (#202)**:
  - Eliminated non-canonical token references (`--dsw-alias-state-brand-primary`, `--dsw-alias-state-danger-primary`, `--dsw-alias-text-primary`, `--dsw-alias-bg-sunken`, etc.) in favor of canonical DSH design tokens (`--dsw-alias-brand-primary`, `--dsw-alias-state-error-primary`, `--dsw-alias-label-primary`, `--dsw-alias-bg-layer-1/2/3`).
  - Added automated token validation in `scripts/build-client.mjs --check` ensuring all `--dsw-alias-*` tokens adhere to the canonical DSH theme token specification.
- **Modernized Design Contract & Tool Documentation (#197)**:
  - Updated `docs/design/DESIGN.md`: reordered §2.3 (Settings Card) before §2.4 (Acceptance Gate); updated slot registrations to modern `plugins.item` and `plugins.row.config` (`pkg#rowId`), noting retirement of obsolete `settings.plugin.item`.
  - Fully documented all 7 registered model tools (`goal_milestones`, `goal_checklist`, `goal_set_milestones`, `goal_update_progress`, `goal_finish`, `goal_ask_operator`, `goal_spawn_subgoal`).
  - Added hygiene test in `test/repository-hygiene.test.mjs` verifying complete tool documentation and slot modernization.
- **Multilingual Design Specification (#198)**:
  - Authored comprehensive multilingual design documentation across English (`docs/design/DESIGN.md`), Russian (`docs/design/DESIGN.ru.md`), and Chinese (`docs/design/DESIGN.zh.md`).
  - Linked design documentation from `README.md`, `README.ru.md`, and `README.zh.md`.
  - Added automated hygiene test in `test/repository-hygiene.test.mjs` verifying existence and content integrity of all three language versions.

## [0.2.39] - 2026-11-17

### Fixed
- **Updater API Access Guard & Host Privacy (#205)**:
  - Guarded `GET/HEAD /api/dsh-goal/update` with `isTrustedUpdateReadRequest(req, ctx)`: fail-closed 403 Forbidden on untrusted LAN/cross-site requests without connection authentication or `DSH_GOAL_AUTH_TOKEN`.
  - Stripped `profileName` from update status responses to prevent leaking internal directory structures and profile identifiers.
- **Optional Companion Peer Dependencies (#204)**:
  - Declared `@deepseek-ai/dsh-goal: ^0.1.7-rc.2 || ^0.2.0-rc.1` and `@deepseek-ai/dsh-token-meter: ^0.1.7-rc.2 || ^0.2.0-rc.1` in `peerDependencies` with `peerDependenciesMeta.*.optional: true` to resolve package manager warnings.
  - Added startup diagnostic logs indicating active mode (`companion`, `standalone`, or `standalone fallback`) and token meter presence.
- **Dynamic Version Placeholder in Settings Card (#201)**:
  - Replaced hardcoded version literal `v0.2.12` with placeholder `v…` in `src/client/90-settings-card.js`.
  - Prevented premature rendering of the "Up to date" checkmark badge before receiving the verified version payload from the update endpoint.
- **Companion Mode Lifecycle Parity & Test Suite (#196)**:
  - Implemented companion lifecycle handlers in `lib/routes-actions.js` for `start` (with `initCompanionMilestones`), `pause` (`goalsService.block`), `resume` (`goalsService.update`), `cancel` (`goalsService.complete`), `nudge` (`resumeActiveAgent`), and `clear`.
  - Fixed `MilestoneManager.completeMilestone` to assign `m.status = "completed"` alongside `m.completed = true` for visual status parity.
  - Added comprehensive end-to-end companion execution test suite (`test/mode-parity-companion.test.mjs`).

## [0.2.38] - 2026-11-17

### Fixed
- **Budget Extension Crash (#193)**:
  - Resolved runtime TypeError on "+50k Tokens & Resume" button click by implementing `extendBudget(goalId, addTokens)` on `TokenBudgetGuard`.
  - Added logic to unblock throttled/warned goals so executions continue smoothly upon budget extension.
- **Milestone Checklist Toggle Crash in Companion Mode (#192)**:
  - Added `toggleChecklistItem(goalId, milestoneId, index, done)` to `MilestoneManager` for safe checklist mutation when running alongside native `ctx.goals`.
  - Prevented array index out-of-bounds exceptions when updating checklist items.
- **Deterministic Mode Selection (#191)**:
  - Added explicit `standaloneMode` boolean configuration flag to plugin schema and apply settings.
  - Formalized runtime mode detection: uses native companion mode when `ctx.goals` is available unless `standaloneMode` is explicitly set to true.
- **Companion Mode Graceful Degradation (#194)**:
  - Replaced misleading fake `{ ok: true }` responses for standalone-only actions (Plan Mode transitions, sub-goal spawning, kanban synchronization, release notes export) with HTTP 501 `Not Implemented` and code `MODE_NOT_SUPPORTED`.
  - Dynamically hide unsupported action buttons (Release Notes, Telegram) in client modal when running in companion mode.
  - Documented complete companion mode vs standalone mode feature matrix in `docs/design/DESIGN.md`.

## [0.2.37] - 2026-11-16

### Fixed
- **Cosmokit Dependency Skew & Cross-Platform Line Endings (#195)**:
  - Added `@deepseek-ai/cosmokit: ^1.9.0` to `devDependencies` to prevent npm hoisting older cosmokit 1.8.6 (from webserver subdependencies) which lacked `createVolatile`.
  - Added `.gitattributes` to enforce LF line endings (`* text=auto eol=lf`) and resolved CRLF line-ending mismatches on Windows clean clones.
- **Untrack Internal Planning Documents (#199)**:
  - Untracked `.planning/*` from git index and ignored in `.gitignore`.
  - Updated repository hygiene test suite (`test/repository-hygiene.test.mjs`) to verify `.planning/` remains ignored and uncommitted.
- **In-Memory Storage Isolation & Samba Artifact Prevention (#200)**:
  - Added explicit `:memory:` check in `EngineStore` (`lib/engine-store.js`) constructor and persistence methods (`setStoragePath`, `loadStateFromDisk`, `scheduleSave`, `writeStateToDiskSync`).
  - Prevented test suites using `:memory:` storage from writing literal `:memory:` files to the working directory, eliminating Samba NTFS name-mangled artifacts (`_TXIHS~I`).
  - Added `:memory:` and `_TXIHS*` to `.gitignore`.
- **Deduplication of Gitea Issue Labels (#206)**:
  - Consolidated duplicated labels in Gitea repository: migrated issues from duplicate IDs to canonical labels `type/security` (ID 2646) and `type/tech-debt` (ID 2309), followed by cleanup of redundant labels.

## [0.2.36] - 2026-11-12

### Fixed
- **Unified Route Access Guard & Dead Export Cleanup (#188)**:
  - Connected `isTrustedCaller` into central route access guard `verifyRouteAccess(req, res, ctx)` across all endpoints (`/events`, `/templates`, `/state`, `/diff`, `/action`).
  - Added support for service token authentication via `DSH_GOAL_AUTH_TOKEN` (`x-dsh-auth-token` and `Authorization: Bearer <token>`).
  - Added route-level integration tests covering token authentication and access control in `test/security-sanitization-batch.test.mjs`.
- **Domain Decomposition of Routes & Async Error Observability (#189)**:
  - Decomposed `lib/routes.js` from 1014 down to 544 lines by extracting the 24 POST action handlers into `lib/routes-actions.js`.
  - Preserved synchronous dispatch latency for standard actions and Promise resolution for background jobs (`kanban_sync`, `notify_telegram`).
  - Replaced silent `.catch(() => {})` handlers in `lib/goal-engine.js` with structured warning logs via `ctx.logger.warn`.
  - Maintained `lib/goal-engine.js` line count at 595 lines (below the 600-line audit limit).
  - Updated design specification in `docs/design/DESIGN.md` (Sections 5.1 and 17).

## [0.2.35] - 2026-11-10

### Fixed
- **Fail-Closed Loopback & LAN Proxy Authorization (#186)**:
  - Enforced authoritative DSH core authentication gate (`connection.requestRejection`) prior to any loopback caller admission in `lib/routes.js`.
  - Blocked unauthenticated access to `/state`, `/events`, `/templates`, and `/action` for loopback requests and traffic proxied via `dsh-lanmode`.
  - Maintained loopback fallback admission strictly for environments where connection service is physically absent (offline CLI, test runners).
  - Added security regression tests verifying 401/403 rejection on loopback sockets when rejected by core connection service.
- **Dependency Reproducibility & Peer Range Verification (#184)**:
  - Added `semver: "^7.8.6"` to `devDependencies` in `package.json`.
  - Generated and committed `package-lock.json` (lockfileVersion 3), enabling `npm ci` and clean-clone verification with 0 vulnerabilities in `npm audit`.
  - Updated repository hygiene test suite to enforce presence of `package-lock.json`.
- **Deduplication and Canonical Assembly of HITL Operator Prompts (#185)**:
  - Connected `answer_operator` action in `lib/routes.js` to canonical `formatOperatorAnswerPrompt(goal, detectedLang)` in `lib/engine-operator-query.js`.
  - Eliminated dead export and redundant test baggage by removing obsolete `formatGoalStartPrompt` from `lib/engine-prompt.js`.
  - Added route integration tests in `test/hitl-operator.test.mjs`.

## [0.2.34] - 2026-11-05

### Fixed
- **Terminal State Guard for Desktop Notifications (#182)**:
  - Restricted HTML5 Desktop Notifications (`new Notification`) in `GoalTopBanner` exclusively to terminal states (`COMPLETED` or `FAILED`).
  - Fixed false-positive `⚠️ Goal Failed undefined ()` notification popping up on desktop whenever DSH is started or restarted.
  - Added safe fallback for missing goal title and formatted duration.
  - Ensured SSE and REST `/dsh-goal/state` fallback responses supply explicit `state: 'IDLE'` and `title: ''` before engine initialization.
  - Added unit test suite `test/desktop-notification.test.mjs` verifying notification gate logic and state transitions.

## [0.2.33] - 2026-10-22

### Added
- **Real-Time Financial Cost Meter (#169)**:
  - Added dedicated domain module `lib/engine-cost-meter.js` with comprehensive model rate catalog (`DEFAULT_MODEL_RATES`) and prefix resolution.
  - Implemented `calculateCost`, `formatCurrency`, and per-turn monetary token accumulation (`updateGoalCostUsage`).
  - Added configurable financial budget limits (`maxCostBudget`) and proactive warning thresholds (`costWarningThreshold`).
  - Automated safety circuit breaker: soft-pauses goal execution when financial budget is exceeded, preventing unintended API spend.
  - Added real-time cost stat pill (`💰 $X.XX`) and limit badge (`🚨 Cost Limit`) in client dock banner and modal summary metrics.
  - Added warning injections in prompt (`lib/engine-prompt.js`).
- **Standardized Release Notes & Telegram Gateway (#171)**:
  - Added dedicated domain module `lib/engine-release-notes.js` with Conventional Changelog Markdown generation (`generateReleaseNotes`).
  - Integrated asynchronous completion digest delivery via Cordis `messengerGateway` (`dispatchGoalTelegramNotification`).
  - Added `export_release_notes` and `notify_telegram` REST actions to `POST /dsh-goal/action`.
  - Added interactive 'Copy Release Notes' and 'Send to Telegram' buttons in modal details footer.
- **Unit Test Suites**:
  - `test/cost-meter.test.mjs` (rate resolution, exact pricing, currency formatting, budget warnings, safety pauses).
  - `test/release-notes-notifications.test.mjs` (Markdown generation, delivery via mock gateway, safe degradation).

## [0.2.32] - 2026-10-22

### Added
- **Milestone Context Compaction (#167)**:
  - Added dedicated domain module `lib/engine-compaction.js` with structured milestone summarization.
  - Automatically generates high-density summaries for completed milestones (outcomes, notes, subtask completion metrics, verification gates).
  - Separates active prompt injection into a condensed `[COMPACTED MILESTONES HISTORY]` block, cutting LLM context token overhead by >40% on multi-milestone goals.
  - Preserves stable original milestone numbering in active work plan.
  - Added visual `⚡ Compacted` badge in `GoalDetailsModal` with hover summary.
- **Hierarchical Recursive Sub-goals (#170)**:
  - Added dedicated domain module `lib/engine-subgoals.js` supporting nested sub-goal execution trees.
  - Registered model tool `goal_spawn_subgoal` with dedicated iteration budget and optional context inheritance.
  - Strictly isolated execution counters (iterations, stalls, tool failure circuit breakers, and token budgets).
  - Clean lifecycle synchronization: upon child completion, deliverables, artifacts, and execution logs return to the parent goal.
  - Added multi-level breadcrumbs navigation `Parent / Sub-goal` and `🌱 Sub-goal` badge in `GoalTopBanner`.
  - Added interactive `🌳 Sub-goals` tab in `GoalDetailsModal`.
- **Unit Test Suites**:
  - `test/milestone-compaction.test.mjs` (compaction generation, prompt injection, and >40% context savings verification).
  - `test/recursive-subgoals.test.mjs` (lifecycle, isolation of counters, deliverables sync, tool execution, and breadcrumbs).


## 0.2.31

### Added (Snapshot Diff Visualizer in UI & 2-Way Kanban Sync #168, #164)
- **Interactive Snapshot Diff Visualizer in UI (#168)**: Added `GET /dsh-goal/diff` endpoint with structured git patch breakdown (`stats`, `files`, `diff`, `truncated`). Secured with ref validation (`isValidGitRef`) and directory confinement (`getSafeCwd`).
- **Interactive Changes / Diff Tab in `GoalDetailsModal` (#168)**: Added dedicated tab bar `[📋 Plan & Overview]` and `[🔍 Changes / Diff]`, diff summary header with base-to-target branch indicators, additions/deletions counters, per-file filter chips, and highlighted diff viewer with DSH design tokens.
- **Bidirectional Kanban Sync with `@goodandready/dsh-kanban` (#164)**: Integrated goal milestones with Kanban board tasks via `lib/engine-kanban-sync.js`. Mapped statuses: `pending` ⇄ `todo`, `in_progress` ⇄ `in_progress`, `completed` ⇄ `done`.
- **Reactive & Inbound Synchronization (#164)**: Milestone updates in `GoalEngine` automatically update kanban card columns. Inbound movements on the Kanban board (`POST /dsh-goal/action` with `action: kanban_move`) update goal milestones in real-time.
- **Graceful Safe Degradation (#164)**: Continues smooth standalone operation when `dsh-kanban` is not installed.
- **Comprehensive Unit & Integration Test Suites (#168, #164)**: Added `test/snapshot-diff.test.mjs` and `test/kanban-sync.test.mjs` (180 tests passing, 0 failures, `lib/goal-engine.js` < 600 line threshold strictly maintained at 594 lines, zero Cyrillic in source files).

## 0.2.30

### Added (Interactive HITL Operator Tool & Parameterized Quick Launch Templates #165, #166)
- **Interactive Human-in-the-Loop Operator Tool (`goal_ask_operator`) (#166)**: Enables autonomous agents to ask structured clarification questions (`question`, `options`, `is_blocking`) when encountering architectural blockers or ambiguous specs. The goal enters a soft-paused state (`waitingForOperator: true`, `GoalState.PAUSED`) without burning token turns or iteration limits.
- **Interactive Operator Card in UI (`GoalTopBanner`) (#166)**: Renders a dedicated query card with the question, single-click option buttons, and a text input for freeform answers. The compact dock pill indicates `❓ Input Needed`.
- **Operator Decision Injected into Agent Context (#166)**: Submitting the answer via `POST /dsh-goal/action` (`action: 'answer_operator'`) resumes execution and injects `[OPERATOR RESPONSE TO YOUR QUERY]` into the model's next prompt turn.
- **Parameterized Quick Launch Templates with Dynamic Variables (#165)**: Enhanced `QUICK_LAUNCH_TEMPLATES` with schema variables (`variables: [{ id, label, placeholder, required }]`) across all 10 engineering scenarios (`Fix Bug`, `Refactor`, `Tests`, `Review`, `Feature`, `Security`, etc.).
- **Dynamic Variable Form in `QuickLaunchModal` (#165)**: Clicking a template chip reveals inline parameter fields, formatting the goal prompt dynamically with `formatTemplateVariables` in real time.
- **Comprehensive Unit & Integration Test Suites (#165, #166)**: Added `test/hitl-operator.test.mjs` and `test/quicklaunch-variables.test.mjs` (168 tests passing with 0 failures, `lib/goal-engine.js` < 600 lines threshold strictly maintained at 586 lines, zero Cyrillic in source files).

## 0.2.29

### Fixed & Hardened (Critical Security: Verification Environment & Direct Execution Gate #176)
- **Environment Variable Sanitization (`sanitizeVerificationEnv`) (#176)**: Child processes spawned by milestone acceptance verification commands now execute with an isolated, stripped environment. Host credentials, API keys, private tokens, passwords, and sensitive platform secrets (`*_KEY`, `*_TOKEN`, `*_SECRET`, `*_PASSWORD`, `*_AUTH`, `*_PRIVATE`, `GITEA_*`, `DEEPSEEK_*`, `OPENAI_*`) are completely scrubbed; only a strict minimal allowlist (`PATH`, `HOME`, `LANG`, `LC_*`, `TMPDIR`, `TERM`, `NODE_ENV`) is preserved.
- **Direct Binary Execution Boundary (`parseCommandArgv` + `shell: false`) (#176)**: Replaced `shell: true` child execution with direct execve spawning (`shell: false`). Command strings are parsed into executable binaries and argument arrays respecting quotes, entirely eliminating shell metacharacter expansion and subshell injection.
- **Strict Command Chaining & Binary Blacklist Validation (`validateVerificationCommand`) (#176)**: Rejected shell chaining and substitution operators (`;`, `&&`, `||`, `|`, `` ` ``, `$()`). Blacklisted destructive and exfiltration utilities (`curl`, `wget`, `nc`, `rm`, `mkfs`, `sudo`, `bash`, `sh`, `python*`, etc.). Validated at definition time (`goal_milestones`, `goal_set_milestones`, `goal_update_progress`) and execution time.
- **Operator Approval Seam Integration (#176)**: Integrated with `approvalGate` / `checkApproval` seam, denying or gating verification commands that require human operator confirmation before execution.
- **Comprehensive Unit & Security Test Suites (#176)**: Added 4 extensive test suites in `test/acceptance-gate.test.mjs` verifying secret scrubbing, chaining operator rejection, approval seam integration, and tool validation. Maintained 159 passing tests with 0 failures and preserved `lib/goal-engine.js < 600` line threshold.

## 0.2.28

### Added (Acceptance Gate / Critic Verification #163)
- **Automated Milestone Verification Engine (`lib/engine-verification.js`) (#163)**: Safe execution runner executing verification commands in confined `safeCwd` with a 30s timeout and 1MB buffer limit, returning structured output diagnostics.
- **Milestone Definition Gate (`verificationCommand`) (#163)**: Milestones now support an optional `verificationCommand` string (e.g. `npm test`, `pytest`, linter or build commands).
- **Atomic Critic Verification Gate in GoalEngine & MilestoneManager (#163)**: When an agent attempts to mark a milestone as completed (`goal_milestones action: 'complete'` or `goal_update_progress status: 'completed'`), the verification command is executed automatically. If verification fails (`exitCode !== 0` or timeout), milestone completion is blocked, the milestone remains open, `target.verificationError` is recorded, and diagnostic feedback is returned to the agent. Git snapshots and issue checklist synchronization only proceed upon passing (exit code 0).
- **Client UI Gate Badge & Error Display (#163)**: Added `🛡️ <command>` verification gate chip badge in `GoalDetailsModal` and styled diagnostic failure error warning blocks (`.dsh-goal-gate-badge`, `.dsh-goal-gate-error`) using native DSH design tokens.
- **Comprehensive Test Suite (#163)**: Added `test/acceptance-gate.test.mjs` with 5 extensive test suites covering execution outcomes, timeouts, state transitions, tool rejection feedback, and snapshot integrity (155 passing tests).

## 0.2.27

### Added (Two-Phase Goal Execution: Plan Mode ⇄ Act Mode #162)
- **Goal Engine Two-Phase Lifecycle (#162)**: Added `GoalMode.PLAN ('plan')` and `GoalMode.ACT ('act')` states and `GoalState.PLANNING`. Goals can be initialized in `plan` or `act` mode via `options.mode`.
- **Tool Execution Guard in Plan Mode (#162)**: Implemented `lib/tool-guard.js` restricting file-mutating operations (`write_to_file`, `replace_file_content`, `edit_file`, `apply_diff` and mutating shell commands) during the planning phase. Read-only inspection tools (`view_file`, `search_web`, `read_url_content`, `grep`, `glob`, `find`), planning tools (`goal_milestones`, `goal_checklist`, `get_goal`), and non-mutating terminal inspection are permitted.
- **REST API Actions (#162)**: Extended `POST /dsh-goal/action` with `set_mode` (`{ mode: 'plan' | 'act' }`) and `approve_plan`. Approving a plan seamlessly switches the goal to `GoalMode.ACT` / `GoalState.RUNNING` and resumes the agent with a confirmation prompt.
- **Client UI Plan Mode Badges & Controls (#162)**: Added `dsh-goal-badge-plan` in sticky banner and compact pill dock; added primary «Approve & Execute» / «批准并执行» button; added planning phase notice banner in `GoalDetailsModal`; added mode toggle (`Act Mode` / `Plan Mode`) in `QuickLaunchModal`. Pure DSH tokens used with zero hardcoded colors.
- **Testing & Verification (#162)**: Added 12 unit and integration tests in `test/plan-act-mode.test.mjs`; all 150 tests in suite pass 100%.

## 0.2.26

### Fixed & Hardened (Critical Security Hotfix: Connection Authentication & Fail-Closed Boundary)
- **Canonical DSH Connection Authentication Gate (#172)**: Integrated `ctx.connection.requestRejection(req)` in `getRequestRejection` across all plugin HTTP and SSE endpoints (`/dsh-goal/events`, `/dsh-goal/templates`, `/dsh-goal/state`, `/dsh-goal/action`), delegating session authentication to DSH core's authoritative cookie session engine.
- **Fail-Closed LAN Authentication Boundary (#172)**: Eliminated unauthenticated LAN access shortcut. Unauthenticated remote LAN callers lacking valid DSH browser session or explicit auth token are rejected fail-closed with HTTP `401 Unauthorized` or `403 Forbidden`, preventing unauthorized goal reading and autonomous agent prompt injection.
- **Loopback & Token Exemption Preservation (#172)**: Retained loopback peer validation (`127.0.0.1`, `::1`) for local CLI monitoring and deployment verification (`deploy.sh verify web`); preserved explicit auth token support (`x-dsh-auth-token` and `Authorization: Bearer <token>`).
- **CSRF & DNS Rebinding Secondary Defense (#172)**: Maintained secondary CSRF defense (`sec-fetch-site` cross-site rejection, matching `Origin`/`Host`) and strict private host validation (`isTrustedHost`).
- **Design Contract & Security Suite (#172)**: Updated `docs/design/DESIGN.md` Section 5.1 and expanded test suites (`test/security-sanitization-batch.test.mjs`, `test/security-v028.test.mjs`, `test/v0211-fixes.test.mjs`) to 100% pass across all 138 tests.

## 0.2.25

### Fixed & Hardened (Security & DNS Rebinding Guard)
- **DNS Rebinding & WAN Client Protection (#160)**: Added `isTrustedHost` helper verifying hostnames and IP addresses against local loopback, RFC1918 private subnets (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`), and local domains (`.local`, `.lan`, `localhost`).
- **Caller Trust Verification Hardening (#160)**: Enforced `isTrustedHost` across `remoteAddress`, `Host`, and parsed `Origin`/`Referer` in `lib/routes.js`. External WAN IPs and public domain names (such as `evil.com` resolving to internal IP) are rejected fail-closed (`403 Forbidden`).
- **Security Architecture Contract (#160)**: Updated `docs/design/DESIGN.md` section 5.1 detailing DNS rebinding protection and WAN IP filtering.
- **Security Regression Suite (#160)**: Added test cases in `test/security-sanitization-batch.test.mjs` verifying `isTrustedHost` across IP subnets, loopback formats, and blocking simulated DNS rebinding attacks.

## 0.2.24

### Fixed & Hardened (Git Branch Checkout Regression & Settings Coverage)
- **Git Branch Merge & Discard Checkout Fix (#157)**: Removed erroneous `--` before `targetBranch` in `git checkout <targetBranch>` inside `mergeGoalBranch` and `discardGoalBranch` (`lib/engine-git-branch.js`), resolving pathspec exit code 1 failure; forwarded `allowedRoots` to `isGitRepository` and `getSafeCwd` and eliminated `DEP0187` deprecation warnings.
- **Git Branch Positive Lifecycle Suite (#157)**: Added `test/git-branch-lifecycle.test.mjs` verifying branch creation, commit, merge into `main`, and branch discard on a real temporary Git repository.
- **Settings Form Logic Test Suite (#158, #145)**: Restored `test/card-form.test.mjs` testing `src/client/80-settings-logic.js` across all 10 canonical settings fields (`DEFAULT_SETTINGS`, `parseNumberField`, `getFieldStatus`, `computeSavePlan`).
- **LAN Caller Trust & Auth Token Support (#158, #148)**: Added optional `authToken` (`DSH_GOAL_AUTH_TOKEN` / `x-dsh-auth-token` / `Authorization: Bearer`) support to `isTrustedCaller` in `lib/routes.js`, documented the LAN same-origin operator UI security trade-off in `docs/design/DESIGN.md`, and expanded `test/security-sanitization-batch.test.mjs`.

## 0.2.23

### Changed & Decomposed (Client Architecture & Modularity Batch)
- **Monolithic client.js Decomposition (#150)**: Decomposed 5,311-line monolithic `lib/client.js` into 12 single-responsibility modules in `src/client/` (`00-header.js`, `10-icons.js`, `20-styles.js`, `30-audio.js`, `40-reports.js`, `50-modal-details.js`, `60-modal-quicklaunch.js`, `70-dock-banner.js`, `80-settings-logic.js`, `90-settings-card.js`, `100-locales.js`, `110-slots-registration.js`).
- **Client Build & Drift Verification (#150)**: Added `scripts/build-client.mjs` supporting `--check` mode to enforce zero drift between fragments and bundle; added `npm run build:client` and wired drift check into `npm test` and `deploy.sh check`.
- **Client Build Regression Suite**: Added `test/client-build.test.mjs` asserting 100% byte-for-byte fidelity and build script functionality.

## 0.2.22

### Fixed & Cleaned (Repository Hygiene & Dead Code Removal Batch)
- **Peer Dependencies Clean-up (#149)**: Purged self-referencing @deepseek-ai/dsh-goal from peerDependencies and removed its peerDependenciesMeta entry; eliminated redundant schemastery entry from dependencies.
- **Dead Code Elimination (#131, #147)**: Deleted unused legacy modules lib/command-handler.js and lib/card-form-state.js, along with obsolete tests; relocated formatGoalStartPrompt helper into lib/engine-prompt.js.
- **DEV Navigation & Tooling Standards (#151)**: Added AGENTS.md, deploy.sh, and index.md complying with DEV workspace standards; moved root planning files (findings.md, progress.md, task_plan.md) into .planning/151-repo-hygiene/.
- **Hygiene Regression Suite**: Added automated tests asserting manifest structure, absence of dead files, and root file compliance.

## 0.2.21

### Fixed & Hardened (Core Runtime Logic & Engine Integrity Batch)
- **Autonomous Prompt-Contract Tools (#127)**: Registered prompt-contract aliases goal_set_milestones, goal_update_progress, and goal_finish alongside goal_milestones and goal_checklist, aligning tool definitions with model steering prompts.
- **Milestone Issue Sync Target (#129, #139)**: Corrected syncMilestoneWithIssue invocation in lib/milestone-manager.js to pass { issueRef, cwd } and milestone object m; added warning logger instead of empty catch in lib/goal-engine.js.
- **Agent Control Wiring (#130)**: Implemented stopRunningAgents and resumeActiveAgent callbacks and sessionAgents tracking in lib/index.js, wiring them into registerRoutes for proper /action pause/clear handling.
- **Dynamic Config Updating (#132)**: Updated GoalEngine.updateConfig to support defaultMaxIterations and maxIterations from boxed/unboxed values; unwrapped volatile boxes in constructor and startGoal.
- **Retrospective Start Commit & Ref Validation (#133)**: Corrected property access to goal.gitStartCommit in lib/engine-retrospective.js, validated ref with isValidGitRef, and added -- before git diff refs.
- **Event Loop Debounce Timers (#134)**: Fixed saveTimer unref pattern in lib/engine-store.js and lib/addon-store.js to ensure unreferenced timers do not hold the event loop while properly resetting state.
- **State Growth Boundaries (#135)**: Added removeGoalData(goalId) and auto-pruning to lib/addon-store.js; capped goal.nudges to max 50 items in lib/engine-sessions.js.
- **Report Addon Data & Attribution (#136, #143)**: Forwarded addonData in saveGoalArtifact and saveGoalReportFile in lib/engine-reports.js so milestones/snapshots are included in reports; updated report GitHub URL to https://github.com/goodandready/dsh-goal.
- **Milestone Status Validation (#137)**: Added validation in lib/engine-milestones.js and lib/goal-engine.js so invalid milestone statuses are rejected and return false.
- **Engine Logger Initialization (#138)**: Assigned this.logger = options.logger || console in GoalEngine constructor and passed logger from lib/index.js.
- **Safe Legacy State Migration (#140)**: Fixed migrateLegacyState in lib/addon-store.js to only stamp _migratedToAddon and write when migratedAny === true; corrected legacyStatePath in lib/index.js.
- **Active Milestone Prompt Next List (#141)**: Updated lib/milestone-manager.js to render only uncompletedChecklist under Next items.
- **Tool Definition Cleanup (#142)**: Removed redundant handler: property from lib/tools.js. Kept turn/end lifecycle hook in lib/index.js.

## 0.2.19

### Fixed & Hardened (Security & Sanitization Batch)
- **Credential Path & Host Sanitation (#120, #126)**: Purged hardcoded developer credentials path (`/mnt/external/...`) and default internal port `3005` from `lib/engine-issue-sync.js`; credentials and baseUrl are now resolved strictly via environment variables or explicit options; removed fallback default repository name.
- **Fail-Closed Caller Trust & Anti-Spoofing (#122, #144, #148)**: Hardened `isTrustedCaller` in `lib/routes.js` to reject non-browser LAN clients spoofing Origin/Host headers without browser `Sec-Fetch-Site: same-origin`; requests permitted strictly for loopback clients or verified same-origin browser operator UI.
- **Git Ref & Branch Sanitization (#123)**: Added `isValidGitRef` to reject flag injection (`-f`, `--upload-pack`), path traversal (`..`), and invalid characters in git operations; added `isValidGitRef` check to `branch_action` HTTP route (`400 Bad Request`); added `--` separator before refs in git commands.
- **Working Directory Confinement & Tool Milestone Signature (#124, #128)**: Enforced safe cwd resolution via `getSafeCwd` across goal-start, tools, and git branch helpers; corrected `completeMilestone` invocation in `lib/tools.js` to pass `notes` and `workspaceRoot` as distinct arguments.
- **Safe Milestone Checkpoints (#125)**: Replaced `git add -A` with `git add -u` in `lib/engine-reports.js` to prevent staging untracked files or secrets; purged banned `--no-verify` flag from milestone checkpoint commits.

## 0.2.18

### Fixed & Hardened (Settings Data Loss & Schemastery Volatile Batch)
- **Volatile Schema Data Loss (#117)**: Added runtime polyfill fallback for `Schema.prototype.volatile` and defensive config unwrapping, preventing DSH 0.2 from silently dropping plugin settings.
- **Schemastery Boxed Objects unwrapping (#121)**: Sanitized boxed Schemastery primitives at runtime entry and inside `applySettings`, preventing boolean flags from forcing true and numbers from remaining boxed objects.
- **Settings Save Plan Coverage (#145)**: Synchronized `computeSavePlan` and `getFieldStatus` across all 9 plugin configuration keys (`maxTokenBudget`, `budgetWarningThreshold`, `autoCheckpointOnMilestone`, etc.) so client configuration updates apply cleanly.
- **Card Form State Synchronization (#146)**: Unified form definitions between `lib/card-form-state.js` and `lib/client.js`, eliminating duplicate and diverging state management logic.

## 0.2.15

### Fixed
- **Peer gate on DSH 0.2.0-rc.1** (#58): DSH skips a profile bundle whose `peerDependencies` exclude the running version, so this plugin was absent from the profile with no error in the UI. Every `@deepseek-ai/dsh-*` peer now names both the 0.1.7-rc.2 and 0.2.0-rc.1 lines, because semver does not admit a prerelease of the next minor into a range that does not name it.

Notable changes to `@goodandready/dsh-goal`.

## 0.2.13

### Changed & Refactored (Core Goal Addon Transformation - #113)
- **Native Core Goal Addon**: Transformed from standalone duplicate goal engine into an advanced companion addon over DeepSeek Harness native GoalService (`@deepseek-ai/dsh-goal`, `ctx.goals`).
- **Conflict Resolution**: Purged conflicting tools (`create_goal`, `get_goal`, `update_goal`) and duplicate `/goal` command registration, delegating goal lifecycle to core `dsh-command-goal` and `GoalBar`.
- **Addon Model Tools**: Registered specialized tools `goal_milestones` (`list`, `set`, `add`, `complete`) and `goal_checklist` (`toggle`).
- **Token Budget Guard**: Real-time token monitoring via `ctx.tokenMeter` with 80% threshold warnings and automatic blocking via `ctx.goals.block(agent, ref, { code: 'budget', message })`.
- **Milestones & Checklists**: Stored by `goalId` in dedicated `AddonStore` with milestone prompt injection via `agent/pre-step` waterfall listener.
- **Git Snapshots & Rollback**: Automatic commit/tag checkpoints upon milestone completion with confined path rollback.
- **Retrospective Reports**: Automatic export of structured markdown execution summaries to `.dsh/goals/<timestamp>-<slug>.md` on goal completion or clear.

## 0.2.12

### Fixed & Hardened (Deep Audit Release)
- **UI Render Crash Prevention (Fixes #97)**: Defined `formatElapsed` helper function in `lib/client.js` to format live elapsed execution seconds, preventing `ReferenceError: formatElapsed is not defined` during dock bar rendering.
- **Default Storage Path & Persistence Isolation (Fixes #98)**: Corrected default storage path fallback logic in `lib/index.js` so default schema configurations preserve disk state persistence in `~/.dsh/dsh-goal-state.json`, while isolating automated test runs from production state files.
- **Cordis Lifecycle Effect Cleanup for Auto-Updater (Fixes #99)**: Wrapped `registerPluginUpdater` route registration inside `ctx.effect` to ensure the update endpoint is cleanly unregistered on plugin reload or disposal.
- **Goal Templates Drawer UI & API Integration (Fixes #100)**: Connected the backend `GOAL_TEMPLATES` catalogue (`GET /dsh-goal/templates`) and `POST /dsh-goal/action` (`instantiate_template`) to an expandable Engineering Templates drawer in `QuickLaunchModal`.
- **Automatic Issue Checklist Parsing for Milestones (Fixes #101)**: Integrated `parseIssueChecklist` in `GoalEngine.startGoal` so starting goals referencing issue markdown automatically parses task lists (`- [ ]` / `- [x]`) into initial milestones.
- **Canonical Cordis Logger Migration (Fixes #102)**: Replaced 13 raw `console.warn` / `console.error` calls across `lib/` modules with `ctx.logger('goal')`, complying with DSH logging standards and log rotation.
- **HTTP 405 Method Not Allowed Conformance (Fixes #103)**: Added RFC 9110 compliant method validation with `Allow` header on `/dsh-goal/*` endpoints, returning HTTP 405 instead of masking as HTTP 404.
- **Settings Card Dynamic Version Resolution (Fixes #104)**: Purged hardcoded legacy fallback version `'0.2.3'` from settings state in `lib/client.js`, dynamically resolving live package version.

## 0.2.11

### Security & Hardening
- **Origin-Guarded Routes & SSE Stream (Fixes #78)**: Eliminated forgeable `Sec-Fetch-Site` trust on non-loopback requests. Protected `GET /dsh-goal/events` (SSE), `GET /dsh-goal/state`, and `GET /dsh-goal/templates` with `isTrustedCaller`, ensuring non-loopback callers must present matching `Origin` or `Referer` headers.
- **Strict Workspace Confinement on Start (Fixes #79)**: Validated `data.cwd` in `action === 'start'` against trusted roots (`process.cwd()` and `DSH_WORKSPACE_ROOT`), returning HTTP 400 for unconfined directories. Removed self-referential allowlist propagation from `sessionGoal.cwd`.

### Fixed & Improved
- **Core Tools and Prompt Section Lifecycle Restoration (Fixes #94)**: Snapshotted displaced core DSH tools (`get_goal`, `create_goal`, `update_goal`) and system prompt section (`tool:goal`). Restores original definitions back to global registries upon plugin disposal or hot reloading.
- **Active Issue Checklist Sync via Gitea/GitHub API (Fixes #87)**: Implemented active synchronization (`syncMilestoneWithIssue`) updating issue body task lists (`- [x]`) upon milestone completion via Gitea REST API using token credentials.
- **Settings Scope Dynamic Merging on DSH 0.1.7 (Fixes #63)**: Added support for `writable` and `ready` settings snapshot states, dynamically merging live settings without dropping custom fields.
- **Official Public GitHub Release Automation (Fixes #95)**: Published official GitHub releases matching npm distribution.

## 0.2.10

### Added
- **Pause & Intervene (#83)**: Human-in-the-loop steering while goal is paused. Operators can inject directives (`userDirective`), adjust milestone notes/status, or reorder the execution plan directly from the details modal or via `/dsh-goal/action`. Resuming immediately injects the directive into the agent's prompt.
- **Live Activity Mini-Feed (#84)**: Real-time, chronological execution activity stream tracking tool calls, milestone completions, git commits, and budget warnings. Displayed in the details modal with relative timestamps (`enableLiveActivityFeed`, default: `true`).
- **Smart Goal Pre-planning (#85)**: Automated drafting of preliminary milestone breakdown prior to execution start (`enablePreplanning`, default: `true`). Allows reviewing and approving the structured work plan before agents begin executing turns.
- **Auto-Branching Workflow (#86)**: Automatic isolated git feature branch creation upon starting a goal (`autoBranchOnGoalStart`, default: `true`). Includes one-click branch merge and discard controls upon goal completion or cancellation.
- **Issue Checklist Sync (#87)**: Bi-directional synchronization with Gitea and GitHub issue markdown task lists (`- [ ]` / `- [x]`). Automatically updates issue checkboxes as corresponding milestones progress.
- **Post-Goal Retrospective Card (#88)**: Comprehensive execution analytics card generated upon completion (`enablePostGoalRetrospective`, default: `true`), reporting duration, token cost, modified files count, tool call volume, error rates, and key findings.
- **Smart Budget Auto-Scale (#89)**: Intelligent budget expansion when goals approach the token ceiling near completion (`autoScaleBudgetNearCompletion`, default: `false`). Automatically grants a one-time 20% token buffer if the goal is >= 75% complete or on its final milestone.
- **Goal Templates Drawer (#90)**: Standard engineering goal template library (Quick Fix, Feature Implementation, Code Refactoring, Bug Reproduction, Comprehensive Audit, Security Hardening) with quick-launch chips and customizable milestone skeletons (`enableTemplatesDrawer`, default: `true`).
- **Milestone Dependency Graph (#91)**: Explicit predecessor dependencies (`dependsOn: ['m-1']`) enforcing topological execution order. Prevents agent execution or completion of downstream milestones while prerequisites remain pending, with visual lock badges in the UI (`enableMilestoneDependencies`, default: `true`).
- **Sound Scheme Customization & Web Speech Announcements (#92)**: Customizable audio notification schemes (`soundScheme`: `'default'` | `'minimal'` | `'retro'`) and optional browser voice announcements via the Web Speech API (`enableVoiceAnnouncements`, default: `false`).

## 0.2.9

### Fixed
- **CSRF & Untrusted LAN Caller Guard (Fixes #78)**: Enforced `isTrustedCaller` origin check on `POST /dsh-goal/action`. Rejects LAN or cross-site requests missing trusted `Sec-Fetch-Site` or matching `Origin`/`Referer` headers with `403 Forbidden: untrusted caller origin`.
- **Working Directory Boundary Confinement (Fixes #79)**: Restricted `getSafeCwd` to allowed workspace roots (`process.cwd()` and active goal `sessionGoal.cwd`). Rejects traversal attempts and directories outside the workspace boundary (e.g. `/tmp`) with `400 Bad Request`.

## 0.2.8

### Fixed
- **Settings configForms Migration (Fixes #80)**: Settings no longer wait on the removed `settingsScope` service; client uses native `configForms`.

## 0.2.7

### Fixed
- **Engine Session Eviction Cleanup (Fixes #70)**: Eliminated `toolFailureCounters` memory leak by ensuring entries are deleted upon goal completion (`completeGoal`), manual session reset (`clear`), and LRU session eviction (`pruneInactiveSessions`).
- **Non-blocking Git Operations (Fixes #71)**: Switched from shell-spawned `execSync` to direct binary execution via `execFileSync('git', ...)` for checkpoint creation and rollback, eliminating shell process overhead and escaping hazards.
- **Strict Working Directory Validation (Fixes #72)**: Added directory existence and validity checks for `data.cwd` in `POST /dsh-goal/action` (`rollback_milestone` and `save_artifact`), rejecting invalid or non-existent directories with HTTP 400.
- **Design Tokens Conformity (Fixes #73)**: Replaced hardcoded hex colors and rgba box-shadow in client UI with native DSH semantic design tokens (`var(--dsw-alias-shadow-md)`, `var(--dsw-alias-status-warning)`, `var(--dsw-alias-surface-raised)`).
- **Client Dead Code & Defensive Handling (Fixes #74)**: Purged obsolete `LOCALES.ru` lookup from dock banner translation and documented defensive catch in dock collapse handler.
- **Engine Milestone Decomposition (Fixes #75)**: Extracted milestone matching, parsing, and update helpers into `lib/engine-milestones.js`, bringing `lib/goal-engine.js` well below the 600-line threshold (< 590 lines).
- **HMR Lifecycle Disposal (Fixes #76)**: Wrapped client UI slot and locale registrations in `ctx.effect(...)` with disposer cleanup callback for clean hot reload and disposal.

## 0.2.6

### Added
- **Token Budget Guard**: Real-time token consumption tracking, proactive model warning directive at threshold (default 80%), and soft-pause at 100% (`PAUSED_BUDGET_EXCEEDED`) with 1-click +50,000 token extension.
- **Sub-milestones & Interactive Checklists**: Granular task checklists under milestones (`checklist: [{ text, done }]`), interactive UI checkboxes in details modal, and model prompt synchronization.
- **Auto Git Checkpoints**: Optional automatic git snapshot commit creation upon milestone completion with one-click rollback in details modal.
- **Run Artifact Export**: One-click export of structured execution runs to `.dsh/goals/<timestamp>-<slug>.md` (with `.dsh/` added to `.gitignore`).
- **Compact Dock Mode**: Minimizable dock banner switching to sleek status pill, state persisted across browser refreshes via `localStorage`.

## 0.2.5

### Fixed
- **Settings reachable again on the plugin's own page**: the current DSH core
  (0.1.6-alpha.2) renders a plugin's configuration page only for entries registered
  in the plugin-list seat `plugins.item`. `GoalSettingsCard` is now registered there
  (`id: 'dsh-goal'`, order 60, static label) alongside the row seat and the legacy
  card.

## 0.2.4

### Fixed
- **Settings reachable again**: the card registered into `settings.plugin.item`, a
  slot the current DSH core (0.1.6-alpha.2) no longer renders, so the plugin's
  settings were unreachable. The surface now registers into the Plugins page row
  seat `plugins.row.config`, keyed `@goodandready/dsh-goal#dsh-goal`
  (`rowConfigKey(package, rowId)`): the plugin's row gains a configure control whose
  page is the settings form (`view: 'page'`, open and without our card chrome — the
  host page draws the title, icon, crumb and padding) plus a one-line state for
  `view: 'summary'`. The legacy seat stays registered as a fallback for older cores.

### Added
- This changelog.