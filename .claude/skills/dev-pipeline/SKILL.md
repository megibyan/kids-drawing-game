---
name: dev-pipeline
description: The end-to-end discipline for a non-trivial code change — map the surface, brainstorm, plan, build, review adversarially, verify with evidence, sync safely, ship and confirm live. Use before starting any change that touches more than one file, changes behaviour, or touches auth/money/data/destructive paths. Also use when asked "how should we do this", when a change is about to be committed, when wrapping up or about to end a turn with edits in the working tree, or when a change was built without a plan and needs to be brought back under process.
argument-hint: "[short description of the change]"
---

# Dev pipeline

A change that skips a step here fails later, more expensively. The steps are ordered because each one
makes the next cheaper.

Trivial change (one file, no behaviour change, e.g. a typo or a comment) → skip to **step 4**, then
commit. Everything else runs the whole pipeline.

## Definition of done

**A change is done when it is committed and pushed.** Not when it builds, not when the tests are green,
not when the summary is written. Work that is verified but uncommitted is unfinished work, and the
person who has to remember it is the user.

"Still uncommitted" is not a status line to report at the end of a turn — it is step 5 announcing that
it has not been run. If a turn ends with the tree dirty, either finish the sync or say plainly that you
are leaving it dirty and why. Reporting the fact is not the same as handling it.

---

## 0. Map the surface — before proposing anything

Find every seam the change touches. Do not start from the file the user named; start from the symbol.

```bash
git ls-files | head -50                       # what kind of repo is this
grep -rn "<the symbol you are about to change>" --include='*' .
```

Enumerate, explicitly, which of these the change touches: **code · config · schema/migrations · UI ·
tests · fixtures · docs · CI · env vars · public API**. Say which ones you found and which are clean.
An unlisted seam that turns out to be affected is the single most common cause of a broken merge.

Cross-cutting edits are fine. Silent scope creep is not — if the surface is wider than the request
implied, say so before writing code.

**Gate:** you can name every file that will change, and why.

---

## 1. Brainstorm → plan

**If the `superpowers` plugin is installed** — its skills appear in the skill list namespaced as
`/superpowers:brainstorming`, `/superpowers:writing-plans` — use those two and skip the rest of this
step.

**Otherwise**, do it inline:

- **Brainstorm.** Two or three approaches, not one. For each: what it costs, what it forecloses, how it
  fails. Then pick one and say why the others lost. Do not present a menu — decide.
- **Plan.** Write it down before coding, as a numbered list where each item has an **exact file path**,
  the change in one line, and how it will be verified. Items should be 2–5 minutes of work. An item you
  cannot write a verification for is an item you do not understand yet.

For anything touching auth, money, migrations, or deletion, the plan also names the **blast radius** and
the **rollback**.

**Gate:** the user has seen the design and the plan. Do not build ahead of sign-off on a risky change.

---

## 2. Build

Write the test first where a test is possible — a failing test that pins the actual bug or the new
behaviour, then the code that makes it pass. If `/superpowers:test-driven-development` is available,
use it.

- Multi-step work → dispatch subagents per plan item (`/superpowers:subagent-driven-development` if
  available), reviewing each result before the next starts.
- Small, contained work → just do it, with the test.
- Isolate risky or parallel work in a git worktree rather than juggling branches in place.

Match the surrounding code — its naming, its error handling, its comment density. A change that reads
as foreign is a change reviewers cannot check.

**Gate:** the new test failed before the change and passes after. You ran both.

---

## 3. Independent adversarial review

**Mandatory** — not optional, not "if time" — when the change touches **security, auth, permissions,
money, destructive operations, migrations, or data integrity**. Strongly recommended otherwise.

Reviewer ≠ author. Run `/adversarial-change-review`, which dispatches a reviewer whose job is to break
the change and reproduce each bug empirically rather than to approve it.

Cheaper passes that are not a substitute for it, but should run first because they're nearly free:
`/code-review` for correctness and cleanup, `/security-review` for the security surface.

**Gate:** every finding is fixed, or explicitly accepted with a stated reason. "Won't fix" is a
decision someone makes out loud, not a finding that quietly ages out.

---

## 4. Verify — with evidence

Claiming is not verifying. For each claim, produce the artifact:

| Claim | Evidence that settles it |
|---|---|
| "tests pass" | the runner's output, including the count and the exit code |
| "the bug is fixed" | the reproduction, run before and after |
| "it builds" | the build command's output |
| "the UI works" | `/verify` or `/run` against the actual running app, not a type-check |
| "nothing else broke" | the full suite, not the one file you touched |

If a check cannot be run here, say **which** check and **why** — never let an unrun check pass as done.
If a test fails, report it with the output. A green summary over a red run is the one unrecoverable
failure mode in this pipeline.

### Verify where the user will see it

A green run in an isolated sandbox says nothing about the user's environment. If the build was checked
with a scratch output directory, a temp profile, a fresh container, or a different entry point than the
one they use, **the check does not transfer** — and reporting it as though it does invites them to open
their own tooling and find a wall of errors you just told them was clean.

Name the environment alongside the result ("clean build, but into a scratch `-derivedDataPath`, not the
one the IDE reads"), then re-run it the way they run it before calling it verified.

### Run the check yourself

Before asking the user to look at something and report back, ask whether you can observe it directly.
Most tools expose their own state — a metadata file, a status command, a scripting interface, a log on
disk. "Open it and tell me what you see" spends a user round-trip on something you could have measured,
and their answer arrives as prose you then have to interpret.

Ask them only for what is genuinely outside the machine: intent, priorities, permission.

### An interim reading is not a result

A measurement taken before a process terminates is not evidence, no matter how stable it looks. Long
builds emit their phases in order, so a count sampled early is measuring the phases that have finished,
not the ones that will fail. Wait for the terminal marker — the exit code, the `BUILD SUCCEEDED` line,
the "done" record — and read the number from the completed run.

**Gate:** the evidence is in the transcript, from a completed run, in the environment the user uses.

---

## 5. Sync

`/git-sync`. Never `--force`, never `reset --hard`, never `--no-verify`. Pull with rebase and autostash
before committing; resolve conflicts by understanding both sides, never by taking one wholesale.

Run this **as soon as a coherent unit of work verifies**, not once at the end of the session. Batching a
session's worth of edits into one late commit is how work ends up stranded: the summary reads as
finished, the tree says otherwise, and the reviewer gets one diff spanning four unrelated concerns.

`/git-sync` also decides the branch. If you have been working on `main`, it is the step that catches it
— which is exactly why it must not be deferred until after the work is done, when moving the change
costs more than it should have.

**Gate:** `git status` is clean and `git log origin/<branch>..HEAD` is empty, or you have said out loud
what remains and why.

---

## 6. Ship, then confirm it's actually live

Deploying is not shipping. After release, check the thing that proves the new code is running — the
version endpoint, the build hash, the log line, the changed behaviour in the real environment. A
deployment that silently rolled back looks exactly like a successful one until someone checks.

**Gate:** you observed the new version live, and said so with what you observed.

---

## Red flags — stop and say something

- You are about to write "should work" / "this will fix it" without having run it.
- A test was changed to match the code instead of the code being changed to match the test.
- A guardrail is in the way and the fix under consideration is to weaken the guardrail.
- The diff is bigger than the plan and no one has said so.
- You are both the author and the only reviewer of a change to auth, money, or deletion.
- A number appeared in the output that you have not traced back to a source.
- You are about to end a turn with a verified change sitting uncommitted, and mention it as a status
  rather than finishing it.
- You are quoting a passing result from an environment the user does not use.
- You are about to ask the user to open something and report back, without having checked whether the
  tool can be queried directly.
- You are reading a count out of a build that has not printed its terminal marker yet.
