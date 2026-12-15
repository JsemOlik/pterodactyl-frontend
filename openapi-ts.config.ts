import { defineConfig } from "@hey-api/openapi-ts";

// Generates types, an SDK and TanStack Query options from the backend spec.
// Run with `bun run api:gen` while the backend is up on :8000.
export default defineConfig({
	input: process.env.OPENAPI_URL ?? "http://localhost:8000/api/v1/openapi.json",
	output: {
		path: "src/api/generated",
	},
	plugins: [
		{
			name: "@hey-api/client-fetch",
			// Same cookie session + XSRF + 401 behaviour as src/api/client.ts.
			runtimeConfigPath: "./src/api/hey-api",
		},
		"@hey-api/typescript",
		"@hey-api/sdk",
		"@tanstack/react-query",
	],
});
