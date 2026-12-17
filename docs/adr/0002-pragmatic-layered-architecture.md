# Use Pragmatic Layered Architecture

Cutlist Planner uses [Pragmatic Layered Architecture](https://craftedbytes.dev/posts/pragmatic-layered-architecture/). The browser is the first entry point. Keeping cutting rules in the application lets us change the optimizer or storage without rewriting the workshop workflow.

| Layer | Responsibility in Cutlist Planner |
| --- | --- |
| Presentation | Read panel and stock entries, display diagrams and warnings, and format printed plans. Send user actions to the application. |
| Application | Own project data, grain and kerf rules, plan comparisons and the decision to mark a plan incomplete. Define the inputs and results needed from the optimizer and project storage. |
| Infrastructure | Run the optimizer in a worker, translate its cut trees into application data, and handle browser storage and project files. |

The browser startup code connects the layers. Application code can use plain functions for dependencies and share its data types with infrastructure. Introduce a separate representation where the external format differs, such as a solver tree with numeric node indices.

For example, when the user selects **Fewest cuts**, the application ranks complete candidates by cut count and then waste. The worker supplies candidate layouts. The screen shows the winning plan and its sheet count. A change to the ranking rule belongs in one place and can be tested without loading a browser.

## Enforce dependencies

Run `pnpm run lint` to check source dependencies. The check also runs in `pnpm run check` and on pull requests.

- Only `src/main.tsx` wires presentation and infrastructure together.
- Each layer can import its own modules and application modules. Use relative paths for local dependencies.
- Application code can import Zod. Keep React in presentation and the optimizer, workers, and browser storage in infrastructure.

The [Oxlint rule](../../lint/layers.mjs) checks module paths, including type imports, re-exports, dynamic imports, and worker URLs. The [configuration](../../.oxlintrc.json) restricts browser globals. Update the [boundary tests](../../tests/layers.test.ts) when changing these rules.
