# Stage contract (G75)

A stage is one entry in the `stages` list of `org.yaml`: `{ id, skill, status, exit }`. `skill` runs it, `status` is the tracker's list or status name for it, and `exit` is the gate to move to the next stage (`go` or `ask`). `dev-flow` ships `define`, `plan`, `build`, `review`, `handoff`, `environment` (once per test environment, its stage id the environment's id, G94), `release` and `done`; an org's own stage is a skill in the org folder's `.claude/skills/` that follows this contract.

The ordered org list supplies the available stages. Apply confirmed exceptions from the org instructions and repo runbooks. A stage can apply to a subset of repos. Track the revision and the next step for each, keep gates binding, and wait for every required proof before a shared transition. Missing access or results leave required checks pending.

Every stage skill has these six parts, in this order:

| Part | What it does |
|---|---|
| Entry | Reads the ticket (`dev-flow:tracker` `read`) and the relevant repo state (`dev-flow:git-host` `status`), and checks what must be true to start. If it is not, it says what is missing and stops. If it is, it moves the ticket to this stage when the ticket is still behind it (`dev-flow:tracker`, Stage start, G114). With no `org.yaml` (no `$DEVFLOW_ORG_CONFIG` and none in the folder or above), it says so in one line, proposes `/dev-flow:onboard org`, and stops: it never invents stages, gates or a tracker (B22). |
| Work | The stage's own recipe. Every action with a gate in `org.yaml` follows it. |
| Exit proof | What shows the stage is done: a command, an output or a link that could have failed. |
| Gate | Applies `exit`: on `go` it moves the ticket (`move`) and reports; on `ask` it stops for the user's yes. |
| Where we are | A note through `dev-flow:tracker` `comment` (in client mode, the local `.tickets/<KEY>.md`, G42), plus "what we learned and where it goes" (G11), and a friction idea when something outside the change blocked or slowed the stage (`dev-flow:tracker`, Friction ideas). |
| Next | Proposes the next applicable stage per repo from the `stages` list, with the command to run it. |
