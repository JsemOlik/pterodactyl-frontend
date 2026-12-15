import { sessionFetch } from "./client";

// Runtime config for the generated hey-api client (see openapi-ts.config.ts):
// reuse the session fetch so generated calls get the cookie, the XSRF header
// and the 401 redirect.
// biome-ignore lint/suspicious/noExplicitAny: the generated Config type does not exist until `bun run api:gen` has run.
export const createClientConfig = <T extends Record<string, any>>(config?: T) =>
	({
		...config,
		baseUrl: "",
		credentials: "include",
		fetch: sessionFetch,
	}) as unknown as T;
