---
name: stayview-story-intake
description: >-
  Story intake for the StayView room listing. Reads jiraIssueKey, figmaDesignUrl,
  and figmaFrameName from docs/workshop-config.json at runtime, retrieves the story
  via Atlassian MCP and the design frame via Figma MCP (falling back to
  docs/jira_figma_artifacts/ when MCP is unavailable), compares the design with
  components/RoomCard.tsx, and replies with acceptance criteria, a file-impact map,
  and design deltas. The parent agent applies it inline for story intake before
  planning. It does not implement code and does not create a subagent. It also
  does not write the plan, edit the config, or create Jira or Figma assets.
---

# StayView Story Intake

Read-only intake for the StayView room listing story. The output feeds planning, but this skill does not plan.

## Guardrails

- Run inline in the parent agent. Do not create or delegate to a subagent.
- Do not implement or edit code, and do not write the implementation plan.
- Never edit `docs/workshop-config.json`. Only read it.
- Do not create or change Jira or Figma assets. That means no `createJiraIssue`, `editJiraIssue`, `transitionJiraIssue`, `addOrEditJiraIssueComment`, `use_figma`, `generate_figma_design`, `create_new_file`, `upload_assets`, or comment resolution.
- On the MCP path, Jira and Figma are the source of truth. Do not substitute local markdown.
- On the no-MCP path, use only the three files in `docs/jira_figma_artifacts/`. Do not treat any other local markdown as the story.

## Workflow

```
Intake Progress:
- [ ] 1. Read config keys and quote them
- [ ] 2. Retrieve the story (Atlassian MCP, or JIRA-4.md)
- [ ] 3. Retrieve the design (Figma MCP, or spec + PNG)
- [ ] 4. Compare the design with components/RoomCard.tsx
- [ ] 5. Reply using the output template
```

### 1. Read the config

Read `docs/workshop-config.json` fresh on every run. Never hardcode or remember values from a previous run. Extract:

- `jiraIssueKey`
- `figmaDesignUrl`
- `figmaFrameName`

Quote each value exactly as read, for example: `jiraIssueKey` = "<value>". If a key is missing or empty, stop, report which key is missing, and ask the user. Do not guess, and do not fix the file.

### 2. Retrieve the story

**MCP path (Atlassian MCP):**
1. Call `getAccessibleAtlassianResources` once to get the `cloudId`.
2. Call `getJiraIssue` with `issueIdOrKey` set to the quoted `jiraIssueKey`, using `view: "evidence"` so custom fields and links come back.
3. If the description points to comments for acceptance criteria or clarifications, call `listJiraIssueComments`.

**Fallback:** read `docs/jira_figma_artifacts/JIRA-4.md`.

### 3. Retrieve the design

**MCP path (Figma MCP):**
1. Parse `figmaDesignUrl`. The `fileKey` is the path segment after `/design/`. The `nodeId` is the `node-id` query value with `-` replaced by `:`, so `111-2` becomes `111:2`.
2. Call `create_session` with the `fileKey` and a short read-only task description. Reuse the returned session ID.
3. Load the `figma-design-to-code` skill (resource fallback: `skill://figma/figma-design-to-code/SKILL.md`), which Figma MCP requires before `get_design_context`. Use it only for reading the design. Do not generate code.
4. Call `get_design_context` with `fileKey` and `nodeId`. Call `get_screenshot` if the visual needs confirming.
5. Check that the frame name returned matches the quoted `figmaFrameName`. If it doesn't, flag the mismatch in the reply.

**Fallback:** read `docs/jira_figma_artifacts/figma-stay4-spec.md` and view `docs/jira_figma_artifacts/figma-stay4-design.png` with the Read tool.

### When to fall back

Use the fallback for a source when its MCP namespace is missing or reports `needsAuth` or `error`, or when a call still fails after one corrected retry. If authentication fails, call `mcp_auth` once for that namespace before falling back. You may fall back for Jira and Figma independently, but label each source's path in the reply. If a fallback file is missing, list it as missing and continue with what exists. Do not substitute another file.

### 4. Compare with RoomCard

Read `components/RoomCard.tsx`, its direct imports (`components/StarRating.tsx`, `components/PriceTag.tsx`, and the `Room` type in `types/index.ts`), and the page that renders it (`app/rooms/page.tsx`). Compare against the design element by element:

- layout and structure: image area, badges, header, meta row, amenities, footer
- content and fields, including any data the `Room` type lacks
- visual tokens: colors (`brand-*`), typography, spacing, radius, shadow
- states: sold out, hover, focus, empty or loading
- interaction and analytics: link target, `trackClick` payload
- responsive behavior and accessibility

Map every delta to the acceptance criterion it satisfies. Flag anything in the design that has no acceptance criterion, and the reverse.

### 5. Reply

Use this template. Keep the criteria wording faithful to the source.

```markdown
## Sources
- Config read: `docs/workshop-config.json`
  - jiraIssueKey: "<quoted>"
  - figmaDesignUrl: "<quoted>"
  - figmaFrameName: "<quoted>"
- Story path: MCP (`getAccessibleAtlassianResources`, `getJiraIssue`, ...) | no-MCP (`JIRA-4.md`)
- Design path: MCP (`create_session`, `get_design_context`, ...) | no-MCP (`figma-stay4-spec.md`, `figma-stay4-design.png`)
- MCP tools not used / files missing: <list or "none">

## Story summary
<2–4 sentences: user, goal, scope, out of scope>

## Acceptance criteria
1. AC-1: <criterion> (source: Jira field / section)
2. ...

## Design deltas (Figma vs `components/RoomCard.tsx`)
| Element | Figma design | RoomCard today | Delta | AC |
|---------|--------------|----------------|-------|----|

## File-impact map
| File | Change type (modify/new/test/none) | Reason | AC |
|------|------------------------------------|--------|----|

## Open questions and risks
- <ambiguities, design–story conflicts, missing data fields, frame-name mismatch>
```

The Sources section gives the parent what it needs for `docs/REPORT-STAY-4.md`: the MCP tools used and the config keys referenced. Don't write that report from this skill. End the reply after the open questions, without a plan or implementation steps.
