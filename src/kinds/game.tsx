import { useTranslation } from "react-i18next";
import { ConnectionStatus } from "#/components/server/connection-status";
import { CommandInput, ConsoleOutput } from "#/components/server/console";
import { CrashNotice } from "#/components/server/crash-notice";
import { EulaPrompt } from "#/components/server/eula-prompt";
import { reportsPlayers } from "#/components/server/players";
import { ResourceGraphs } from "#/components/server/resource-graphs";
import { useServerSocket } from "#/components/server/socket";
import { can, StatCards } from "#/components/server/status";
import { useMyServer } from "#/components/server/use-server";

export function ConsolePage() {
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
			<CrashNotice server={server} />
			<div className="grid gap-4 lg:grid-cols-[1fr_19rem] 2xl:grid-cols-[1fr_22rem]">
				<div className="flex min-w-0 flex-col">
					{/* Grows with the window; never so short that the stat cards beside it (eight with players) get squeezed. */}
					<ConsoleOutput
						className={
							reportsPlayers(server)
								? "h-[max(36rem,calc(100dvh-24rem-var(--banner)))]"
								: "h-[max(32rem,calc(100dvh-24rem-var(--banner)))]"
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
