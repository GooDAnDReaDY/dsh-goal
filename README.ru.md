# 📦 @goodandready/dsh-goal

<div align="center">

<h3>Движок автономного выполнения целей и многошагового трекинга задач для DeepSeek Harness</h3>

<p align="center">
  <a href="https://www.npmjs.com/package/@goodandready/dsh-goal"><img src="https://img.shields.io/npm/v/@goodandready/dsh-goal.svg?style=for-the-badge&color=6366f1&labelColor=1e1b4b" alt="npm version"></a>
  <a href="../LICENSE"><img src="https://img.shields.io/github/license/GooDAnDReaDY/dsh-goal.svg?style=for-the-badge&color=10b981&labelColor=064e3b" alt="license"></a>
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
  📄 <b>Дизайн-контракт:</b>
  <a href="docs/design/DESIGN.ru.md"><b>Русский</b></a> •
  <a href="docs/design/DESIGN.md"><b>English</b></a> •
  <a href="docs/design/DESIGN.zh.md"><b>中文</b></a>
</p>

<table align="center">
  <tr>
    <td align="center">
      ⭐ <strong>Если вам нравится этот плагин, поставьте ему звезду на GitHub</strong> — это покажет мне, что плагин вам полезен, и будет мотивировать меня развивать его дальше.
      <br><br>
      🐛 <strong>Если вы нашли баг или хотите предложить новый функционал</strong>, создайте issue на GitHub на любом языке — я рассмотрю ваше предложение и реализую полезные идеи в одной из следующих версий плагина.
    </td>
  </tr>
</table>

</div>

---

## ⚡ Обзор и решаемая проблема

Решение комплексных инженерных задач требует автономного многошагового выполнения: декомпозиции целей на майлстоуны, непрерывного выполнения итераций без ручного подталкивания пользователя и наглядного отслеживания прогресса.

**`@goodandready/dsh-goal`** внедряет автономный режим достижения целей в DeepSeek Harness через команду `/goal`:
* 💡 **Живая корректировка цели / Направление агента (*v0.2.0*)**: Возможность вносить точечные правки и уточнения в активную цель на лету без прерывания сессии.
* 🔔 **Браузерные уведомления (*v0.2.0*)**: Нативные пуш-уведомления через HTML5 `Notification API` по завершении или сбое цели.
* 📑 **10 инженерных пресетов (*v0.2.0*)**: Готовые кликабельные шаблоны задач (Fix Bug, Refactor YAGNI, Tests, Code Review, Security, Docs, Upgrade Deps, Cleanup, Performance) в окне запуска.
* 🛡️ **Tool-Failure Breaker (*v0.2.0*)**: Настраиваемый порог ошибок инструментов (`consecutiveToolFailureLimit`, по умолчанию 3) для предотвращения бесконечных сбойных вызовов.
* 📌 **Git Checkpoint (*v0.2.0*)**: Фиксация коммита старта (`git rev-parse --short HEAD`) и копирование команды `git diff` в 1 клик.
* 🐙 **Экспорт отчета для GitHub / Gitea PR (*v0.2.0*)**: Генерация отчета со сворачиваемыми спойлерами `<details><summary>` для PR и задач.
* 🎯 **Плавающий баннер в шапке**: зафиксированный статус-бар над чатом с таймером выполнения (`• 2s`, `• 1m 45s`), заголовком цели и кнопками управления.
* ⏸️ **Управление циклом (Play / Pause / Cancel)**: мгновенная приостановка автономного цикла агента или его возобновление в любой момент.
* 📋 **Интерактивная панель майлстоунов**: модальное окно со списком подзадач, прогресс-баром и журналом выполнения.
* 🤖 **Инструменты агента**: `goal_set_milestones`, `goal_update_progress` и `goal_finish` для самостоятельной работы ИИ.
* 🔄 **Совместимость с ядром DSH**: нативные инструменты (`update_goal`, `get_goal`, `create_goal`) сохраняются без перехвата и дублирования. Инструменты аддона используют пространство `goal_*`, а состояние синхронизируется с ядром `GoalService` в companion-режиме или с автономным движком.
* 🛡️ **Защитные лимиты**: настраиваемое ограничение `maxIterations` для предотвращения бесконечных циклов.
* 🛡️ **Двухфазный режим «Plan Mode ⇄ Act Mode» (*#162*)**: Разделение жизненного цикла цели на фазу проектирования и планирования (только чтение и формирование этапов через `goal_milestones`, блокировка записи файлов и мутирующих команд) и фазу реализации (`Act Mode`), активируемую по кнопке «Утвердить план и запустить» (Approve & Execute).
* 🛡️ **Автоматический приёмочный гейт этапа (Critic Verification) (*#163*)**: Опциональное поле `verificationCommand` на этапе (например, `npm test`, `pytest`). При попытке закрыть этап команда автоматически запускается в изолированном `safeCwd`. В случае сбоя (`exitCode != 0`) этап остаётся открытым, а диагностический вывод возвращается модели в качестве обратной связи. Git-снимки и синхронизация задач создаются только при коде возврата 0.

---

## 🏛️ Архитектура

```mermaid
graph TD
    subgraph Input ["Взаимодействие"]
        Cmd["Слеш-команда: /goal &lt;цель&gt;"]
        API["REST API: POST /dsh-goal/action"]
    end

    subgraph GoalEngine ["Движок целей (lib/index.js)"]
        State["Менеджер состояний (IDLE, RUNNING, PAUSED, COMPLETED)"]
        Milestones["Трекер и декомпозиция майлстоунов"]
        Disk["Хранилище состояний (~/.dsh/dsh-goal-engine-state.json; метаданные аддона — ~/.dsh/dsh-goal-state.json)"]
    end

    subgraph AgentLoop ["Автономный цикл агента"]
        ToolSet["goal_set_milestones"]
        ToolProgress["goal_update_progress"]
        ToolFinish["goal_finish"]
        LimitGuard{"Ограничение maxIterations"}
    end

    subgraph UI ["Интерфейс DSH"]
        Banner["Баннер цели над чатом"]
        Timer["Таймер выполнения"]
        Drawer["Модальное окно задач"]
        Settings["Карточка настроек (Schemastery)"]
    end

    Cmd --> GoalEngine
    API --> GoalEngine
    GoalEngine --> State
    State --> Disk
    State --> Banner
    State --> Drawer
    GoalEngine --> AgentLoop
    AgentLoop --> LimitGuard
    ToolSet --> GoalEngine
    ToolProgress --> GoalEngine
    ToolFinish --> GoalEngine
```

---

---

## 🧩 Совместимость и Peer Dependencies

`@goodandready/dsh-goal` поддерживает два ключевых режима работы:
- **Автономный режим (Standalone Mode)**: Полноценный движок автономного исполнения целей с подзадачами, HITL-инструментами, защитой бюджета токенов и диффером снимков. Работает «из коробки» без внешних плагинов-компаньонов.
- **Режим компаньона (Companion Mode)**: Расширяет официальный плагин `@deepseek-ai/dsh-goal` и `@deepseek-ai/dsh-token-meter` нативными вехами, выдвижной панелью и синхронизацией метрик.
  - В `package.json` объявлены опциональные peer-зависимости:
    - `@deepseek-ai/dsh-goal: ^0.1.7-rc.2 || ^0.2.0-rc.1 || >=0.3.0-alpha.1 <0.4.0-0` (optional)
    - `@deepseek-ai/dsh-token-meter: ^0.1.7-rc.2 || ^0.2.0-rc.1 || >=0.3.0-alpha.1 <0.4.0-0` (optional)

---

## Требования

- DeepSeek Harness (DSH) со встроенным веб-сервером и Web UI; поддерживаемый диапазон `engines.dsh`: `>=0.2.1-rc.2 <0.4.0-0 || >=0.3.0-alpha.1 <0.4.0-0 || >=0.4.0-rc.1 <0.5.0-0`.
- Node.js 20 или новее (достаточно runtime DSH).
- Опциональные companion-сервисы `@deepseek-ai/dsh-goal` и `@deepseek-ai/dsh-token-meter`; standalone-режим работает и без них.
- Локальный рабочий каталог; команды верификации выполняются без shell в очищенном окружении.

## 📦 Установка

```bash
dsh plugin --profile web add @goodandready/dsh-goal
```

Перезапустите экземпляр DeepSeek Harness и обновите вкладку в браузере.

---

## 💬 Быстрый старт

Запустите цель прямо в чате:

```text
/goal Провести рефакторинг middleware авторизации и написать интеграционные тесты
```

Или через REST API:

```bash
curl -X POST http://localhost:3080/dsh-goal/action \
  -H "Content-Type: application/json" \
  -d '{"action":"start","title":"Оптимизация SQL-запросов"}'
```

---

## ⚙️ Таблица конфигурации (`settings.yaml`)

```yaml
dsh-goal:
  maxIterations: 25
  autoDrive: true
  enableSound: true
```

| Параметр | Тип | По умолчанию | Описание |
|:---|:---|:---|:---|
| `maxIterations` | `number` | `25` | Максимум автономных итераций |
| `autoDrive` | `boolean` | `true` | Продолжать цикл между тактами |
| `enableSound` | `boolean` | `true` | Звук завершения/сбоя |
| `showQuickLaunchButton` | `boolean` | `true` | Кнопка быстрого запуска |
| `consecutiveToolFailureLimit` | `number` | `3` | Порог последовательных ошибок инструментов (0 — выкл.) |
| `enableBrowserNotifications` | `boolean` | `true` | Браузерные уведомления |
| `maxTokenBudget` | `number` | `0` | Лимит токенов (0 — без лимита) |
| `budgetWarningThreshold` | `number` | `80` | Порог предупреждения, % |
| `autoCheckpointOnMilestone` | `boolean` | `false` | Git-чекпоинт при завершении вехи |
| `standaloneMode` | `boolean` | `false` | Автономный движок вместо core GoalService |
| `enableLiveActivityFeed` | `boolean` | `true` | Лента активности в деталях |
| `enablePreplanning` | `boolean` | `true` | Черновик плана до запуска |
| `autoBranchOnGoalStart` | `boolean` | `true` | Отдельная git-ветка на старте цели |
| `enablePostGoalRetrospective` | `boolean` | `true` | Ретроспектива после завершения |
| `autoScaleBudgetNearCompletion` | `boolean` | `false` | Авторасширение бюджета у финиша |
| `enableTemplatesDrawer` | `boolean` | `true` | Каталог шаблонов |
| `enableMilestoneDependencies` | `boolean` | `true` | Проверка зависимостей вех |
| `soundScheme` | `string` | `default` | Схема звука: default/minimal/retro |
| `enableVoiceAnnouncements` | `boolean` | `false` | Голосовые объявления |
| `storagePath` | `string` | `''` | Свой путь хранения состояния |

---

## 🧪 Тестирование

Запуск набора юнит-тестов:

```bash
npm test
```

---

---

## История версий

Полная история изменений — в [CHANGELOG.md](CHANGELOG.md).

## 📄 Лицензия

MIT © [GooDAnDReaDY](https://github.com/GooDAnDReaDY)
