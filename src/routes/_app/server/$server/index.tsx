import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { CommandInput, ConsoleOutput } from "#/components/server/console";
import { EulaPrompt } from "#/components/server/eula-prompt";
import { reportsPlayers } from "#/components/server/players";
import { ResourceGraphs } from "#/components/server/resource-graphs";
import { useServerSocket } from "#/components/server/socket";
import { can, StatCards } from "#/components/server/status";
import { useMyServer } from "#/components/server/use-server";

export const Route = createFileRoute("/_app/server/$server/")({
	component: ConsolePage,
});

function ConsolePage() {
	const { t } = useTranslation();
	const server = useMyServer();
	const { status, state, error } = useServerSocket();
	const canType =
		can(server, "control.console") &&
		status === "connected" &&
		(state === "running" || state === "starting");

	return (
		<div className="flex flex-col gap-4">
			<ConnectionStatus status={status} error={error} />
			<div className="grid gap-4 lg:grid-cols-[1fr_19rem] 2xl:grid-cols-[1fr_22rem]">
				<div className="flex min-w-0 flex-col">
					{/* Grows with the window; never so short that the stat cards beside it (eight with players) get squeezed. */}
					<ConsoleOutput
						className={
							reportsPlayers(server)
								? "h-[max(36rem,calc(100dvh-24rem))]"
								: "h-[max(32rem,calc(100dvh-24rem))]"
						}
					/>
					<CommandInput disabled={!canType} />
				</div>
				<StatCards server={server} />
			</div>
			<ResourceGraphs server={server} />
			<EulaPrompt server={server} />
			<p className="sr-only" aria-live="polite">
				{state ? t(`server.state.${state}`) : null}
			</p>
		</div>
	);
}

function ConnectionStatus({
	status,
	error,
}: {
	status: ReturnType<typeof useServerSocket>["status"];
	error: string | null;
}) {
	const { t } = useTranslation();
	if (status === "connected") return null;
	return (
		<output
			className={
				status === "failed" ? "text-sm text-danger" : "text-sm text-fg-muted"
			}
		>
			{status === "failed" && error
				? t("server.console.failedBecause", { error })
				: t(`server.console.${status}`)}
		</output>
	);
}
