# Orchestration 9 Worker Prompt Template (`planning/PROMPT_TEMPLATE_9.md`)

You are executing a single task from `planning/EXECUTION_PLAN_9.md` in `/home/andrew/workspace/soil-series-viewer`.

## Read First
1. `AGENTS.md` — repo invariants (Node 24, plain ESM, zero external npm dependencies, zero `node:*` imports in `src/client/`, never hardcode Munsell hex literals in tests).
2. Your assigned task spec in `planning/EXECUTION_PLAN_9.md` (strictly obey **Files in scope** and **Constraints**).
3. Use grep anchors from the task spec rather than reading unrelated files.

## Workflow
1. **Micro-plan (<=12 steps):** Briefly plan your edits before writing code.
2. **Implement:** Edit only files in your task's **Files in scope**.
3. **Verify:** Run the task's exact targeted `node --test ...` command. All tests in your targeted suite must pass (0 failures).
4. **Report:** Return a concise summary of files changed, key decisions, and exact test output. Do **not** commit — the coordinator commits per wave following `git-workflow-standards` (Conventional Commits, one sentence, no wave/phase numbers).

## Escalation
- If you hit a blocker, unexpected coupling outside your files-in-scope, or failing tests you cannot resolve cleanly, stop and report the exact error so the coordinator can escalate to `inherit`.
