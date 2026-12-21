# Verification & Testing Integrity Rules

1. **Never Cheat a Failing Check:**
   - Forbidden: Deleting failing tests, adding `.skip` / `xit`, or commenting out assertions.
   - Forbidden: Weakening expected values just to make a broken implementation pass.
   - Forbidden: Suppressing compiler or linter errors with `@ts-ignore`, `@ts-expect-error`, `eslint-disable`, or `biome-ignore`.
2. **Hook Discipline:** Never bypass git hooks with `--no-verify`.
3. **3-Strike Escalation:** If a verification command fails 3 times in a row during self-healing, stop immediately and report the exact blocker to the developer.
