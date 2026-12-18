import { useQuery } from "@tanstack/react-query";
import { Database, Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { getMyServerConnectionOptions } from "#/api/generated/@tanstack/react-query.gen";
import {
	revealMyServerPassword,
	rotateMyServerPassword,
} from "#/api/generated/sdk.gen";
import type { MyServer } from "#/api/generated/types.gen";
import { ConnectionStatus } from "#/components/server/connection-status";
import { Detail } from "#/components/server/databases/details-dialog";
import { ResourceGraphs } from "#/components/server/resource-graphs";
import { useServerSocket } from "#/components/server/socket";
import { can, StatCards } from "#/components/server/status";
import { useMyServer } from "#/components/server/use-server";
import { Button } from "#/components/ui/button";

import { engines } from "./engines";

export function DatabaseOverview() {
	const server = useMyServer();
	const engine = server.engine && engines[server.engine];
	const { t } = useTranslation();
	const { status, error } = useServerSocket();
	return (
		<div className="flex flex-col gap-4">
			<ConnectionStatus status={status} error={error} />
			<div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_19rem] 2xl:grid-cols-[minmax(0,1fr)_22rem]">
				<section className="flex min-w-0 flex-col gap-5 rounded-lg border border-border bg-surface p-5 text-sm text-fg">
					{!engine || !server.capabilities.includes("connection_info") ? (
						t("server.connection.unavailable")
					) : !can(server, "*") ? (
						t("server.connection.restricted")
					) : (
						<Credentials server={server} engine={engine} />
					)}
				</section>
				<StatCards server={server} showAddress={false} />
			</div>
			<ResourceGraphs server={server} />
		</div>
	);
}

function Credentials({
	server,
	engine,
}: {
	server: MyServer;
	engine: (typeof engines)[keyof typeof engines];
}) {
	const { t } = useTranslation();
	const { state, status } = useServerSocket();
	const path = { server: server.uuid };
	const { data, isError } = useQuery({
		...getMyServerConnectionOptions({ path }),
		retry: false,
	});
	const [password, setPassword] = useState("");
	const [pending, setPending] = useState(false);
	const [failed, setFailed] = useState(false);
	const [changed, setChanged] = useState(false);
	const offline = status === "connected" && state === "offline";
	async function requestPassword(rotate: boolean) {
		if (rotate && !window.confirm(t("server.connection.confirm"))) return;
		setPending(true);
		setFailed(false);
		setPassword("");
		try {
			const request = rotate ? rotateMyServerPassword : revealMyServerPassword;
			const response = await request({ path, throwOnError: true });
			setPassword(response.data.password);
			setChanged(rotate);
		} catch {
			setFailed(true);
		} finally {
			setPending(false);
		}
	}
	if (!data)
		return (
			<p>
				{t(isError ? "server.connection.error" : "server.connection.loading")}
			</p>
		);
	return (
		<>
			<h2 className="flex items-center gap-2 text-base font-semibold">
				<Database className="size-4 text-fg-muted" />
				{t("server.connection.title", { engine: engine.name })}
			</h2>
			<dl className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(9rem,1fr)]">
				<Detail label={t("server.connection.host")} value={data.host} />
				<Detail label={t("server.connection.port")} value={String(data.port)} />
				<Detail label={t("server.connection.database")} value={data.database} />
				<Detail label={t("server.databases.username")} value={data.username} />
			</dl>
			<dl className="flex min-w-0 flex-col gap-4">
				<Detail
					label={t("server.databases.password")}
					value={password}
					copy={!!password}
					display={password || "•".repeat(16)}
					extra={
						<Button
							size="icon-sm"
							disabled={pending}
							aria-label={t(
								password
									? "server.databases.hidePassword"
									: "server.databases.showPassword",
							)}
							onClick={() =>
								password ? setPassword("") : requestPassword(false)
							}
						>
							{password ? <EyeOff /> : <Eye />}
						</Button>
					}
				/>
				<Detail
					label={t("server.connection.uri")}
					value={engine.uri(data, password)}
					copy={!!password}
					display={engine.uri(data, password || "********")}
				/>
			</dl>
			{failed && (
				<p role="alert" className="text-danger">
					{t("server.connection.error")}
				</p>
			)}
			<div className="mt-auto flex flex-wrap items-center gap-3 border-t border-border pt-4">
				<Button
					disabled={!offline || pending}
					onClick={() => requestPassword(true)}
				>
					{t("server.databases.rotate")}
				</Button>
				<output className="text-xs text-fg-muted">
					{!offline
						? t("server.connection.offline")
						: changed
							? t("server.connection.changed")
							: null}
				</output>
			</div>
		</>
	);
}
