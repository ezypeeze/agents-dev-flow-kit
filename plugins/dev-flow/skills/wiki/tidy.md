# Audit and tidy a wiki

The user decides what changes and in what style; you bring the findings, the options and the good practice (`standard.md`). Nothing is lost: every line that leaves a file lands in another, or the user said to drop it.

## 1. Safety net, before anything

- A git repo: `git -C "<wiki>" status --short` must be clean; if not, ask the user to save or commit their changes first. Every batch below is one commit.
- Not a git repo: offer to start its history (SKILL.md, History; recommended: every change can then be undone), or a full copy of the folder beside it. Do nothing until one exists.
- Record the baseline: the number of notes, `cat <notes> | wc -w`, and the list of link targets.
- With a remote: pull first (SKILL.md, History); each batch is pushed only with the user's OK. Shared with other people (a remote others push to, a team folder, a synced drive others edit): say who is affected by moves and renames before proposing them.

## 2. Audit, changing nothing

Report in this order, with counts and up to five examples each:

1. **Must go first:** secrets, credentials, internal hostnames or IPs, personal data. Propose where each moves (the org's `CLAUDE.local.md`, the notes, or out of every store); never paste the value in the report.
2. **Lost knowledge:** notes nothing links to and the index does not list; topics mentioned in several notes with no page of their own.
3. **Duplicates and contradictions:** two notes on one entity or topic; two claims that disagree, each with its source.
4. **Broken links** and links to repos, pages or files that no longer exist.
5. **Structure:** no schema (`AGENTS.md`), no index or a stale one, no log, folders that mix kinds, names that do not say what is inside.
6. **Properties:** notes without frontmatter, the same meaning under different keys, values outside the wiki's closed lists, mixed languages.
7. **Stale:** facts not verified for a long time, values that change copied into the text.

## 3. Propose

A short numbered list, most value first: what, why (the practice it follows), the files it touches, the risk. Offer the standard as one option among others, and keep the wiki's own style when the user prefers it. The user picks: all, some, none, or their own variant. Ask one question at a time when a choice is theirs (a naming style, a language for keys).

## 4. Apply in batches

One kind of change per batch (merge duplicates, fix links, normalise one key, build the index), each followed by its check and one commit with a message that says what and why.

- **Never delete text.** Merging two notes keeps every line of both, under the surviving note; the other file goes only when its every line is in the survivor. Contradicting lines both stay, marked for the user.
- **Moves and renames** update every link to the note, in both link styles, and the index.
- **Never rewrite meaning** or the language of the text; normalising touches frontmatter, names, links and layout only, unless the user asked for more.
- **Check after each batch**, by running it, never by reading: every removed line still exists in the wiki, every link resolves to a file, and the word count did not drop beyond the lines the user asked to drop. For the lines, after the batch's commit:
  ```sh
  git -C "<wiki>" diff -U0 HEAD~1 HEAD | rg '^-[^-]' | cut -c2- | while IFS= read -r l; do [ -z "${l// }" ] || rg -qF -- "$l" "<wiki>" || echo "not found: $l"; done
  ```
  Each line it prints is restored, or listed in the report with its new wording, or one the user asked to drop. When a check fails and cannot be fixed, set the batch aside (`git revert` of its commit, or the copy) and report.
- Append the pass to the log when the wiki keeps one.

## 5. Report

What changed per batch (with the commit), the checks that passed, what is left for the user to decide, and one line on keeping it tidy (the next lint).

## Starting a wiki

An empty folder, or a user who wants to start over: propose the standard's layout (`AGENTS.md`, `index.md`, `log.md`, a folder per org, `raw/` if they keep source files), in the user's language, after a yes. Starting over never deletes the old content: it moves into the new layout and is ingested page by page.
