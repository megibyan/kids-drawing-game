# Development invariants

Taken from DigitalGuide's rules, reduced to what applies here.

1. **No guessing.** Check every number, path and behaviour against its source, or label it "unverified".
2. **Verify, don't claim.** No "works", "fixed" or "done" without running the check in this session.
3. **Only ground truth is committed.** Build output and the generated Xcode project are ignored and regenerated.
4. **No secrets, no silent dependencies.** A new dependency is a stated decision.
5. **The author does not sign off on their own risky change.** Use `adversarial-change-review`.
6. **Finished work is committed.** Use small commits that say what changed and why.
7. **Evidence comes from where the player stands.** Name the environment beside each result: Mac, simulator or real device.
   A simulator does not prove frame rate, touch feel or sound.

**Test first** where a test is possible. Rules live in plain Swift packages that can be tested without a simulator.

**Knowledge upkeep.** A change that teaches something non-obvious adds or updates a file in `docs/lessons/`.

**Never without the owner saying so in the session:** force push, `reset --hard`, `clean -fd`, `branch -D`, rewriting pushed
history, `--no-verify`, weakening a check to make it pass.
