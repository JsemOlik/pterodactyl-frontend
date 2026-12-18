import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
	createUserMutation,
	listUsersQueryKey,
} from "#/api/generated/@tanstack/react-query.gen";
import { useAdminAccess } from "#/api/use-admin-access";
import { blankUser, UserForm } from "#/components/admin/user-form";
import { Page, PageHeader } from "#/components/shell/page";
import { Card } from "#/components/ui/card";
import { toast } from "#/components/ui/toaster";

export const Route = createFileRoute("/_app/admin/users/new")({
	component: NewUserPage,
});

function NewUserPage() {
	const { t } = useTranslation();
	const navigate = useNavigate();
	const queryClient = useQueryClient();
	const create = useMutation(createUserMutation());
	const admin = useAdminAccess();

	return (
		<Page className="max-w-4xl">
			<Link
				to="/admin/users"
				className="flex w-fit items-center gap-1 text-sm text-fg-muted hover:text-fg"
			>
				<ChevronLeft className="size-4" />
				{t("admin.users.back")}
			</Link>
			<PageHeader
				title={t("admin.users.createTitle")}
				description={t("admin.users.createDescription")}
			/>
			<Card className="p-4">
				<UserForm
					initial={blankUser}
					grants={admin.root}
					submitLabel={t("admin.users.create")}
					onSubmit={async (body) => {
						const user = await create.mutateAsync({ body });
						await queryClient.invalidateQueries({
							queryKey: listUsersQueryKey(),
						});
						toast.success(
							body.password
								? t("admin.users.created")
								: t("admin.users.createdInvited", { email: user.email }),
						);
						await navigate({
							to: "/admin/users/$userId",
							params: { userId: user.id },
						});
					}}
				/>
			</Card>
		</Page>
	);
}
