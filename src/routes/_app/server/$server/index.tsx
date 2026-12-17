import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { CommandInput, ConsoleOutput } from "#/components/server/console";
import { EulaPrompt } from "#/components/server/eula-prompt";
import { useServerSocket } from "#/components/server/socket";
import { can, PowerButtons, StatCards } from "#/components/server/status";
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
			<div className="flex flex-wrap items-center justify-between gap-3">
				<ConnectionStatus status={status} error={error} />
				<PowerButtons server={server} />
			</div>
			<div className="grid gap-4 lg:grid-cols-[1fr_15rem]">
				<div className="flex min-w-0 flex-col">
					<ConsoleOutput className="h-[28rem]" />
					<CommandInput disabled={!canType} />
				</div>
				<StatCards server={server} />
			</div>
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
	if (status === "connected") return <span />;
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
