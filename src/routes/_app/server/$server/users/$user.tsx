import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Trash2 } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { isApiError } from "#/api/client";
import {
	deleteMySubuserMutation,
	getMySubuserOptions,
	getMySubuserQueryKey,
	listMySubusersQueryKey,
	updateMySubuserMutation,
} from "#/api/generated/@tanstack/react-query.gen";
import { ConfirmDialog } from "#/components/confirm-dialog";
import { can } from "#/components/server/status";
import { BackToUsers } from "#/components/server/subusers/back-link";
import { SubuserForm } from "#/components/server/subusers/subuser-form";
import { useMyServer } from "#/components/server/use-server";
import { Button } from "#/components/ui/button";
import { Skeleton } from "#/components/ui/skeleton";
import { toast } from "#/components/ui/toaster";
import { UserAvatar } from "#/components/user-avatar";

export const Route = createFileRoute("/_app/server/$server/users/$user")({
	component: EditSubuserPage,
});

function EditSubuserPage() {
	const { t } = useTranslation();
	const server = useMyServer();
	const { user } = Route.useParams();
	const navigate = useNavigate();
	const queryClient = useQueryClient();
	const path = { server: server.uuid, user };
	const subuser = useQuery(getMySubuserOptions({ path }));
	const update = useMutation(updateMySubuserMutation());
	const remove = useMutation(deleteMySubuserMutation());
	const [removing, setRemoving] = useState(false);

	const refresh = () =>
		Promise.all([
			queryClient.invalidateQueries({
				queryKey: listMySubusersQueryKey({ path: { server: server.uuid } }),
			}),
			queryClient.invalidateQueries({
				queryKey: getMySubuserQueryKey({ path }),
			}),
		]);
	const backToList = () =>
		navigate({
			to: "/server/$server/users",
			params: { server: server.short_id },
		});

	if (subuser.isPending) {
		return (
			<div className="flex flex-col gap-4">
				<BackToUsers server={server} />
				<Skeleton className="h-10 w-72" />
				<Skeleton className="h-96" />
			</div>
		);
	}
	if (subuser.isError) {
		return (
			<div className="flex flex-col gap-4">
				<BackToUsers server={server} />
				<p className="text-sm text-danger">
					{isApiError(subuser.error) && subuser.error.status === 404
						? t("server.users.notFound")
						: subuser.error.message}
				</p>
			</div>
		);
	}

	const { data } = subuser;
	const editable = can(server, "user.update");

	return (
		<div className="flex flex-col gap-4">
			<BackToUsers server={server} />
			<div className="flex flex-wrap items-start justify-between gap-3">
				<div className="flex min-w-0 items-center gap-3">
					<UserAvatar email={data.email} name={data.username} size={40} />
					<div className="min-w-0">
						<h2 className="truncate text-base font-semibold text-fg">
							{data.username}
						</h2>
						<p className="truncate text-sm text-fg-muted">{data.email}</p>
					</div>
				</div>
				{can(server, "user.delete") ? (
					<Button variant="danger" onClick={() => setRemoving(true)}>
						<Trash2 />
						{t("server.users.remove")}
					</Button>
				) : null}
			</div>
			<SubuserForm
				// Start over from the saved permissions after each save.
				key={data.permissions.join()}
				server={server}
				initial={{ email: data.email, permissions: data.permissions }}
				askEmail={false}
				submitLabel={t("common.save")}
				onSubmit={
					editable
						? async ({ permissions }) => {
								await update.mutateAsync({ path, body: { permissions } });
								await refresh();
								toast.success(t("server.users.saved"));
							}
						: undefined
				}
			/>

			<ConfirmDialog
				open={removing}
				onOpenChange={setRemoving}
				title={t("server.users.removeTitle", { name: data.username })}
				description={t("server.users.removeBody")}
				confirmLabel={t("server.users.remove")}
				pending={remove.isPending}
				onConfirm={async () => {
					await remove.mutateAsync({ path });
					await queryClient.invalidateQueries({
						queryKey: listMySubusersQueryKey({ path: { server: server.uuid } }),
					});
					toast.success(t("server.users.removed"));
					await backToList();
				}}
			/>
		</div>
	);
}
