import {
	useMutation,
	useQueryClient,
	useSuspenseQuery,
} from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
	deleteUserMutation,
	disableUserTwoFactorMutation,
	getUserOptions,
	getUserQueryKey,
	listUsersQueryKey,
	updateUserMutation,
} from "#/api/generated/@tanstack/react-query.gen";
import { useAccount } from "#/api/use-account";
import { SettingsSection } from "#/components/account/section";
import { UserForm, userInput } from "#/components/admin/user-form";
import { ConfirmDialog } from "#/components/confirm-dialog";
import { Page, PageHeader } from "#/components/shell/page";
import { Badge } from "#/components/ui/badge";
import { Button, buttonVariants } from "#/components/ui/button";
import { toast } from "#/components/ui/toaster";
import { formatDate } from "#/lib/format";

export const Route = createFileRoute("/_app/admin/users/$userId")({
	params: {
		parse: ({ userId }) => ({ userId: Number(userId) }),
		stringify: ({ userId }) => ({ userId: String(userId) }),
	},
	loader: async ({ context, params }) => {
		await context.queryClient.ensureQueryData(
			getUserOptions({ path: { user: params.userId } }),
		);
	},
	component: UserPage,
});

function UserPage() {
	const { t } = useTranslation();
	const { userId } = Route.useParams();
	const path = { user: userId };
	const userKey = getUserQueryKey({ path });
	const { data: user } = useSuspenseQuery(getUserOptions({ path }));
	const account = useAccount();
	const yourself = account.uuid === user.uuid;
	const navigate = useNavigate();
	const queryClient = useQueryClient();
	const [deleting, setDeleting] = useState(false);
	const [resetting, setResetting] = useState(false);
	// Saving clears the password field, so the form starts over.
	const [saves, setSaves] = useState(0);
	const update = useMutation(updateUserMutation());
	const refreshList = () =>
		queryClient.invalidateQueries({ queryKey: listUsersQueryKey() });
	const disableTwoFactor = useMutation({
		...disableUserTwoFactorMutation(),
		onSuccess: async () => {
			toast.success(t("admin.users.twoFactorDisabled"));
			setResetting(false);
			await queryClient.invalidateQueries({ queryKey: userKey });
			await refreshList();
		},
	});
	const remove = useMutation({
		...deleteUserMutation(),
		onSuccess: async () => {
			toast.success(t("admin.users.deleted"));
			queryClient.removeQueries({ queryKey: userKey });
			await refreshList();
			await navigate({ to: "/admin/users" });
		},
	});
	const ownsServers = user.servers_count > 0;

	return (
		<Page className="max-w-5xl">
			<Link
				to="/admin/users"
				className="flex w-fit items-center gap-1 text-sm text-fg-muted hover:text-fg"
			>
				<ChevronLeft className="size-4" />
				{t("admin.users.back")}
			</Link>
			<PageHeader
				title={
					<span className="flex items-center gap-2">
						{user.username}
						{user.root_admin ? (
							<Badge variant="accent">{t("admin.users.admin")}</Badge>
						) : null}
					</span>
				}
				description={t("admin.users.joinedOn", {
					email: user.email,
					date: formatDate(user.created_at),
				})}
			/>
			<div className="flex flex-col gap-6">
				<SettingsSection
					title={t("admin.users.details")}
					description={t("admin.users.detailsBody")}
				>
					<UserForm
						key={saves}
						editing
						yourself={yourself}
						initial={userInput(user)}
						submitLabel={t("common.save")}
						onSubmit={async (body) => {
							const next = await update.mutateAsync({ path, body });
							queryClient.setQueryData(userKey, next);
							await refreshList();
							setSaves((count) => count + 1);
							toast.success(
								body.password
									? t("admin.users.savedPassword")
									: t("admin.users.saved"),
							);
						}}
					/>
				</SettingsSection>
				<SettingsSection
					title={t("admin.users.servers")}
					description={t("admin.users.serversBody")}
				>
					<div className="flex flex-wrap items-center justify-between gap-3">
						<p className="text-sm text-fg-muted">
							{ownsServers
								? t("admin.users.ownsServers", { count: user.servers_count })
								: t("admin.users.ownsNoServers")}{" "}
							{user.subuser_count > 0
								? t("admin.users.subuserOn", { count: user.subuser_count })
								: t("admin.users.notSubuser")}
						</p>
						{ownsServers ? (
							<Link
								to="/admin/servers"
								search={{ owner: user.id }}
								className={buttonVariants({ variant: "secondary" })}
							>
								{t("admin.users.viewServers")}
							</Link>
						) : null}
					</div>
				</SettingsSection>
				<SettingsSection
					title={t("admin.users.twoFactor")}
					description={t("admin.users.twoFactorBody")}
				>
					{user.two_factor_enabled ? (
						<div className="flex flex-wrap items-center justify-between gap-3">
							<Badge variant="success">{t("admin.users.twoFactorOn")}</Badge>
							<Button variant="secondary" onClick={() => setResetting(true)}>
								{t("admin.users.twoFactorDisable")}
							</Button>
						</div>
					) : (
						<p className="text-sm text-fg-muted">
							{t("admin.users.twoFactorNotSetUp")}
						</p>
					)}
				</SettingsSection>
				<SettingsSection
					title={t("admin.users.deleteTitle")}
					description={
						yourself
							? t("admin.users.deleteYourself")
							: ownsServers
								? t("admin.users.deleteOwnsServers")
								: t("admin.users.deleteBody")
					}
				>
					<Button
						variant="danger"
						disabled={yourself || ownsServers}
						onClick={() => setDeleting(true)}
					>
						{t("common.delete")}
					</Button>
				</SettingsSection>
			</div>

			<ConfirmDialog
				open={resetting}
				onOpenChange={setResetting}
				title={t("admin.users.twoFactorConfirmTitle", {
					username: user.username,
				})}
				description={t("admin.users.twoFactorConfirmBody")}
				confirmLabel={t("admin.users.twoFactorDisable")}
				pending={disableTwoFactor.isPending}
				onConfirm={() => disableTwoFactor.mutateAsync({ path })}
			/>
			<ConfirmDialog
				open={deleting}
				onOpenChange={setDeleting}
				title={t("admin.users.deleteConfirmTitle", { username: user.username })}
				description={t("admin.users.deleteConfirmBody")}
				confirmLabel={t("common.delete")}
				pending={remove.isPending}
				onConfirm={() => remove.mutateAsync({ path })}
			/>
		</Page>
	);
}
