---
name: adversarial-change-review
description: Independent break-it review of a change before it merges — dispatches a fresh reviewer that tries to falsify the change, reproduces each suspected bug empirically, and ranks findings by severity. Use before merging anything touching security, auth, permissions, money, migrations, deletion, or data integrity; when the author is also the only reviewer; when a change "works on my machine"; or when the user asks to review, audit, break, or stress-test a diff or PR.
argument-hint: "[branch | PR number | path | nothing = working tree]"
---

# Adversarial change review

Ordinary review asks *"does this look right?"* and gets the answer the author already believed. This
one asks *"what input makes this wrong?"* and requires the input.

Run the cheap passes first — `/code-review` and, for a security surface, `/security-review`. They cost
little and clear the shallow findings, so this review spends its budget on the deep ones. This skill is
not a replacement for them; it is what runs after they come back clean and the change still scares you.

## Rule 0 — the reviewer is not the author

The author's reasoning is the thing under test, so the reviewer must not inherit it.

**Dispatch a fresh subagent** (`general-purpose`) with the brief below. Do not review your own change
in your own context: you will re-derive the same assumptions that produced the bug, and the review will
confirm them. If the user has explicitly asked you to review in-context anyway, say once that
independence is reduced, then do it — do not silently downgrade.

Give the reviewer the **diff and the code**. Do not give it the author's explanation of why the change
is correct. That explanation is the hypothesis being tested.

---

## Reviewer brief

> You are reviewing a change that is about to merge. Your job is to **break it**, not to approve it. A
> review that finds nothing is a failed review unless you can show what you tried.
>
> **Scope:** `<git diff target>` — plus every caller, subscriber, migration, and test that touches the
> changed symbols. Find them; do not assume the diff is the blast radius.
>
> **Method — for every finding, in this order:**
> 1. State the defect in one sentence.
> 2. State the concrete input or state that triggers it — actual values, not "some edge case".
> 3. **Try to reproduce it.** Run the code, write the failing test, execute the query, curl the
>    endpoint. Report what you ran and what came back.
> 4. Then try to *refute* your own finding: is there a guard upstream, a constraint, a caller that
>    makes it unreachable? Look before you file.
> 5. Label the verdict **CONFIRMED** (you reproduced it) or **PLAUSIBLE** (you reasoned it but could
>    not run it) and say why you could not run it.
>
> An unreproduced finding is a hypothesis. Ship hypotheses labelled as hypotheses — never as bugs.
>
> **Report only what survives step 4.** Style opinions, preferences, and "I'd have written it
> differently" are noise; drop them.

---

## Where the bugs actually are

Work this list against the diff. It is ordered by how often each one ships.

**Boundaries** — empty, one, many, exactly-at-limit, one-over-limit. Zero, negative, `NaN`, overflow.
Empty string vs `null` vs missing key vs `false` — which does the code conflate?

**The unhappy path** — what happens when the network call fails, the disk is full, the JSON is
malformed, the row is missing, the token is expired? Follow every `catch`: does it swallow, retry
forever, or leak the error into a success path?

**Concurrency** — two of these at once. Check-then-act between the check and the act (TOCTOU). Is the
operation idempotent under retry? What does a partial failure leave behind?

**State and lifecycle** — can the state machine reach a state this code doesn't handle? What if it runs
twice? Out of order? After a rollback?

**Data integrity** — is the migration reversible, and has the down path been run? Is the write
transactional with everything it must be atomic with? What breaks for rows that already exist?

**Money and numbers** — floats where cents belong, rounding direction, currency mixing, sign, timezone
at the boundary of a billing period. Trace one real value end to end and check the arithmetic by hand.

**Authorization** — who can call this? Is the check on the object being modified, or only on the route?
Can an ID be swapped for someone else's? Does an error message leak existence?

**Time** — DST, leap day, month arithmetic, UTC vs local, clock skew, "now" captured twice in one
request and drifting between the two.

**Intent divergence** — does the code do what the plan/ticket/test name *says* it does? Read the test
names against the assertions; a test whose name and body disagree is a bug with a green check on it.

**The guardrails themselves** — did this change disable, narrow, or route around a check?

---

## Severity — decided by blast radius, not by effort to fix

| | Meaning | Merge? |
|---|---|---|
| **Critical** | Data loss, security hole, money wrong, unrecoverable state | Blocks. Fix before merge. |
| **High** | Wrong output or crash on a realistic input | Blocks. |
| **Medium** | Fails on a plausible-but-uncommon input; recoverable | Fix now or file with an owner and a date. |
| **Low** | Latent risk, missing test, footgun for the next reader | Note it. Don't block. |

If there is a Critical or High, say so in the first line of the report. Do not lead with a summary of
what the change does — the author already knows.

## Report format

```
VERDICT: BLOCK | MERGE WITH FIXES | MERGE
Reviewed: <target>   Reproduced: <n> of <m> findings

[CRITICAL] <one-line defect>              <file>:<line>
  Trigger:  <concrete input/state>
  Evidence: <what was run, what came back>   [CONFIRMED | PLAUSIBLE — why not run]
  Fix:      <the smallest correct change>

...

Tried and did not break: <the attacks that failed — this is what makes "no findings" credible>
```

That last line is not filler. A review with no findings and no record of what was attempted is
indistinguishable from a review that didn't happen.

---

## Receiving the review

The author does not get to argue a finding away with reasoning. A finding is closed one of three ways:

1. **Fixed** — and the reviewer's reproduction now fails to reproduce.
2. **Refuted with evidence** — you ran the reviewer's trigger and it did not do what they claimed.
   Show the run.
3. **Accepted** — a stated, out-loud decision to ship the risk, with who decided and why.

"I don't think that can happen" is none of the three. Go find out.
