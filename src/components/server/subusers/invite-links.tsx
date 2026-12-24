import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link2, Trash2 } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
	deleteMyServerInviteMutation,
	listMyServerInvitesOptions,
	listMyServerInvitesQueryKey,
} from "#/api/generated/@tanstack/react-query.gen";
import type { MyServer, ServerInvite } from "#/api/generated/types.gen";
import { ConfirmDialog } from "#/components/confirm-dialog";
import { Button } from "#/components/ui/button";
import { toast } from "#/components/ui/toaster";
import { formatDateTime } from "#/lib/format";
import { editable } from "./permissions";

/** The invite links that still work. Shows nothing when there are none. */
export function InviteLinks({ server }: { server: MyServer }) {
	const { t } = useTranslation();
	const queryClient = useQueryClient();
	const path = { server: server.uuid };
	const { data: invites, error } = useQuery(
		listMyServerInvitesOptions({ path }),
	);
	const [removing, setRemoving] = useState<ServerInvite | null>(null);
	const remove = useMutation({
		...deleteMyServerInviteMutation(),
		onSuccess: async () => {
			await queryClient.invalidateQueries({
				queryKey: listMyServerInvitesQueryKey({ path }),
			});
			toast.success(t("server.users.invites.deleted"));
		},
	});

	if (error) return <p className="text-sm text-danger">{error.message}</p>;
	if (!invites?.length) return null;

	return (
		<section className="flex flex-col gap-3 pt-2">
			<h3 className="text-sm font-medium text-fg">
				{t("server.users.invites.title")}
			</h3>
			<ul className="flex flex-col divide-y divide-border rounded-lg border border-border bg-surface">
				{invites.map((invite) => (
					<li key={invite.id} className="flex items-center gap-3 px-4 py-3">
						<span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-active text-fg-muted">
							<Link2 className="size-4" />
						</span>
						<div className="flex min-w-0 flex-1 flex-col">
							<span className="text-sm font-medium text-fg">
								{t("server.users.invites.used", {
									uses: invite.uses,
									max: invite.max_uses,
								})}
							</span>
							<span className="text-xs text-fg-muted">
								{t("server.users.invites.by", { name: invite.created_by })}
								{" · "}
								<time dateTime={invite.expires_at}>
									{t("server.users.invites.expires", {
										when: formatDateTime(invite.expires_at),
									})}
								</time>
							</span>
						</div>
						<span className="hidden text-xs text-fg-muted sm:block">
							{t("server.users.permissionCount", {
								count: editable(invite.permissions).length,
							})}
						</span>
						<Button
							variant="ghost"
							size="icon-sm"
							aria-label={t("server.users.invites.delete")}
							onClick={() => setRemoving(invite)}
						>
							<Trash2 />
						</Button>
					</li>
				))}
			</ul>
			<ConfirmDialog
				open={removing !== null}
				onOpenChange={(open) => !open && setRemoving(null)}
				title={t("server.users.invites.deleteTitle")}
				description={t("server.users.invites.deleteBody")}
				confirmLabel={t("server.users.invites.delete")}
				pending={remove.isPending}
				onConfirm={async () => {
					if (removing) {
						await remove.mutateAsync({
							path: { ...path, invite: removing.id },
						});
					}
				}}
			/>
		</section>
	);
}
