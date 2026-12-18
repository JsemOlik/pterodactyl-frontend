# Extending the server UI

Regenerate the API client after updating the backend's workload definitions.
The generated unions keep the registries exhaustive.

- For a new kind, register its overview, icon and tab label in `index.ts`.
  Add the translated kind name under `admin.eggForm`. The admin selector
  reads this registry.
- To reuse existing tabs, enable their capabilities on the backend. For a
  new tab, add a route under `routes/_app/server/$server`, use the same
  segment for the capability and tab ID in `tabs.ts`, and add a translation
  under `server.tabs`. The same filter handles navigation and direct links.
- For another managed engine, register its name, egg feature, default icon and URI formatter in
  `engines.ts`. Test escaped credentials, IPv6 and nonstandard ports.
  The connection overview and credential controls are shared.
- Register new built-in icons in `lib/egg-icons.ts` with the matching
  backend `EggIcon` key. Uploaded server icons take priority.

The backend enforces access independently of navigation and icons.
