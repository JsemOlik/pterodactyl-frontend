import { useMutation } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Gauge } from "lucide-react";
import { useTranslation } from "react-i18next";
import { checkMyServerPerformanceMutation } from "#/api/generated/@tanstack/react-query.gen";
import type { MyServer, PerformanceCheck } from "#/api/generated/types.gen";
import { useServerSocket } from "#/components/server/socket";
import { can } from "#/components/server/status";
import { Badge } from "#/components/ui/badge";
import { Button, buttonVariants } from "#/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "#/components/ui/card";

/** Measures the server on request, and says what's likely to slow it down. */
export function Check({ server }: { server: MyServer }) {
	const { t } = useTranslation();
	const { state } = useServerSocket();
	const check = useMutation(checkMyServerPerformanceMutation());
	const running = state === "running";

	return (
		<Card>
			<CardHeader className="flex-row flex-wrap items-start justify-between gap-3">
				<div className="flex min-w-0 flex-col gap-0.5">
					<CardTitle>{t("server.performance.now")}</CardTitle>
					<CardDescription>
						{running
							? t("server.performance.nowBody")
							: t("server.performance.stopped")}
					</CardDescription>
				</div>
				<Button
					variant="primary"
					disabled={!running || check.isPending}
					onClick={() => check.mutate({ path: { server: server.uuid } })}
				>
					<Gauge />
					{t(
						check.isPending
							? "server.performance.checking"
							: "server.performance.check",
					)}
				</Button>
			</CardHeader>
			{check.data ? <Result server={server} check={check.data} /> : null}
		</Card>
	);
}

function Result({
	server,
	check: { reading, lagging, causes },
}: {
	server: MyServer;
	check: PerformanceCheck;
}) {
	const { t } = useTranslation();
	const params = { server: server.short_id };
	return (
		<CardContent className="flex flex-col gap-4" aria-live="polite">
			<div className="flex flex-wrap items-end gap-x-8 gap-y-3">
				<Figure
					label={t("server.performance.tps")}
					value={reading.tps.toFixed(1)}
					of="20"
				/>
				{reading.tick_ms != null ? (
					<Figure
						label={t("server.performance.tick")}
						value={reading.tick_ms.toFixed(1)}
						of={t("server.performance.ms", { value: 50 })}
					/>
				) : null}
				<Badge variant={lagging ? "warning" : "success"} className="mb-1.5">
					{t(lagging ? "server.performance.behind" : "server.performance.fine")}
				</Badge>
			</div>

			{reading.worlds.length > 1 ? (
				<ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
					{reading.worlds.map((world) => (
						<li key={world.name} className="flex gap-1.5">
							<span className="text-fg-muted">{world.name}</span>
							<span className="text-fg tabular-nums">
								{t("server.performance.ms", {
									value: world.tick_ms.toFixed(1),
								})}
							</span>
						</li>
					))}
				</ul>
			) : null}

			{causes.length > 0 ? (
				<div className="flex flex-col gap-2">
					<h4 className="text-sm font-medium text-fg">
						{t("server.performance.causes")}
					</h4>
					<ul className="divide-y divide-border rounded-md border border-border">
						{causes.map((cause) => (
							<li
								key={cause.kind}
								className="flex flex-wrap items-center gap-x-4 gap-y-2 px-3.5 py-3"
							>
								<div className="min-w-60 flex-1 text-sm">
									<p className="text-fg">{cause.summary}</p>
									<p className="text-fg-muted">{cause.advice}</p>
								</div>
								{cause.kind === "distance" &&
								can(server, "file.read-content") ? (
									<Link
										to="/server/$server/files/edit"
										params={params}
										search={{ file: "/server.properties" }}
										className={buttonVariants({ size: "sm" })}
									>
										{t("server.performance.openSettings")}
									</Link>
								) : null}
							</li>
						))}
					</ul>
					<p className="flex flex-wrap items-center gap-x-2 text-sm text-fg-muted">
						{t("server.performance.spark")}
						{server.capabilities.includes("addons") &&
						can(server, "file.read") ? (
							<Link
								to="/server/$server/addons"
								params={params}
								search={{ search: "spark" }}
								className="text-fg underline underline-offset-2"
							>
								{t("server.performance.findSpark")}
							</Link>
						) : null}
					</p>
				</div>
			) : null}
		</CardContent>
	);
}

function Figure({
	label,
	value,
	of,
}: {
	label: string;
	value: string;
	of: string;
}) {
	return (
		<div className="flex flex-col gap-0.5">
			<span className="text-xs text-fg-muted">{label}</span>
			<span className="text-2xl font-semibold text-fg tabular-nums">
				{value}
				<span className="ml-1 text-sm font-normal text-fg-subtle">/ {of}</span>
			</span>
		</div>
	);
}
