# Pterodactyl Panel — React frontend

The interface for a rewrite of [Pterodactyl Panel](https://pterodactyl.io), the open-source panel for running game servers. It's a single-page app that talks to the Rust API in [`pterodactyl-backend`](https://github.com/JsemOlik/pterodactyl-backend), which works with the stock [Wings](https://github.com/pterodactyl/wings) daemon.

This is an independent project in development, not an official Pterodactyl release.

![A Minecraft server's console in the dark theme, with its address, players, CPU, memory, disk and network beside it](docs/dark.webp)

| Light | Classic |
|---|---|
| ![The same console in the light theme](docs/light.webp) | ![The same console in the Classic theme, in the original panel's blue-grey](docs/classic.webp) |

<p align="center"><sub>One server in the dark, light and Classic themes. All screenshots use sample data.</sub></p>

## What's in it

**For every server:** a live console with resource graphs, a file manager with an editor and a background upload queue, backups, schedules, databases, network, startup settings, users with their own permissions, invite links and an activity log.

**For Minecraft servers:** plugins, mods and modpacks with updates, worlds, players and their history, a page that finds out what's causing lag, and a notice that says in plain words why the server crashed.

**For databases:** PostgreSQL, MariaDB and Redis servers get a page with their connection details in place of the console.

**For admins:** servers, nodes, locations, eggs with a catalog, mounts, database hosts, users, roles, application keys and the panel's settings.

**For your account:** two-factor authentication, passkeys, SSH keys, API keys and email alerts.

| Your servers | Why a server crashed |
|---|---|
| ![The server list, with players, CPU, memory, disk and status for each server](docs/servers.webp) | ![A notice above the console saying the server needs Java 21 or newer, with a button to the Startup page](docs/crash.webp) |

There are light and dark themes, plus Classic, which uses the original panel's colours. `⌘K` or `Ctrl K` opens the command palette.

## Development

You need [Bun](https://bun.sh) and the [backend](https://github.com/JsemOlik/pterodactyl-backend#development) running on port 8000.

```shell
bun install
bun run dev        # http://localhost:3000
```

The dev server passes `/api` on to the backend, so the browser sees one origin and the session cookie and CSRF token just work. If the backend runs somewhere else, set `BACKEND_URL`.

To sign in, make yourself an admin in the backend's folder:

```shell
laravel p:user:make --admin
```

| Command | What it does |
|---|---|
| `bun run check` | Lint and formatting, with Biome |
| `bun run format` | Fix the formatting |
| `bun run typecheck` | TypeScript |
| `bun run test` | Vitest |
| `bun run build` | Production build in `dist/` |
| `bun run api:gen` | Regenerate the API client |

CI runs the check, the type check, the tests and the build on every pull request.

### The API client

Everything in `src/api/generated` comes from the backend's OpenAPI document, so don't edit it by hand. After changing the API, run `bun run api:gen` with the backend running. To read the document from another address or a file, set `OPENAPI_URL`.

## How it's organised

| Folder | What's there |
|---|---|
| `src/routes` | Pages. The file names are the URLs ([TanStack Router](https://tanstack.com/router)) |
| `src/components` | Components by area, with the shared ones in `ui` |
| `src/kinds` | What each kind of server shows, like games and databases. [How to add one](src/kinds/README.md) |
| `src/api` | The generated client, the session and error handling |
| `src/lib` | The Wings websocket, themes, units and other helpers |
| `src/i18n` | Texts. Only English so far |
| `src/styles.css` | Design tokens and themes |

Built with React 19, TypeScript, Vite, TanStack Router, Query, Form and Table, Base UI, Tailwind CSS 4, Monaco and xterm.js.

## Deployment

`bun run build` makes static files in `dist/`. Serve them from the same domain as the backend: `/api/*` and `/up` go to the backend, and any other path that isn't a file gets `index.html`. With [Caddy](https://caddyserver.com):

```caddy
panel.example.com {
	@backend path /api/* /up
	handle @backend {
		reverse_proxy 127.0.0.1:8000
	}

	handle {
		root * /var/www/pterodactyl-frontend
		try_files {path} /index.html
		file_server
	}
}
```

The backend has to know about the proxy, or it takes every visitor for the same person. See [Behind a proxy](https://github.com/JsemOlik/pterodactyl-backend#behind-a-proxy).
