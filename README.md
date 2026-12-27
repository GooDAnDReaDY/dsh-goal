# 📦 @goodandready/dsh-goal

<div align="center">

<h3>Autonomous Goal Execution & Multi-Turn Task Tracking Engine with Sticky Header for DeepSeek Harness</h3>

<p align="center">
  <a href="https://www.npmjs.com/package/@goodandready/dsh-goal"><img src="https://img.shields.io/npm/v/@goodandready/dsh-goal.svg?style=for-the-badge&color=6366f1&labelColor=1e1b4b" alt="npm version"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/GooDAnDReaDY/dsh-goal.svg?style=for-the-badge&color=10b981&labelColor=064e3b" alt="license"></a>
  <a href="https://github.com/topics/dsh-plugin"><img src="https://img.shields.io/badge/DSH-Plugin-8b5cf6.svg?style=for-the-badge&labelColor=2e1065" alt="DSH Plugin"></a>
  <a href="https://nodejs.org"><img src="https://img.shields.io/badge/Node-20%2B-f59e0b.svg?style=for-the-badge&labelColor=451a03" alt="Node version"></a>
</p>

<!-- Обязательная кнопка перехода на витрину всех проектов -->
<p align="center">
  <a href="https://goodandready.app/"><img src="https://img.shields.io/badge/Все_проекты_автора-goodandready.app-ff4500.svg?style=for-the-badge&logo=rocket&logoColor=white&labelColor=1a1a2e" alt="Все проекты автора"></a>
</p>

<p align="center">
  <a href="README.md"><b>🇬🇧 English</b></a> •
  <a href="README.ru.md"><b>🇷🇺 Русский</b></a> •
  <a href="README.zh.md"><b>🇨🇳 中文说明</b></a>
</p>

<p align="center">
  📄 <b>Design Contract:</b>
  <a href="docs/design/DESIGN.md"><b>English</b></a> •
  <a href="docs/design/DESIGN.ru.md"><b>Русский</b></a> •
  <a href="docs/design/DESIGN.zh.md"><b>中文</b></a>
</p>

<!-- Обязательный блок поддержки проекта: локализуй текст под язык README -->
<table align="center">
  <tr>
    <td align="center">
      ⭐ <strong>If you like this plugin, please star it on GitHub</strong> — it shows me that the plugin is useful to you and motivates me to keep developing it.
      <br><br>
      🐛 <strong>If you find a bug or would like to request a feature</strong>, open a GitHub issue in any language — I will review your proposal and implement useful suggestions in a future plugin version.
    </td>
  </tr>
</table>

</div>

---

## ⚡ Overview & The Problem

Complex engineering tasks require multi-step autonomy: decomposing high-level objectives into sequential milestones, executing iterations without requiring manual user re-prompting, and maintaining clear visibility into task progress.

Without an autonomous tracking framework, agents can lose context across turns, stall in passive loops, or fail to notify users when complex workflows stall.

**`@goodandready/dsh-goal`** introduces Goal Mode to DeepSeek Harness:
* 💡 **Live Steering & Nudge (*Added in v0.2.0*)**: Dynamically clarify, amend, or guide the agent's active objective on the fly without aborting the loop.
* 🔔 **Native Browser Notifications (*Added in v0.2.0*)**: Zero-dependency desktop push notifications via HTML5 `Notification API` when long-running goals complete or require attention.
* 📑 **10 Quick Launch Presets (*Added in v0.2.0*)**: Ready-to-use engineering prompt chips (Fix Bug, Refactor YAGNI, Tests & Coverage, Code Review, Security Audit, New Feature, Docs, Upgrade Deps, Dead Code Cleanup, Performance).
* 🛡️ **Tool-Failure Breaker (*Added in v0.2.0*)**: Configurable consecutive tool error limit (`consecutiveToolFailureLimit`, default: 3) to halt loops upon repetitive tool crashes and prevent token burn.
* 📌 **Git Checkpoint Snapshot (*Added in v0.2.0*)**: Automatically captures start commit hash (`git rev-parse --short HEAD`) with 1-click `git diff` / rollback command in details modal.
* 🐙 **GitHub & Gitea PR Comment Export (*Added in v0.2.0*)**: One-click formatted comment generator with collapsible `<details><summary>` milestone cards and token telemetry.
* 🎯 **Sticky Top Goal Banner**: Pinned header over composer dock with live elapsed timer (`• 2s`, `• 1m 45s`), real-time status badge (`RUNNING`, `PAUSED`, `COMPLETED`), active goal title, and control actions.
* ⏸️ **Play / Pause / Resume / Cancel**: Instantly pause the autonomous loop or resume execution on demand via buttons or `/goal` command.
* 📋 **Milestone Breakdown & ETA**: Interactive checklist showing sub-tasks, completion status (`pending`, `in_progress`, `completed`, `failed`), progress bar, and dynamic completion ETA.
* 🌐 **Multi-Language Support (*Added in v0.1.9*)**: Prompt injection, autonomous follow-ups, and UI badges follow English (`en`) and Chinese (`zh`) automatically. Russian UI is provided by the separate `@goodandready/dsh-russian-lang` translation plugin when installed.
* 🔘 **Quick Launch Button (*Added in v0.1.8*)**: Fast goal launcher docked above the message input with instant objective prompt modal. Toggleable in settings.
* 📊 **Token Usage Tracking & Markdown Export (*Added in v0.1.7*)**: Accumulated prompt, completion, and total tokens tracked per session with one-click Markdown summary export.
* 🤖 **Autonomous Agent Contract**: Provides `goal_set_milestones`, `goal_update_progress`, and `goal_finish` tools directly to the agent.
* 🔄 **Core Goal Compatibility**: Preserves the native core goal tools (`update_goal`, `get_goal`, `create_goal`) without shadowing or duplicating them. Addon tools use the `goal_*` namespace and synchronize state with core `GoalService` in companion mode or with the standalone engine.
* 🛡️ **Safety Guardrails**: Configurable `maxIterations` safety limit and Smart Progress Guard to catch and pause idle turns without progress.
* 🔔 **Web Audio Chimes**: Pleasant synthesized audio feedback on goal completion or failure via Web Audio API.

---

## 🏛️ Architecture

```mermaid
graph LR
    subgraph UserInterface ["User Interface & Interaction"]
        Cmd["Slash Command: /goal &lt;objective&gt;"]
        Dock["Sticky Goal Banner (conversation.input.dock)"]
        Modal["Goal Details & Milestone Modal"]
        QuickLaunch["Quick Launch Goal Button"]
    end

    subgraph GoalEngineCore ["Goal Engine Core (lib/goal-engine.js)"]
        State["State Manager (IDLE, RUNNING, PAUSED, COMPLETED)"]
        Milestones["Milestone Tracker & ETA Calculation"]
        DiskStore["Persistence Store (goal-state.json)"]
        LangDetector["detectLanguage (en, zh, ru)"]
    end

    subgraph AutonomousLoop ["Autonomous Drive & Turn Coordinator (lib/index.js)"]
        TurnHook["ctx.on('turn/end') AutoDrive"]
        Guard["Smart Progress Guard & Iteration Limiter"]
        PromptInject["getStatePromptInjection"]
    end

    subgraph AgentTools ["Cordis Registered Tools"]
        ToolSet["goal_set_milestones"]
        ToolProgress["goal_update_progress"]
        ToolFinish["goal_finish"]
    end

    Cmd --> GoalEngineCore
    Dock --> GoalEngineCore
    QuickLaunch --> GoalEngineCore
    GoalEngineCore --> DiskStore
    GoalEngineCore --> AutonomousLoop
    AutonomousLoop --> PromptInject
    GoalEngineCore --> Modal
    AgentTools --> GoalEngineCore
    AutonomousLoop --> Guard
```

---

## ✨ Features & Module Breakdown

### 1. `lib/goal-engine.js` — State Engine
Zero external dependency core managing session goals, milestone states, elapsed time calculations, ETA forecasts, token accumulators, and crash recovery hydration.
* **Auto Language Detection**: Automatically analyzes goal title and parameters (`detectLanguage`) to select English (`en`), Chinese (`zh`), or Russian (`ru`).
* **ETA Estimator**: Predicts remaining time based on average milestone velocity:
  $$\text{ETA} = \frac{\text{elapsed}}{\text{completedMilestones}} \times \text{remainingMilestones}$$
* **Low-Latency State Serialization**: Synchronous debounced atomic file persistence to prevent data loss on crashes.

### 2. Slash Commands (Native Core)
The `/goal` slash command and core goal lifecycle are owned by DeepSeek Harness (`@deepseek-ai/dsh-goal`). This addon does not register a conflicting `/goal` command; it augments active goals with milestone/checklist tools, REST/SSE routes, diagnostics, and UI controls.

### 3. `lib/index.js` — DSH Cordis Lifecycle Coordinator
* Registers REST API endpoints (`GET /dsh-goal/state`, `POST /dsh-goal/action`, `GET /dsh-goal/events` SSE stream).
* Subscribes to `turn/end` for zero-latency turn-to-turn auto-drive using `setImmediate`.
* Listens to `approval/asked` to automatically pause goal when operator confirmation is needed.
* Registers agent tools: `goal_set_milestones`, `goal_update_progress`, `goal_finish`.
* Keeps core DSH goal tools (`update_goal`, `get_goal`, `create_goal`) untouched; provides addon tools (`goal_milestones`, `goal_checklist`, `goal_set_milestones`, `goal_update_progress`, `goal_finish`, `goal_ask_operator`, `goal_spawn_subgoal`).

### 4. `lib/client.js` — Frontend Web UI
* **Sticky Top Banner**: Mounts via slot `conversation.input.dock` with live timer, status badge, pause/resume, and details button.
* **Goal Details Modal**: Full milestone list, progress bar, token statistics, and 📋 Markdown Report Copy.
* **Quick Launch Button**: Floating launcher for rapid goal formulation without typing slash commands.
* **Plugin Settings Card**: Schemastery-backed settings UI registered via `plugins.item` and `plugins.row.config`.

### 5. Two-Phase Goal Execution: Plan Mode ⇄ Act Mode (#162)

### 6. Acceptance Gate & Critic Verification (#163)
* **Automated Phase Verification**: Attach an optional `verificationCommand` (e.g. `npm test`, `pytest`, `cargo test`) to any milestone.
* **Failure Blocking & Diagnostic Feedback**: When the agent attempts to complete a milestone via `goal_milestones action: 'complete'` or `goal_update_progress status: 'completed'`, the command executes inside confined `safeCwd`. If tests fail (`exitCode !== 0`), completion is blocked, the milestone remains open, and diagnostic failure output is returned as actionable feedback to the agent.
* **Atomic Completion & Snapshots**: Git checkpoint snapshotting and issue checklist synchronization only trigger once the verification command passes with exit code 0.
* **UI Visual Badges**: Visual indicator `🛡️ <command>` and failure alerts rendered in the Goal Details modal.


* **Plan Mode (Read-Only Planning Phase)**: The agent explores the codebase, searches the web, and decomposes tasks into structured milestones and checklists. All file mutating tools (`write_to_file`, `replace_file_content`, mutating shell commands) are strictly blocked by `lib/tool-guard.js`.
* **Act Mode (Implementation Phase)**: The operator reviews and approves the plan directly via the banner or details modal with «Approve & Execute», unlocking mutating capabilities and resuming the agent.
* **REST API & Quick Launch**: Toggle modes on demand via `POST /dsh-goal/action` (`set_mode`, `approve_plan`), or select initial mode directly in the Quick Launch dialog.

---

---

## 🧩 Compatibility & Peer Dependencies

`@goodandready/dsh-goal` operates in two primary modes:
- **Standalone Mode**: Full autonomous goal execution engine with sub-milestones, HITL tools, budget guards, and diff visualizer. Runs out of the box with zero external companion dependencies.
- **Companion Mode**: Augments the official `@deepseek-ai/dsh-goal` plugin and `@deepseek-ai/dsh-token-meter` with rich milestones, drawer UI, and token metrics.
  - Optional peer dependencies declared in `package.json`:
    - `@deepseek-ai/dsh-goal: ^0.1.7-rc.2 || ^0.2.0-rc.1 || >=0.3.0-alpha.1 <0.4.0-0` (optional)
    - `@deepseek-ai/dsh-token-meter: ^0.1.7-rc.2 || ^0.2.0-rc.1 || >=0.3.0-alpha.1 <0.4.0-0` (optional)

---

## Requirements

- DeepSeek Harness (DSH) with the bundled web server and Web UI; supported `engines.dsh` range: `>=0.2.1-rc.2 <0.4.0-0 || >=0.3.0-alpha.1 <0.4.0-0 || >=0.4.0-rc.1 <0.5.0-0`.
- Node.js 20 or newer (the DSH runtime is sufficient).
- Optional companion services `@deepseek-ai/dsh-goal` and `@deepseek-ai/dsh-token-meter`; standalone mode works without them.
- A local workspace directory; verification commands run without a shell in a sanitized environment.

## 📦 Installation

```bash
dsh plugin --profile web add @goodandready/dsh-goal
```

Restart your DeepSeek Harness instance and refresh the browser.

---

## 💬 Usage & Quick Start

### 1. Start a Goal via Chat
Simply enter the `/goal` slash command:

```text
/goal Refactor authentication middleware and cover with unit tests
```

The agent will immediately:
1. Establish a structured milestone plan via `goal_set_milestones`.
2. Advance through milestones, marking each `in_progress` and `completed` via `goal_update_progress`.
3. Conclude with a full summary via `goal_finish`.

### 2. Quick Launch Button
Click the **Start Goal** button directly above the message input box, type your objective, and click **Start Goal**.

### 3. REST API Control
Control goals programmatically via HTTP:

```bash
# Start a goal
curl -X POST http://localhost:3080/dsh-goal/action \
  -H "Content-Type: application/json" \
  -d '{"action":"start","title":"Implement automated backup pipeline"}'

# Pause
curl -X POST http://localhost:3080/dsh-goal/action \
  -H "Content-Type: application/json" \
  -d '{"action":"pause"}'

# Resume
curl -X POST http://localhost:3080/dsh-goal/action \
  -H "Content-Type: application/json" \
  -d '{"action":"resume"}'

# Inspect live state
curl http://localhost:3080/dsh-goal/state
```

---

## ⚙️ Configuration Reference (`settings.yaml`)

Configure settings in `settings.yaml` or through the **Settings → Plugins → Goal Mode** UI card:

```yaml
dsh-goal:
  maxIterations: 25
  autoDrive: true
  enableSound: true
  showQuickLaunchButton: true
  consecutiveToolFailureLimit: 3
  enableBrowserNotifications: true
  maxTokenBudget: 0
  budgetWarningThreshold: 80
  autoCheckpointOnMilestone: false
```

| Parameter | Type | Default | Description |
|:---|:---|:---|:---|
| `maxIterations` | `number` | `25` | Safety limit: maximum autonomous turns per goal |
| `autoDrive` | `boolean` | `true` | Keep the autonomous agent loop running between turns |
| `enableSound` | `boolean` | `true` | Play audio chime when a goal completes or fails |
| `showQuickLaunchButton` | `boolean` | `true` | Show the quick launch goal button above the composer dock |
| `consecutiveToolFailureLimit` | `number` | `3` | Auto-pause goal if N consecutive turns hit tool execution errors (0 to disable) |
| `enableBrowserNotifications` | `boolean` | `true` | Show native desktop push notifications on goal completion or failure |
| `maxTokenBudget` | `number` | `0` | Safety token ceiling (0 = disabled); triggers soft-pause when exceeded |
| `budgetWarningThreshold` | `number` | `80` | Percentage of budget consumed before warning model to wrap up |
| `autoCheckpointOnMilestone` | `boolean` | `false` | Automatically create git snapshot commits upon milestone completion |
| `enableLiveActivityFeed` | `boolean` | `true` | Show live activity feed in goal details |
| `enablePreplanning` | `boolean` | `true` | Generate pre-plan draft before execution |
| `autoBranchOnGoalStart` | `boolean` | `true` | Create isolated git branch on goal start |
| `enablePostGoalRetrospective` | `boolean` | `true` | Generate retrospective analytics after completion |
| `autoScaleBudgetNearCompletion` | `boolean` | `false` | Auto-extend token budget near completion |
| `enableTemplatesDrawer` | `boolean` | `true` | Enable engineering templates drawer |
| `enableMilestoneDependencies` | `boolean` | `true` | Enforce milestone dependency ordering |
| `soundScheme` | `string` | `default` | Sound scheme: default, minimal, retro |
| `enableVoiceAnnouncements` | `boolean` | `false` | Enable voice announcements |
| `storagePath` | `string` | `''` | Optional custom state storage path |
| `standaloneMode` | `boolean` | `false` | Force standalone GoalEngine execution instead of native core GoalService addon |

---

## 🧪 Testing

Run unit and integration tests:

```bash
npm test
```

---

---

## Visual verification

![Visual verification of @goodandready/dsh-goal v0.2.52](media/visual-verification.png)

Captured from the isolated DSH test server in Light theme: the Configure settings page (all managed fields including advanced settings, version v0.2.52) and the Quick Launch modal in companion mode (Plan Mode hidden).

## Version History

See [CHANGELOG.md](CHANGELOG.md) for the complete release history.

## 📄 License

MIT © [GooDAnDReaDY](https://github.com/GooDAnDReaDY)
