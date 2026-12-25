---
name: git-sync
description: Safe pull / rebase / commit / push protocol and conflict strategy. Use before committing, when pushing, when a push is rejected as non-fast-forward, when a rebase or merge hits conflicts, when the working tree is dirty and needs syncing, or when someone is reaching for --force, reset --hard, or --no-verify.
allowed-tools: Bash Read Grep
---

# Git sync

Git loses work in exactly three ways: overwriting a remote, discarding a working tree, and rewriting
pushed history. Every rule below exists to make one of those impossible.

## Before anything: know where you are

```bash
git status --short --branch
git log --oneline -5
git remote -v
```

Three questions to answer from that output before touching anything:
**Is the tree dirty? Is the branch shared (pushed)? Is `main` the current branch?**

And a fourth, before any `git switch` / `git checkout`: **is everything in that output mine?** A
branch you didn't choose or a modified file you didn't touch means another session shares this
checkout, and switching would move its HEAD and its uncommitted work. Use a worktree instead:
`git worktree add ../ChristmasTree-<slug> -b <branch> origin/main`.

If the branch is `main` and the change is anything beyond trivial → branch first:

```bash
git switch -c <type>/<short-slug>     # feat/ fix/ chore/ refactor/ docs/
```

## Sync

```bash
git pull --rebase --autostash
```

`--rebase` keeps history linear; `--autostash` means a dirty tree is not a reason to skip syncing.
Run it **before** you commit, not after — rebasing your own unpushed commits is cheap, and conflicts
surface while you still remember the code.

If the pull fails, read the error before retrying. A network failure and a diverged history need
opposite responses, and `--force` is the answer to neither.

## Commit

```bash
git add -A && git status --short      # look at this list; it is the last chance to catch a stray file
git diff --cached --stat
git commit -m "<type>: <what changed and why>"
```

Look at `git status --short` before every commit. A `.env`, a `dist/`, a 40 MB fixture, or an unrelated
file from another task gets caught here or not at all.

The pre-commit hook runs the same checks CI will. If it blocks you, **read what it found**. Do not
reach for `--no-verify` — it does not make the finding wrong, it makes it CI's problem, and CI is
fail-closed.

## Push

```bash
git push -u origin HEAD
```

**Rejected as non-fast-forward?** Someone else pushed. The fix is `git pull --rebase`, then push again.
It is never `--force`.

**`--force-with-lease` is not the safe version.** It is safer than `--force` against one specific race,
and it still overwrites the remote. On a shared branch it needs the user to say so in this session.

## Conflicts

```bash
git status                            # which files
git diff --diff-filter=U              # what actually conflicts
```

Resolve **per hunk**, by understanding both sides. `--ours` / `--theirs` wholesale is how a colleague's
work disappears — it is only correct for genuinely generated files, and those should not be tracked.

After resolving:

```bash
git add <resolved-files>
git rebase --continue
```

Then **re-run the tests**. A conflict resolution that compiles is not a conflict resolution that is
correct — the two sides changed the same code for two different reasons and both intents must survive.

Lost? `git rebase --abort` returns you to exactly where you started. It is always available and always
safe. Use it early rather than fighting a rebase you've stopped understanding.

## Recovery

Nothing committed is gone for 90 days:

```bash
git reflog                            # every HEAD position, including "lost" commits
git switch -c rescue <sha>            # recover onto a new branch — never reset onto it
git stash list && git stash show -p stash@{0}
```

Uncommitted work has no reflog. That is the whole reason `reset --hard` and `clean -fd` are on the
forbidden list.

## Forbidden without the user saying so in this session

`push --force` · `push --force-with-lease` on a shared branch · `reset --hard` · `clean -fd` ·
`checkout .` / `restore .` · `branch -D` · `commit --no-verify` · `commit --amend` on a pushed commit ·
`rebase` of pushed history · `filter-branch` / `filter-repo` · `gc --prune=now` · `reflog expire`.

`permissions.deny` in `.claude/settings.json` blocks the common spellings. When it fires, that is the answer. Say what
you wanted to do and why, and let the user decide — do not re-spell the command to get past the check.

The commands in `permissions.deny` (`.claude/settings.json`) are denied by the harness itself, and
no environment variable reaches them. Once the user authorises one, give them the exact
`! <command>` line to run. Before deleting a branch `--no-merged` reports, check whether it was
squash-merged.
