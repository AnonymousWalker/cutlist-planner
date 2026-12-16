# Run the first release in the browser with React and Vite

The planner is a single interactive workspace with local project files. We chose React, strict TypeScript and Vite after considering Next.js with static export. The [offline experiment](../optimizer-validation.md) showed that the staged solver can calculate and return cut sequences after loading in a browser worker. Vite can package this workflow as static assets while the application layer remains independent of the UI and solver.

We use the 2D WebAssembly build of Bin Packing 0.8.0 to generate candidates. Application code compares them because sheet count and cost alone cannot express both user priorities. The search is bounded, so the selected layout is the best among the comparable candidates returned.

The first release needs no calculation service. Accounts, cloud synchronization and the requirements for opening the app offline from a cold start can be evaluated separately.
