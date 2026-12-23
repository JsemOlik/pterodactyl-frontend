import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import {
	Ban,
	ListChecks,
	LogOut,
	MoreHorizontal,
	Plus,
	ShieldCheck,
	ShieldOff,
	UserMinus,
	UserPlus,
	Users,
} from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
	getMyServerPlayerListsOptions,
	getMyServerPlayerListsQueryKey,
	managePlayerOnMyServerMutation,
} from "#/api/generated/@tanstack/react-query.gen";
import type { PlayerAction, PlayerLists } from "#/api/generated/types.gen";
import {
	ActionDialog,
	type AskedAction,
} from "#/components/server/players-page/action-dialog";
import { PlayerHead } from "#/components/server/players-page/player-head";
import { PlayerHistory } from "#/components/server/players-page/player-history";
import { useServerSocket } from "#/components/server/socket";
import { useMyServer } from "#/components/server/use-server";
import { EmptyState } from "#/components/shell/page";
import { Badge } from "#/components/ui/badge";
import { Button } from "#/components/ui/button";
import { DialogPresence } from "#/components/ui/dialog";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "#/components/ui/dropdown-menu";
import { Skeleton } from "#/components/ui/skeleton";
import { Switch } from "#/components/ui/switch";
import { Tabs, TabsList, TabsTrigger } from "#/components/ui/tabs";
import { toast } from "#/components/ui/toaster";
import { byName, standing } from "#/lib/players";

const VIEWS = [
	"online",
	"whitelist",
	"operators",
	"banned",
	"history",
] as const;
type View = (typeof VIEWS)[number];

export const Route = createFileRoute("/_app/server/$server/players")({
	validateSearch: (search: Record<string, unknown>): { view?: View } => ({
		view: VIEWS.find((view) => view === search.view && view !== "online"),
	}),
	component: PlayersPage,
});

interface Asked {
	action: AskedAction;
	player?: string;
}

/** Which action adds someone to a list. */
const adds = {
	whitelist: "whitelist_add",
	operators: "op",
	banned: "ban",
} as const;

function PlayersPage() {
	const { t } = useTranslation();
	const server = useMyServer();
	const { state } = useServerSocket();
	const view = Route.useSearch().view ?? "online";
	const navigate = useNavigate({ from: Route.fullPath });
	const queryClient = useQueryClient();
	const [asked, setAsked] = useState<Asked | null>(null);
	const path = { server: server.uuid };
	const { data: lists, error } = useQuery({
		...getMyServerPlayerListsOptions({ path }),
		refetchInterval: 20_000,
	});
	const manage = useMutation(managePlayerOnMyServerMutation());
	const running = state === "running";

	const act = async (
		action: PlayerAction,
		player?: string,
		reason?: string,
	) => {
		await manage.mutateAsync({ path, body: { action, player, reason } });
		toast.success(t(`server.players.sent.${action}`, { name: player }));
		// The game writes its lists after it has run the command, and looks new names up first.
		for (const delay of [1000, 4000]) {
			window.setTimeout(
				() =>
					queryClient.invalidateQueries({
						queryKey: getMyServerPlayerListsQueryKey({ path }),
					}),
				delay,
			);
		}
	};
	/** For buttons that act right away. Failed requests already show why. */
	const actNow = (action: PlayerAction, player?: string) =>
		void act(action, player).catch(() => {});

	if (error && !lists) {
		return <p className="text-sm text-danger">{error.message}</p>;
	}
	if (!lists) return <Skeleton className="h-64" />;

	const counts: Record<View, number | undefined> = {
		online: lists.online?.online,
		whitelist: lists.whitelist.length,
		operators: lists.operators.length,
		banned: lists.banned.length,
		history: undefined,
	};

	return (
		<div className="flex flex-col gap-4">
			<div className="flex flex-wrap items-end justify-between gap-3">
				<div>
					<h2 className="text-base font-semibold text-fg">
						{t("server.players.title")}
					</h2>
					<p className="text-sm text-fg-muted">
						{running ? t("server.players.body") : t("server.players.stopped")}
					</p>
				</div>
				{view === "online" || view === "history" ? null : (
					<Button
						variant="primary"
						disabled={!running}
						onClick={() => setAsked({ action: adds[view] })}
					>
						<Plus />
						{t(`server.players.add.${view}`)}
					</Button>
				)}
			</div>

			<Tabs
				value={view}
				onValueChange={(value) =>
					navigate({
						search: { view: value === "online" ? undefined : (value as View) },
						replace: true,
					})
				}
			>
				<TabsList>
					{VIEWS.map((entry) => (
						<TabsTrigger key={entry} value={entry}>
							{t(`server.players.views.${entry}`)}
							{counts[entry] !== undefined ? (
								<span className="text-fg-subtle tabular-nums">
									{counts[entry]}
								</span>
							) : null}
						</TabsTrigger>
					))}
				</TabsList>
			</Tabs>

			{view === "whitelist" ? (
				<div className="flex items-center gap-3 rounded-lg border border-border bg-surface p-3.5">
					<Switch
						id="whitelist"
						checked={lists.whitelist_enabled}
						disabled={!running || manage.isPending}
						onCheckedChange={(on) =>
							actNow(on ? "whitelist_on" : "whitelist_off")
						}
					/>
					<label htmlFor="whitelist" className="text-sm">
						<span className="font-medium text-fg">
							{t("server.players.whitelistOnly")}
						</span>
						<span className="block text-fg-muted">
							{t(
								lists.whitelist_enabled
									? "server.players.whitelistIsOn"
									: "server.players.whitelistIsOff",
							)}
						</span>
					</label>
				</div>
			) : null}

			{view === "online" ? (
				<Online
					lists={lists}
					running={running}
					onAsk={setAsked}
					onAct={actNow}
				/>
			) : view === "history" ? (
				<PlayerHistory server={server} />
			) : view === "whitelist" ? (
				<List
					players={byName(lists.whitelist)}
					view={view}
					action="whitelist_remove"
					disabled={!running || manage.isPending}
					onAct={actNow}
				/>
			) : view === "operators" ? (
				<List
					players={byName(lists.operators)}
					view={view}
					action="deop"
					disabled={!running || manage.isPending}
					onAct={actNow}
					detail={(player) =>
						t("server.players.level", { level: player.level })
					}
				/>
			) : (
				<List
					players={byName(lists.banned)}
					view={view}
					action="unban"
					disabled={!running || manage.isPending}
					onAct={actNow}
					detail={(player) =>
						[
							player.reason,
							player.source &&
								t("server.players.bannedBy", { name: player.source }),
							player.expires &&
								player.expires !== "forever" &&
								t("server.players.until", { when: player.expires }),
						]
							.filter(Boolean)
							.join(" · ")
					}
				/>
			)}

			<DialogPresence value={asked}>
				{(asked) => (
					<ActionDialog
						key={`${asked.action}-${asked.player}`}
						action={asked.action}
						player={asked.player}
						known={lists.known}
						onSubmit={(player, reason) => act(asked.action, player, reason)}
						onClose={() => setAsked(null)}
					/>
				)}
			</DialogPresence>
		</div>
	);
}

const listClass =
	"flex flex-col divide-y divide-border rounded-lg border border-border bg-surface";
const rowClass = "flex min-h-13 items-center gap-3 px-3.5 py-2";

function Online({
	lists,
	running,
	onAsk,
	onAct,
}: {
	lists: PlayerLists;
	running: boolean;
	onAsk: (asked: Asked) => void;
	onAct: (action: PlayerAction, player: string) => void;
}) {
	const { t } = useTranslation();
	const online = lists.online;
	if (!online || online.online === 0) {
		return (
			<EmptyState
				icon={<Users />}
				title={
					online
						? t("server.players.nobodyTitle")
						: t("server.players.offlineTitle")
				}
			>
				{online
					? t("server.players.nobodyBody", { max: online.max })
					: t("server.players.offlineBody")}
			</EmptyState>
		);
	}

	const hidden = online.online - online.names.length;
	return (
		<div className="flex flex-col gap-3">
			{online.names.length > 0 ? (
				<ul className={listClass}>
					{online.names.map((name) => {
						const { operator, whitelisted } = standing(lists, name);
						return (
							<li key={name} className={rowClass}>
								<PlayerHead name={name} />
								<span className="min-w-0 truncate text-sm font-medium text-fg">
									{name}
								</span>
								{operator ? (
									<Badge variant="accent">{t("server.players.operator")}</Badge>
								) : null}
								{whitelisted ? (
									<Badge>{t("server.players.whitelisted")}</Badge>
								) : null}
								<div className="ml-auto flex items-center gap-1.5">
									<Button
										size="sm"
										disabled={!running}
										onClick={() => onAsk({ action: "kick", player: name })}
									>
										<LogOut />
										{t("server.players.actions.kick")}
									</Button>
									<DropdownMenu>
										<DropdownMenuTrigger
											disabled={!running}
											render={
												<Button
													variant="ghost"
													size="icon-sm"
													aria-label={t("server.players.more", { name })}
												/>
											}
										>
											<MoreHorizontal />
										</DropdownMenuTrigger>
										<DropdownMenuContent align="end" className="min-w-48">
											<DropdownMenuItem
												onClick={() =>
													operator
														? onAct("deop", name)
														: onAsk({ action: "op", player: name })
												}
											>
												{operator ? <ShieldOff /> : <ShieldCheck />}
												{t(
													`server.players.actions.${operator ? "deop" : "op"}`,
												)}
											</DropdownMenuItem>
											<DropdownMenuItem
												onClick={() =>
													onAct(
														whitelisted ? "whitelist_remove" : "whitelist_add",
														name,
													)
												}
											>
												{whitelisted ? <UserMinus /> : <UserPlus />}
												{t(
													`server.players.actions.${whitelisted ? "whitelist_remove" : "whitelist_add"}`,
												)}
											</DropdownMenuItem>
											<DropdownMenuSeparator />
											<DropdownMenuItem
												variant="danger"
												onClick={() => onAsk({ action: "ban", player: name })}
											>
												<Ban />
												{t("server.players.actions.ban")}
											</DropdownMenuItem>
										</DropdownMenuContent>
									</DropdownMenu>
								</div>
							</li>
						);
					})}
				</ul>
			) : null}
			{hidden > 0 ? (
				<div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-fg-muted">
					<p>{t("server.players.hidden", { count: hidden })}</p>
					<Button
						size="sm"
						disabled={!running}
						onClick={() => onAsk({ action: "kick" })}
					>
						<LogOut />
						{t("server.players.kickByName")}
					</Button>
				</div>
			) : null}
		</div>
	);
}

/** One of the game's lists, with a button to take someone off it. */
function List<T extends { name: string }>({
	players,
	view,
	action,
	disabled,
	detail,
	onAct,
}: {
	players: T[];
	view: Exclude<View, "online" | "history">;
	action: "whitelist_remove" | "deop" | "unban";
	disabled: boolean;
	detail?: (player: T) => string;
	onAct: (action: PlayerAction, player: string) => void;
}) {
	const { t } = useTranslation();
	if (players.length === 0) {
		return (
			<EmptyState
				icon={<ListChecks />}
				title={t(`server.players.empty.${view}`)}
			/>
		);
	}
	return (
		<ul className={listClass}>
			{players.map((player) => {
				const note = detail?.(player);
				return (
					<li key={player.name} className={rowClass}>
						<PlayerHead name={player.name} />
						<div className="min-w-0 flex-1">
							<p className="truncate text-sm font-medium text-fg">
								{player.name}
							</p>
							{note ? (
								<p className="truncate text-xs text-fg-subtle">{note}</p>
							) : null}
						</div>
						<Button
							size="sm"
							disabled={disabled}
							aria-label={t("server.players.actionFor", {
								action: t(`server.players.actions.${action}`),
								name: player.name,
							})}
							onClick={() => onAct(action, player.name)}
						>
							{t(`server.players.takeOff.${view}`)}
						</Button>
					</li>
				);
			})}
		</ul>
	);
}
