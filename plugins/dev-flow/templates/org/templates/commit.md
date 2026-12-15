<!-- dev-flow commit rules. The subject and body are in the org's language.commits; the type keywords stay in English. -->

Format: Conventional Commits 1.0, `<type>(<scope>)!: <subject>`

- Types: feat, fix, docs, refactor, perf, test, build, ci, chore, revert. `!` or a `BREAKING CHANGE:` footer marks a breaking change.
- Scope: optional, the area touched (a module, app or package), lowercase.
- Subject: imperative mood, no final period, 72 characters at most.
- Body: why the change was made and anything the diff does not show, wrapped at 72.
- Footer: `Refs: <ticket key>`; trailers the org or its policy requires.
- One commit per logical change. When the repo's history (`git log --oneline -20`) follows another style, the repo wins.
