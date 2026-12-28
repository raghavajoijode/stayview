---
name: stayview-plan
description: >-
  Writes the StayView plan for the jiraIssueKey in docs/workshop-config.json and
  does not implement code. Requires a completed stayview-story-intake, or fetches
  the story via Atlassian MCP and the frame via Figma MCP first (no-MCP path:
  docs/jira_figma_artifacts/). Reads the required files, then writes
  docs/PLAN-<jiraIssueKey>.md naming the feature flag (featureFlagKey, default off,
  isFeatureEnabled only, literal NEXT_PUBLIC_ env var), V1 behavior when the flag
  is off, files to add, change, and keep unchanged, analytics, tests, Core Web
  Vitals thresholds, and the three subagent owners, then stops. Use when the user
  asks to plan the StayView story or room listing redesign. It does not edit the
  config, application source, or tests, and does not create Jira or Figma assets.
---

# StayView Plan

Plan-only. The output is one file, `docs/PLAN-<jiraIssueKey>.md`. Nothing else in the repo changes.

## Guardrails

- Write only `docs/PLAN-<jiraIssueKey>.md`. Do not edit application source (`app/`, `components/`, `lib/`, `types/`), tests, `e2e/`, config files, or other docs.
- Never edit `docs/workshop-config.json`. Read it fresh on every run, and never hardcode or reuse values from an earlier run.
- Do not create or change Jira or Figma assets (no `createJiraIssue`, `editJiraIssue`, `transitionJiraIssue`, `addOrEditJiraIssueComment`, `use_figma`, `generate_figma_design`, `create_new_file`, `upload_assets`, or comment resolution).
- On the MCP path, Jira and Figma are the source of truth. On the no-MCP path, use only `docs/jira_figma_artifacts/JIRA-4.md`, `figma-stay4-spec.md`, and `figma-stay4-design.png`. No other local markdown counts as the story.
- Do not write `docs/REPORT-<jiraIssueKey>.md`. The plan's Sources section gives the parent what the report needs.
- Do not delegate to subagents. The plan names owners; it does not launch them.

## Workflow

```
Plan Progress:
- [ ] 1. Read config keys and quote them
- [ ] 2. Confirm a completed intake, or run intake first
- [ ] 3. Read the required repo files
- [ ] 4. Write docs/PLAN-<jiraIssueKey>.md from the template
- [ ] 5. Stop
```

### 1. Read the config

Read `docs/workshop-config.json` and quote exactly: `jiraIssueKey`, `featureFlagKey`, `figmaDesignUrl`, `figmaFrameName`. If any is missing or empty, stop, report the missing key, and ask the user. Do not guess or fix the file.

Derive the flag env var name from `featureFlagKey`: `NEXT_PUBLIC_FF_` + the key uppercased with `-` replaced by `_`. This matches the existing rule in `isFeatureEnabled`.

### 2. Intake gate

A completed intake is a `stayview-story-intake` reply in this conversation whose Sources section quotes the same `jiraIssueKey` and which contains acceptance criteria, design deltas, and a file-impact map.

- If one exists, use it as the story and design input.
- If not, read `.cursor/skills/stayview-story-intake/SKILL.md` and apply it inline (Atlassian MCP for the story, Figma MCP for the frame, with its fallback rules for `docs/jira_figma_artifacts/`). Then continue.
- Do not plan from a partial intake. If a fallback file is missing and the acceptance criteria can't be established, stop and report what is missing.

### 3. Read required files

Read these before writing. If one doesn't exist, note it in the plan's open questions.

- Rules: `.cursor/rules/typescript-standards.mdc`, `react-conventions.mdc`, `analytics-standards.mdc`, `testing-standards.mdc`, `mcp-workflow.mdc`
- Flag: `lib/feature-flags.ts`, `lib/feature-flags.test.ts`
- Page and components: `app/rooms/page.tsx`, `components/RoomCard.tsx`, `components/FilterBar.tsx`, `components/StarRating.tsx`, `components/PriceTag.tsx`
- Data and types: `lib/rooms.ts`, `lib/rooms.test.ts`, `types/index.ts`
- Analytics: `lib/analytics.ts`
- Tests: `e2e/rooms.spec.ts`, `playwright.config.ts`, `vitest.config.ts`
- Performance: `docs/cwv-baseline.json`

### 4. Write the plan

Write `docs/PLAN-<jiraIssueKey>.md` with the quoted key in the filename. If the file exists, replace its contents. Every section of the template is required. Tie each change and test to an acceptance criterion ID.

Section rules:

**Feature flag.** Name `featureFlagKey` as quoted. The plan must state:
- It is registered in `lib/feature-flags.ts` with `enabled: false`, so it is off by default.
- All V1/V2 branching goes through `isFeatureEnabled(<featureFlagKey>)`. No component or page reads `process.env` directly, and no second flag helper is added.
- The env override is read by its literal name, `process.env.<derived env var>`, inside `lib/feature-flags.ts`. Next.js inlines `NEXT_PUBLIC_` vars into the client bundle only where they are referenced directly. The current dynamic `process.env[envKey]` lookup resolves to `undefined` in the browser, and `app/rooms/page.tsx` is a client component, so without the literal reference the override would never reach V2 in the browser.
- Precedence: env `"true"` or `"false"` overrides the static default. Any other value falls back to the static default.

**V1 when the flag is off.** `/rooms` renders exactly as today: same heading and copy, `RoomCard`, `FilterBar` without the V2 additions, same empty state, same single `trackPageView`. `e2e/rooms.spec.ts` passes with no env var set.

**Files.** Three lists: files to add, files to change, files that must not change. The must-not-change list always includes `docs/workshop-config.json`, `components/RoomCard.tsx`, and `e2e/rooms.spec.ts`, plus any shared component the story says to reuse rather than modify. Name `lib/analytics.ts` as changed only if a typed helper is missing.

**Analytics.** One row per event, covering both existing events that must keep firing and new events from the story. Give the exact name, the helper call that produces it, trigger, component, and flag state. Follow `analytics-standards.mdc`: `@/lib/analytics` only; names are `{page}_{element}_{action}`, built by passing `page` and `element` to a typed helper (for example `trackClick("room_listing", "waitlist")`); exactly one `trackPageView` from the page, and V2 reuses the V1 page name. If an action has no typed helper (such as hover), plan a new typed helper in `lib/analytics.ts` instead of a hand-built `trackEvent` string. Tracking stays in `'use client'` components.

**Tests the tester will add.** List each test file and its cases. Follow `testing-standards.mdc`: Vitest and Testing Library, co-located `*.test.ts(x)`, role and text queries. Every `isFeatureEnabled` branch gets separate explicit flag-on and flag-off tests, and flag tests cover the default-off state and the literal env override for `"true"` and `"false"`. V2 E2E scenarios go in a new spec under `e2e/`, never in `e2e/rooms.spec.ts`. State how the V2 spec runs with the flag on. Playwright's `webServer` runs `npm run dev` and reuses a running server locally, so the server must start with the env var set to `true`.

**Core Web Vitals.** Read the thresholds and baseline values from `docs/cwv-baseline.json` and the story's own limits. If they differ, use the stricter value and flag the conflict. Cover at least LCP, CLS, and INP with threshold, baseline, measurement method (Lighthouse on `/rooms`, flag on and flag off, same device and connection profile as the baseline), and design risks with mitigations, such as reserving the 16:9 hero box against CLS, prioritizing the above-the-fold hero for LCP, and keeping filter and hover handlers cheap for INP.

**Subagent owners.** Exactly three, each with files owned, inputs, and done criteria:
- **implementer**: application source only (flag registration, V2 components, page branching, filter and analytics changes). Writes no tests.
- **tester**: test files only (`*.test.ts(x)` and the new E2E spec). Does not touch application source or `e2e/rooms.spec.ts`, and never weakens an assertion to force a pass.
- **reviewer**: read-only. Checks flag-off parity with V1, the literal env reference, analytics names and the single page view, flag-on and flag-off test coverage, unchanged protected files, and CWV against the thresholds.

Handoff order: implementer, then tester, then reviewer. If `.cursor/agents/` defines subagents, map these roles to their names.

### 5. Stop

After writing the file, reply with its path, the quoted `jiraIssueKey` and `featureFlagKey`, and the story and design paths used (MCP or no-MCP). Do not implement, scaffold, or run tests, and do not launch the subagents.

## Plan template

```markdown
# Plan: <jiraIssueKey> — <story title>

## Sources
- Config read: `docs/workshop-config.json` (jiraIssueKey "<quoted>", featureFlagKey "<quoted>", figmaDesignUrl "<quoted>", figmaFrameName "<quoted>")
- Intake: reused from conversation | run by this skill
- Story path: MCP (<tools>) | no-MCP (`JIRA-4.md`)
- Design path: MCP (<tools>) | no-MCP (`figma-stay4-spec.md`, `figma-stay4-design.png`)
- MCP tools not used / files missing: <list or "none">

## Scope
<2–4 sentences: goal, in scope, out of scope>

## Acceptance criteria
1. AC-1: <criterion>
2. ...

## Feature flag
- Key: `<featureFlagKey>`, registered in `lib/feature-flags.ts`, `enabled: false` (default off)
- Branching: only via `isFeatureEnabled("<featureFlagKey>")`
- Env override: `process.env.<NEXT_PUBLIC_FF_...>` referenced by literal name in `lib/feature-flags.ts`, because Next inlines `NEXT_PUBLIC_` vars only on direct reference
- Precedence: env "true"/"false" > static default

## V1 when the flag is off
<what renders, what stays identical, which tests prove it>

## Files
### Add
| File | Purpose | AC | Owner |
### Change
| File | Change | AC | Owner |
### Must not change
| File | Reason |

## Analytics
| Event name | Helper call | Trigger | Component | Flag state | AC |

## Tests the tester will add
| Test file | Cases | Flag state | AC |
- How the V2 E2E spec runs with the flag on: <command>

## Core Web Vitals
| Metric | Threshold | Baseline | Measurement | Risk and mitigation |

## Subagent owners
| Owner | Owns | Inputs | Done when |
|-------|------|--------|-----------|
| implementer | | | |
| tester | | | |
| reviewer | | | |
Handoff: implementer → tester → reviewer

## Open questions and risks
- <story–design conflicts, missing data fields, missing files, threshold conflicts>
```
