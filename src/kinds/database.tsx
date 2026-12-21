import { useMutation, useQuery } from "@tanstack/react-query";
import { Database, Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
	getMyServerConnectionOptions,
	revealMyServerPasswordMutation,
	rotateMyServerPasswordMutation,
} from "#/api/generated/@tanstack/react-query.gen";
import type { MyServer } from "#/api/generated/types.gen";
import { ConfirmDialog } from "#/components/confirm-dialog";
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
	const { data, isError, isFetching, refetch } = useQuery({
		...getMyServerConnectionOptions({ path }),
		retry: false,
	});
	const [password, setPassword] = useState("");
	const [confirming, setConfirming] = useState(false);
	const [changed, setChanged] = useState(false);
	// gcTime 0: a password shouldn't outlive this page in the mutation cache.
	const reveal = useMutation({
		...revealMyServerPasswordMutation(),
		gcTime: 0,
		onSuccess: (result) => setPassword(result.password),
	});
	const rotate = useMutation({
		...rotateMyServerPasswordMutation(),
		gcTime: 0,
		onSuccess: (result) => {
			setPassword(result.password);
			setChanged(true);
		},
	});
	const pending = reveal.isPending || rotate.isPending;
	const offline = status === "connected" && state === "offline";
	if (!data)
		return isError ? (
			<div role="alert" className="flex flex-col items-start gap-3">
				<p>{t("server.connection.error")}</p>
				<Button disabled={isFetching} onClick={() => refetch()}>
					{t("errors.retry")}
				</Button>
			</div>
		) : (
			<p>{t("server.connection.loading")}</p>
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
							aria-pressed={!!password}
							onClick={() =>
								password ? setPassword("") : reveal.mutate({ path })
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
			<div className="mt-auto flex flex-wrap items-center gap-3 border-t border-border pt-4">
				<Button
					disabled={!offline || pending}
					onClick={() => setConfirming(true)}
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
			<ConfirmDialog
				open={confirming}
				onOpenChange={setConfirming}
				title={t("server.connection.rotateTitle")}
				description={t("server.connection.rotateBody")}
				confirmLabel={t("server.databases.rotate")}
				pending={rotate.isPending}
				onConfirm={() => rotate.mutateAsync({ path })}
			/>
		</>
	);
}
