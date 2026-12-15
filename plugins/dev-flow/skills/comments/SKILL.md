---
name: comments
description: Code comment conventions - comments explain why, not how; when to write doc comments and inline comments. Use whenever writing or reviewing comments or doc comments in any language.
---

# Code comments

Defaults where the project has no established shape; existing code wins. **Code explains how; comments explain why.** Prefer clear names and small functions to comments.

Write comments in the org's `language.code_comments` (`org.yaml`) when it sets one, else in the language the file's existing comments use.

## Do not write

- Comments that restate the code; commented-out code or change history (use version control); regions, separators, banners, end-of-block markers.
- TODOs without an actionable reason and an issue reference: `// TODO(#1234): Use the batch API when available to avoid N+1 requests.`
- Comments that become false when implementation details change.

## Doc comments

Document the surface the caller uses, once, in one sentence: the contract, never twice.

- An interface documents its members; an implementation does not repeat them.
- Types, models, DTOs and settings classes get nothing: name and file say it all.
- A published library documents its whole public surface; application code documents the contract and stops.
- All or nothing within a type: one documented member among undocumented ones is the defect.
- **Design rationale never goes in a doc comment.** It goes in the commit message and the PR body, where it cannot drift from the code.
- C# placement (`<inheritdoc />`, endpoints, extension methods): skill `dotnet-conventions`.

```typescript
/**
 * Calculates the shipping cost for a destination and package weight.
 */
export function calculateShippingCost(destination: Address, weightKg: number): number
```

## Inline comments

Only for what the code cannot say: non-obvious business rules, external constraints or compatibility requirements, intentional trade-offs, temporary workarounds (with an issue or doc link), reasons behind unusual choices. Directly above the code, concise.

```typescript
// Workaround for https://crbug.com/12345: initial dimensions may be stale.
requestAnimationFrame(() => observer.observe(element));
```

## Before commenting

Rename or refactor first. Keep the comment next to the code it describes and update or delete it when the code changes: a wrong or needless comment is worse than none.
