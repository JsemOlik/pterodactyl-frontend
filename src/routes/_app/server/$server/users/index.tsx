import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
	ChevronRight,
	Link2,
	ShieldCheck,
	Trash2,
	UserPlus,
	Users,
} from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
	deleteMySubuserMutation,
	listMySubusersOptions,
	listMySubusersQueryKey,
} from "#/api/generated/@tanstack/react-query.gen";
import type { Subuser } from "#/api/generated/types.gen";
import { useAccount } from "#/api/use-account";
import { ConfirmDialog } from "#/components/confirm-dialog";
import { can } from "#/components/server/status";
import { InviteLinks } from "#/components/server/subusers/invite-links";
import { editable } from "#/components/server/subusers/permissions";
import { useMyServer } from "#/components/server/use-server";
import { EmptyState } from "#/components/shell/page";
import { Badge } from "#/components/ui/badge";
import { Button, buttonVariants } from "#/components/ui/button";
import { Skeleton } from "#/components/ui/skeleton";
import { toast } from "#/components/ui/toaster";
import { UserAvatar } from "#/components/user-avatar";

export const Route = createFileRoute("/_app/server/$server/users/")({
	component: UsersPage,
});

function UsersPage() {
	const { t } = useTranslation();
	const server = useMyServer();
	const account = useAccount();
	const queryClient = useQueryClient();
	const path = { server: server.uuid };
	const {
		data: subusers,
		isError,
		error,
	} = useQuery(listMySubusersOptions({ path }));
	const [removing, setRemoving] = useState<Subuser | null>(null);
	const remove = useMutation({
		...deleteMySubuserMutation(),
		onSuccess: async () => {
			await queryClient.invalidateQueries({
				queryKey: listMySubusersQueryKey({ path }),
			});
			toast.success(t("server.users.removed"));
		},
	});

	const mayAdd = can(server, "user.create");
	const addButtons = mayAdd ? (
		<div className="flex flex-wrap gap-2">
			<Link
				to="/server/$server/users/invite"
				params={{ server: server.short_id }}
				className={buttonVariants({ variant: "secondary" })}
			>
				<Link2 />
				{t("server.users.invites.new")}
			</Link>
			<Link
				to="/server/$server/users/new"
				params={{ server: server.short_id }}
				className={buttonVariants({ variant: "primary" })}
			>
				<UserPlus />
				{t("server.users.add")}
			</Link>
		</div>
	) : null;

	return (
		<div className="flex flex-col gap-4">
			<div className="flex flex-wrap items-end justify-between gap-3">
				<div>
					<h2 className="text-base font-semibold text-fg">
						{t("server.users.title")}
					</h2>
					<p className="text-sm text-fg-muted">{t("server.users.body")}</p>
				</div>
				{subusers && subusers.length > 0 ? addButtons : null}
			</div>

			{isError ? (
				<p className="text-sm text-danger">{error.message}</p>
			) : !subusers ? (
				<Skeleton className="h-32" />
			) : subusers.length === 0 ? (
				<EmptyState
					icon={<Users />}
					title={t("server.users.emptyTitle")}
					action={addButtons}
				>
					{t("server.users.emptyBody")}
				</EmptyState>
			) : (
				<ul className="flex flex-col divide-y divide-border rounded-lg border border-border bg-surface">
					{subusers.map((subuser) => {
						const self = subuser.uuid === account.uuid;
						return (
							<li
								key={subuser.uuid}
								className="flex items-center gap-3 px-4 py-3"
							>
								<UserAvatar email={subuser.email} name={subuser.username} />
								<div className="flex min-w-0 flex-1 flex-col">
									<span className="flex flex-wrap items-center gap-2">
										<span className="truncate text-sm font-medium text-fg">
											{subuser.username}
										</span>
										{self ? (
											<Badge variant="accent">{t("server.users.you")}</Badge>
										) : null}
										{subuser.two_factor_enabled ? (
											<Badge variant="success">
												<ShieldCheck className="size-3" />
												{t("server.users.twoFactor")}
											</Badge>
										) : null}
									</span>
									<span className="truncate text-xs text-fg-muted">
										{subuser.email}
									</span>
								</div>
								<span className="hidden text-xs text-fg-muted sm:block">
									{t("server.users.permissionCount", {
										count: editable(subuser.permissions).length,
									})}
								</span>
								{can(server, "user.delete") && !self ? (
									<Button
										variant="ghost"
										size="icon-sm"
										aria-label={t("server.users.removeNamed", {
											name: subuser.username,
										})}
										onClick={() => setRemoving(subuser)}
									>
										<Trash2 />
									</Button>
								) : null}
								{self ? (
									<span className="size-7" />
								) : (
									<Link
										to="/server/$server/users/$user"
										params={{ server: server.short_id, user: subuser.uuid }}
										aria-label={t("server.users.openNamed", {
											name: subuser.username,
										})}
										className={buttonVariants({
											variant: "ghost",
											size: "icon-sm",
										})}
									>
										<ChevronRight />
									</Link>
								)}
							</li>
						);
					})}
				</ul>
			)}

			{mayAdd ? <InviteLinks server={server} /> : null}

			<ConfirmDialog
				open={removing !== null}
				onOpenChange={(open) => !open && setRemoving(null)}
				title={t("server.users.removeTitle", {
					name: removing?.username ?? "",
				})}
				description={t("server.users.removeBody")}
				confirmLabel={t("server.users.remove")}
				pending={remove.isPending}
				onConfirm={async () => {
					if (removing) {
						await remove.mutateAsync({
							path: { ...path, user: removing.uuid },
						});
					}
				}}
			/>
		</div>
	);
}
