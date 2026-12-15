---
name: debug
description: Use when something behaves wrong and the cause is not known yet - a bug report, a failing or flaky test, a CI failure, an error in logs, "it does not work", "why does this fail" - before changing any code (in any language).
---

# Debug

No fix before the cause is shown. A fix for a guessed cause hides the bug and adds a second one.

1. **Reproduce.** Find or write one command that shows the failure: a test, a request, a script. Run it and keep its red output. Then cut it down to the smallest input that still fails. When it will not reproduce, say so, list what differs from where it failed (data, versions, config, timing, environment), and stop there. A fix you cannot watch fail proves nothing.
2. **Compare with what works.** Find the nearest case that passes: the previous commit (`git bisect` when the range is long), the same call with other input, another environment. The cause is in the difference.
3. **Hypotheses.** Write three to five causes that each fit everything seen so far, most likely first. Each one says what you would observe if it were true and if it were false. Show the list to the user.
4. **Test them, one at a time.** Run the check that tells one hypothesis apart from the others. Any temporary logging carries a tag such as `[DEBUG-<ticket>]`, so `rg 'DEBUG-<ticket>'` finds every line to remove at the end. A hypothesis the check refutes is crossed out; it is not tweaked until it fits.
5. **Fix at the cause.** Turn the reproduction into a regression test that failed before the fix, and keep its red output. Fix the cause, not the symptom. Run the test and its neighbours green. Remove every debug line.
6. **Report.** Say what was wrong and why, with the evidence, then the fix, the test, and what it does not cover. When no good place for the test exists, say so: that is a finding about the code.

Inside a ticket, the fix goes through the build stage's builder. This skill finds the cause; it does not skip the stage's review or proof.
