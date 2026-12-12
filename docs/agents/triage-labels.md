# Triage labels

Ticket statuses used in `.scratch/<feature>/issues/*.md` (the `**Status:**` line). The
middle column is the canonical value `/implement-feature` accepts; the run writes `done`
on tickets it finishes.

| Label in mattpocock/skills | Label in our tracker | Meaning                                             |
| -------------------------- | -------------------- | --------------------------------------------------- |
| `needs-triage`             | `needs-triage`       | Not yet looked at                                   |
| `needs-info`               | `needs-info`         | Waiting on more information before it can be worked |
| `waiting-for-user`         | `waiting-for-user`   | Blocked on a decision or action from the user       |
| `ready-for-agent`          | `ready-for-agent`    | Fully specified; an agent can build it              |
| `ready-for-human`          | `ready-for-human`    | Needs a person (production, dashboards, judgement)  |
| `wontfix`                  | `wontfix`            | Will not be done                                    |
| `done`                     | `done`               | Built and committed                                 |
