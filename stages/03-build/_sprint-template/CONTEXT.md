# Sprint: [sprint-name]
Stage: 03-build
Status: drafting
---
## Inputs
| Source | File/Location | Section/Scope | Why |
|--------|--------------|---------------|-----|
| Brand config | _config/brand/ | Full | Brand constraints |
| Design tokens | _config/design-system/token-map.md | Full | All implementation values |
| Voice config | _config/voice/ | Full | Copy tone |
| Workflow | ~/Projects/shokunin-crafthouse/studio-memory/WORKFLOW.md | "Handing off" and this stage | The next step and the only gates that stop it (ADR-170, ADR-171) |
| Retired practices | ~/Projects/shokunin-crafthouse/studio-memory/playbooks/retired-practices.md | all | Practices a decision retired; the write guard refuses them |
| Sprint steps | ~/Projects/shokunin-crafthouse/studio-memory/playbooks/new-project-setup.md | Steps 9 and 10 | What the build and the Evaluator each do |
| Code standards | ~/Projects/shokunin-crafthouse/studio-memory/playbooks/code-standards.md | all | Implementation rules |
| Creative defaults | ~/Projects/shokunin-crafthouse/studio-memory/playbooks/creative-defaults.md | all | Design decisions |
| Slop blocklist | ~/Projects/shokunin-crafthouse/studio-memory/playbooks/slop-blocklist.md | all | Originality gate — banned patterns |
| Reference studios | ~/Projects/shokunin-crafthouse/studio-memory/playbooks/reference-studios.md | POV studios only | Aesthetic POV source |
| Figma sandbox | [Figma file URL] | [Section name] frames on Sandbox page | Build source |
| Reference board | stages/01-brief/output/[reference board] | All | Evaluator compares the build to it side by side (ADR-162) |
## POV (written at Gate 1, graded by the Evaluator)
PRIMARY: [studio]
TENSION: [studio or none]
DIRECTIVES:
1. [move from primary, made project-specific and testable]
2. ...
5-6 lines max. The Evaluator receives this verbatim.
## Calibration offset (ADR-162, learning #353)
Levi's last estimate: [none yet]. Evaluator's score at that time: [n/a]. Offset: [0].
The Evaluator subtracts the offset from its scores and reports raw and adjusted numbers.
Update this line each time Levi gives an estimate ("this is 60%, not 90%").
## Contract
(Claude proposes this at session start in the shape below. You approve it, then Claude writes it here. ADR-192.)

### Goal and done
- User story: As [who], I want [what], so that [why].
- Acceptance criteria, numbered. Each one is a result a person can check.

### Read first
| File or doc | Lines or section | Why |
|-------------|------------------|-----|
A builder who never saw this project must be able to build from this contract and the Inputs table alone.

### Tasks
| # | What changes | Files it owns | Code to copy (file:line) | Known pitfalls | Command that proves it | Runs beside / waits on (and why) |
|---|--------------|---------------|--------------------------|----------------|------------------------|----------------------------------|
No two tasks in one checkpoint own the same file (#308). A task that has to wait says why.

### Checkpoints
| # | Tasks | Works on its own as | Check that proves it |
|---|-------|---------------------|----------------------|
One checkpoint at a time: run its check, commit its files by path (#281), write the result in Progress, then start the next. A one-step sprint has one checkpoint.

### Proof
| Criterion | Test file and test name |
|-----------|-------------------------|
Whole-build checks: `bash scripts/ci/local-gate.sh origin/main`, plus any manual steps named here.
The Evaluator picks the line to plant for each new test file in Step 10 (#231). The contract never names it, so the build cannot aim at it (#314). A plant is undone by the exact reverse edit, never by resetting files.

### Progress
(Empty at approval. One line per checkpoint: checkpoint, check run, result, commit SHA, where the evidence is.)

### Helper sessions
When the build hands a task to a helper session, the helper gets that task and only that task's files, and never runs git. The session that owns the branch reads the changed files on disk before every commit, never only the helper's report, and is the only one that commits (#393).

## Units
One line per unit, checked when its proof passes. Studio PM's Progress view counts the checkbox lines under this exact heading and no others, so keep it at level 2 and spelled `## Units` (studio-pm ADR-159).
- [ ] U1 [unit and its proof]
## Outputs
| Artifact | Location | Format |
|----------|----------|--------|
| Implemented sprint | src/ (feature branch feat/[sprint-name]) | Code |
| Live preview | the CI Mac's PR comment (ADR-148) | URL |
| Sprint artifacts | stages/03-build/[sprint-name]/output/ | Notes, sc-verify report, evaluator report |
## Audit (Claude runs this before opening the PR)
- [ ] All colors, fonts, spacing come from token-map.md — no raw values in code
- [ ] All four breakpoints implemented (390, 768, 1024, 1440)
- [ ] All interactive states present (default, hover, focus, active, disabled)
- [ ] No AI-default patterns (generic gradients, stock layouts, template components)
- [ ] Real copy everywhere — no lorem ipsum
- [ ] Asset paths work at root (/) AND at /_previews/[N]/
- [ ] `npm run build` exits 0
- [ ] `bash scripts/ci/local-gate.sh origin/main` ends with GATE GREEN
- [ ] sc-verify report saved to stages/03-build/[sprint-name]/output/
