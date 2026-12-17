import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import {
	createMySubuserMutation,
	listMySubusersQueryKey,
} from "#/api/generated/@tanstack/react-query.gen";
import { BackToUsers } from "#/components/server/subusers/back-link";
import { SubuserForm } from "#/components/server/subusers/subuser-form";
import { useMyServer } from "#/components/server/use-server";
import { toast } from "#/components/ui/toaster";

export const Route = createFileRoute("/_app/server/$server/users/new")({
	component: NewSubuserPage,
});

function NewSubuserPage() {
	const { t } = useTranslation();
	const server = useMyServer();
	const navigate = useNavigate();
	const queryClient = useQueryClient();
	const create = useMutation(createMySubuserMutation());

	return (
		<div className="flex flex-col gap-4">
			<BackToUsers server={server} />
			<div>
				<h2 className="text-base font-semibold text-fg">
					{t("server.users.addTitle")}
				</h2>
				<p className="text-sm text-fg-muted">{t("server.users.addBody")}</p>
			</div>
			<SubuserForm
				server={server}
				initial={{ email: "", permissions: [] }}
				askEmail
				submitLabel={t("server.users.add")}
				onSubmit={async (body) => {
					const path = { server: server.uuid };
					const subuser = await create.mutateAsync({ path, body });
					await queryClient.invalidateQueries({
						queryKey: listMySubusersQueryKey({ path }),
					});
					toast.success(t("server.users.added", { email: subuser.email }));
					await navigate({
						to: "/server/$server/users",
						params: { server: server.short_id },
					});
				}}
			/>
		</div>
	);
}
