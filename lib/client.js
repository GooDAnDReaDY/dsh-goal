window.__ModuleLoader__.load({

  id: '@goodandready/dsh-goal',

  factory: (require) => {

    const module = { exports: {} };

    const React = require('react');

    const { useState, useEffect, useRef, useCallback, useMemo } = React;

    const NS = 'dsh-goal';
    // Plugins page row seat (DSH 0.1.6-alpha.2): key = '<package name>#<row id>'.
    const PKG = '@goodandready/dsh-goal';
    const ROW_ID = 'dsh-goal';
    const ROW_CONFIG_KEY = PKG + '#' + ROW_ID;

    // Safe loading of core primitives

    let Primitives = null;

    try {

      Primitives = require('@deepseek-ai/dsh-client-ui-primitives');

    } catch (_) {

      Primitives = null;

    }

    // --- 10 QUICK LAUNCH ENGINEERING TEMPLATES ---

    function formatQuickLaunchPrompt(tmpl, vars, lang) {
      if (!tmpl) return "";
      const chosenLang = lang === "zh" ? "zh" : "en";
      const tStr = tmpl.template ? (tmpl.template[chosenLang] || tmpl.template.en) : null;
      if (!tStr) return tmpl.prefix ? (tmpl.prefix[chosenLang] || tmpl.prefix.en) : "";
      return tStr.replace(/\{\{([a-zA-Z0-9_]+)\}\}/g, (_, key) => {
        return (vars && vars[key] != null && vars[key] !== "") ? String(vars[key]) : "";
      }).replace(/\s+/g, " ").trim();
    }

    const QUICK_LAUNCH_TEMPLATES = [
      {
        id: 'fix',
        icon: "🐛",
        label: { en: "Fix Bug", zh: "修复缺陷" },
        prefix: { en: "Investigate bug, pinpoint root cause, apply fix, and verify with tests: ", zh: "调查并定位缺陷根源，实施修复并通过测试验证：" },
        template: {
          en: "Investigate bug {{issueNumber}} in {{targetModule}}, pinpoint root cause, apply targeted fix, and verify with tests: {{description}}",
          zh: "调查缺陷 {{issueNumber}}（位于 {{targetModule}}），定位根因，实施修复并通过测试验证：{{description}}"
        },
        variables: [
          { id: "issueNumber", label: { en: "Issue #", zh: "Issue 编号" }, placeholder: '#issue-123', required: true },
          { id: "targetModule", label: { en: "Target Module", zh: "目标模块" }, placeholder: "lib/tools.js" },
          { id: 'description', label: { en: "Description / Symptom", zh: "症状或描述" }, placeholder: "Describe symptom..." },
        ],
      },
      {
        id: 'refactor',
        icon: "⚡",
        label: { en: "Refactor (YAGNI)", zh: "重构精简" },
        prefix: { en: "Refactor module applying YAGNI principle, delete redundant abstractions, and verify: ", zh: "遵循 YAGNI 原则重构模块，删除冗余抽象并验证：" },
        template: {
          en: "Refactor module {{targetFile}} applying YAGNI principle to < {{maxLines}} lines, delete redundant abstractions, and verify tests.",
          zh: "遵循 YAGNI 原则重构模块 {{targetFile}} 至 < {{maxLines}} 行，删除冗余代码并验证测试。"
        },
        variables: [
          { id: "targetFile", label: { en: "Target File", zh: "目标文件" }, placeholder: "lib/goal-engine.js", required: true },
          { id: "maxLines", label: { en: "Max Lines Threshold", zh: "行数上限" }, placeholder: "500" },
        ],
      },
      {
        id: 'tests',
        icon: "📝",
        label: { en: "Tests & Coverage", zh: "补充测试" },
        prefix: { en: "Write comprehensive unit tests covering edge cases for: ", zh: "为以下模块编写覆盖边界情况的完整单元测试：" },
        template: {
          en: "Write comprehensive unit tests in {{testFile}} covering edge cases for {{targetFile}}.",
          zh: "在 {{testFile}} 中为 {{targetFile}} 编写覆盖边界情况的完整单元测试。"
        },
        variables: [
          { id: "targetFile", label: { en: "Module to Test", zh: "被测模块" }, placeholder: "lib/engine-verification.js", required: true },
          { id: "testFile", label: { en: "Test File Path", zh: "测试文件路径" }, placeholder: "test/acceptance-gate.test.mjs" },
        ],
      },
      {
        id: 'review',
        icon: "🔍",
        label: { en: "Code Review", zh: "代码审计" },
        prefix: { en: "Review codebase for subtle bugs, memory leaks, and over-engineering in: ", zh: "对代码库进行深入审查，排查潜在缺陷与过度设计：" },
        template: {
          en: "Review codebase for subtle bugs, memory leaks, and over-engineering in {{targetScope}}.",
          zh: "对 {{targetScope}} 进行深入审查，排查潜在缺陷与过度设计。"
        },
        variables: [
          { id: "targetScope", label: { en: "Target Scope", zh: "审查范围" }, placeholder: "lib/ and src/client/", required: true },
        ],
      },
      {
        id: 'feature',
        icon: "🚀",
        label: { en: "New Feature", zh: "新功能开发" },
        prefix: { en: "Implement new feature according to specification and add tests for: ", zh: "根据规格说明实现新功能并补充测试：" },
        template: {
          en: "Implement feature {{featureName}} according to specification {{specDetails}} and add comprehensive tests.",
          zh: "根据规格 {{specDetails}} 实现新功能 {{featureName}} 并补充完整测试。"
        },
        variables: [
          { id: "featureName", label: { en: "Feature Name", zh: "功能名称" }, placeholder: "Bi-directional kanban sync", required: true },
          { id: "specDetails", label: { en: "Specification / Issue", zh: "规格或Issue" }, placeholder: '#issue-164' },
        ],
      },
      {
        id: 'security',
        icon: "🛡️",
        label: { en: "Security Audit", zh: "安全加固" },
        prefix: { en: "Audit security boundaries, sanitize inputs, and prevent injection in: ", zh: "审计安全边界，增加输入过滤与防注入保护：" },
        template: {
          en: "Audit security boundaries, sanitize inputs, and prevent injection in {{targetRoute}}.",
          zh: "审计 {{targetRoute}} 的安全边界，增加输入过滤与防注入保护。"
        },
        variables: [
          { id: "targetRoute", label: { en: "Routes / Subsystem", zh: "路由或子系统" }, placeholder: "lib/routes.js", required: true },
        ],
      },
      {
        id: 'docs',
        icon: "📚",
        label: { en: "Docs & Contract", zh: "文档规范" },
        prefix: { en: "Update technical documentation, README, and DESIGN.md conforming to standard for: ", zh: "按标准更新技术文档、README 与 DESIGN.md：" },
        template: {
          en: "Update technical documentation, README, and {{docTarget}} conforming to engineering standards.",
          zh: "按标准更新技术文档、README 与 {{docTarget}}。"
        },
        variables: [
          { id: "docTarget", label: { en: "Doc Scope / Module", zh: "文档范围或模块" }, placeholder: "docs/design/DESIGN.md", required: true },
        ],
      },
      {
        id: 'upgrade',
        icon: "📦",
        label: { en: "Upgrade Deps", zh: "依赖升级" },
        prefix: { en: "Upgrade dependencies, resolve breaking API changes, and verify build for: ", zh: "安全升级依赖库，解决接口兼容性并确保构建通过：" },
        template: {
          en: "Upgrade dependency {{depName}}, resolve breaking API changes, and verify build.",
          zh: "升级依赖库 {{depName}}，解决接口兼容性并确保构建通过。"
        },
        variables: [
          { id: "depName", label: { en: "Dependency Name", zh: "依赖包名" }, placeholder: "cordis@^4.0.0", required: true },
        ],
      },
      {
        id: 'cleanup',
        icon: "🧹",
        label: { en: "Dead Code", zh: "清理死代码" },
        prefix: { en: "Find and safely remove dead code, unused exports, and stale fixtures in: ", zh: "查找并安全移除死代码、未使用的导出与失效测试用例：" },
        template: {
          en: "Find and safely remove dead code, unused exports, and stale fixtures in {{cleanupTarget}}.",
          zh: "查找并安全移除 {{cleanupTarget}} 中的死代码、未使用的导出与失效测试用例。"
        },
        variables: [
          { id: "cleanupTarget", label: { en: "Target Scope", zh: "清理目标" }, placeholder: "src/client/ or unused fixtures", required: true },
        ],
      },
      {
        id: 'perf',
        icon: "⚙️",
        label: { en: "Performance", zh: "性能优化" },
        prefix: { en: "Profile performance bottlenecks, eliminate unnecessary blocking calls in: ", zh: "分析性能瓶颈，消除阻塞调用并优化响应速度：" },
        template: {
          en: "Profile performance bottlenecks, eliminate unnecessary blocking calls in {{perfTarget}}.",
          zh: "分析性能瓶颈，消除 {{perfTarget}} 中的阻塞调用并优化响应速度。"
        },
        variables: [
          { id: "perfTarget", label: { en: "Subsystem / Function", zh: "优化目标" }, placeholder: "buildClient or state flush", required: true },
        ],
      },
    ];

    // --- SVG ICONS ---

    function IconTarget({ size = 15, className = '' }) {
      return React.createElement(
        'svg',
        {
          width: size,
          height: size,
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 2,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          className,
        },
        React.createElement('circle', { cx: 12, cy: 12, r: 10 }),
        React.createElement('circle', { cx: 12, cy: 12, r: 6 }),
        React.createElement('circle', { cx: 12, cy: 12, r: 2 }),
      );
    }

    function IconTrash({ size = 14, className = '' }) {
      return React.createElement(
        'svg',
        {
          width: size,
          height: size,
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.8,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          className,
        },
        React.createElement('path', { d: 'M3 6h18' }),
        React.createElement('path', { d: 'M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6' }),
        React.createElement('path', { d: 'M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2' }),
      );
    }

    function IconPause({ size = 14, className = '' }) {
      return React.createElement(
        'svg',
        {
          width: size,
          height: size,
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.8,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          className,
        },
        React.createElement('circle', { cx: 12, cy: 12, r: 10 }),
        React.createElement('line', { x1: 10, y1: 15, x2: 10, y2: 9 }),
        React.createElement('line', { x1: 14, y1: 15, x2: 14, y2: 9 }),
      );
    }

    function IconPlay({ size = 14, className = '' }) {
      return React.createElement(
        'svg',
        {
          width: size,
          height: size,
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.8,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          className,
        },
        React.createElement('circle', { cx: 12, cy: 12, r: 10 }),
        React.createElement('polygon', { points: '10 8 16 12 10 16 10 8', fill: 'currentColor' }),
      );
    }

    function IconCheck({ size = 15, className = '' }) {
      return React.createElement(
        'svg',
        {
          width: size,
          height: size,
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 2.5,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          className,
        },
        React.createElement('polyline', { points: '20 6 9 17 4 12' }),
      );
    }

    function IconExpand({ size = 14, className = '' }) {
      return React.createElement(
        'svg',
        {
          width: size,
          height: size,
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.8,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          className,
        },
        React.createElement('polyline', { points: '15 3 21 3 21 9' }),
        React.createElement('polyline', { points: '9 21 3 21 3 15' }),
        React.createElement('line', { x1: 21, y1: 3, x2: 14, y2: 10 }),
        React.createElement('line', { x1: 3, y1: 21, x2: 10, y2: 14 }),
      );
    }

    function IconMinimize({ size = 14, className = '' }) {
      return React.createElement(
        'svg',
        {
          width: size,
          height: size,
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.8,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          className,
        },
        React.createElement('polyline', { points: '4 14 10 14 10 20' }),
        React.createElement('polyline', { points: '20 10 14 10 14 4' }),
        React.createElement('line', { x1: 14, y1: 10, x2: 21, y2: 3 }),
        React.createElement('line', { x1: 3, y1: 21, x2: 10, y2: 14 }),
      );
    }

    function IconRotateCcw({ size = 13, className = '' }) {
      return React.createElement(
        'svg',
        {
          width: size,
          height: size,
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 2,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          className,
        },
        React.createElement('polyline', { points: '1 4 1 10 7 10' }),
        React.createElement('path', { d: 'M3.51 15a9 9 0 1 0 2.13-9.36L1 10' }),
      );
    }

    function IconChevronDown({ size = 14, className = '' }) {
      return React.createElement(
        'svg',
        {
          width: size,
          height: size,
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 2,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          className,
        },
        React.createElement('polyline', { points: '6 9 12 15 18 9' }),
      );
    }

    // --- STYLES AND CSS RULES (DSH DESIGN SYSTEM) ---

    const CSS_STYLES = `

      .dsh-goal-dock { box-sizing: border-box; width: calc(100% - var(--dsh-composer-side-clearance, 0px) * 2 - var(--dsh-composer-dock-inset, 0px) * 4); max-width: calc(var(--dsh-composer-card-max-width, 768px) - var(--dsh-composer-dock-inset, 0px) * 4); margin: 0 auto 8px auto; display: flex; justify-content: center; }

      .dsh-goal-dock-pill { display: inline-flex; align-items: center; gap: 8px; background: var(--dsw-alias-bg-layer-2); border: 1px solid var(--dsw-alias-border-l2); border-radius: 9999px; padding: 4px 12px; box-shadow: var(--dsw-alias-shadow-md); backdrop-filter: blur(8px); font-size: 13px; max-width: 100%; box-sizing: border-box; }
      .dsh-goal-dock-pill .dsh-goal-title { max-width: 260px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-weight: 500; }
      .dsh-goal-checklist { margin-top: 6px; display: flex; flex-direction: column; gap: 4px; }
      .dsh-goal-checklist-item { display: flex; align-items: center; gap: 6px; font-size: 12px; color: var(--dsw-alias-label-secondary); cursor: pointer; user-select: none; }
      .dsh-goal-checklist-item input[type="checkbox"] { cursor: pointer; margin: 0; }
      .dsh-goal-budget-warn { color: var(--dsw-alias-state-warn-primary, var(--dsw-alias-status-warning)); font-weight: 600; display: inline-flex; align-items: center; gap: 4px; font-size: 12px; }
      .dsh-goal-dock.dsh-goal-dock-quick { justify-content: flex-start; margin-bottom: 4px; }

      .dsh-goal-template-chips { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 12px; }

      .dsh-goal-template-chip { appearance: none; font: inherit; background: var(--dsw-alias-bg-layer-2); border: 1px solid var(--dsw-alias-border-l2); border-radius: 999px; padding: 3px 8px; font-size: 11px; color: var(--dsw-alias-label-secondary); cursor: pointer; display: inline-flex; align-items: center; gap: 4px; transition: all 0.12s ease; }

      .dsh-goal-template-chip:hover { background: var(--dsw-alias-bg-layer-3, var(--dsw-alias-bg-layer-3)); border-color: var(--dsw-alias-label-tertiary); color: var(--dsw-alias-label-primary); }

      .dsh-goal-nudge-box { display: flex; align-items: center; gap: 8px; margin-top: 4px; }

      .dsh-goal-git-badge { display: inline-flex; align-items: center; gap: 4px; font-family: monospace; font-size: 11px; padding: 2px 6px; border-radius: 4px; background: var(--dsw-alias-bg-layer-2); border: 1px solid var(--dsw-alias-border-l2); color: var(--dsw-alias-label-secondary); cursor: pointer; }

      .dsh-goal-git-badge:hover { color: var(--dsw-alias-label-primary); border-color: var(--dsw-alias-label-tertiary); }

      .dsh-goal-quicklaunch-btn { appearance: none; font: inherit; background: var(--dsw-alias-bg-layer-2); border: 1px solid var(--dsw-alias-border-l2); border-radius: 999px; padding: 4px 11px; color: var(--dsw-alias-label-secondary); font-size: 12px; font-weight: 500; cursor: pointer; display: inline-flex; align-items: center; gap: 6px; transition: all 0.15s ease; box-shadow: var(--dsw-alias-shadow-s, 0 1px 2px transparent); }

      .dsh-goal-quicklaunch-btn:hover { background: var(--dsw-alias-bg-layer-3); border-color: var(--dsw-alias-label-tertiary); color: var(--dsw-alias-label-primary); }

      .dsh-goal-banner { box-sizing: border-box; width: 100%; display: flex; align-items: center; justify-content: space-between; background: var(--dsw-alias-bg-layer-3); border: 1px solid var(--dsw-alias-border-l2); border-radius: 12px; padding: 7px 14px; font-family: inherit; font-size: 13px; color: var(--dsw-alias-label-primary); user-select: none; box-shadow: var(--dsw-alias-shadow-m, 0 1px 4px transparent); transition: all 0.15s ease; }

      .dsh-goal-banner:hover { border-color: var(--dsw-alias-label-tertiary); }

      .dsh-goal-banner.completed { border-color: var(--dsw-alias-state-success-primary); background: var(--dsw-alias-bg-layer-3); }

      .dsh-goal-left { display: flex; align-items: center; gap: 8px; min-width: 0; flex: 1; }

      .dsh-goal-icon { color: var(--dsw-alias-label-secondary); flex-shrink: 0; display: flex; align-items: center; }

      .dsh-goal-badge { font-size: 11px; padding: 2px 8px; border-radius: 999px; border: 1px solid var(--dsw-alias-border-l2); display: inline-flex; align-items: center; gap: 4px; font-weight: 600; white-space: nowrap; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); }

      .dsh-goal-badge-ok { border-color: var(--dsw-alias-state-success-primary); color: var(--dsw-alias-state-success-primary); background: var(--dsw-alias-state-success-tertiary, var(--dsw-alias-interactive-bg-hover)); }

      .dsh-goal-badge-warn { border-color: var(--dsw-alias-state-warn-primary, var(--dsw-alias-status-warning)); color: var(--dsw-alias-state-warn-primary, var(--dsw-alias-status-warning)); background: var(--dsw-alias-state-warn-tertiary, var(--dsw-alias-interactive-bg-hover)); }

      .dsh-goal-badge-plan { border-color: var(--dsw-alias-brand-primary); color: var(--dsw-alias-brand-primary); background: var(--dsw-alias-interactive-bg-hover); }

      .dsh-goal-badge-act { border-color: var(--dsw-alias-state-success-primary); color: var(--dsw-alias-state-success-primary); background: var(--dsw-alias-interactive-bg-hover); }

      .dsh-goal-btn-approve { background: var(--dsw-alias-state-success-primary) !important; color: var(--dsw-alias-bg-layer-3) !important; font-weight: 600 !important; border: none !important; cursor: pointer; }

      .dsh-goal-btn-approve:hover { opacity: 0.88; }

      .dsh-goal-plan-banner { display: flex; align-items: center; justify-content: space-between; padding: 8px 12px; margin-bottom: 12px; border-radius: 6px; background: var(--dsw-alias-interactive-bg-hover); border: 1px solid var(--dsw-alias-brand-primary); }

      .dsh-goal-label { font-weight: 600; color: var(--dsw-alias-label-primary); white-space: nowrap; }

      .dsh-goal-label.completed { color: var(--dsw-alias-state-success-primary); }

      .dsh-goal-title { color: var(--dsw-alias-label-secondary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 400; flex: 1; min-width: 0; }

      .dsh-goal-time { color: var(--dsw-alias-label-secondary); font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size: 12px; font-weight: 500; white-space: nowrap; display: inline-flex; align-items: center; gap: 4px; flex-shrink: 0; }

      .dsh-goal-right { display: flex; align-items: center; gap: 8px; margin-left: 12px; flex-shrink: 0; }

      .dsh-goal-btn { appearance: none; font: inherit; background: var(--dsw-alias-bg-layer-2); border: 1px solid var(--dsw-alias-border-l2); padding: 5px 8px; margin: 0; color: var(--dsw-alias-label-primary); cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 5px; border-radius: 8px; font-size: 12px; font-weight: 500; transition: all 0.15s ease; }

      .dsh-goal-btn:hover:not(:disabled) { background: var(--dsw-alias-bg-layer-3, var(--dsw-alias-bg-layer-2)); border-color: var(--dsw-alias-label-dimmed, var(--dsw-alias-border-l2)); }

      .dsh-goal-btn.icon-only { padding: 4px 6px; border-radius: 6px; border-color: transparent; background: transparent; color: var(--dsw-alias-label-tertiary); }

      .dsh-goal-btn.icon-only:hover { color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-layer-2); border-color: var(--dsw-alias-border-l2); }

      .dsh-goal-btn.close { font-size: 13px; font-weight: bold; padding: 3px 6px; }

      .dsh-goal-btn.close:hover { color: var(--dsw-alias-state-error-primary); }

      .dsh-goal-btn-primary { background: var(--dsw-alias-label-primary); color: var(--dsw-alias-bg-layer-3); border-color: transparent; }

      .dsh-goal-btn-primary:hover:not(:disabled) { opacity: 0.88; }

      .dsh-goal-btn-danger { color: var(--dsw-alias-state-error-primary); border-color: var(--dsw-alias-state-error-primary, var(--dsw-alias-border-l1)); }

      .dsh-goal-btn-danger:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover-danger, var(--dsw-alias-interactive-bg-hover)) !important; border-color: var(--dsw-alias-state-error-primary); }

      /* Modal Details */

      .dsh-goal-modal-overlay { position: fixed; inset: 0; background: var(--dsw-alias-bg-mask-1, var(--dsw-alias-bg-layer-1)); display: flex; align-items: center; justify-content: center; z-index: 10000; backdrop-filter: blur(4px); }

      .dsh-goal-modal { background: var(--dsw-alias-bg-layer-3); border: 1px solid var(--dsw-alias-border-l2); border-radius: 12px; width: 560px; max-width: 90vw; max-height: 80vh; display: flex; flex-direction: column; box-shadow: var(--dsw-alias-shadow-l, 0 16px 36px var(--dsw-alias-border-l1)); }

      .dsh-goal-modal-head { padding: 16px 20px; border-bottom: 1px solid var(--dsw-alias-border-l2); display: flex; align-items: center; justify-content: space-between; }

      .dsh-goal-modal-title { font-size: 16px; font-weight: 600; color: var(--dsw-alias-label-primary); display: flex; align-items: center; gap: 8px; }

      .dsh-goal-modal-body { padding: 18px 20px; overflow-y: auto; display: flex; flex-direction: column; gap: 14px; }

      .dsh-goal-stat-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(95px, 1fr)); gap: 10px; }

      .dsh-goal-stat-box { padding: 10px 12px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 8px; background: var(--dsw-alias-bg-layer-2); display: flex; flex-direction: column; gap: 2px; }

      .dsh-goal-stat-val { font-size: 15px; font-weight: 700; color: var(--dsw-alias-label-primary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

      .dsh-goal-stat-lbl { font-size: 11px; color: var(--dsw-alias-label-secondary); white-space: nowrap; }

      .dsh-goal-milestone-item { display: flex; align-items: flex-start; gap: 10px; padding: 10px 12px; border-radius: 8px; background: var(--dsw-alias-bg-layer-2); border: 1px solid var(--dsw-alias-border-l2); font-size: 13px; transition: all 0.15s ease; }

      .dsh-goal-modal-foot { padding: 14px 20px; border-top: 1px solid var(--dsw-alias-border-l2); display: flex; justify-content: flex-end; align-items: center; gap: 10px; flex-wrap: wrap; }

      .dsh-goal-btn-copy { background: var(--dsw-alias-bg-layer-2); border: 1px solid var(--dsw-alias-border-l2); color: var(--dsw-alias-label-primary); }

      .dsh-goal-btn-copy.copied { background: var(--dsw-alias-state-success-tertiary, var(--dsw-alias-interactive-bg-hover)); border-color: var(--dsw-alias-state-success-primary); color: var(--dsw-alias-state-success-primary); }

      /* Settings Card (clinebot pattern) */

      .dsh-goal-card { border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-3); border-radius: 12px; list-style: none; margin-bottom: 12px; transition: border-color 0.15s ease; }

      .dsh-goal-card:hover { border-color: var(--dsw-alias-label-tertiary); }

      .dsh-goal-card-head { appearance: none; width: 100%; font: inherit; color: inherit; text-align: left; cursor: pointer; background: transparent; border: 0; border-radius: 12px; display: flex; align-items: center; gap: 12px; padding: 16px 20px; }

      .dsh-goal-card-title { color: var(--dsw-alias-label-primary); font-size: 15px; font-weight: 600; line-height: 1.4; }

      .dsh-goal-card-sub { color: var(--dsw-alias-label-secondary); font-size: 13px; }

      .dsh-goal-card-body { border-top: 1px solid var(--dsw-alias-border-l2); margin: 0 20px; padding: 16px 0 16px; display: flex; flex-direction: column; gap: 14px; }

      .dsh-goal-card-field { display: flex; flex-direction: column; gap: 6px; }

      .dsh-goal-field-label-row { display: flex; align-items: center; justify-content: space-between; font-size: 13px; font-weight: 500; color: var(--dsw-alias-label-primary); }

      .dsh-goal-field-meta { display: flex; align-items: center; gap: 6px; font-size: 11px; color: var(--dsw-alias-label-tertiary); }

      .dsh-goal-override-tag { font-size: 11px; padding: 2px 6px; border-radius: 4px; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-secondary); border: 1px solid var(--dsw-alias-border-l2); }

      .dsh-goal-card-input { height: 36px; border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); border-radius: 8px; padding: 0 12px; font-size: 13px; width: 100%; box-sizing: border-box; }

      .dsh-goal-card-input:focus { outline: none; border-color: var(--dsw-alias-brand-primary); }

      .dsh-goal-card-input[aria-invalid="true"] { border-color: var(--dsw-alias-state-error-primary); }

      .dsh-goal-chev { margin-left: auto; flex: none; color: var(--dsw-alias-label-tertiary); transition: transform .16s ease; }

      .dsh-goal-chev-open { transform: rotate(180deg); }

      .dsh-goal-check-row { display: flex; align-items: center; justify-content: space-between; padding: 6px 0; }

      .dsh-goal-check { display: flex; align-items: center; gap: 8px; font-size: 13px; color: var(--dsw-alias-label-primary); cursor: pointer; }

      .dsh-goal-foot { border-top: 1px solid var(--dsw-alias-border-l2); display: flex; justify-content: flex-end; align-items: center; gap: 10px; padding: 14px 0 4px; }

      .dsh-goal-foot-note { color: var(--dsw-alias-state-error-primary); font-size: 12px; margin-right: auto; }

      .dsh-goal-btn-inline-reset { background: transparent; border: 0; cursor: pointer; padding: 2px 6px; display: flex; align-items: center; gap: 4px; border-radius: 4px; color: var(--dsw-alias-label-tertiary); font-size: 11px; }

      .dsh-goal-btn-inline-reset:hover { color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-layer-2); }

      .dsh-goal-discard { appearance: none; font: inherit; cursor: pointer; border: 1px solid var(--dsw-alias-border-l2); border-radius: 8px; padding: 6px 14px; font-size: 13px; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); transition: all 0.15s ease; }

      .dsh-goal-discard:hover:not(:disabled) { background: var(--dsw-alias-bg-layer-3, var(--dsw-alias-bg-layer-2)); border-color: var(--dsw-alias-label-dimmed, var(--dsw-alias-border-l2)); }

      .dsh-goal-discard:disabled { opacity: 0.4; cursor: not-allowed; }

      .dsh-goal-save { appearance: none; font: inherit; cursor: pointer; border: 1px solid transparent; border-radius: 8px; padding: 6px 16px; font-size: 13px; background: var(--dsw-alias-label-primary); color: var(--dsw-alias-bg-layer-3); font-weight: 500; transition: opacity 0.15s ease; }

      .dsh-goal-save:hover:not(:disabled) { opacity: 0.88; }

      .dsh-goal-save:disabled { opacity: 0.4; cursor: not-allowed; }

      .dsh-goal-intervene-card { padding: 12px; border-radius: 8px; background: var(--dsw-alias-bg-layer-2); border: 1px solid var(--dsw-alias-state-warn-primary, var(--dsw-alias-status-warning)); margin-bottom: 12px; }

      .dsh-goal-preplan-card { padding: 12px; border-radius: 8px; background: var(--dsw-alias-bg-layer-2); border: 1px solid var(--dsw-alias-brand-primary, var(--dsw-alias-border-l2)); margin-bottom: 12px; }

      .dsh-goal-activity-feed { padding: 10px 12px; border-radius: 8px; background: var(--dsw-alias-bg-layer-2); border: 1px solid var(--dsw-alias-border-l2); margin-top: 12px; }

      .dsh-goal-activity-list { max-height: 140px; overflow-y: auto; display: flex; flex-direction: column; gap: 6px; }

      .dsh-goal-activity-row { display: flex; align-items: center; gap: 8px; font-size: 11px; color: var(--dsw-alias-label-secondary); }

      .dsh-goal-activity-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--dsw-alias-brand-primary, var(--dsw-alias-brand-primary)); flex-shrink: 0; }

      .dsh-goal-activity-time { font-size: 10px; color: var(--dsw-alias-label-tertiary); flex-shrink: 0; }

      .dsh-goal-activity-text { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; flex: 1; }

      .dsh-goal-retrospective-card { padding: 12px; border-radius: 8px; background: var(--dsw-alias-bg-layer-2); border: 1px solid var(--dsw-alias-border-l2); margin-top: 12px; }

      .dsh-goal-chip-btn { padding: 3px 8px; border-radius: 9999px; background: var(--dsw-alias-bg-layer-2); border: 1px solid var(--dsw-alias-border-l2); color: var(--dsw-alias-label-primary); font-size: 11px; cursor: pointer; transition: all 0.15s ease; }

      .dsh-goal-chip-btn:hover { background: var(--dsw-alias-interactive-bg-hover); border-color: var(--dsw-alias-border-l1); }

      .dsh-goal-lock-badge { font-size: 10px; padding: 1px 6px; border-radius: 4px; background: var(--dsw-alias-state-warn-tertiary, var(--dsw-alias-bg-layer-3)); color: var(--dsw-alias-state-warn-primary, var(--dsw-alias-status-warning)); border: 1px solid var(--dsw-alias-state-warn-primary, var(--dsw-alias-status-warning)); margin-left: 6px; }

      .dsh-goal-gate-badge { font-size: 10px; padding: 1px 6px; border-radius: 4px; background: var(--dsw-alias-bg-layer-3); color: var(--dsw-alias-brand-primary); border: 1px solid var(--dsw-alias-brand-primary); margin-left: 6px; display: inline-flex; align-items: center; gap: 3px; }

      .dsh-goal-template-chip.active { border-color: var(--dsw-alias-brand-primary); font-weight: 600; background: var(--dsw-alias-bg-layer-3); }

      .dsh-goal-operator-card { background: var(--dsw-alias-bg-layer-1); border: 1px solid var(--dsw-alias-state-warn-primary, var(--dsw-alias-status-warning)); border-radius: 6px; padding: 10px 12px; margin-top: 8px; }

      .dsh-goal-tpl-vars-box { background: var(--dsw-alias-bg-layer-1); border: 1px solid var(--dsw-alias-border-l1); border-radius: 6px; padding: 8px 10px; margin-bottom: 10px; }

      .dsh-goal-gate-error { font-size: 11px; color: var(--dsw-alias-state-error-primary); margin-top: 3px; padding: 2px 6px; border-radius: 3px; background: var(--dsw-alias-bg-layer-2); font-family: monospace; }
      .dsh-goal-tabs { display: flex; gap: 8px; border-bottom: 1px solid var(--dsw-alias-border-l1); margin: 10px 0 14px 0; padding-bottom: 6px; }
      .dsh-goal-tab-btn { background: transparent; border: none; font-size: 13px; font-weight: 500; color: var(--dsw-alias-label-secondary); cursor: pointer; padding: 6px 12px; border-radius: 6px; display: inline-flex; align-items: center; gap: 6px; transition: all 0.15s ease; }
      .dsh-goal-tab-btn:hover { color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-layer-2); }
      .dsh-goal-tab-btn.active { color: var(--dsw-alias-brand-primary); background: var(--dsw-alias-bg-layer-2); font-weight: 600; }
      .dsh-goal-diff-box { display: flex; flex-direction: column; gap: 10px; }
      .dsh-goal-diff-summary { display: flex; align-items: center; justify-content: space-between; background: var(--dsw-alias-bg-layer-1); border: 1px solid var(--dsw-alias-border-l1); border-radius: 6px; padding: 8px 12px; font-size: 12px; }
      .dsh-goal-diff-stat-pill { display: inline-flex; align-items: center; gap: 8px; font-weight: 600; }
      .dsh-goal-diff-ins { color: var(--dsw-alias-state-success-primary); }
      .dsh-goal-diff-del { color: var(--dsw-alias-state-error-primary); }
      .dsh-goal-diff-files-list { display: flex; flex-wrap: wrap; gap: 6px; max-height: 100px; overflow-y: auto; }
      .dsh-goal-diff-file-chip { display: inline-flex; align-items: center; gap: 6px; background: var(--dsw-alias-bg-layer-2); border: 1px solid var(--dsw-alias-border-l1); border-radius: 4px; padding: 3px 8px; font-size: 11px; font-family: monospace; cursor: pointer; color: var(--dsw-alias-label-secondary); }
      .dsh-goal-diff-file-chip.active { border-color: var(--dsw-alias-brand-primary); color: var(--dsw-alias-label-primary); }
      .dsh-goal-diff-viewer { background: var(--dsw-alias-bg-layer-1); border: 1px solid var(--dsw-alias-border-l1); border-radius: 6px; padding: 10px; font-family: monospace; font-size: 12px; line-height: 1.45; max-height: 380px; overflow: auto; white-space: pre-wrap; word-break: break-all; }
      .dsh-goal-diff-line { display: block; padding: 1px 4px; border-radius: 2px; }
      .dsh-goal-diff-line-add { background: var(--dsw-alias-state-success-tertiary, var(--dsw-alias-interactive-bg-hover)); color: var(--dsw-alias-state-success-primary); }
      .dsh-goal-diff-line-del { background: var(--dsw-alias-interactive-bg-hover-danger, var(--dsw-alias-interactive-bg-hover)); color: var(--dsw-alias-state-error-primary); }
      .dsh-goal-diff-line-hunk { background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-brand-primary); }
      .dsh-goal-diff-line-header { color: var(--dsw-alias-label-tertiary); font-weight: 600; }
      .dsh-goal-diff-empty { padding: 24px; text-align: center; color: var(--dsw-alias-label-secondary); font-size: 13px; }
      /* Sub-goals and Compaction (Issue 167 and Issue 170) */
      .dsh-goal-badge-subgoal { background: var(--dsw-alias-interactive-bg-hover-accent, var(--dsw-alias-interactive-bg-hover)); color: var(--dsw-alias-brand-primary, var(--dsw-alias-label-primary)); border: 1px solid var(--dsw-alias-border-l2, var(--dsw-alias-border-l2)); }
      .dsh-goal-breadcrumbs { display: inline-flex; align-items: center; gap: 4px; font-size: 13px; color: var(--dsw-alias-label-secondary); }
      .dsh-goal-breadcrumb-item { color: var(--dsw-alias-label-secondary); }
      .dsh-goal-breadcrumb-item.active { color: var(--dsw-alias-label-primary); font-weight: 600; }
      .dsh-goal-crumb-sep { color: var(--dsw-alias-label-tertiary); margin: 0 2px; }
      .dsh-goal-subgoals-box { display: flex; flex-direction: column; gap: 10px; padding: 4px 0; }
      .dsh-goal-subgoals-list { display: flex; flex-direction: column; gap: 8px; }
      .dsh-goal-subgoal-card { background: var(--dsw-alias-bg-layer-2, var(--dsw-alias-interactive-bg-hover)); border: 1px solid var(--dsw-alias-border-l2); border-radius: 6px; padding: 10px 12px; display: flex; flex-direction: column; gap: 4px; }
      .dsh-goal-subgoal-header { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
      .dsh-goal-subgoal-title { font-weight: 600; font-size: 13px; color: var(--dsw-alias-label-primary); }
      .dsh-goal-subgoal-summary { font-size: 12px; color: var(--dsw-alias-label-secondary); }
      .dsh-goal-compacted-pill { display: inline-flex; align-items: center; gap: 3px; font-size: 10px; padding: 1px 5px; border-radius: 3px; background: var(--dsw-alias-bg-layer-2, var(--dsw-alias-interactive-bg-hover)); color: var(--dsw-alias-state-success-primary, var(--dsw-alias-label-secondary)); border: 1px solid var(--dsw-alias-border-l2); margin-left: 6px; }
      .dsh-goal-stat-cost { background: var(--dsw-alias-bg-layer-2, var(--dsw-alias-interactive-bg-hover)); color: var(--dsw-alias-state-warn-primary, var(--dsw-alias-label-secondary)); border: 1px solid var(--dsw-alias-border-l2); }
      .dsh-goal-badge-cost-limit { background: var(--dsw-alias-state-error-primary, var(--dsw-alias-state-warn-primary, var(--dsw-alias-status-warning))); color: var(--dsw-alias-bg-layer-2, var(--dsw-alias-label-primary-inverted)); font-weight: 600; }
    `;    function injectStylesOnce() {
      if (typeof document === 'undefined') return;

      if (document.getElementById('dsh-goal-styles')) return;

      const style = document.createElement('style');

      style.id = 'dsh-goal-styles';

      style.dataset.dshPlugin = NS;

      style.textContent = CSS_STYLES;

      document.head.appendChild(style);
    }

    // Synthesize audio chimes via Web Audio API (Item 6) & soundScheme (#92)

    function playGoalChime(isSuccess = true, scheme = 'default') {
      if (typeof window === 'undefined') return;
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        const actx = new AudioCtx();
        if (actx.state === 'suspended') {
          actx.resume().catch((err) => { console.warn('[dsh-goal] Audio context resume failed:', err); });
        }
        const now = actx.currentTime;
        if (scheme === 'retro') {
          const notes = isSuccess ? [330, 440, 554, 659] : [300, 220, 160];
          notes.forEach((freq, idx) => {
            const osc = actx.createOscillator();
            const gain = actx.createGain();
            osc.type = 'square';
            osc.frequency.setValueAtTime(freq, now + idx * 0.08);
            gain.gain.setValueAtTime(0.08, now + idx * 0.08);
            gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.1);
            osc.connect(gain);
            gain.connect(actx.destination);
            osc.start(now + idx * 0.08);
            osc.stop(now + idx * 0.08 + 0.12);
          });
          setTimeout(() => { try { actx.close(); } catch (err) { if (typeof console !== 'undefined' && console.debug) console.debug(err); /* ignore */ } }, 1000); return;
          return;
        }
        if (scheme === 'minimal') {
          const osc = actx.createOscillator();
          const gain = actx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(isSuccess ? 880 : 330, now);
          gain.gain.setValueAtTime(0.001, now);
          gain.gain.exponentialRampToValueAtTime(0.12, now + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
          osc.connect(gain);
          gain.connect(actx.destination);
          osc.start(now);
          osc.stop(now + 0.4);
          setTimeout(() => { try { actx.close(); } catch (err) { if (typeof console !== 'undefined' && console.debug) console.debug(err); /* ignore */ } }, 1000); return;
          return;
        }

        // Pentatonic chords: success ascending C5-E5-G5-C6; failure descending G4-Eb4-C4

        const notes = isSuccess

          ? [523.25, 659.25, 783.99, 1046.50]

          : [392.00, 311.13, 261.63];

        notes.forEach((freq, idx) => {
          const osc = actx.createOscillator();

          const gain = actx.createGain();

          osc.type = 'sine';

          osc.frequency.setValueAtTime(freq, now + idx * 0.12);

          gain.gain.setValueAtTime(0.001, now + idx * 0.12);

          gain.gain.exponentialRampToValueAtTime(0.15, now + idx * 0.12 + 0.02);

          gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.12 + 0.4);

          osc.connect(gain);

          gain.connect(actx.destination);

          osc.start(now + idx * 0.12);

          osc.stop(now + idx * 0.12 + 0.45);
        });

        setTimeout(() => {
          try { actx.close(); } catch (err) { if (typeof console !== 'undefined' && console.debug) console.debug(err); /* ignore audio context close error */ }
        }, 2000);
      } catch (err) { if (typeof console !== 'undefined' && console.debug) console.debug(err); /* handled defensively */ }
    }

    // Voice announcement via Web Speech API (#92)
    function speakGoalAnnouncement(text, enabled = false) {
      if (!enabled || typeof window === 'undefined' || !window.speechSynthesis) return;
      try {
        const utter = new SpeechSynthesisUtterance(text);
        utter.rate = 1.0;
        utter.pitch = 1.0;
        window.speechSynthesis.speak(utter);
      } catch (err) { if (typeof console !== 'undefined' && console.debug) console.debug(err); /* defensive */ }
    }

    // --- REPORT GENERATOR FOR GITHUB / GITEA PR COMMENT ---

    function generateGitHubPRComment(state) {
      if (!state) return '';

      const title = state.title || 'Goal Report';

      const status = state.state === 'COMPLETED' ? 'COMPLETED' : state.state;

      const elapsed = state.formattedElapsed || '0s';

      const iter = `${state.iterationsCount || 0}/${state.maxIterations || 25}`;

      const totalTokens = state.tokensUsage?.totalTokens || 0;

      const promptTokens = state.tokensUsage?.promptTokens || 0;

      const compTokens = state.tokensUsage?.completionTokens || 0;

      const gitCommit = state.gitStartCommit ? ` &nbsp;|&nbsp; **Git Start:** \`${state.gitStartCommit}\` 📌` : '';

      let md = `## 🎯 Autonomous Goal Resolution: ${title}\n\n`;

      md += `> **Status:** \`${status}\` 🚀 &nbsp;|&nbsp; **Duration:** \`${elapsed}\` ⏱️ &nbsp;|&nbsp; **Iterations:** \`${iter}\` 🔄${gitCommit}\n\n`;

      if (totalTokens > 0) {
        md += `### 📊 Telemetry & Token Usage\n`;

        md += `- **Total Tokens:** \`${totalTokens.toLocaleString('en-US')}\` (Prompt: \`${promptTokens.toLocaleString('en-US')}\`, Completion: \`${compTokens.toLocaleString('en-US')}\`)\n\n`;
      }

      if (state.resultSummary) {
        md += `### 📦 Deliverables & Achievements\n${state.resultSummary}\n\n`;
      } else if (state.description) {
        md += `### 📝 Objective\n${state.description}\n\n`;
      }

      const milestones = state.milestones || [];

      if (milestones.length > 0) {
        const completedCount = milestones.filter(m => m.status === 'completed').length;

        md += `<details>\n<summary><b>📋 Milestones Breakdown (${completedCount}/${milestones.length} Completed)</b></summary>\n\n`;

        md += `| # | Status | Milestone | Notes |\n|---|---|---|---|\n`;

        milestones.forEach((m, idx) => {
          const mark = m.status === 'completed' ? '✅ Done' : m.status === 'in_progress' ? '🔄 In Progress' : '⏳ Pending';

          const cleanTitle = (m.title || '').replace(/\|/g, '\\|');

          const cleanNotes = (m.notes || '').replace(/\|/g, '\\|');

          md += `| ${idx + 1} | ${mark} | ${cleanTitle} | ${cleanNotes || '—'} |\n`;
        });

        md += `\n</details>\n\n`;
      }

      md += `*Automated by [@goodandready/dsh-goal](https://github.com/GooDAnDReaDY/dsh-goal)*\n`;

      return md;
    }

    // --- MARKDOWN REPORT GENERATOR ---

    function generateMarkdownReport(state) {
      if (!state) return '';

      const title = state.title || 'Goal Report';

      const status = state.state === 'COMPLETED' ? 'COMPLETED' : state.state;

      const elapsed = state.formattedElapsed || '0s';

      const iter = `${state.iterationsCount || 0}/${state.maxIterations || 25}`;

      const totalTokens = state.tokensUsage?.totalTokens || 0;

      const promptTokens = state.tokensUsage?.promptTokens || 0;

      const compTokens = state.tokensUsage?.completionTokens || 0;

      let md = `# 🎯 Goal Report: ${title}\n\n`;

      md += `**Status:** \`${status}\` | **Duration:** \`${elapsed}\` | **Iterations:** \`${iter}\`\n`;

      if (totalTokens > 0) {
        md += `**Tokens:** \`${totalTokens.toLocaleString('en-US')}\` (Prompt: \`${promptTokens.toLocaleString('en-US')}\`, Completion: \`${compTokens.toLocaleString('en-US')}\`)\n`;
      }

      md += '\n';

      if (state.description) {
        md += `### Description\n${state.description}\n\n`;
      }

      if (state.resultSummary) {
        md += `### Summary & Deliverables\n${state.resultSummary}\n\n`;
      }

      const milestones = state.milestones || [];

      if (milestones.length > 0) {
        md += `### Milestones\n| # | Status | Title | Notes |\n|---|---|---|---|\n`;

        milestones.forEach((m, idx) => {
          const mark = m.status === 'completed' ? '✅ Done' : m.status === 'in_progress' ? '🔄 In Progress' : '⏳ Pending';

          const cleanTitle = (m.title || '').replace(/\|/g, '\\|');

          const cleanNotes = (m.notes || '').replace(/\|/g, '\\|');

          md += `| ${idx + 1} | ${mark} | ${cleanTitle} | ${cleanNotes || '—'} |\n`;
        });

        md += '\n';
      }

      md += `*Generated by DSH Goal Engine at ${new Date().toISOString()}*\n`;

      return md;
    }

    // --- MODAL DETAILS: TABS & VIEWS (Issue 203) ---

    function GoalDetailsDiffBox({ state, diffData, diffLoading, diffError, fetchDiff, selectedFile, setSelectedFile, t }) {
        return React.createElement(
          "div",
          { className: "dsh-goal-diff-box" },
          React.createElement(
            "div",
            { className: "dsh-goal-diff-summary" },
            React.createElement(
              "div",
              { style: { display: "flex", alignItems: "center", gap: 8 } },
              React.createElement("span", null, (t("diffBaseCommit") || "Base:") + " ", React.createElement("code", null, (diffData && diffData.base ? diffData.base : (state.gitStartCommit || "main")).slice(0, 7))),
              React.createElement("span", null, "→"),
              React.createElement("span", null, (t("diffTargetBranch") || "Target:") + " ", React.createElement("code", null, (diffData && diffData.target) || state.gitBranch || state.branchName || "HEAD"))
            ),
            React.createElement(
              "div",
              { style: { display: "flex", alignItems: "center", gap: 8 } },
              diffData && diffData.stats ? React.createElement(
                "span",
                { className: "dsh-goal-diff-stat-pill" },
                React.createElement("span", { className: "dsh-goal-diff-ins" }, "+" + diffData.stats.insertions),
                React.createElement("span", { className: "dsh-goal-diff-del" }, "-" + diffData.stats.deletions)
              ) : null,
              React.createElement(
                "button",
                {
                  type: "button",
                  className: "dsh-goal-btn icon-only",
                  style: { padding: "2px 8px", fontSize: 11 },
                  onClick: fetchDiff,
                  title: t("diffRefresh") || "Refresh Diff",
                },
                "🔄"
              )
            )
          ),
          diffData && diffData.files && diffData.files.length > 0 ? React.createElement(
            "div",
            { className: "dsh-goal-diff-files-list" },
            React.createElement(
              "span",
              {
                className: `dsh-goal-diff-file-chip${selectedFile === null ? " active" : ""}`,
                onClick: () => setSelectedFile(null),
              },
              (t("allFiles") || "All Files") + ` (${diffData.files.length})`
            ),
            diffData.files.map((f) => React.createElement(
              "span",
              {
                key: f.path,
                className: `dsh-goal-diff-file-chip${selectedFile === f.path ? " active" : ""}`,
                onClick: () => setSelectedFile(selectedFile === f.path ? null : f.path),
                title: `${f.path} (+${f.insertions} / -${f.deletions})`,
              },
              `${f.path.split("/").pop()} `,
              React.createElement("span", { className: "dsh-goal-diff-ins" }, "+" + f.insertions),
              "/",
              React.createElement("span", { className: "dsh-goal-diff-del" }, "-" + f.deletions)
            ))
          ) : null,
          diffLoading ? React.createElement("div", { className: "dsh-goal-diff-empty" }, t("diffLoading") || "Loading diff...")
            : diffError ? React.createElement("div", { className: "dsh-goal-diff-empty dsh-goal-gate-error" }, "Error: " + diffError)
            : !diffData || !diffData.diff || diffData.diff.trim().length === 0 ? React.createElement("div", { className: "dsh-goal-diff-empty" }, t("diffNoChanges") || "No git changes detected relative to base commit.")
            : React.createElement(
                "div",
                { className: "dsh-goal-diff-viewer" },
                (() => {
                  const allLines = diffData.diff.split("\n");
                  let linesToShow = allLines;
                  if (selectedFile) {
                    const fileChunks = [];
                    let collecting = false;
                    for (const l of allLines) {
                      if (l.startsWith("diff --git ")) {
                        const bPart = l.split(" b/")[1] || "";
                        collecting = bPart === selectedFile;
                      }
                      if (collecting) fileChunks.push(l);
                    }
                    if (fileChunks.length > 0) linesToShow = fileChunks;
                  }
                  return linesToShow.map((line, idx) => {
                    let lineClass = "dsh-goal-diff-line";
                    if (line.startsWith("+") && !line.startsWith("+++")) {
                      lineClass += " dsh-goal-diff-line-add";
                    } else if (line.startsWith("-") && !line.startsWith("---")) {
                      lineClass += " dsh-goal-diff-line-del";
                    } else if (line.startsWith("@@")) {
                      lineClass += " dsh-goal-diff-line-hunk";
                    } else if (line.startsWith("diff --git") || line.startsWith("index ") || line.startsWith("---") || line.startsWith("+++")) {
                      lineClass += " dsh-goal-diff-line-header";
                    }
                    return React.createElement("span", { key: idx, className: lineClass }, line || " ");
                  });
                })()
              )
        );
      };

    function GoalDetailsSubGoalsBox({ state, t }) {
        const subList = Array.isArray(state.subGoals) ? state.subGoals : [];
        return React.createElement(
          'div',
          { className: 'dsh-goal-subgoals-box' },
          state.isSubGoal
            ? React.createElement(
                'div',
                { className: 'dsh-goal-subgoal-card', style: { borderStyle: 'dashed' } },
                React.createElement('div', { style: { fontSize: 11, color: 'var(--dsw-alias-brand-primary)', fontWeight: 600 } }, '🌱 ' + (t('parentGoalBanner') || 'Child Sub-goal of:')),
                React.createElement('div', { style: { fontSize: 12, color: 'var(--dsw-alias-label-secondary)' } }, state.parentGoalId || 'Parent Goal')
              )
            : null,
          subList.length === 0
            ? React.createElement('div', { className: 'dsh-goal-diff-empty' }, t('noSubGoals') || 'No sub-goals spawned yet.')
            : React.createElement(
                'div',
                { className: 'dsh-goal-subgoals-list' },
                subList.map((sub, idx) =>
                  React.createElement(
                    'div',
                    { key: sub.id || sub.subGoalId || idx, className: 'dsh-goal-subgoal-card' },
                    React.createElement(
                      'div',
                      { className: 'dsh-goal-subgoal-header' },
                      React.createElement('span', { className: 'dsh-goal-subgoal-title' }, sub.title),
                      React.createElement(
                        'span',
                        {
                          className: 'dsh-goal-badge ' + (sub.state === 'COMPLETED' ? 'dsh-goal-badge-ok' : sub.state === 'RUNNING' ? 'dsh-goal-badge-plan' : ''),
                        },
                        sub.state || 'PENDING'
                      )
                    ),
                    sub.resultSummary
                      ? React.createElement(
                          'div',
                          { className: 'dsh-goal-subgoal-summary' },
                          sub.resultSummary
                        )
                      : null
                  )
                )
              )
        );
      };

    function GoalDetailsRetrospectiveCard({ state, isCompleted, t }) {
      if (!isCompleted || !state?.retrospective) return null;
      return React.createElement(
                  'div',
                  { className: 'dsh-goal-retrospective-card' },
                  React.createElement('div', { style: { fontWeight: 600, fontSize: 13, marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 } },
                    React.createElement('span', null, '📊'),
                    React.createElement('span', null, t('retrospectiveTitle') || 'Goal Retrospective')
                  ),
                  React.createElement(
                    'div',
                    { style: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, fontSize: 11 } },
                    React.createElement('div', null,
                      React.createElement('div', { style: { color: 'var(--dsw-alias-label-tertiary)' } }, t('durationLabel') || 'Duration'),
                      React.createElement('div', { style: { fontWeight: 600 } }, state.formattedElapsed || ((state.retrospective.elapsedSeconds || 0) + 's')),
                    ),
                    React.createElement('div', null,
                      React.createElement('div', { style: { color: 'var(--dsw-alias-label-tertiary)' } }, t('tokens') || 'Tokens'),
                      React.createElement('div', { style: { fontWeight: 600 } }, state.retrospective.totalTokens ?? state.tokensUsage?.totalTokens ?? 0),
                    ),
                    React.createElement('div', null,
                      React.createElement('div', { style: { color: 'var(--dsw-alias-label-tertiary)' } }, t('filesModifiedLabel') || 'Files Modified'),
                      React.createElement('div', { style: { fontWeight: 600 } }, String(state.retrospective.filesChangedCount || 0)),
                    ),
                    React.createElement('div', null,
                      React.createElement('div', { style: { color: 'var(--dsw-alias-label-tertiary)' } }, t('toolCallsLabel') || 'Tool Calls'),
                      React.createElement('div', { style: { fontWeight: 600 } }, String(state.retrospective.totalToolCalls || 0) + (state.retrospective.failedToolCalls ? ' (' + state.retrospective.failedToolCalls + ' failed)' : '')),
                    ),
                    React.createElement('div', null,
                      React.createElement('div', { style: { color: 'var(--dsw-alias-label-tertiary)' } }, t('toolFailureRateLabel') || 'Tool Failure Rate'),
                      React.createElement('div', { style: { fontWeight: 600 } }, `${state.retrospective.toolFailureRate || 0}%`),
                    ),
                    React.createElement('div', null,
                      React.createElement('div', { style: { color: 'var(--dsw-alias-label-tertiary)' } }, t('milestonesLabel') || 'Milestones'),
                      React.createElement('div', { style: { fontWeight: 600 } }, `${state.retrospective.completedMilestones || 0}/${state.retrospective.totalMilestones || 0}`),
                    )
                  )
                );
    }


    function GoalDetailsMilestonesList({ state, milestones, onAction, t, isCompleted }) {
      return React.createElement(
              'div',
              { style: { display: 'flex', flexDirection: 'column', gap: 8, marginTop: 4 } },
              React.createElement('div', { style: { fontWeight: 600, fontSize: 13, color: 'var(--dsw-alias-label-primary)' } }, t('milestones') || 'Plan of work:'),
              milestones.length === 0
                ? React.createElement('div', { style: { color: 'var(--dsw-alias-label-tertiary)', fontSize: 12, padding: '8px 0' } }, t('noMilestones') || 'Agent is preparing the plan of work...')
                : milestones.map((m, i) =>
                    React.createElement(
                      'div',
                      { key: m.id || i, className: 'dsh-goal-milestone-item' },
                      React.createElement('span', { style: { fontSize: 15 } }, m.status === 'completed' ? '✅' : m.status === 'in_progress' ? '🔄' : '⏳'),
                      React.createElement(
                        'div',
                        { style: { flex: 1, minWidth: 0 } },
                        React.createElement(
                          'div',
                          {
                            style: {
                              textDecoration: m.status === 'completed' ? 'line-through' : 'none',
                              color: m.status === 'completed' ? 'var(--dsw-alias-label-tertiary)' : 'inherit',
                              fontWeight: m.status === 'in_progress' ? 600 : 400,
                            },
                          },
                          `${i + 1}. ${m.title}`,
                          m.compactionSummary
                            ? React.createElement(
                                'span',
                                { className: 'dsh-goal-compacted-pill', title: m.compactionSummary },
                                '⚡ ' + (t('compactedBadge') || 'Compacted')
                              )
                            : null,
                          m.verificationCommand
                            ? React.createElement(
                                'span',
                                {
                                  className: 'dsh-goal-gate-badge',
                                  title: `${t('verificationGate') || 'Acceptance gate'}: ${m.verificationCommand}`,
                                },
                                `🛡️ ${m.verificationCommand}`
                              )
                            : null,
                          Array.isArray(m.dependsOn) && m.dependsOn.some((depId) => {
                            const prereq = milestones.find((x) => x.id === depId || x.title === depId);
                            return prereq && prereq.status !== 'completed';
                          })
                            ? React.createElement('span', { className: 'dsh-goal-lock-badge' }, `🔒 ${t('waitingPrereq') || 'waiting for prereq'}`)
                            : null,
                        ),
                        m.notes ? React.createElement('div', { style: { fontSize: 12, color: 'var(--dsw-alias-label-tertiary)', marginTop: 2 } }, m.notes) : null,
                        m.verificationError
                          ? React.createElement(
                              'div',
                              { className: 'dsh-goal-gate-error' },
                              `⚠️ ${t('verificationFailed') || 'Gate failed'}: ${m.verificationError}`
                            )
                          : null,
                        Array.isArray(m.checklist) && m.checklist.length > 0
                          ? React.createElement(
                              'div',
                              { className: 'dsh-goal-checklist' },
                              m.checklist.map((item, itemIdx) =>
                                React.createElement(
                                  'label',
                                  { key: itemIdx, className: 'dsh-goal-checklist-item' },
                                  React.createElement('input', {
                                    type: 'checkbox',
                                    checked: Boolean(item.done),
                                    onChange: () => onAction?.('toggle_checklist_item', { milestoneId: m.id, itemIndex: itemIdx, done: !item.done }),
                                  }),
                                  React.createElement(
                                    'span',
                                    { style: { textDecoration: item.done ? 'line-through' : 'none', color: item.done ? 'var(--dsw-alias-label-tertiary)' : 'inherit' } },
                                    item.text
                                  )
                                )
                              )
                            )
                          : null,
                        m.checkpointCommit
                          ? React.createElement(
                              'div',
                              { style: { marginTop: 4 } },
                              React.createElement(
                                'button',
                                {
                                  type: 'button',
                                  className: 'dsh-goal-btn-inline-reset',
                                  style: { fontSize: 11, padding: '1px 6px' },
                                  title: t('rollbackBtn') || 'Rollback to Checkpoint',
                                  onClick: () => {
                                    if (confirm(t('rollbackConfirm') || `Rollback working tree to checkpoint ${m.checkpointCommit}?`)) {
                                      onAction?.('rollback_milestone', { commit: m.checkpointCommit });
                                    }
                                  },
                                },
                                `↩ ${m.checkpointCommit}`
                              )
                            )
                          : null,
                      ),
                    ),
                  ),
            ),
            // Git Branch Action Controls (#86)
            state.gitBranch
              ? React.createElement(
                  'div',
                  { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, padding: '8px 10px', borderRadius: 8, background: 'var(--dsw-alias-bg-layer-2)', border: '1px solid var(--dsw-alias-border-l2)', marginTop: 8 } },
                  React.createElement('span', { className: 'dsh-goal-git-badge', style: { margin: 0 } }, `🌿 ${state.gitBranch}`),
                  (isCompleted || state.state === 'CANCELLED')
                    ? React.createElement(
                        'div',
                        { style: { display: 'flex', gap: 6 } },
                        React.createElement('button', {
                          type: 'button',
                          className: 'dsh-goal-btn',
                          style: { fontSize: 11, padding: '2px 8px' },
                          onClick: () => onAction('branch_action', { operation: 'merge', sessionId: state.sessionId })
                        }, t('mergeBranch') || 'Merge Branch'),
                        React.createElement('button', {
                          type: 'button',
                          className: 'dsh-goal-btn',
                          style: { fontSize: 11, padding: '2px 8px' },
                          onClick: () => onAction('branch_action', { operation: 'discard', sessionId: state.sessionId })
                        }, t('discardBranch') || 'Discard Branch')
                      )
                    : null
                )
              : null;
    }
    // --- MODAL DETAILS ---
    function GoalDetailsModal({ state, onClose, onAction, t }) {
      if (!state) return null;
      const milestones = state.milestones || [];
      const isCompleted = state.state === 'COMPLETED';
      const isPlanMode = state.mode === 'plan' || state.state === 'PLANNING';
      const [copied, setCopied] = useState(false);
      const [prCopied, setPrCopied] = useState(false);
      const [gitCopied, setGitCopied] = useState(false);
      const [artifactSaved, setArtifactSaved] = useState(false);
      const [savingArtifact, setSavingArtifact] = useState(false);
      const [nudgeText, setNudgeText] = useState('');
      const [nudgeSent, setNudgeSent] = useState(false);
      const [interveneText, setInterveneText] = useState('');
      const [interveneSent, setInterveneSent] = useState(false);
      const [copiedNotes, setCopiedNotes] = useState(false);
      const [notifiedTelegram, setNotifiedTelegram] = useState(false);
      const [dispatchingTelegram, setDispatchingTelegram] = useState(false);
      const [activeTab, setActiveTab] = useState("overview");
      const [diffData, setDiffData] = useState(null);
      const [diffLoading, setDiffLoading] = useState(false);
      const [diffError, setDiffError] = useState(null);
      const [selectedFile, setSelectedFile] = useState(null);
      const fetchDiff = useCallback(() => {
        setDiffLoading(true);
        setDiffError(null);
        const sid = state.sessionId || "default";
        const url = "/dsh-goal/diff?sessionId=" + encodeURIComponent(sid);
        if (typeof fetch === "function") {
          fetch(url)
            .then((res) => {
              if (!res.ok) throw new Error("HTTP " + res.status);
              return res.json();
            })
            .then((data) => {
              if (data && data.ok) {
                setDiffData(data);
              } else {
                setDiffError((data && data.error) || "Failed to load diff");
              }
            })
            .catch((err) => {
              setDiffError(err.message || "Network error");
            })
            .finally(() => {
              setDiffLoading(false);
            });
        } else {
          setDiffLoading(false);
        }
      }, [state.sessionId]);
      useEffect(() => {
        if (activeTab === "diff") {
          fetchDiff();
        }
      }, [activeTab, fetchDiff]);
      const totalTokens = state.tokensUsage?.totalTokens || 0;
      const promptTokens = state.tokensUsage?.promptTokens || 0;
      const compTokens = state.tokensUsage?.completionTokens || 0;
      const tokensFormatted = totalTokens > 0
        ? (totalTokens >= 1000 ? `${(totalTokens / 1000).toFixed(1)}k` : `${totalTokens}`)
        : '—';
      const tokensTooltip = totalTokens > 0
        ? `Prompt: ${promptTokens.toLocaleString('en-US')} | Completion: ${compTokens.toLocaleString('en-US')} | Total: ${totalTokens.toLocaleString('en-US')}`
        : 'Tokens not recorded yet';
      const handleCopyReleaseNotes = async () => {
        try {
          const res = await fetch('/dsh-goal/action', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'export_release_notes', sessionId: state.sessionId }),
          });
          const json = await res.json();
          const notesText = json?.releaseNotes || '';
          if (notesText && typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
            await navigator.clipboard.writeText(notesText);
            setCopiedNotes(true);
            setTimeout(() => setCopiedNotes(false), 2500);
          }
        } catch (e) {
          console.warn('[dsh-goal] Failed to export release notes:', e);
        }
      };
      const handleSendTelegram = async () => {
        setDispatchingTelegram(true);
        try {
          const res = await fetch('/dsh-goal/action', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'notify_telegram', sessionId: state.sessionId }),
          });
          const json = await res.json();
          if (json?.ok) {
            setNotifiedTelegram(true);
            setTimeout(() => setNotifiedTelegram(false), 3000);
          }
        } catch (e) {
          console.warn('[dsh-goal] Failed to notify telegram:', e);
        } finally {
          setDispatchingTelegram(false);
        }
      };
      const handleCopyReport = () => {
        const md = generateMarkdownReport(state);
        if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
          navigator.clipboard.writeText(md).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 2500);
          }).catch((err) => {
            console.warn('[dsh-goal] Clipboard copy failed:', err);
          });
        }
      };
      return React.createElement(
        'div',
        { className: 'dsh-goal-modal-overlay', onClick: onClose },
        React.createElement(
          'div',
          {
            className: 'dsh-goal-modal',
            onClick: (e) => e.stopPropagation(),
          },
          React.createElement(
            'div',
            { className: 'dsh-goal-modal-head' },
            React.createElement(
              'div',
              { className: 'dsh-goal-modal-title' },
              isCompleted
                ? React.createElement(IconCheck, { size: 18, className: 'dsh-goal-badge-ok' })
                : React.createElement(IconTarget, { size: 18 }),
              isCompleted ? (t('modalTitleCompleted') || 'Goal completed: plan and results') : (t('modalTitle') || 'Goal plan and status'),
            ),
            React.createElement(
              'button',
              {
                className: 'dsh-goal-btn icon-only close',
                onClick: onClose,
                title: t('close') || 'Close',
              },
              '✕',
            ),
          ),
          React.createElement(
            'div',
            { className: 'dsh-goal-modal-body' },
            React.createElement(
              'div',
              null,
              React.createElement('div', { style: { fontWeight: 600, fontSize: 16, marginBottom: 4, color: 'var(--dsw-alias-label-primary)' } }, state.title),
              state.description ? React.createElement('div', { style: { color: 'var(--dsw-alias-label-secondary)', fontSize: 13, marginBottom: 6, lineHeight: 1.4 } }, state.description) : null,
            ),
            React.createElement(
              'div',
              { className: 'dsh-goal-tabs' },
              React.createElement(
                'button',
                {
                  type: 'button',
                  className: `dsh-goal-tab-btn${activeTab === "overview" ? " active" : ""}`,
                  onClick: () => setActiveTab("overview"),
                },
                "📋 " + (t("tabOverview") || "Plan & Overview")
              ),
              React.createElement(
                'button',
                {
                  type: 'button',
                  className: `dsh-goal-tab-btn${activeTab === "diff" ? " active" : ""}`,
                  onClick: () => setActiveTab("diff"),
                },
                "🔍 " + (t("tabDiff") || "Changes / Diff") + (diffData && diffData.stats && diffData.stats.filesChanged ? ` (${diffData.stats.filesChanged})` : "")
              ),
              React.createElement(
                'button',
                {
                  type: 'button',
                  className: `dsh-goal-tab-btn${activeTab === "subgoals" ? " active" : ""}`,
                  onClick: () => setActiveTab("subgoals"),
                },
                "🌳 " + (t("tabSubGoals") || "Sub-goals") + (state.subGoals && state.subGoals.length > 0 ? ` (${state.subGoals.length})` : "")
              )
            ),
            activeTab === 'diff'
              ? React.createElement(GoalDetailsDiffBox, { state, diffData, diffLoading, diffError, fetchDiff, selectedFile, setSelectedFile, t })
              : activeTab === 'subgoals'
              ? React.createElement(GoalDetailsSubGoalsBox, { state, t })
              : React.createElement(
                  React.Fragment,
                  null,
                  isPlanMode && !isCompleted
              ? React.createElement(
                  'div',
                  { className: 'dsh-goal-plan-banner' },
                  React.createElement(
                    'div',
                    { style: { display: 'flex', flexDirection: 'column', gap: 2 } },
                    React.createElement(
                      'div',
                      { style: { display: 'flex', alignItems: 'center', gap: 6 } },
                      React.createElement('span', { className: 'dsh-goal-badge dsh-goal-badge-plan' }, t('planMode') || 'Plan Mode'),
                      React.createElement('strong', { style: { fontSize: 13, color: 'var(--dsw-alias-brand-primary)' } }, t('planningPhase') || 'Planning Phase (Read-Only)')
                    ),
                    React.createElement('span', { style: { fontSize: 12, color: 'var(--dsw-alias-label-secondary)' } }, t('planPhaseNotice') || 'Agent is formulating the plan. File modifications are guarded until operator approval.')
                  ),
                  React.createElement(
                    'button',
                    {
                      type: 'button',
                      className: 'dsh-goal-btn dsh-goal-btn-approve',
                      style: { padding: '6px 14px', fontSize: 12 },
                      onClick: async () => {
                        await onAction('approve_plan');
                      },
                    },
                    '✓ ' + (t('approveAndExecute') || 'Approve & Execute')
                  )
                )
              : null,
            !isCompleted
              ? React.createElement(
                  'div',
                  { className: 'dsh-goal-nudge-box', style: { marginBottom: 12 } },
                  React.createElement('input', {
                    type: 'text',
                    className: 'dsh-goal-card-input',
                    style: { flex: 1, fontSize: 12 },
                    placeholder: t('nudgePlaceholder') || '💡 Clarify task or steer agent...',
                    value: nudgeText,
                    onChange: (e) => setNudgeText(e.target.value),
                    onKeyDown: (e) => {
                      if (e.key === 'Enter' && nudgeText.trim()) {
                        onAction('nudge', { text: nudgeText.trim() });
                        setNudgeText('');
                        setNudgeSent(true);
                        setTimeout(() => setNudgeSent(false), 2000);
                      }
                    },
                  }),
                  React.createElement(
                    'button',
                    {
                      type: 'button',
                      className: `dsh-goal-btn ${nudgeSent ? 'dsh-goal-btn-primary' : ''}`,
                      disabled: !nudgeText.trim(),
                      onClick: () => {
                        if (nudgeText.trim()) {
                          onAction('nudge', { text: nudgeText.trim() });
                          setNudgeText('');
                          setNudgeSent(true);
                          setTimeout(() => setNudgeSent(false), 2000);
                        }
                      },
                    },
                    nudgeSent ? (t('nudgeSent') || '✅ Steering sent!') : (t('sendNudge') || 'Steer'),
                  ),
                )
              : null,
            state.gitStartCommit
              ? React.createElement(
                  'div',
                  { style: { display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 } },
                  React.createElement(
                    'span',
                    {
                      className: 'dsh-goal-git-badge',
                      title: t('copyGitDiff') || 'Click to copy git diff command',
                      onClick: () => {
                        if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
                          navigator.clipboard.writeText(`git diff ${state.gitStartCommit}`).then(() => {
                            setGitCopied(true);
                            setTimeout(() => setGitCopied(false), 2000);
                          });
                        }
                      },
                    },
                    gitCopied ? '✅ Diff copied!' : `📌 Git: ${state.gitStartCommit}`,
                  ),
                )
              : null,
            // Smart Pre-planning Draft Card (#85)
            state.preplan && state.preplan.active && Array.isArray(state.preplan.draftMilestones) && state.preplan.draftMilestones.length > 0
              ? React.createElement(
                  'div',
                  { className: 'dsh-goal-preplan-card' },
                  React.createElement('div', { style: { fontWeight: 600, fontSize: 13, marginBottom: 4, display: 'flex', alignItems: 'center', gap: 6 } },
                    React.createElement('span', null, '📋'),
                    React.createElement('span', null, t('preplanTitle') || 'Smart Pre-plan Ready')
                  ),
                  React.createElement('div', { style: { fontSize: 12, color: 'var(--dsw-alias-label-secondary)', marginBottom: 8 } },
                    `Generated ${state.preplan.draftMilestones.length} draft milestone(s). Review and approve to start.`
                  ),
                  React.createElement('div', { style: { display: 'flex', gap: 8 } },
                    React.createElement('button', {
                      type: 'button',
                      className: 'dsh-goal-btn dsh-goal-btn-primary',
                      onClick: () => onAction('preplan_approve', { sessionId: state.sessionId, approvedMilestones: state.preplan.draftMilestones })
                    }, t('preplanApprove') || 'Approve & Start Plan')
                  )
                )
              : null,
            // Pause & Intervene Card (#83)
            state.state === 'PAUSED'
              ? React.createElement(
                  'div',
                  { className: 'dsh-goal-intervene-card' },
                  React.createElement('div', { style: { fontWeight: 600, fontSize: 13, marginBottom: 4, display: 'flex', alignItems: 'center', gap: 6 } },
                    React.createElement('span', null, '⏸️'),
                    React.createElement('span', null, t('interveneTitle') || 'Pause & Intervene')
                  ),
                  React.createElement('div', { style: { fontSize: 12, color: 'var(--dsw-alias-label-secondary)', marginBottom: 8 } },
                    t('interveneDesc') || 'Goal is paused. Steer agent behavior with direct guidance before resuming.'
                  ),
                  React.createElement('textarea', {
                    className: 'dsh-goal-card-input',
                    style: { width: '100%', minHeight: 60, fontSize: 12, resize: 'vertical', marginBottom: 8 },
                    placeholder: t('interveneDirectivePlaceholder') || 'Enter directive instructions for the agent...',
                    value: interveneText,
                    onChange: (e) => setInterveneText(e.target.value),
                  }),
                  React.createElement('div', { style: { display: 'flex', gap: 8, justifyContent: 'flex-end' } },
                    React.createElement('button', {
                      type: 'button',
                      className: 'dsh-goal-btn dsh-goal-btn-primary',
                      disabled: !interveneText.trim() && !interveneSent,
                      onClick: () => {
                        if (interveneText.trim()) {
                          onAction('intervene', { directive: interveneText.trim() });
                          setInterveneSent(true);
                          setTimeout(() => setInterveneSent(false), 2000);
                        }
                      }
                    }, interveneSent ? (t('interveneApplied') || '✅ Applied') : (t('interveneApply') || 'Apply Directive & Resume'))
                  )
                )
              : null,
            React.createElement(
              'div',
              { className: 'dsh-goal-stat-grid' },
              React.createElement(
                'div',
                { className: 'dsh-goal-stat-box' },
                React.createElement('span', { className: 'dsh-goal-stat-val' }, state.formattedElapsed || '0s'),
                React.createElement('span', { className: 'dsh-goal-stat-lbl' }, t('time') || 'Running time'),
              ),
              React.createElement(
                'div',
                { className: 'dsh-goal-stat-box' },
                React.createElement('span', { className: 'dsh-goal-stat-val' }, state.formattedETA || (isCompleted ? (t('done') || 'Done') : '—')),
                React.createElement('span', { className: 'dsh-goal-stat-lbl' }, t('eta') || 'ETA'),
              ),
              React.createElement(
                'div',
                { className: 'dsh-goal-stat-box', title: tokensTooltip },
                React.createElement('span', { className: 'dsh-goal-stat-val' }, tokensFormatted),
                React.createElement('span', { className: 'dsh-goal-stat-lbl' }, t('tokens') || 'Tokens'),
              ),
              React.createElement(
                'div',
                {
                  className: 'dsh-goal-stat-box',
                  title: 'Cost: ' + (state.costUsage?.formattedCost || '.00') + (state.maxCostBudget ? ' / $' + state.maxCostBudget.toFixed(2) : ''),
                },
                React.createElement('span', { className: 'dsh-goal-stat-val' }, state.costUsage?.formattedCost || '.00'),
                React.createElement('span', { className: 'dsh-goal-stat-lbl' }, t('cost') || 'Cost'),
              ),
              React.createElement(
                'div',
                { className: 'dsh-goal-stat-box' },
                React.createElement('span', { className: 'dsh-goal-stat-val' }, `${state.iterationsCount || 0}/${state.maxIterations || 25}`),
                React.createElement('span', { className: 'dsh-goal-stat-lbl' }, t('iterations') || 'Iterations'),
              ),
              React.createElement(
                'div',
                { className: 'dsh-goal-stat-box' },
                React.createElement('span', { className: 'dsh-goal-stat-val' }, `${state.progressPercent || 0}%`),
                React.createElement('span', { className: 'dsh-goal-stat-lbl' }, t('progress') || 'Progress'),
              ),
            ),
            React.createElement(GoalDetailsMilestonesList, { state, milestones, onAction, t, isCompleted }),

            // Live Activity Mini-Feed (#84)
            state.enableLiveActivityFeed !== false && Array.isArray(state.activityFeed) && state.activityFeed.length > 0
              ? React.createElement(
                  'div',
                  { className: 'dsh-goal-activity-feed' },
                  React.createElement('div', { style: { fontWeight: 600, fontSize: 12, marginBottom: 6, color: 'var(--dsw-alias-label-primary)', display: 'flex', alignItems: 'center', gap: 6 } },
                    React.createElement('span', null, '⚡'),
                    React.createElement('span', null, t('liveActivityTitle') || 'Live Activity Feed'),
                    React.createElement('span', { style: { fontSize: 10, color: 'var(--dsw-alias-label-tertiary)', fontWeight: 400 } }, `(${state.activityFeed.length})`)
                  ),
                  React.createElement(
                    'div',
                    { className: 'dsh-goal-activity-list' },
                    state.activityFeed.slice(-6).reverse().map((act, actIdx) =>
                      React.createElement('div', { key: act.id || actIdx, className: 'dsh-goal-activity-row' },
                        React.createElement('span', { className: 'dsh-goal-activity-dot' }),
                        React.createElement('span', { className: 'dsh-goal-activity-text' }, act.details || act.tool || act.type)
                      )
                    )
                  )
                )
              : null,
            // Post-Goal Retrospective Card (#88)
            isCompleted && state.retrospective
              ? React.createElement(GoalDetailsRetrospectiveCard, { state, isCompleted, t }): null
                ),
          ),
          React.createElement(
            'div',
            { className: 'dsh-goal-modal-foot' },
            isCompleted
              ? React.createElement(
                  React.Fragment,
                  null,
                  React.createElement(
                    'button',
                    {
                      className: `dsh-goal-btn dsh-goal-btn-copy${copied ? ' copied' : ''}`,
                      onClick: handleCopyReport,
                      title: t('copyReport') || 'Copy Report in Markdown',
                    },
                    copied ? (t('reportCopied') || '✅ Copied!') : (t('copyReport') || '📋 Copy Report in Markdown'),
                  ),
                  state.runtimeMode !== 'companion'
                    ? React.createElement(
                        'button',
                        {
                          className: 'dsh-goal-btn dsh-goal-btn-copy' + (copiedNotes ? ' copied' : ''),
                          onClick: handleCopyReleaseNotes,
                          title: t('copyReleaseNotes') || 'Copy Conventional Release Notes',
                        },
                        copiedNotes ? (t('releaseNotesCopied') || '✅ Release Notes Copied!') : (t('copyReleaseNotes') || '📝 Release Notes'),
                      )
                    : null,
                  state.runtimeMode !== 'companion'
                    ? React.createElement(
                        'button',
                        {
                          className: 'dsh-goal-btn dsh-goal-btn-copy' + (notifiedTelegram ? ' copied' : ''),
                          disabled: dispatchingTelegram,
                          onClick: handleSendTelegram,
                          title: t('notifyTelegram') || 'Send Digest to Telegram',
                        },
                        notifiedTelegram ? (t('telegramNotified') || '✅ Sent to Telegram!') : (t('notifyTelegram') || '✈️ Telegram'),
                      )
                    : null,
                  React.createElement(
                    'button',
                    {
                      className: `dsh-goal-btn dsh-goal-btn-copy${prCopied ? ' copied' : ''}`,
                      onClick: () => {
                        const prMd = generateGitHubPRComment(state);
                        if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
                          navigator.clipboard.writeText(prMd).then(() => {
                            setPrCopied(true);
                            setTimeout(() => setPrCopied(false), 2500);
                          });
                        }
                      },
                      title: 'Copy Report for GitHub / Gitea PR Comment',
                    },
                    prCopied ? (t('prCommentCopied') || '✅ PR Report Copied!') : (t('copyPRComment') || '🐙 Copy for GitHub PR'),
                  ),
                  React.createElement(
                    'button',
                    {
                      className: `dsh-goal-btn dsh-goal-btn-copy${artifactSaved ? ' copied' : ''}`,
                      disabled: savingArtifact,
                      onClick: async () => {
                        setSavingArtifact(true);
                        try {
                          await onAction?.('save_artifact');
                          setArtifactSaved(true);
                          setTimeout(() => setArtifactSaved(false), 3000);
                        } catch (err) {
                          console.warn('[dsh-goal] Save artifact error:', err);
                        } finally {
                          setSavingArtifact(false);
                        }
                      },
                      title: t('saveArtifact') || 'Save Run Artifact to .dsh/goals/',
                    },
                    artifactSaved ? (t('artifactSaved') || '✅ Saved to .dsh/goals/') : (t('saveArtifact') || '💾 Save Run Artifact')
                  ),
                )
              : null,
            isCompleted
              ? React.createElement(
                  'button',
                  {
                    className: 'dsh-goal-btn dsh-goal-btn-danger',
                    onClick: () => {
                      onAction('clear');
                      onClose();
                    },
                  },
                  t('closeBanner') || 'Close goal banner',
                )
              : null,
            isPlanMode && !isCompleted
              ? React.createElement(
                  'button',
                  {
                    type: 'button',
                    className: 'dsh-goal-btn dsh-goal-btn-approve',
                    onClick: async () => {
                      await onAction('approve_plan');
                    },
                  },
                  '✓ ' + (t('approveAndExecute') || 'Approve & Execute')
                )
              : null,
            React.createElement(
              'button',
              {
                className: 'dsh-goal-btn dsh-goal-btn-primary',
                onClick: onClose,
              },
              t('close') || 'Close',
            ),
          ),
        ),
      );
    }    // --- QUICK LAUNCH MODAL ---

    function QuickLaunchModal({ onClose, onStart, t, allowPlanMode = true }) {
      const [title, setTitle] = useState('');
      const [launchMode, setLaunchMode] = useState('act');
      const [activeQuickTpl, setActiveQuickTpl] = useState(null);
      const [quickTplVars, setQuickTplVars] = useState({});
      const [showTemplates, setShowTemplates] = useState(false);
      const [backendTemplates, setBackendTemplates] = useState([]);
      const [selectedTpl, setSelectedTpl] = useState(null);
      const [tplInputs, setTplInputs] = useState({});
      const [loadingTpls, setLoadingTpls] = useState(false);

      const inputRef = useRef(null);

      useEffect(() => {
        if (showTemplates && backendTemplates.length === 0) {
          setLoadingTpls(true);
          fetch('/dsh-goal/templates')
            .then((r) => r.json())
            .then((d) => {
              if (d && Array.isArray(d.templates)) {
                setBackendTemplates(d.templates);
              }
            })
            .catch((err) => { console.warn('[dsh-goal] Fetch templates error:', err); })
            .finally(() => setLoadingTpls(false));
        }
      }, [showTemplates, backendTemplates.length]);

      const handleApplyTemplate = async () => {
        if (!selectedTpl) return;
        try {
          const res = await fetch('/dsh-goal/action', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              action: 'instantiate_template',
              templateId: selectedTpl.id,
              inputs: tplInputs,
            }),
          });
          if (res.ok) {
            const data = await res.json();
            if (data.ok && data.template) {
              setTitle(data.template.title);
              setShowTemplates(false);
            }
          }
        } catch (err) { console.warn('[dsh-goal] Apply template error:', err); }
      };

      useEffect(() => {
        if (inputRef.current) inputRef.current.focus();
      }, []);

      const handleSubmit = (e) => {
        if (e) e.preventDefault();

        const trimmed = title.trim();

        if (trimmed) {
          onStart(trimmed, { mode: launchMode });
        }
      };

      return React.createElement(
        'div',
        { className: 'dsh-goal-modal-overlay', onClick: onClose },
        React.createElement(
          'div',
          {
            className: 'dsh-goal-modal',
            style: { maxWidth: 480 },
            onClick: (e) => e.stopPropagation(),
          },
          React.createElement(
            'div',
            { className: 'dsh-goal-modal-head' },
            React.createElement(
              'div',
              { className: 'dsh-goal-modal-title' },
              React.createElement(IconTarget, { size: 18 }),
              t('quickLaunchTitle') || 'Quick Launch Goal',
            ),
            React.createElement(
              'button',
              { className: 'dsh-goal-btn icon-only close', onClick: onClose, title: t('close') || 'Close' },
              '✕',
            ),
          ),
          React.createElement(
            'form',
            { onSubmit: handleSubmit },
            React.createElement(
              'div',
              { className: 'dsh-goal-modal-body' },
              React.createElement(
                'div',
                { style: { fontSize: 13, color: 'var(--dsw-alias-label-secondary)', marginBottom: 8 } },
                t('quickLaunchDesc') || 'Define the objective for the agent in autonomous mode:',
              ),
              React.createElement(
                'div',
                { style: { display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 } },
                React.createElement('span', { style: { fontSize: 12, fontWeight: 600, color: 'var(--dsw-alias-label-secondary)' } }, t('launchModeLabel') || 'Mode:'),
                React.createElement(
                  'button',
                  {
                    type: 'button',
                    className: `dsh-goal-chip-btn ${launchMode === 'act' ? 'active' : ''}`,
                    style: launchMode === 'act' ? { fontWeight: 600, borderColor: 'var(--dsw-alias-state-success-primary)', color: 'var(--dsw-alias-state-success-primary)' } : {},
                    onClick: () => setLaunchMode('act'),
                    title: t('actModeDesc') || 'Direct execution right away',
                  },
                  '⚡ ' + (t('actMode') || 'Act Mode')
                ),
                allowPlanMode ? React.createElement(
                  'button',
                  {
                    type: 'button',
                    className: `dsh-goal-chip-btn ${launchMode === 'plan' ? 'active' : ''}`,
                    style: launchMode === 'plan' ? { fontWeight: 600, borderColor: 'var(--dsw-alias-brand-primary)', color: 'var(--dsw-alias-brand-primary)' } : {},
                    onClick: () => setLaunchMode('plan'),
                    title: t('planModeDesc') || 'Plan first, review milestones, then execute',
                  },
                  '📋 ' + (t('planMode') || 'Plan Mode')
                ) : null
              ),
              React.createElement(
                'div',
                { className: 'dsh-goal-template-chips' },
                QUICK_LAUNCH_TEMPLATES.map((tmpl) => {
                  const lang = t('localeCode') || 'en';

                  const label = tmpl.label[lang] || tmpl.label.en;

                  const prefix = tmpl.prefix[lang] || tmpl.prefix.en;

                  return React.createElement(
                    'button',
                    {
                      key: tmpl.id,
                      type: 'button',
                      className: `dsh-goal-template-chip ${activeQuickTpl?.id === tmpl.id ? 'active' : ''}`,
                      style: activeQuickTpl?.id === tmpl.id ? { borderColor: 'var(--dsw-alias-brand-primary)', fontWeight: 600 } : {},
                      title: prefix,
                      onClick: () => {
                        const isSelected = activeQuickTpl?.id === tmpl.id;
                        if (isSelected) {
                          setActiveQuickTpl(null);
                          setQuickTplVars({});
                        } else {
                          setActiveQuickTpl(tmpl);
                          const initial = {};
                          (tmpl.variables || []).forEach((v) => { initial[v.id] = ""; });
                          setQuickTplVars(initial);
                          const generated = typeof formatQuickLaunchPrompt === "function"
                            ? formatQuickLaunchPrompt(tmpl, initial, lang)
                            : prefix;
                          setTitle(generated || prefix);
                        }
                        if (inputRef.current) inputRef.current.focus();
                      },
                    },
                    `${tmpl.icon} ${label}`,
                  );
                }),
              ),
              activeQuickTpl?.variables && activeQuickTpl.variables.length > 0
                ? React.createElement(
                    'div',
                    {
                      className: 'dsh-goal-tpl-vars-box',
                      style: {
                        background: 'var(--dsw-alias-bg-layer-1)',
                        border: '1px solid var(--dsw-alias-border-l1)',
                        borderRadius: 6,
                        padding: '8px 10px',
                        marginBottom: 10,
                      },
                    },
                    React.createElement(
                      'div',
                      {
                        style: {
                          fontSize: 11,
                          fontWeight: 600,
                          color: 'var(--dsw-alias-label-secondary)',
                          marginBottom: 6,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                        },
                      },
                      React.createElement('span', null, `${activeQuickTpl.icon} ${activeQuickTpl.label[lang] || activeQuickTpl.label.en} ${t('quickTplVariablesTitle') || 'Parameters:'}`),
                      React.createElement(
                        'button',
                        {
                          type: 'button',
                          className: 'dsh-goal-btn icon-only',
                          style: { fontSize: 10, padding: '2px 4px', height: 'auto' },
                          onClick: () => { setActiveQuickTpl(null); setQuickTplVars({}); },
                        },
                        '✕'
                      )
                    ),
                    activeQuickTpl.variables.map((v) => {
                      const vLabel = v.label ? (v.label[lang] || v.label.en) : v.id;
                      return React.createElement(
                        'div',
                        { key: v.id, style: { marginBottom: 6 } },
                        React.createElement(
                          'label',
                          { style: { fontSize: 11, display: 'block', color: 'var(--dsw-alias-label-primary)', marginBottom: 2 } },
                          vLabel,
                          v.required ? React.createElement('span', { style: { color: 'var(--dsw-alias-state-error-primary)', marginLeft: 3 } }, '*') : null
                        ),
                        React.createElement('input', {
                          type: 'text',
                          className: 'dsh-goal-card-input',
                          style: { width: '100%', boxSizing: 'border-box', fontSize: 12, padding: '4px 8px' },
                          placeholder: v.placeholder || '',
                          value: quickTplVars[v.id] || '',
                          onChange: (e) => {
                            const updated = { ...quickTplVars, [v.id]: e.target.value };
                            setQuickTplVars(updated);
                            const generated = typeof formatQuickLaunchPrompt === 'function'
                              ? formatQuickLaunchPrompt(activeQuickTpl, updated, lang)
                              : activeQuickTpl.prefix[lang] || activeQuickTpl.prefix.en;
                            setTitle(generated);
                          },
                        })
                      );
                    })
                  )
                : null,
              React.createElement('input', {
                ref: inputRef,
                type: 'text',
                className: 'dsh-goal-card-input',
                style: { width: '100%', boxSizing: 'border-box', fontSize: 13, padding: '8px 10px' },
                placeholder: t('quickLaunchPlaceholder') || 'e.g. Implement report export and cover with unit tests...',
                value: title,
                onChange: (e) => setTitle(e.target.value),
                onKeyDown: (e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();

                    handleSubmit();
                  }
                },
              }),
              React.createElement(
                'div',
                { style: { display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 } },
                [
                  { id: 'quickfix', label: '⚡ Quick Fix', template: 'Fix issue: ' },
                  { id: 'feature', label: '✨ Feature', template: 'Implement feature: ' },
                  { id: 'refactor', label: '♻️ Refactor', template: 'Refactor module: ' },
                  { id: 'repro', label: '🐛 Bug Repro', template: 'Reproduce and resolve bug: ' },
                  { id: 'audit', label: '🔍 Audit', template: 'Deep audit codebase: ' },
                  { id: 'security', label: '🛡️ Security', template: 'Security hardening for: ' },
                ].map((tpl) =>
                  React.createElement(
                    'button',
                    {
                      key: tpl.id,
                      type: 'button',
                      className: 'dsh-goal-chip-btn',
                      onClick: () => setTitle(tpl.template),
                    },
                    tpl.label
                  )
                ),
                React.createElement(
                  'button',
                  {
                    type: 'button',
                    className: 'dsh-goal-chip-btn',
                    style: { fontWeight: 600, borderColor: 'var(--dsw-alias-border-l1, var(--dsw-alias-border-l2))' },
                    onClick: () => setShowTemplates(!showTemplates),
                  },
                  (showTemplates ? '▲ ' : '▼ ') + '📋 ' + (t('templatesTitle') || 'Engineering Templates')
                )
              ),
              showTemplates
                ? React.createElement(
                    'div',
                    {
                      style: {
                        marginTop: 10,
                        padding: '10px 12px',
                        borderRadius: 6,
                        border: '1px solid var(--dsw-alias-border-l1)',
                        background: 'var(--dsw-alias-interactive-bg-hover)',
                      },
                    },
                    loadingTpls
                      ? React.createElement('div', { style: { fontSize: 12, color: 'var(--dsw-alias-label-secondary)' } }, 'Loading templates…')
                      : React.createElement(
                          'div',
                          null,
                          React.createElement(
                            'div',
                            { style: { display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8 } },
                            backendTemplates.map((bt) =>
                              React.createElement(
                                'button',
                                {
                                  key: bt.id,
                                  type: 'button',
                                  className: `dsh-goal-chip-btn ${selectedTpl?.id === bt.id ? 'active' : ''}`,
                                  style: selectedTpl?.id === bt.id ? { fontWeight: 600, border: '1px solid var(--dsw-alias-brand-primary)' } : {},
                                  onClick: () => {
                                    setSelectedTpl(bt);
                                    const initial = {};
                                    (bt.inputs || []).forEach((inp) => {
                                      initial[inp.key] = inp.defaultValue || '';
                                    });
                                    setTplInputs(initial);
                                  },
                                },
                                bt.title
                              )
                            )
                          ),
                          selectedTpl
                            ? React.createElement(
                                'div',
                                { style: { borderTop: '1px solid var(--dsw-alias-border-l1)', paddingTop: 8 } },
                                React.createElement('div', { style: { fontSize: 12, color: 'var(--dsw-alias-label-secondary)', marginBottom: 6 } }, selectedTpl.description),
                                (selectedTpl.inputs || []).map((inp) =>
                                  React.createElement(
                                    'div',
                                    { key: inp.key, style: { marginBottom: 6 } },
                                    React.createElement('label', { style: { fontSize: 11, display: 'block', marginBottom: 2 } }, inp.label),
                                    React.createElement('input', {
                                      type: 'text',
                                      className: 'dsh-goal-card-input',
                                      style: { width: '100%', boxSizing: 'border-box', fontSize: 12, padding: '4px 8px' },
                                      placeholder: inp.placeholder || '',
                                      value: tplInputs[inp.key] || '',
                                      onChange: (e) => setTplInputs({ ...tplInputs, [inp.key]: e.target.value }),
                                    })
                                  )
                                ),
                                React.createElement(
                                  'button',
                                  {
                                    type: 'button',
                                    className: 'dsh-goal-btn dsh-goal-btn-primary',
                                    style: { marginTop: 4, padding: '4px 10px', fontSize: 12 },
                                    onClick: handleApplyTemplate,
                                  },
                                  'Apply Template'
                                )
                              )
                            : null
                        )
                  )
                : null
            ),
            React.createElement(
              'div',
              { className: 'dsh-goal-modal-foot' },
              React.createElement(
                'button',
                { type: 'button', className: 'dsh-goal-btn', onClick: onClose },
                t('close') || 'Cancel',
              ),
              React.createElement(
                'button',
                {
                  type: 'submit',
                  className: 'dsh-goal-btn dsh-goal-btn-primary',
                  disabled: !title.trim(),
                },
                t('startGoal') || 'Start Goal',
              ),
            ),
          ),
        ),
      );
    }

    function sessionIdOf(ctx, props) {
      try {
        if (props?.session?.id) return String(props.session.id);

        if (props?.session?.sessionId) return String(props.session.sessionId);

        if (props?.input?.sessionId) return String(props.input.sessionId);

        if (ctx?.scope?.session) return String(ctx.scope.session.id || ctx.scope.session.header?.id || '');

        if (typeof ctx?.scope?.id === 'string') return ctx.scope.id;

        if (ctx?.session) return String(ctx.session.id || ctx.session.header?.id || '');

        if (typeof window !== 'undefined' && window.location) {
          const params = new URLSearchParams(window.location.search);

          const fromUrl = params.get('session') || params.get('sessionId');

          if (fromUrl) return fromUrl;
        }
      } catch (err) { if (typeof console !== 'undefined' && console.debug) console.debug(err); /* handled defensively */ }

      return 'default';
    }

    // --- COMPOSER DOCK VIEWS: EXPANDED CARD & PILL (Issue 203) ---

    function GoalDockBannerView(props) {
      const {
        state, isCompleted, isWaitingOperator, isPlanMode, isPaused,
        isDockCollapsed, toggleDockCollapse, liveElapsedStr, etaStr,
        isBudgetExceeded, isCostExceeded, handleAction, setIsModalOpen,
        isModalOpen, operatorAnswerInput, setOperatorAnswerInput, t
      } = props;

      return React.createElement(
        React.Fragment,
        null,
        React.createElement(
          'div',
          { className: 'dsh-goal-dock', 'data-goal-dock': 'true' },
          isDockCollapsed
            ? React.createElement(
                'div',
                { className: 'dsh-goal-dock-pill' },
                React.createElement(
                  'span',
                  { className: 'dsh-goal-icon' },
                  isCompleted ? React.createElement(IconCheck, { size: 14 }) : React.createElement(IconTarget, { size: 13 })
                ),
                React.createElement(
                  'span',
                  { className: `dsh-goal-badge ${isCompleted ? 'dsh-goal-badge-ok' : isWaitingOperator ? 'dsh-goal-badge-warn' : isPlanMode ? 'dsh-goal-badge-plan' : isPaused ? 'dsh-goal-badge-warn' : ''}` },
                  isCompleted ? (t('goalCompleted') || 'Done') : isWaitingOperator ? ('❓ ' + (t('operatorInputRequired') || 'Input Needed')) : isPlanMode ? (t('planMode') || 'Plan Mode') : isPaused ? (t('paused') || 'Paused') : (t('goalLabel') || 'Goal')
                ),
                React.createElement('span', { className: 'dsh-goal-title', title: state.title }, state.title),
                state.costUsage && state.costUsage.totalCost > 0 ? React.createElement('span', { className: 'dsh-goal-time dsh-goal-stat-cost', title: (t('costUsage') || 'Cost') + ': ' + state.costUsage.formattedCost }, '💰 ' + state.costUsage.formattedCost) : null,
                React.createElement('span', { className: 'dsh-goal-time' }, `⏱ ${liveElapsedStr}`),
                isPlanMode && !isCompleted ? React.createElement(
                  'button',
                  {
                    className: 'dsh-goal-btn dsh-goal-btn-approve',
                    style: { padding: '2px 6px', height: 22, fontSize: 11 },
                    title: t('approveAndExecute') || 'Approve & Execute',
                    onClick: () => handleAction('approve_plan'),
                  },
                  '✓ ' + (t('approveAndExecute') || 'Approve')
                ) : null,
                !isCompleted ? React.createElement(
                  'button',
                  {
                    className: 'dsh-goal-btn icon-only',
                    style: { padding: '2px 4px', height: 22 },
                    title: isPaused ? (t('resume') || 'Resume') : (t('pause') || 'Pause'),
                    onClick: () => handleAction(isPaused ? 'resume' : 'pause'),
                  },
                  isPaused ? React.createElement(IconPlay, { size: 12 }) : React.createElement(IconPause, { size: 12 })
                ) : null,
                React.createElement(
                  'button',
                  {
                    className: 'dsh-goal-btn icon-only',
                    style: { padding: '2px 4px', height: 22 },
                    title: t('details') || 'Expand goal details',
                    onClick: () => setIsModalOpen(true),
                  },
                  React.createElement(IconExpand, { size: 12 })
                ),
                React.createElement(
                  'button',
                  {
                    className: 'dsh-goal-btn icon-only',
                    style: { padding: '2px 4px', height: 22 },
                    title: t('expandDock') || 'Expand goal banner',
                    onClick: toggleDockCollapse,
                  },
                  '⤢'
                )
              )
            : React.createElement(
            'div',
            { className: `dsh-goal-banner${isCompleted ? ' completed' : ''}` },
            React.createElement(
              'div',
              { className: 'dsh-goal-left' },
              React.createElement(
                'span',
                { className: 'dsh-goal-icon' },
                isCompleted ? React.createElement(IconCheck, { size: 16 }) : React.createElement(IconTarget, { size: 15 }),
              ),
              React.createElement(
                'span',
                {
                  className: `dsh-goal-badge ${isCompleted ? 'dsh-goal-badge-ok' : isPlanMode ? 'dsh-goal-badge-plan' : isPaused ? 'dsh-goal-badge-warn' : ''}`,
                },
                isCompleted ? (t('goalCompleted') || 'Goal completed') : isPlanMode ? (t('planMode') || 'Plan Mode') : isPaused ? (t('paused') || 'Paused') : (t('goalLabel') || 'Current goal'),
              ),
              state.isSubGoal
                ? React.createElement(
                    'span',
                    { className: 'dsh-goal-badge dsh-goal-badge-subgoal', title: t('subGoalBadge') || 'Sub-goal' },
                    '🌱 ' + (t('subGoalBadge') || 'Sub-goal')
                  )
                : null,
              state.breadcrumbs && state.breadcrumbs.length > 1
                ? React.createElement(
                    'span',
                    { className: 'dsh-goal-breadcrumbs', title: state.title },
                    state.breadcrumbs.map((crumb, idx) =>
                      React.createElement(
                        'span',
                        { key: crumb.sessionId || idx, className: 'dsh-goal-breadcrumb-item' + (crumb.isCurrent ? ' active' : '') },
                        idx > 0 && React.createElement('span', { className: 'dsh-goal-crumb-sep' }, ' / '),
                        crumb.title
                      )
                    )
                  )
                : React.createElement('span', { className: 'dsh-goal-title', title: state.title }, state.title),
            ),
            React.createElement(
              'div',
              { className: 'dsh-goal-right' },
              state.subGoals && state.subGoals.length > 0
                ? React.createElement(
                    'span',
                    {
                      className: 'dsh-goal-stat-pill',
                      style: { cursor: 'pointer' },
                      title: t('subGoalsTitle') || 'Sub-goals',
                      onClick: () => setIsModalOpen(true),
                    },
                    '🌿 ' + state.subGoals.filter((s) => s.state === 'COMPLETED').length + '/' + state.subGoals.length + ' ' + (t('subGoalsPill') || 'sub-goals')
                  )
                : null,
              state.costUsage && state.costUsage.totalCost > 0
                ? React.createElement(
                    'span',
                    {
                      className: 'dsh-goal-stat-pill dsh-goal-stat-cost',
                      style: { cursor: 'pointer' },
                      title: (t('costUsage') || 'Cost') + ': ' + state.costUsage.formattedCost + (state.maxCostBudget ? ' / ' + state.costUsage.currency + ' ' + state.maxCostBudget.toFixed(2) : ''),
                      onClick: () => setIsModalOpen(true),
                    },
                    '💰 ' + state.costUsage.formattedCost
                  )
                : null,
              React.createElement(
                'span',
                { className: 'dsh-goal-time' },
                `⏱ ${liveElapsedStr}${etaStr}`,
              ),
              isPlanMode && !isCompleted
                ? React.createElement(
                    'button',
                    {
                      className: 'dsh-goal-btn dsh-goal-btn-approve',
                      style: { fontSize: 12, padding: '2px 8px' },
                      title: t('approveAndExecute') || 'Approve & Execute',
                      onClick: () => handleAction('approve_plan'),
                    },
                    '✓ ' + (t('approveAndExecute') || 'Approve & Execute')
                  )
                : null,
              !isCompleted
                ? React.createElement(
                    'button',
                    {
                      className: 'dsh-goal-btn icon-only',
                      title: isPaused ? (t('resume') || 'Resume') : (t('pause') || 'Pause'),
                      onClick: () => handleAction(isPaused ? 'resume' : 'pause'),
                    },
                    isPaused ? React.createElement(IconPlay, { size: 14 }) : React.createElement(IconPause, { size: 14 }),
                  )
                : null,
              isCostExceeded
                ? React.createElement(
                    'span',
                    {
                      className: 'dsh-goal-badge dsh-goal-badge-cost-limit',
                      title: t('costLimitReached') || 'Cost Budget Exceeded',
                    },
                    '🚨 ' + (t('costLimitReached') || 'Cost Limit')
                  )
                : null,
              isBudgetExceeded
                ? React.createElement(
                    'button',
                    {
                      className: 'dsh-goal-btn',
                      style: { background: 'var(--dsw-alias-state-warn-primary)', color: 'var(--dsw-alias-bg-layer-2)', fontWeight: 600, fontSize: 12, padding: '2px 8px' },
                      title: t('extendBudgetBtn') || '+50k Tokens & Resume',
                      onClick: () => handleAction('extend_budget', { addTokens: 50000 }),
                    },
                    t('extendBudgetBtn') || '+50k & Resume'
                  )
                : null,
              React.createElement(
                'button',
                {
                  className: 'dsh-goal-btn icon-only',
                  title: t('compactDock') || 'Collapse to compact pill',
                  onClick: toggleDockCollapse,
                },
                React.createElement(IconMinimize, { size: 14 }),
              ),
              React.createElement(
                'button',
                {
                  className: 'dsh-goal-btn icon-only',
                  title: t('details') || 'Expand goal details',
                  onClick: () => setIsModalOpen(true),
                },
                React.createElement(IconExpand, { size: 14 }),
              ),
              isCompleted
                ? React.createElement(
                    'button',
                    {
                      className: 'dsh-goal-btn icon-only close',
                      title: t('closeBanner') || 'Close goal banner',
                      onClick: () => handleAction('clear'),
                    },
                    '✕',
                  )
                : null,
            ),
            isWaitingOperator
              ? React.createElement(
                  'div',
                  {
                    className: 'dsh-goal-operator-card',
                    style: {
                      background: 'var(--dsw-alias-bg-layer-1)',
                      border: '1px solid var(--dsw-alias-state-warn-primary)',
                      borderRadius: 6,
                      padding: '10px 12px',
                      marginTop: 8,
                    },
                  },
                  React.createElement(
                    'div',
                    {
                      style: {
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        fontSize: 12,
                        fontWeight: 600,
                        color: 'var(--dsw-alias-state-warn-primary)',
                        marginBottom: 4,
                      },
                    },
                    React.createElement('span', null, '❓'),
                    React.createElement('span', null, t('operatorInputRequired') || 'Operator Input Required')
                  ),
                  React.createElement(
                    'div',
                    {
                      style: {
                        fontSize: 13,
                        fontWeight: 500,
                        color: 'var(--dsw-alias-label-primary)',
                        marginBottom: 8,
                        wordBreak: 'break-word',
                      },
                    },
                    state.operatorQuery.question
                  ),
                  Array.isArray(state.operatorQuery.options) && state.operatorQuery.options.length > 0
                    ? React.createElement(
                        'div',
                        {
                          className: 'dsh-goal-operator-options',
                          style: { display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8 },
                        },
                        state.operatorQuery.options.map((opt, idx) =>
                          React.createElement(
                            'button',
                            {
                              key: idx,
                              type: 'button',
                              className: 'dsh-goal-btn',
                              style: {
                                fontSize: 12,
                                padding: '4px 10px',
                                borderColor: 'var(--dsw-alias-brand-primary)',
                                color: 'var(--dsw-alias-brand-primary)',
                              },
                              onClick: () => handleAction('answer_operator', { answer: opt, optionIndex: idx }),
                            },
                            opt
                          )
                        )
                      )
                    : null,
                  React.createElement(
                    'div',
                    { style: { display: 'flex', gap: 6, alignItems: 'center' } },
                    React.createElement('input', {
                      type: 'text',
                      className: 'dsh-goal-card-input',
                      style: { flex: 1, fontSize: 12, padding: '4px 8px' },
                      placeholder: t('answerPlaceholder') || 'Type your answer or select an option above...',
                      value: operatorAnswerInput,
                      onChange: (e) => setOperatorAnswerInput(e.target.value),
                      onKeyDown: (e) => {
                        if (e.key === 'Enter' && operatorAnswerInput.trim()) {
                          e.preventDefault();
                          handleAction('answer_operator', { answer: operatorAnswerInput.trim() });
                          setOperatorAnswerInput('');
                        }
                      },
                    }),
                    React.createElement(
                      'button',
                      {
                        type: 'button',
                        className: 'dsh-goal-btn dsh-goal-btn-primary',
                        style: { fontSize: 12, padding: '4px 12px', whiteSpace: 'nowrap' },
                        disabled: !operatorAnswerInput.trim(),
                        onClick: () => {
                          if (operatorAnswerInput.trim()) {
                            handleAction('answer_operator', { answer: operatorAnswerInput.trim() });
                            setOperatorAnswerInput('');
                          }
                        },
                      },
                      t('submitAnswer') || 'Submit'
                    )
                  )
                )
              : null
          ),
        ),
        isModalOpen
          ? React.createElement(GoalDetailsModal, {
              state,
              onClose: () => setIsModalOpen(false),
              onAction: handleAction,
              t,
            })
          : null,
      );;
    }
    // --- COMPOSER DOCK WIDGET ---
    function GoalTopBanner(props) {
      const { ctx } = props || {};
      const sid = sessionIdOf(ctx, props);
      const [state, setState] = useState(null);
      const [isModalOpen, setIsModalOpen] = useState(false);
      const [isQuickLaunchOpen, setIsQuickLaunchOpen] = useState(false);
      const [operatorAnswerInput, setOperatorAnswerInput] = useState('');
      const [isDockCollapsed, setIsDockCollapsed] = useState(() => {
        try {
          return localStorage.getItem('dsh_goal_dock_collapsed') === 'true';
        } catch (e) {
          return false;
        }
      });
      const toggleDockCollapse = () => {
        setIsDockCollapsed((prev) => {
          const next = !prev;
          try {
            localStorage.setItem('dsh_goal_dock_collapsed', String(next));
          } catch (e) { if (typeof console !== 'undefined' && console.debug) console.debug(e);
            // Handled defensively: localStorage might be unavailable or quota exceeded
          }
          return next;
        });
      };
      const [now, setNow] = useState(() => Date.now());
      const stateRef = useRef(null);
      stateRef.current = state;
      const lastStateRef = useRef(null);
      const resolveLocale = () => {
        let active = 'en';
        if (ctx?.locale?.getSnapshot) {
          const snapLoc = ctx.locale.getSnapshot();
          if (snapLoc?.active) {
            const code = snapLoc.active.toLowerCase();
            if (code.startsWith('zh')) active = 'zh';
            else active = 'en';
          }
        } else if (typeof navigator !== 'undefined' && navigator.language) {
          const code = navigator.language.toLowerCase();
          if (code.startsWith('zh')) active = 'zh';
          else active = 'en';
        }

        if (state?.lang) {
          if (state.lang === 'zh') active = 'zh';
          else active = 'en';
        }

        return active;
      };
      const t = (key) => {
        const active = resolveLocale();
        return LOCALES[active]?.[key] || LOCALES.en?.[key] || key;
      };
      useEffect(() => {
        injectStylesOnce();
      }, []);
      // Local 1-second interval for smooth timer ticking
      useEffect(() => {
        const ticker = setInterval(() => {
          setNow(Date.now());
        }, 1000);
        return () => clearInterval(ticker);
      }, []);
      const fetchState = useCallback(async () => {
        try {
          const query = sid && sid !== 'default' ? `?sessionId=${encodeURIComponent(sid)}` : '';
          const res = await fetch(`/dsh-goal/state${query}`, {
            headers: { 'x-dsh-session-id': sid },
          });
          if (res.ok) {
            const data = await res.json();
            updateStateWithAudio(data);
            return data;
          }
        } catch (err) { if (typeof console !== 'undefined' && console.debug) console.debug(err); /* handled defensively */ }
      }, [sid]);
      // Audio chime on transition to COMPLETED or FAILED
      const updateStateWithAudio = useCallback((nextState) => {
        if (nextState && lastStateRef.current) {
          const prev = lastStateRef.current;
          if (prev.state !== nextState.state) {
            if (nextState.enableSound !== false) {
              if (nextState.state === 'COMPLETED') { playGoalChime(true, nextState.soundScheme || 'default'); speakGoalAnnouncement('Goal completed: ' + (nextState.title || ''), Boolean(nextState.enableVoiceAnnouncements)); }
              else if (nextState.state === 'FAILED') { playGoalChime(false, nextState.soundScheme || 'default'); speakGoalAnnouncement('Goal failed: ' + (nextState.title || ''), Boolean(nextState.enableVoiceAnnouncements)); }
            }
            if (nextState.enableBrowserNotifications !== false && typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
              if (nextState.state === 'COMPLETED' || nextState.state === 'FAILED') {
              try {
                const isOk = nextState.state === 'COMPLETED';
                const goalTitle = nextState.title || (isOk ? 'Goal Completed' : 'Goal Failed');
                const elapsed = nextState.formattedElapsed ? (' (' + nextState.formattedElapsed + ')') : '';
                new Notification(isOk ? '🎯 Goal Completed' : '⚠️ Goal Failed', { body: goalTitle + elapsed, icon: '/favicon.ico' });
              } catch (err) { if (typeof console !== 'undefined' && console.debug) console.debug(err); /* handled defensively */ }
            }
            }
          }
        }
        lastStateRef.current = nextState; setState(nextState);
      }, []);
      // Realtime Server-Sent Events (SSE) with adaptive fallback polling
      useEffect(() => {
        let es = null;
        let timer = null;
        let reconnectTimer = null;
        let isDisposed = false;
        let sseActive = false;
        let retryCount = 0;
        const scheduleNextPoll = () => {
          if (isDisposed || sseActive) return;
          const currentState = stateRef.current;
          const isDocHidden = typeof document !== 'undefined' && document.hidden;
          const isRunning = currentState?.hasActiveGoal && currentState?.state === 'RUNNING';
          let delay = 1500;
          if (isDocHidden) {
            delay = 10000;
          } else if (!isRunning) {
            delay = 8000;
          }

          timer = setTimeout(async () => {
            await fetchState();
            scheduleNextPoll();
          }, delay);
        };
        const connectSSE = () => {
          if (isDisposed) return;
          if (typeof window === 'undefined' || typeof window.EventSource === 'undefined') {
            scheduleNextPoll();
            return;
          }

          try {
            if (es) {
              es.close();
              es = null;
            }

            const query = sid && sid !== 'default' ? `?sessionId=${encodeURIComponent(sid)}` : '';
            es = new window.EventSource(`/dsh-goal/events${query}`);
            es.onopen = () => {
              sseActive = true;
              retryCount = 0;
              if (timer) {
                clearTimeout(timer);
                timer = null;
              }

              if (reconnectTimer) {
                clearTimeout(reconnectTimer);
                reconnectTimer = null;
              }
            };
            es.onmessage = (event) => {
              if (isDisposed) return;
              try {
                const data = JSON.parse(event.data);
                if (data && typeof data === 'object') {
                  updateStateWithAudio(data);
                }
              } catch (err) { if (typeof console !== 'undefined' && console.debug) console.debug(err); /* handled defensively */ }
            };
            es.addEventListener('goal_status', () => {
              if (!isDisposed) fetchState();
            });
            es.onerror = () => {
              sseActive = false;
              if (es) {
                es.close();
                es = null;
              }

              if (!isDisposed) {
                // Trigger immediate polling for UI continuity
                if (!timer) scheduleNextPoll();
                // Exponential backoff for SSE reconnect (2s to 30s) with jitter
                retryCount = Math.min(retryCount + 1, 5);
                const backoffBase = Math.min(30000, 2000 * Math.pow(1.8, retryCount - 1));
                const jitter = Math.random() * 1000;
                const reconnectDelay = Math.round(backoffBase + jitter);
                if (reconnectTimer) clearTimeout(reconnectTimer);
                reconnectTimer = setTimeout(() => {
                  reconnectTimer = null;
                  connectSSE();
                }, reconnectDelay);
              }
            };
          } catch (_) {
            sseActive = false;
            scheduleNextPoll();
          }
        };
        connectSSE();
        // Initial state load
        fetchState().then(() => {
          if (!sseActive) scheduleNextPoll();
        });
        const onVisibilityChange = () => {
          if (typeof document !== 'undefined' && !document.hidden) {
            if (!sseActive) {
              if (timer) clearTimeout(timer);
              fetchState().then(() => {
                scheduleNextPoll();
              });
              // Reconnect SSE when tab becomes visible
              if (!reconnectTimer && !sseActive) {
                connectSSE();
              }
            }
          }
        };
        if (typeof document !== 'undefined' && document.addEventListener) {
          document.addEventListener('visibilitychange', onVisibilityChange);
        }

        return () => {
          isDisposed = true;
          if (es) {
            es.close();
            es = null;
          }

          if (timer) clearTimeout(timer);
          if (reconnectTimer) clearTimeout(reconnectTimer);
          if (typeof document !== 'undefined' && document.removeEventListener) {
            document.removeEventListener('visibilitychange', onVisibilityChange);
          }
        };
      }, [sid, fetchState, updateStateWithAudio]);
      const handleAction = async (action, extra = {}) => {
        try {
          const res = await fetch('/dsh-goal/action', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-dsh-session-id': sid,
            },
            body: JSON.stringify({ action, sessionId: sid, ...extra }),
          });
          if (res.ok) {
            await fetchState();
          }
        } catch (err) { if (typeof console !== 'undefined' && console.debug) console.debug(err); /* handled defensively */ }
      };
      const showQuickLaunch = state ? (state.showQuickLaunchButton !== false) : true;
      if (!state || !state.hasActiveGoal) {
        if (!showQuickLaunch) return null;
        return React.createElement(
          React.Fragment,
          null,
          React.createElement(
            'div',
            { className: 'dsh-goal-dock dsh-goal-dock-quick', 'data-goal-dock': 'true' },
            React.createElement(
              'button',
              {
                className: 'dsh-goal-quicklaunch-btn',
                title: t('quickLaunch') || 'Start Goal (Goal Mode)',
                onClick: () => setIsQuickLaunchOpen(true),
              },
              React.createElement(IconTarget, { size: 14 }),
              React.createElement('span', null, t('quickLaunch') || 'Start Goal'),
            ),
          ),
          isQuickLaunchOpen
            ? React.createElement(QuickLaunchModal, {
                allowPlanMode: state?.runtimeMode !== 'companion',
                onClose: () => setIsQuickLaunchOpen(false),
                onStart: async (title, opts) => {
                  await handleAction('start', { title, mode: opts?.mode });
                  setIsQuickLaunchOpen(false);
                },
                t,
              })
            : null,
        );
      }

      const isPaused = state.state === 'PAUSED';
      const isCompleted = state.state === 'COMPLETED';
      const isPlanMode = state.mode === 'plan' || state.state === 'PLANNING';
      const isWaitingOperator = Boolean(state.waitingForOperator && state.operatorQuery);
      const formatElapsed = (totalSeconds) => {
        const s = Math.max(0, Math.floor(Number(totalSeconds) || 0));
        if (s < 60) return `${s}s`;
        const m = Math.floor(s / 60);
        const remS = s % 60;
        if (m < 60) return remS > 0 ? `${m}m ${remS}s` : `${m}m`;
        const h = Math.floor(m / 60);
        const remM = m % 60;
        return remM > 0 ? `${h}h ${remM}m` : `${h}h`;
      };
      const formatLiveElapsed = () => {
        if (!state) return '0s';
        if (!state.startedAt) return state.formattedElapsed || '0s';
        const endTime = state.completedAt || (state.pausedAt || now);
        const elapsedSec = Math.max(0, Math.floor((endTime - state.startedAt - (state.totalPausedDurationMs || 0)) / 1000));
        return formatElapsed(elapsedSec);
      };
      const liveElapsedStr = formatLiveElapsed();
      const etaStr = state?.formattedETA ? ` (ETA ${state.formattedETA})` : '';
      const isBudgetExceeded = state?.state === 'PAUSED' && state?.logs?.some((l) => l.message?.includes('Token budget reached'));
      const isCostExceeded = Boolean(state?.costLimitExceeded);

      return React.createElement(GoalDockBannerView, {
        state, isCompleted, isWaitingOperator, isPlanMode, isPaused,
        isDockCollapsed, toggleDockCollapse, liveElapsedStr, etaStr,
        isBudgetExceeded, isCostExceeded, handleAction, setIsModalOpen,
        isModalOpen, operatorAnswerInput, setOperatorAnswerInput, t
      });
    }
    // --- SETTINGS FORM LOGIC ---

    const DEFAULT_SETTINGS = {
      maxIterations: 25,
      autoDrive: true,
      enableSound: true,
      showQuickLaunchButton: true,
      consecutiveToolFailureLimit: 3,
      enableBrowserNotifications: true,
      maxTokenBudget: 0,
      budgetWarningThreshold: 80,
      autoCheckpointOnMilestone: false,
      storagePath: '',
      enableLiveActivityFeed: true,
      enablePreplanning: true,
      autoBranchOnGoalStart: true,
      enablePostGoalRetrospective: true,
      autoScaleBudgetNearCompletion: false,
      enableTemplatesDrawer: true,
      enableMilestoneDependencies: true,
      soundScheme: 'default',
      enableVoiceAnnouncements: false,
      standaloneMode: false,
    };

    const NUMERIC_FIELDS = {
      maxIterations: 1,
      consecutiveToolFailureLimit: 0,
      maxTokenBudget: 0,
      budgetWarningThreshold: 0,
    };

    function parseNumberField(raw, min = 1) {
      if (raw === '' || raw === null || raw === undefined) {
        return undefined;
      }
      const n = Number(raw);
      if (!Number.isFinite(n) || n < min || !Number.isInteger(n)) {
        return NaN;
      }
      return n;
    }

    function getFieldStatus(field, draftValue, snap) {
      const baseVal = snap?.base?.[field] ?? DEFAULT_SETTINGS[field];
      const userVal = snap?.user?.[field];
      const effectiveVal = snap?.value?.[field] ?? baseVal;

      const isOverridden = userVal !== undefined && userVal !== null;
      const currentVal = draftValue !== undefined ? draftValue : effectiveVal;

      let invalid = false;
      let isDirty = false;

      if (field in NUMERIC_FIELDS) {
        if (draftValue !== undefined) {
          if (draftValue === '') {
            invalid = false;
            isDirty = userVal !== undefined;
          } else {
            const min = NUMERIC_FIELDS[field];
            const parsed = parseNumberField(draftValue, min);
            if (Number.isNaN(parsed)) {
              invalid = true;
              isDirty = true;
            } else {
              isDirty = parsed !== (userVal !== undefined ? userVal : baseVal);
            }
          }
        }
      } else if (field === 'storagePath' || field === 'soundScheme') {
        if (draftValue !== undefined) {
          const cleanVal = typeof draftValue === 'string' ? draftValue.trim() : '';
          isDirty = cleanVal !== (userVal !== undefined ? userVal : (baseVal || ''));
        }
      } else {
        if (draftValue !== undefined) {
          isDirty = Boolean(draftValue) !== (userVal !== undefined ? Boolean(userVal) : Boolean(baseVal));
        }
      }

      return {
        value: currentVal,
        baseValue: baseVal,
        userValue: userVal,
        isOverridden,
        isDirty,
        invalid,
      };
    }

    function computeSavePlan(draft, snap) {
      if (!draft) return [];

      const fields = [
        'maxIterations',
        'autoDrive',
        'enableSound',
        'showQuickLaunchButton',
        'consecutiveToolFailureLimit',
        'enableBrowserNotifications',
        'maxTokenBudget',
        'budgetWarningThreshold',
        'autoCheckpointOnMilestone',
        'storagePath',
        'enableLiveActivityFeed',
        'enablePreplanning',
        'autoBranchOnGoalStart',
        'enablePostGoalRetrospective',
        'autoScaleBudgetNearCompletion',
        'enableTemplatesDrawer',
        'enableMilestoneDependencies',
        'soundScheme',
        'enableVoiceAnnouncements',
        'standaloneMode',
      ];

      const writes = [];

      for (const f of fields) {
        if (draft[f] === undefined) continue;

        const status = getFieldStatus(f, draft[f], snap);
        if (status.invalid) continue;

        if (status.isDirty) {
          if (f in NUMERIC_FIELDS) {
            if (draft[f] === '') {
              writes.push([f, undefined]);
            } else {
              writes.push([f, parseNumberField(draft[f], NUMERIC_FIELDS[f])]);
            }
          } else if (f === 'storagePath' || f === 'soundScheme') {
            const clean = typeof draft[f] === 'string' ? draft[f].trim() : '';
            writes.push([f, clean ? clean : undefined]);
          } else {
            writes.push([f, Boolean(draft[f])]);
          }
        }
      }

      return writes;
    }

    // --- SETTINGS CARD ---
    function GoalSettingsCard(props) {
      const { scope, ctx } = props || {};
      const [isOpen, setIsOpen] = useState(() => !!(props && props.view === 'page'));
      const [draft, setDraft] = useState(null);
      const [saving, setSaving] = useState(false);
      const [failed, setFailed] = useState(false);
      const [updateState, setUpdateState] = useState({
        checking: false,
        updating: false,
        currentVersion: '',
        latestVersion: '',
        updateAvailable: false,
        notice: '',
        error: '',
      });
      const checkUpdate = useCallback(async () => {
        setUpdateState((s) => ({ ...s, checking: true, error: '' }));
        try {
          const res = await fetch('/api/dsh-goal/update');
          if (!res.ok) throw new Error('HTTP ' + res.status);
          const data = await res.json().catch(() => ({}));
          setUpdateState((s) => ({
            ...s,
            checking: false,
            currentVersion: data.currentVersion || s.currentVersion,
            latestVersion: data.latestVersion || '',
            updateAvailable: Boolean(data.updateAvailable),
          }));
        } catch (err) {
          setUpdateState((s) => ({ ...s, checking: false }));
        }
      }, []);
      const handleTriggerUpdate = async () => {
        if (updateState.updating) return;
        setUpdateState((s) => ({ ...s, updating: true, error: '', notice: '' }));
        try {
          const res = await fetch('/api/dsh-goal/update', {
            method: 'POST',
            headers: { 'x-dsh-plugin-update': '1' },
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok || data.ok === false || data.error) {
            throw new Error(data.error || ('HTTP ' + res.status));
          }
          const newVer = data.version || updateState.latestVersion || updateState.currentVersion;
          setUpdateState((s) => ({
            ...s,
            updating: false,
            updateAvailable: false,
            currentVersion: newVer,
            notice: (typeof t === 'function' ? t('updateDone') : null) || `Updated to ${newVer}. Please restart DSH to apply.`,
          }));
        } catch (e) {
          setUpdateState((s) => ({
            ...s,
            updating: false,
            error: ((typeof t === 'function' ? t('updateFailed') : null) || 'Update failed: ') + (e && e.message || String(e)),
          }));
        }
      };
      useEffect(() => {
        if (isOpen) {
          checkUpdate();
        }
      }, [isOpen, checkUpdate]);
      const [snap, setSnap] = useState(() => (scope && typeof scope.getSnapshot === 'function' ? scope.getSnapshot() : null));
      useEffect(() => {
        injectStylesOnce();
      }, []);
      useEffect(() => {
        if (!scope || typeof scope.subscribe !== 'function') return;
        return scope.subscribe((next) => {
          setSnap(next || scope.getSnapshot());
        });
      }, [scope]);
      const resolveLocale = () => {
        let active = 'en';
        if (ctx?.locale?.getSnapshot) {
          const snapLoc = ctx.locale.getSnapshot();
          if (snapLoc?.active) {
            const code = snapLoc.active.toLowerCase();
            if (code.startsWith('zh')) active = 'zh';
            else active = 'en';
          }
        } else if (typeof navigator !== 'undefined' && navigator.language) {
          const code = navigator.language.toLowerCase();
          if (code.startsWith('zh')) active = 'zh';
          else active = 'en';
        }

        return active;
      };
      const t = (key) => {
        const active = resolveLocale();
        return LOCALES[active]?.[key] || LOCALES.en[key] || key;
      };
      const status = snap ? (snap.status || 'unavailable') : (scope ? 'loading' : 'unavailable');
      const maxIterStatus = getFieldStatus('maxIterations', draft?.maxIterations, snap);
      const autoDriveStatus = getFieldStatus('autoDrive', draft?.autoDrive, snap);
      const enableSoundStatus = getFieldStatus('enableSound', draft?.enableSound, snap);
      const quickLaunchStatus = getFieldStatus('showQuickLaunchButton', draft?.showQuickLaunchButton, snap);
      const toolFailStatus = getFieldStatus('consecutiveToolFailureLimit', draft?.consecutiveToolFailureLimit, snap);
      const notifStatus = getFieldStatus('enableBrowserNotifications', draft?.enableBrowserNotifications, snap);
      const budgetStatus = getFieldStatus('maxTokenBudget', draft?.maxTokenBudget, snap);
      const budgetWarnStatus = getFieldStatus('budgetWarningThreshold', draft?.budgetWarningThreshold, snap);
      const autoCheckpointStatus = getFieldStatus('autoCheckpointOnMilestone', draft?.autoCheckpointOnMilestone, snap);
      const dirty = maxIterStatus.isDirty || autoDriveStatus.isDirty || enableSoundStatus.isDirty || quickLaunchStatus.isDirty || toolFailStatus.isDirty || notifStatus.isDirty || budgetStatus.isDirty || budgetWarnStatus.isDirty || autoCheckpointStatus.isDirty || ADVANCED_SETTING_DEFS.some((def) => getFieldStatus(def.key, draft?.[def.key], snap).isDirty);
      const invalid = maxIterStatus.invalid || toolFailStatus.invalid || budgetStatus.invalid || budgetWarnStatus.invalid || ADVANCED_SETTING_DEFS.some((def) => getFieldStatus(def.key, draft?.[def.key], snap).invalid);
      const disabled = !scope || saving || snap?.writable === false;
      const edit = (field, val) => {
        setFailed(false);
        setDraft((prev) => ({
          maxIterations: prev?.maxIterations !== undefined ? prev.maxIterations : maxIterStatus.value,
          autoDrive: prev?.autoDrive !== undefined ? prev.autoDrive : autoDriveStatus.value,
          enableSound: prev?.enableSound !== undefined ? prev.enableSound : enableSoundStatus.value,
          showQuickLaunchButton: prev?.showQuickLaunchButton !== undefined ? prev.showQuickLaunchButton : quickLaunchStatus.value,
          consecutiveToolFailureLimit: prev?.consecutiveToolFailureLimit !== undefined ? prev.consecutiveToolFailureLimit : toolFailStatus.value,
          enableBrowserNotifications: prev?.enableBrowserNotifications !== undefined ? prev.enableBrowserNotifications : notifStatus.value,
          maxTokenBudget: prev?.maxTokenBudget !== undefined ? prev.maxTokenBudget : budgetStatus.value,
          budgetWarningThreshold: prev?.budgetWarningThreshold !== undefined ? prev.budgetWarningThreshold : budgetWarnStatus.value,
          autoCheckpointOnMilestone: prev?.autoCheckpointOnMilestone !== undefined ? prev.autoCheckpointOnMilestone : autoCheckpointStatus.value,
          ...Object.fromEntries(ADVANCED_SETTING_DEFS.map((def) => [def.key, prev?.[def.key] !== undefined ? prev[def.key] : getFieldStatus(def.key, undefined, snap).value])),
          [field]: val,
        }));
      };
      const resetFieldToDefault = (field) => {
        if (field in NUMERIC_FIELDS) {
          edit(field, '');
        } else {
          edit(field, snap?.base?.[field] ?? DEFAULT_SETTINGS[field]);
        }
      };
      const save = async () => {
        if (!scope || !dirty || invalid) return;
        setSaving(true);
        setFailed(false);
        const writes = computeSavePlan(draft, snap);
        let landed = true;
        for (const [field, fieldValue] of writes) {
          try {
            await scope.set(field, fieldValue);
          } catch (err) {
            console.error('[dsh-goal] failed to save setting', field, err);
            landed = false;
          }
        }

        const fresh = scope.getSnapshot();
        const user = fresh.user || {};
        for (const [field, fieldValue] of writes) {
          if (fieldValue === undefined) {
            if (user[field] !== undefined) landed = false;
          } else {
            if (user[field] !== fieldValue) landed = false;
          }
        }

        setSnap(fresh);
        setSaving(false);
        if (landed) {
          setDraft(null);
        } else {
          setFailed(true);
        }
      };
      const Chevron = (Primitives && Primitives.IconChevronDownOutline14) || IconChevronDown;
      // Row seat (plugins.row.config): the host page draws title/icon/crumb and the
      // padding, so the summary is a one-liner and the page drops our card chrome.
      if (props && props.view === 'summary') {
        return React.createElement('span', { className: 'dsh-goal-sub' }, t('pluginDesc') || 'Goal tracking with checkpoints and subgoals');
      }
      const page = !!(props && props.view === 'page');
      return React.createElement(
        page ? 'div' : 'li',
        { className: page ? 'dsh-goal-page' : 'dsh-goal-card' },
        React.createElement(
          'button',
          {
            className: 'dsh-goal-card-head',
            style: page ? { display: 'none' } : undefined,
            onClick: () => setIsOpen(!isOpen),
            'aria-expanded': page ? true : isOpen,
          },
          React.createElement(
            'div',
            { style: { flex: 1 } },
            React.createElement('div', { className: 'dsh-goal-card-title' }, t('pluginTitle') || 'Goal Mode & Autonomous Loop'),
            React.createElement('div', { className: 'dsh-goal-card-sub' }, t('pluginDesc') || 'Goal banner above composer dock, milestone decomposition, and auto-drive'),
          ),
          React.createElement(Chevron, { className: `dsh-goal-chev ${isOpen ? 'dsh-goal-chev-open' : ''}` }),
        ),
        isOpen
          ? React.createElement(
              'div',
              { className: 'dsh-goal-card-body' },
              status === 'loading'
                ? React.createElement('p', { className: 'dsh-goal-field-hint', style: { padding: '12px 0' } }, t('loading') || 'Loading settings…')
                : status !== 'ready'
                  ? React.createElement('p', { className: 'dsh-goal-foot-note', style: { padding: '12px 0' } }, t('unavailable') || 'Settings unavailable')
                  : React.createElement(
                      React.Fragment,
                      null,
                      React.createElement(
                        'div',
                        {
                          style: {
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            padding: '8px 0',
                            borderBottom: '1px solid var(--dsw-alias-border-l1)',
                            marginBottom: '12px',
                          },
                        },
                        React.createElement(
                          'div',
                          { style: { display: 'flex', alignItems: 'center', gap: 8 } },
                          React.createElement('span', { style: { fontSize: 13, fontWeight: 500, color: 'var(--dsw-alias-label-primary)' } }, t('version') || 'Version'),
                          React.createElement('span', { style: { fontSize: 12, color: 'var(--dsw-alias-label-secondary)' } }, updateState.currentVersion ? 'v' + updateState.currentVersion : 'v…'),
                          updateState.updateAvailable
                            ? React.createElement('span', { className: 'dsh-goal-badge dsh-goal-badge-warn', style: { fontSize: 11 } }, 'v' + updateState.latestVersion + ' ' + (t('updateAvailable') || 'available'))
                            : (updateState.currentVersion ? React.createElement('span', { className: 'dsh-goal-badge dsh-goal-badge-ok', style: { fontSize: 11 } }, '✓ ' + (t('upToDate') || 'Up to date')) : null),
                        ),
                        updateState.updateAvailable
                          ? React.createElement(
                              'button',
                              {
                                type: 'button',
                                className: 'dsh-goal-btn dsh-goal-btn-primary',
                                disabled: updateState.updating,
                                onClick: handleTriggerUpdate,
                                style: { padding: '4px 10px', fontSize: 12 },
                              },
                              updateState.updating ? (t('updating') || 'Updating…') : (t('updateBtn') || 'Update'),
                            )
                          : React.createElement(
                              'button',
                              {
                                type: 'button',
                                className: 'dsh-goal-discard',
                                disabled: updateState.checking,
                                onClick: checkUpdate,
                                style: { padding: '4px 10px', fontSize: 12 },
                              },
                              updateState.checking ? (t('checking') || 'Checking…') : (t('checkUpdate') || 'Check update'),
                            ),
                      ),
                      updateState.notice ? React.createElement('div', { className: 'dsh-goal-foot-note', style: { color: 'var(--dsw-alias-state-success-primary)', padding: '6px 0' } }, '✓ ' + updateState.notice) : null,
                      updateState.error ? React.createElement('div', { className: 'dsh-goal-foot-note', style: { color: 'var(--dsw-alias-state-error-primary)', padding: '6px 0' } }, '⚠ ' + updateState.error) : null,
                      React.createElement(
                        'div',
                        { className: 'dsh-goal-card-field' },
                        React.createElement(
                          'div',
                          { className: 'dsh-goal-field-label-row' },
                          React.createElement('label', { htmlFor: 'dsh-goal-max-iter' }, t('maxIterLabel') || 'Max iterations (Safety Limit):'),
                          React.createElement(
                            'div',
                            { className: 'dsh-goal-field-meta' },
                            maxIterStatus.isOverridden
                              ? React.createElement('span', { className: 'dsh-goal-override-tag' }, t('overridden') || 'overridden')
                              : null,
                            maxIterStatus.isOverridden
                              ? React.createElement(
                                  'button',
                                  {
                                    type: 'button',
                                    className: 'dsh-goal-btn-inline-reset',
                                    title: t('resetField') || 'Reset to default',
                                    onClick: () => resetFieldToDefault('maxIterations'),
                                  },
                                  React.createElement(IconRotateCcw, { size: 12 }),
                                  t('resetField') || 'Default',
                                )
                              : null,
                          ),
                        ),
                        React.createElement('input', {
                          id: 'dsh-goal-max-iter',
                          type: 'number',
                          min: 1,
                          placeholder: String(maxIterStatus.baseValue),
                          className: 'dsh-goal-card-input',
                          value: maxIterStatus.value !== undefined ? maxIterStatus.value : '',
                          disabled,
                          'aria-invalid': invalid,
                          onChange: (e) => edit('maxIterations', e.target.value),
                        }),
                      ),
                      React.createElement(
                        'div',
                        { className: 'dsh-goal-check-row' },
                        React.createElement(
                          'label',
                          { className: 'dsh-goal-check' },
                          React.createElement('input', {
                            type: 'checkbox',
                            checked: autoDriveStatus.value === true,
                            disabled,
                            onChange: (e) => edit('autoDrive', e.target.checked),
                          }),
                          t('autoDriveLabel') || 'Auto-drive: keep the loop running automatically',
                        ),
                        autoDriveStatus.isOverridden
                          ? React.createElement(
                              'button',
                              {
                                type: 'button',
                                className: 'dsh-goal-btn-inline-reset',
                                title: t('resetField') || 'Reset to default',
                                onClick: () => resetFieldToDefault('autoDrive'),
                              },
                              React.createElement(IconRotateCcw, { size: 12 }),
                            )
                          : null,
                      ),
                      React.createElement(
                        'div',
                        { className: 'dsh-goal-check-row' },
                        React.createElement(
                          'label',
                          { className: 'dsh-goal-check' },
                          React.createElement('input', {
                            type: 'checkbox',
                            checked: enableSoundStatus.value === true,
                            disabled,
                            onChange: (e) => edit('enableSound', e.target.checked),
                          }),
                          t('soundLabel') || 'Sound when a goal completes',
                        ),
                        enableSoundStatus.isOverridden
                          ? React.createElement(
                              'button',
                              {
                                type: 'button',
                                className: 'dsh-goal-btn-inline-reset',
                                title: t('resetField') || 'Reset to default',
                                onClick: () => resetFieldToDefault('enableSound'),
                              },
                              React.createElement(IconRotateCcw, { size: 12 }),
                            )
                          : null,
                      ),
                      React.createElement(
                        'div',
                        { className: 'dsh-goal-check-row' },
                        React.createElement(
                          'label',
                          { className: 'dsh-goal-check' },
                          React.createElement('input', {
                            type: 'checkbox',
                            checked: quickLaunchStatus.value !== false,
                            disabled,
                            onChange: (e) => edit('showQuickLaunchButton', e.target.checked),
                          }),
                          t('quickLaunchLabel') || 'Quick launch goal button above composer dock',
                        ),
                        quickLaunchStatus.isOverridden
                          ? React.createElement(
                              'button',
                              {
                                type: 'button',
                                className: 'dsh-goal-btn-inline-reset',
                                title: t('resetField') || 'Reset to default',
                                onClick: () => resetFieldToDefault('showQuickLaunchButton'),
                              },
                              React.createElement(IconRotateCcw, { size: 12 }),
                            )
                          : null,
                      ),
                      React.createElement(
                        'div',
                        { className: 'dsh-goal-card-field' },
                        React.createElement(
                          'div',
                          { className: 'dsh-goal-field-label-row' },
                          React.createElement('label', { htmlFor: 'dsh-goal-tool-fail' }, t('toolFailLabel') || 'Tool-Failure Breaker Limit:'),
                          React.createElement(
                            'div',
                            { className: 'dsh-goal-field-meta' },
                            toolFailStatus.isOverridden
                              ? React.createElement('span', { className: 'dsh-goal-override-tag' }, t('overridden') || 'overridden')
                              : null,
                            toolFailStatus.isOverridden
                              ? React.createElement(
                                  'button',
                                  {
                                    type: 'button',
                                    className: 'dsh-goal-btn-inline-reset',
                                    title: t('resetField') || 'Reset to default',
                                    onClick: () => resetFieldToDefault('consecutiveToolFailureLimit'),
                                  },
                                  React.createElement(IconRotateCcw, { size: 12 }),
                                  t('resetField') || 'Default',
                                )
                              : null,
                          ),
                        ),
                        React.createElement('input', {
                          id: 'dsh-goal-tool-fail',
                          type: 'number',
                          min: 0,
                          placeholder: String(toolFailStatus.baseValue),
                          value: toolFailStatus.value !== undefined ? String(toolFailStatus.value) : '',
                          disabled,
                          className: 'dsh-goal-card-input',
                          onChange: (e) => edit('consecutiveToolFailureLimit', e.target.value),
                        }),
                        React.createElement(
                          'p',
                          { className: 'dsh-goal-field-hint' },
                          t('toolFailHint') || 'Auto-pause goal if N consecutive turns hit tool execution errors (0 to disable)',
                        ),
                      ),
                      React.createElement(
                        'div',
                        { className: 'dsh-goal-card-field' },
                        React.createElement(
                          'div',
                          { className: 'dsh-goal-field-label-row' },
                          React.createElement('label', { htmlFor: 'dsh-goal-token-budget' }, t('budgetLabel') || 'Token Budget (0 for unlimited):'),
                          React.createElement(
                            'div',
                            { className: 'dsh-goal-field-meta' },
                            budgetStatus.isOverridden
                              ? React.createElement('span', { className: 'dsh-goal-override-tag' }, t('overridden') || 'overridden')
                              : null,
                            budgetStatus.isOverridden
                              ? React.createElement(
                                  'button',
                                  {
                                    type: 'button',
                                    className: 'dsh-goal-btn-inline-reset',
                                    title: t('resetField') || 'Reset to default',
                                    onClick: () => resetFieldToDefault('maxTokenBudget'),
                                  },
                                  React.createElement(IconRotateCcw, { size: 12 }),
                                  t('resetField') || 'Default'
                                )
                              : null
                          )
                        ),
                        React.createElement('input', {
                          id: 'dsh-goal-token-budget',
                          type: 'number',
                          min: 0,
                          step: 10000,
                          placeholder: String(budgetStatus.baseValue),
                          value: budgetStatus.value !== undefined ? String(budgetStatus.value) : '',
                          disabled,
                          className: 'dsh-goal-card-input',
                          onChange: (e) => edit('maxTokenBudget', e.target.value),
                        })
                      ),
                      React.createElement(
                        'div',
                        { className: 'dsh-goal-card-field' },
                        React.createElement(
                          'div',
                          { className: 'dsh-goal-field-label-row' },
                          React.createElement('label', { htmlFor: 'dsh-goal-warn-thresh' }, t('budgetWarnLabel') || 'Budget Warning Threshold (%):'),
                          React.createElement(
                            'div',
                            { className: 'dsh-goal-field-meta' },
                            budgetWarnStatus.isOverridden
                              ? React.createElement('span', { className: 'dsh-goal-override-tag' }, t('overridden') || 'overridden')
                              : null,
                            budgetWarnStatus.isOverridden
                              ? React.createElement(
                                  'button',
                                  {
                                    type: 'button',
                                    className: 'dsh-goal-btn-inline-reset',
                                    title: t('resetField') || 'Reset to default',
                                    onClick: () => resetFieldToDefault('budgetWarningThreshold'),
                                  },
                                  React.createElement(IconRotateCcw, { size: 12 }),
                                  t('resetField') || 'Default'
                                )
                              : null
                          )
                        ),
                        React.createElement('input', {
                          id: 'dsh-goal-warn-thresh',
                          type: 'number',
                          min: 10,
                          max: 100,
                          placeholder: String(budgetWarnStatus.baseValue),
                          value: budgetWarnStatus.value !== undefined ? String(budgetWarnStatus.value) : '',
                          disabled,
                          className: 'dsh-goal-card-input',
                          onChange: (e) => edit('budgetWarningThreshold', e.target.value),
                        })
                      ),
                      React.createElement(
                        'div',
                        { className: 'dsh-goal-check-row' },
                        React.createElement('input', {
                          id: 'dsh-goal-auto-checkpoint',
                          type: 'checkbox',
                          checked: Boolean(autoCheckpointStatus.value),
                          disabled,
                          onChange: (e) => edit('autoCheckpointOnMilestone', e.target.checked),
                        }),
                        React.createElement('label', { htmlFor: 'dsh-goal-auto-checkpoint' }, t('autoCheckpointLabel') || 'Auto-create Git checkpoint on milestone completed')
                      ),
                      React.createElement(
                        'div',
                        { className: 'dsh-goal-check-row' },
                        React.createElement(
                          'label',
                          { className: 'dsh-goal-check' },
                          React.createElement('input', {
                            type: 'checkbox',
                            checked: notifStatus.value !== false,
                            disabled,
                            onChange: (e) => {
                              edit('enableBrowserNotifications', e.target.checked);
                              if (e.target.checked && typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default') {
                                Notification.requestPermission();
                              }
                            },
                          }),
                          t('notifLabel') || 'Native browser desktop notifications on completion',
                        ),
                        notifStatus.isOverridden
                          ? React.createElement(
                              'button',
                              {
                                type: 'button',
                                className: 'dsh-goal-btn-inline-reset',
                                title: t('resetField') || 'Reset to default',
                                onClick: () => resetFieldToDefault('enableBrowserNotifications'),
                              },
                              React.createElement(IconRotateCcw, { size: 12 }),
                            )
                          : null,
                      ),
                      renderAdvancedSettingsFields({ draft, snap, edit, resetFieldToDefault, disabled, t }),
                      React.createElement(
                        'div',
                        { className: 'dsh-goal-foot' },
                        failed
                          ? React.createElement('span', { className: 'dsh-goal-foot-note' }, t('saveFailed') || 'Not saved — fix the values and try again')
                          : null,
                        React.createElement(
                          'button',
                          {
                            className: 'dsh-goal-discard',
                            disabled: !dirty || disabled,
                            onClick: () => {
                              setFailed(false);
                              setDraft(null);
                            },
                          },
                          t('discard') || 'Discard changes',
                        ),
                        React.createElement(
                          'button',
                          { className: 'dsh-goal-save', disabled: !dirty || disabled || invalid, onClick: save },
                          saving ? (t('saving') || 'Saving…') : (t('save') || 'Save'),
                        ),
                      ),
                    ),
            )
          : null,
      );
    }    // --- ADVANCED SETTINGS FIELDS ---
    const ADVANCED_SETTING_DEFS = [
      { key: 'enableLiveActivityFeed', type: 'checkbox', labelKey: 'liveActivityFeedLabel', fallback: 'Show live activity feed in goal details' },
      { key: 'enablePreplanning', type: 'checkbox', labelKey: 'preplanningLabel', fallback: 'Generate pre-plan draft before execution' },
      { key: 'autoBranchOnGoalStart', type: 'checkbox', labelKey: 'autoBranchLabel', fallback: 'Create isolated git branch on goal start' },
      { key: 'enablePostGoalRetrospective', type: 'checkbox', labelKey: 'postGoalRetrospectiveLabel', fallback: 'Generate retrospective analytics after goal completion' },
      { key: 'autoScaleBudgetNearCompletion', type: 'checkbox', labelKey: 'autoScaleBudgetLabel', fallback: 'Auto-extend token budget near completion' },
      { key: 'enableTemplatesDrawer', type: 'checkbox', labelKey: 'templatesDrawerLabel', fallback: 'Enable engineering templates drawer' },
      { key: 'enableMilestoneDependencies', type: 'checkbox', labelKey: 'milestoneDependenciesLabel', fallback: 'Enforce milestone dependency ordering' },
      { key: 'soundScheme', type: 'select', labelKey: 'soundSchemeLabel', fallback: 'Sound scheme', options: [['default', 'soundSchemeDefault', 'Default'], ['minimal', 'soundSchemeMinimal', 'Minimal'], ['retro', 'soundSchemeRetro', 'Retro']] },
      { key: 'enableVoiceAnnouncements', type: 'checkbox', labelKey: 'voiceAnnouncementsLabel', fallback: 'Enable voice announcements' },
      { key: 'standaloneMode', type: 'checkbox', labelKey: 'standaloneModeLabel', fallback: 'Use standalone GoalEngine instead of core GoalService' },
    ];

    function renderAdvancedSettingsFields({ draft, snap, edit, resetFieldToDefault, disabled, t }) {
      return React.createElement(
        React.Fragment,
        null,
        React.createElement('div', { style: { borderTop: '1px solid var(--dsw-alias-border-l1)', marginTop: '4px', paddingTop: '10px', fontSize: 13, fontWeight: 600, color: 'var(--dsw-alias-label-primary)' } }, t('advancedSettingsTitle') || 'Advanced execution settings'),
        ADVANCED_SETTING_DEFS.map((def) => {
          const st = getFieldStatus(def.key, draft?.[def.key], snap);
          const label = t(def.labelKey) || def.fallback;
          const reset = st.isOverridden
            ? React.createElement('button', { type: 'button', className: 'dsh-goal-btn-inline-reset', title: t('resetField') || 'Reset to default', onClick: () => resetFieldToDefault(def.key) }, React.createElement(IconRotateCcw, { size: 12 }))
            : null;
          const resetTag = st.isOverridden ? React.createElement('span', { className: 'dsh-goal-override-tag' }, t('overridden') || 'overridden') : null;
          if (def.type === 'select') {
            return React.createElement('div', { key: def.key, className: 'dsh-goal-card-field' },
              React.createElement('div', { className: 'dsh-goal-field-label-row' }, React.createElement('label', { htmlFor: 'dsh-goal-' + def.key }, label), React.createElement('div', { className: 'dsh-goal-field-meta' }, resetTag, reset)),
              React.createElement('select', { id: 'dsh-goal-' + def.key, className: 'dsh-goal-card-input', disabled, value: st.value !== undefined ? String(st.value) : '', onChange: (e) => edit(def.key, e.target.value) },
                def.options.map((opt) => React.createElement('option', { key: opt[0], value: opt[0] }, t(opt[1]) || opt[2]))
              )
            );
          }
          return React.createElement('div', { key: def.key, className: 'dsh-goal-check-row' },
            React.createElement('label', { className: 'dsh-goal-check' }, React.createElement('input', { type: 'checkbox', checked: Boolean(st.value), disabled, onChange: (e) => edit(def.key, e.target.checked) }), label),
            reset
          );
        })
      );
    }
    // --- LOCALIZATION DICTIONARIES ---

    const LOCALES = {
      en: {
        goalLabel: 'Current goal',
        version: 'Version',
        updateAvailable: 'available',
        upToDate: 'Up to date',
        updateBtn: 'Update',
        updating: 'Updating…',
        checkUpdate: 'Check update',
        checking: 'Checking…',
        updateDone: 'Updated successfully. Please restart DSH to apply.',
        updateFailed: 'Update failed: ',
        compactDock: 'Collapse to compact pill',
        expandDock: 'Expand goal banner',
        saveArtifact: 'Save Run Artifact',
        artifactSaved: '✅ Artifact Saved (.dsh/goals/)',
        saveArtifactFailed: 'Artifact save failed',
        extendBudgetBtn: '+50k Tokens & Resume',
        budgetExceededBadge: 'Budget Limit Reached',
        budgetLabel: 'Token Budget (0 for unlimited):',
        budgetWarnLabel: 'Budget Warning Threshold (%):',
        autoCheckpointLabel: 'Auto-create Git checkpoint on milestone completed',
        rollbackBtn: 'Rollback to Checkpoint',
        rollbackConfirm: 'Rollback working tree to this checkpoint?',
        rollbackSuccess: 'Rolled back to checkpoint',
        interveneTitle: 'Pause & Intervene',
        interveneDesc: 'Goal is paused. Steer agent behavior with direct guidance before resuming.',
        interveneDirectivePlaceholder: 'Enter directive instructions for the agent...',
        interveneApply: 'Apply Directive & Resume',
        interveneApplied: 'Directive Applied',
        liveActivityTitle: 'Live Activity Feed',
        preplanTitle: 'Smart Pre-plan Ready',
        preplanApprove: 'Approve & Start Plan',
        mergeBranch: 'Merge Branch',
        discardBranch: 'Discard Branch',
        retrospectiveTitle: 'Goal Retrospective',
        operatorInputRequired: 'Operator Input Required',
        operatorQuestion: 'Question from agent:',
        submitAnswer: 'Submit',
        answerPlaceholder: 'Type your answer or select an option above...',
        quickTplVariablesTitle: 'Parameters:',
        requiredField: 'Required',
        verificationGate: 'Acceptance gate',
        verificationPassed: 'Verified',
        verificationFailed: 'Gate failed',
        templatesTitle: 'Goal Templates',
        waitingPrereq: 'waiting for prereq',
        goalCompleted: 'Goal completed',
        clearGoal: 'Clear goal',
        closeBanner: 'Close goal banner',
        pause: 'Pause',
        paused: 'Paused',
        resume: 'Resume',
        details: 'Expand Goal Details',
        modalTitle: 'Goal Plan & Status',
        modalTitleCompleted: 'Goal Completed: Plan & Results',
        time: 'Running time',
        eta: 'ETA',
        tokens: 'Tokens',
        iterations: 'Iterations',
        progress: 'Progress',
        done: 'Done',
        milestones: 'Plan of work:',
        noMilestones: 'Agent is preparing the plan of work...',
        close: 'Close',
        pluginTitle: 'Goal Mode & Autonomous Loop',
        pluginDesc: 'Goal banner above composer dock, milestone decomposition, and auto-drive',
        maxIterLabel: 'Max iterations (Safety Limit):',
        autoDriveLabel: 'Auto-drive: keep the loop running automatically',
        soundLabel: 'Sound when a goal completes',
        quickLaunchLabel: 'Quick launch goal button above composer dock',
        quickLaunch: 'Start Goal',
        quickLaunchTitle: 'Quick Launch Goal',
        quickLaunchDesc: 'Define the objective for the agent in autonomous mode:',
        quickLaunchPlaceholder: 'e.g. Implement report export and cover with unit tests...',
        startGoal: 'Start Goal',
        copyReport: '📋 Copy Report in Markdown',
        reportCopied: '✅ Copied!',
        save: 'Save',
        saving: 'Saving…',
        discard: 'Discard changes',
        resetField: 'Default',
        overridden: 'overridden',
        saveFailed: 'Not saved — fix the values and try again',
        loading: 'Loading settings…',
        unavailable: 'Settings unavailable',
        localeCode: 'en',
        copyPRComment: '🐙 Copy for GitHub PR',
        prCommentCopied: '✅ PR Report Copied!',
        nudgePlaceholder: '💡 Clarify task or steer agent...',
        sendNudge: 'Steer',
        nudgeSent: '✅ Steering sent!',
        copyGitDiff: 'Click to copy git diff command',
        toolFailLabel: 'Tool-Failure Breaker Limit:',
        toolFailHint: 'Auto-pause goal if N consecutive turns hit tool execution errors (0 to disable)',
        notifLabel: 'Native browser desktop notifications on completion',
        planMode: 'Plan Mode',
        actMode: 'Act Mode',
        approveAndExecute: 'Approve & Execute',
        switchToPlan: 'Switch to Plan Mode',
        planningPhase: 'Planning Phase (Read-Only)',
        planPhaseNotice: 'Agent is formulating the plan. File modifications are guarded until operator approval.',
        launchModeLabel: 'Launch Mode:',
        tabOverview: 'Plan & Overview',
        tabDiff: 'Changes / Diff',
        diffLoading: 'Loading diff...',
        diffNoChanges: 'No git changes detected relative to base commit.',
        diffFilesChanged: 'Files changed:',
        diffInsertions: 'insertions',
        diffDeletions: 'deletions',
        diffBaseCommit: 'Base:',
        diffTargetBranch: 'Target:',
        diffRefresh: 'Refresh Diff',
        allFiles: 'All Files',
        planModeDesc: 'Plan first, review milestones, then execute',
        actModeDesc: 'Direct execution right away',
        tabSubGoals: 'Sub-goals',
        subGoalsTitle: 'Hierarchical Sub-goals',
        subGoalBadge: 'Sub-goal',
        subGoalsPill: 'sub-goals',
        noSubGoals: 'No sub-goals spawned yet. Model can spawn sub-goals via goal_spawn_subgoal tool.',
        parentGoalBanner: 'Child Sub-goal of:',
        compactedBadge: 'Compacted',
        compactionTooltip: 'History compacted to reduce context footprint',
        cost: 'Cost',
        costUsage: 'Financial Cost',
        costLimitReached: 'Cost Budget Exceeded',
        costBudgetLabel: 'Financial Budget Limit ($):',
        copyReleaseNotes: '📝 Copy Release Notes',
        releaseNotesCopied: '✅ Release Notes Copied!',
        notifyTelegram: '✈️ Send to Telegram',
        telegramNotified: '✅ Sent to Telegram!',
        advancedSettingsTitle: 'Advanced execution settings',
        liveActivityFeedLabel: 'Show live activity feed in goal details',
        preplanningLabel: 'Generate pre-plan draft before execution',
        autoBranchLabel: 'Create isolated git branch on goal start',
        postGoalRetrospectiveLabel: 'Generate retrospective analytics after goal completion',
        autoScaleBudgetLabel: 'Auto-extend token budget near completion',
        templatesDrawerLabel: 'Enable engineering templates drawer',
        milestoneDependenciesLabel: 'Enforce milestone dependency ordering',
        soundSchemeLabel: 'Sound scheme',
        soundSchemeDefault: 'Default',
        soundSchemeMinimal: 'Minimal',
        soundSchemeRetro: 'Retro',
        voiceAnnouncementsLabel: 'Enable voice announcements',
        standaloneModeLabel: 'Use standalone GoalEngine instead of core GoalService',
        durationLabel: 'Duration',
        filesModifiedLabel: 'Files Modified',
        toolCallsLabel: 'Tool Calls',
        milestonesLabel: 'Milestones',
        toolFailureRateLabel: 'Tool Failure Rate',
      },
      zh: {
        goalLabel: '当前目标',
        version: '版本',
        updateAvailable: '可更新',
        upToDate: '已是最新',
        updateBtn: '更新',
        updating: '正在更新…',
        checkUpdate: '检查更新',
        checking: '正在检查…',
        updateDone: '更新成功。请重启 DSH 以生效。',
        updateFailed: '更新失败：',
        compactDock: '收起为迷你胶囊',
        expandDock: '展开目标横幅',
        saveArtifact: '导出运行报告工件',
        artifactSaved: '✅ 工件已保存 (.dsh/goals/)',
        saveArtifactFailed: '工件保存失败',
        extendBudgetBtn: '追加 50k Tokens 并恢复',
        budgetExceededBadge: '已达 Token 预算上限',
        budgetLabel: 'Token 预算上限 (0 为不限制)：',
        budgetWarnLabel: '预算预警阈值 (%)：',
        autoCheckpointLabel: '里程碑完成时自动创建 Git 检查点',
        rollbackBtn: '回滚到该检查点',
        rollbackConfirm: '确定将工作区代码回滚至该里程碑检查点吗？',
        rollbackSuccess: '已成功回滚到检查点',
        interveneTitle: '暂停并干预',
        interveneDesc: '目标已暂停。在恢复前向智能体发送直接指引。',
        interveneDirectivePlaceholder: '输入给智能体的指导指令...',
        interveneApply: '应用指引并继续',
        interveneApplied: '已应用干预',
        liveActivityTitle: '实时动态',
        preplanTitle: '智能预规划就绪',
        preplanApprove: '批准并启动计划',
        mergeBranch: '合并分支',
        discardBranch: '放弃分支',
        operatorInputRequired: '需要操作者输入',
        operatorQuestion: '智能体的提问：',
        submitAnswer: '提交',
        answerPlaceholder: '输入回答或选择上方选项...',
        quickTplVariablesTitle: '参数：',
        requiredField: '必填',
        retrospectiveTitle: '目标复盘报告',
        verificationGate: '验收门禁',
        verificationPassed: '已验证',
        verificationFailed: '门禁未通过',
        templatesTitle: '目标模板',
        waitingPrereq: '等待前置依赖',
        goalCompleted: '目标已完成',
        clearGoal: '清除目标',
        closeBanner: '关闭目标横幅',
        pause: '暂停',
        paused: '已暂停',
        resume: '恢复',
        details: '展开目标详情',
        modalTitle: '目标计划与状态',
        modalTitleCompleted: '目标已完成：计划与成果',
        time: '运行时间',
        eta: '预估剩余 (ETA)',
        tokens: 'Token 消耗',
        iterations: '迭代次数',
        progress: '进度',
        done: '已完成',
        milestones: '工作计划：',
        noMilestones: '智能体正在制定工作计划...',
        close: '关闭',
        pluginTitle: '目标模式与自主循环 (Goal Mode)',
        pluginDesc: '输入框上方常驻目标横幅、里程碑拆解与自主循环',
        maxIterLabel: '最大迭代次数 (Safety Limit)：',
        autoDriveLabel: '自动执行：在各轮次间自动保持循环',
        soundLabel: '目标完成时播放提示音',
        quickLaunchLabel: '在输入框上方显示快速启动目标按钮',
        quickLaunch: '启动目标',
        quickLaunchTitle: '快速启动目标',
        quickLaunchDesc: '为自主模式下的智能体设定任务目标：',
        quickLaunchPlaceholder: '例如：实现报表导出功能并编写单元测试...',
        startGoal: '启动目标',
        copyReport: '📋 复制 Markdown 报告',
        reportCopied: '✅ 已复制！',
        save: '保存',
        saving: '保存中…',
        discard: '放弃更改',
        resetField: '恢复默认',
        overridden: '已修改',
        saveFailed: '保存失败 — 请检查并重试',
        loading: '正在加载设置…',
        unavailable: '设置不可用',
        localeCode: 'zh',
        copyPRComment: '🐙 复制为 GitHub PR 报告',
        prCommentCopied: '✅ PR 报告已复制！',
        nudgePlaceholder: '💡 补充要求或调整智能体方向...',
        sendNudge: '下达指令',
        nudgeSent: '✅ 指令已发送！',
        copyGitDiff: '点击复制 git diff 命令',
        toolFailLabel: '工具调用连续故障断路器阈值：',
        toolFailHint: '连续 N 轮遭遇工具调用错误时自动暂停（0 表示禁用）',
        notifLabel: '目标完成时发送浏览器桌面原生通知',
        planMode: '规划模式',
        actMode: '执行模式',
        approveAndExecute: '批准并执行',
        switchToPlan: '切换到规划模式',
        planningPhase: '规划阶段（只读）',
        planPhaseNotice: '智能体正在制定方案与里程碑。在操作者批准前，禁止修改文件。',
        launchModeLabel: '启动模式：',
        tabOverview: '方案与概览',
        tabDiff: '代码变更 / Diff',
        diffLoading: '正在加载差异...',
        diffNoChanges: '未检测到相对于基线提交的代码变更。',
        diffFilesChanged: '变更文件数：',
        diffInsertions: '行新增',
        diffDeletions: '行删除',
        diffBaseCommit: '基线：',
        diffTargetBranch: '目标：',
        diffRefresh: '刷新 Diff',
        allFiles: '所有文件',
        planModeDesc: '先制定里程碑方案，人工确认后再执行',
        actModeDesc: '立即开始编码与任务执行',
        tabSubGoals: '子目标',
        subGoalsTitle: '分层子目标管理',
        subGoalBadge: '子目标',
        subGoalsPill: '个子目标',
        noSubGoals: '当前任务暂无衍生子目标。模型可通过 goal_spawn_subgoal 工具动态创建独立子目标。',
        parentGoalBanner: '衍生自主目标:',
        compactedBadge: '已压缩',
        compactionTooltip: '阶段历史已自动精简压缩以优化上下文窗口',
        cost: '成本',
        costUsage: '财务消耗',
        costLimitReached: '财务预算超限',
        costBudgetLabel: '最高财务预算限制 ($):',
        copyReleaseNotes: '📝 复制发布简报',
        releaseNotesCopied: '✅ 发布简报已复制！',
        notifyTelegram: '✈️ 发送至 Telegram',
        telegramNotified: '✅ 已推送到 Telegram！',
        advancedSettingsTitle: '高级执行设置',
        liveActivityFeedLabel: '在目标详情中显示实时活动',
        preplanningLabel: '执行前生成预规划草稿',
        autoBranchLabel: '目标启动时自动创建隔离的 Git 分支',
        postGoalRetrospectiveLabel: '目标完成后生成复盘分析',
        autoScaleBudgetLabel: '临近完成时自动扩展 Token 预算',
        templatesDrawerLabel: '启用工程模板抽屉',
        milestoneDependenciesLabel: '强制执行里程碑依赖顺序',
        soundSchemeLabel: '提示音方案',
        soundSchemeDefault: '默认',
        soundSchemeMinimal: '极简',
        soundSchemeRetro: '复古',
        voiceAnnouncementsLabel: '启用语音播报',
        standaloneModeLabel: '使用独立 GoalEngine 而非核心 GoalService',
        durationLabel: '耗时',
        filesModifiedLabel: '修改文件数',
        toolCallsLabel: '工具调用次数',
        milestonesLabel: '里程碑',
        toolFailureRateLabel: '工具失败率',
      },
      };

    module.exports.inject = ['slots', 'locale', 'configForms'];

    module.exports.apply = function apply(ctx) {
      if (typeof ctx.effect === 'function') {
        ctx.effect(() => {
          try {
            ctx.locale?.register?.(NS, LOCALES);
          } catch (err) { if (typeof console !== 'undefined' && console.debug) console.debug(err); /* handled defensively */ }

          const configForms =
            ctx.configForms && typeof ctx.configForms.get === 'function'
              ? ctx.configForms.get(NS)
              : null;

          const disposers = [];
          const registerSlotSafe = (name, entry, comp) => {
            try {
              if (typeof ctx.slots?.inject === 'function') {
                const unreg = ctx.slots.inject(name, () => {
                  try {
                    return ctx.slots.register(entry, comp);
                  } catch (err) { if (typeof console !== 'undefined' && console.debug) console.debug(err); /* handled defensively */ }
                });
                if (typeof unreg === 'function') disposers.push(unreg);
              } else if (typeof ctx.slots?.register === 'function') {
                const unreg = ctx.slots.register(entry, comp);
                if (typeof unreg === 'function') disposers.push(unreg);
              }
            } catch (err) { if (typeof console !== 'undefined' && console.debug) console.debug(err); /* handled defensively */ }
          };

          registerSlotSafe(
            'conversation.input.dock',
            {
              name: 'conversation.input.dock',
              id: '@goodandready/dsh-goal',
              order: 10,
              locale: NS,
              inject: (slotProps) => ({ ctx, ...slotProps }),
            },
            GoalTopBanner,
          );

          registerSlotSafe(
            'plugins.item',
            {
              name: 'plugins.item',
              id: ROW_ID,
              order: 60,
              label: () => 'Goal',
              locale: NS,
              inject: () => ({ ctx, scope: configForms }),
            },
            GoalSettingsCard,
          );

          registerSlotSafe(
            'plugins.row.config',
            {
              name: 'plugins.row.config',
              key: ROW_CONFIG_KEY,
              locale: NS,
              inject: () => ({ ctx, scope: configForms }),
            },
            GoalSettingsCard,
          );

          // settings.plugin.item is gone: it was retired before DSH 0.1.7-rc.2, so
          // it only mounted GoalSettingsCard a second time on a seat that no longer
          // exists. plugins.item and plugins.row.config above cover both releases.

          return () => {
            for (const dispose of disposers) {
              try { dispose(); } catch (e) { if (typeof console !== 'undefined' && console.debug) console.debug(e); /* handled defensively */ }
            }
          };
        }, 'dsh-goal: client slots & locale');
      } else {
        try {
          ctx.locale?.register?.(NS, LOCALES);
        } catch (err) { if (typeof console !== 'undefined' && console.debug) console.debug(err); /* handled defensively */ }

        const configForms =
          ctx.configForms && typeof ctx.configForms.get === 'function'
            ? ctx.configForms.get(NS)
            : null;

        const registerSlotSafe = (name, entry, comp) => {
          try {
            if (typeof ctx.slots?.inject === 'function') {
              ctx.slots.inject(name, () => {
                try {
                  return ctx.slots.register(entry, comp);
                } catch (err) { if (typeof console !== 'undefined' && console.debug) console.debug(err); /* handled defensively */ }
              });
            } else if (typeof ctx.slots?.register === 'function') {
              ctx.slots.register(entry, comp);
            }
          } catch (err) { if (typeof console !== 'undefined' && console.debug) console.debug(err); /* handled defensively */ }
        };

        registerSlotSafe(
          'conversation.input.dock',
          {
            name: 'conversation.input.dock',
            id: '@goodandready/dsh-goal',
            order: 10,
            locale: NS,
            inject: (slotProps) => ({ ctx, ...slotProps }),
          },
          GoalTopBanner,
        );

        registerSlotSafe(
          'plugins.item',
          {
            name: 'plugins.item',
            id: ROW_ID,
            order: 60,
            label: () => 'Goal',
            locale: NS,
            inject: () => ({ ctx, scope: configForms }),
          },
          GoalSettingsCard,
        );

        registerSlotSafe(
          'plugins.row.config',
          {
            name: 'plugins.row.config',
            key: ROW_CONFIG_KEY,
            locale: NS,
            inject: () => ({ ctx, scope: configForms }),
          },
          GoalSettingsCard,
        );

        // settings.plugin.item is gone for the same reason: retired before DSH
        // 0.1.7-rc.2, it mounted GoalSettingsCard a second time on a dead seat.
      }
    };

    return module.exports;

  },

});

