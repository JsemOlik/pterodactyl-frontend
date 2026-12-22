import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { TriangleAlert, X } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { getMyServerCrashOptions } from "#/api/generated/@tanstack/react-query.gen";
import type {
	CrashKind,
	MyServer,
	ServerCrash,
} from "#/api/generated/types.gen";
import { Button, buttonVariants } from "#/components/ui/button";
import { formatDateTime, formatRelative } from "#/lib/format";
import { useServerSocket } from "./socket";
import { can } from "./status";

/** How long after a server stops its files say why. */
const SETTLE = 3_000;

const pages = {
	startup: { to: "/server/$server/startup", permission: "startup.read" },
	addons: { to: "/server/$server/addons", permission: "file.read" },
	backups: { to: "/server/$server/backups", permission: "backup.read" },
	network: { to: "/server/$server/network", permission: "allocation.read" },
} as const;

/** The page where the cause can be fixed. */
const fixedOn: Partial<Record<CrashKind, keyof typeof pages>> = {
	java_too_old: "startup",
	java_too_new: "startup",
	java_options: "startup",
	java_crash: "startup",
	killed: "startup",
	missing_jar: "startup",
	missing_dependency: "addons",
	mod_conflict: "addons",
	mod_error: "addons",
	world_too_new: "backups",
	broken_entity: "backups",
	port_in_use: "network",
};

/** Tells one crash from the next, so closing the notice only hides this one. */
export const crashId = (crash: ServerCrash) =>
	[crash.kind, crash.file, crash.at].join("|");

const storageKey = (server: MyServer) => `crash-seen:${server.uuid}`;

/** Says in plain words why the server crashed, if it did in the last day. */
export function CrashNotice({ server }: { server: MyServer }) {
	const { t } = useTranslation();
	const { state } = useServerSocket();
	const [seen, setSeen] = useState(() =>
		localStorage.getItem(storageKey(server)),
	);
	const enabled =
		server.capabilities.includes("crashes") &&
		can(server, "file.read-content") &&
		!server.status &&
		!server.is_transferring;
	const { data: crash, refetch } = useQuery({
		...getMyServerCrashOptions({ path: { server: server.uuid } }),
		enabled,
		retry: false,
	});

	useEffect(() => {
		// Wings starts a crashed server again at once, so "starting" counts too.
		if (!enabled || (state !== "offline" && state !== "starting")) return;
		const timer = setTimeout(() => refetch(), SETTLE);
		return () => clearTimeout(timer);
	}, [enabled, state, refetch]);

	if (!enabled || !crash || crashId(crash) === seen) return null;

	const page = fixedOn[crash.kind];
	const fix = page && can(server, pages[page].permission) ? page : null;
	const params = { server: server.short_id };

	return (
		<section
			aria-label={t("server.crash.title")}
			className="flex items-start gap-3 rounded-xl border border-danger/40 bg-surface p-4"
		>
			<TriangleAlert
				aria-hidden
				className="mt-0.5 size-5 shrink-0 text-danger"
			/>
			<div className="flex min-w-0 flex-1 flex-col gap-1.5">
				<p className="text-sm font-medium text-fg">
					{crash.summary}
					{crash.at ? (
						<time
							dateTime={crash.at}
							title={formatDateTime(crash.at)}
							className="ml-2 text-xs font-normal text-fg-subtle"
						>
							{formatRelative(crash.at)}
						</time>
					) : null}
				</p>
				<p className="text-sm text-fg-muted">{crash.advice}</p>
				{crash.evidence ? (
					<code className="block overflow-x-auto rounded-md bg-active px-2.5 py-1.5 font-mono text-xs whitespace-pre text-fg-muted">
						{crash.evidence}
					</code>
				) : null}
				{fix || crash.file ? (
					<div className="mt-1 flex flex-wrap gap-2">
						{fix ? (
							<Link
								to={pages[fix].to}
								params={params}
								className={buttonVariants({ size: "sm" })}
							>
								{t(`server.crash.open.${fix}`)}
							</Link>
						) : null}
						{crash.file ? (
							<Link
								to="/server/$server/files/edit"
								params={params}
								search={{ file: crash.file }}
								className={buttonVariants({ size: "sm", variant: "ghost" })}
							>
								{t(
									crash.file.endsWith("latest.log")
										? "server.crash.openLog"
										: "server.crash.openReport",
								)}
							</Link>
						) : null}
					</div>
				) : null}
			</div>
			<Button
				variant="ghost"
				size="icon-sm"
				aria-label={t("server.crash.dismiss")}
				onClick={() => {
					const id = crashId(crash);
					// Without a time, the same problem tomorrow would look like this one.
					if (crash.at) localStorage.setItem(storageKey(server), id);
					setSeen(id);
				}}
			>
				<X />
			</Button>
		</section>
	);
}
