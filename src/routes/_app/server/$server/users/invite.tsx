import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
	createMyServerInviteMutation,
	listMyServerInvitesQueryKey,
} from "#/api/generated/@tanstack/react-query.gen";
import type { NewInviteLink } from "#/api/generated/types.gen";
import { CopyButton } from "#/components/copy-button";
import { BackToUsers } from "#/components/server/subusers/back-link";
import {
	InviteLifetime,
	InviteUses,
} from "#/components/server/subusers/invite-limits";
import { SubuserForm } from "#/components/server/subusers/subuser-form";
import { useMyServer } from "#/components/server/use-server";
import { buttonVariants } from "#/components/ui/button";
import { Card } from "#/components/ui/card";
import { Input } from "#/components/ui/input";
import { formatDateTime } from "#/lib/format";

export const Route = createFileRoute("/_app/server/$server/users/invite")({
	component: NewInvitePage,
});

function NewInvitePage() {
	const { t } = useTranslation();
	const server = useMyServer();
	const queryClient = useQueryClient();
	const create = useMutation(createMyServerInviteMutation());
	const [uses, setUses] = useState(1);
	/** In minutes. */
	const [lifetime, setLifetime] = useState(7 * 24 * 60);
	const [link, setLink] = useState<NewInviteLink | null>(null);

	return (
		<div className="flex flex-col gap-4">
			<BackToUsers server={server} />
			<div>
				<h2 className="text-base font-semibold text-fg">
					{t(
						link
							? "server.users.invites.readyTitle"
							: "server.users.invites.newTitle",
					)}
				</h2>
				<p className="text-sm text-fg-muted">
					{link
						? t("server.users.invites.readyBody", {
								count: link.invite.max_uses,
								when: formatDateTime(link.invite.expires_at),
							})
						: t("server.users.invites.newBody")}
				</p>
			</div>
			{link ? (
				<Card className="flex max-w-2xl flex-col gap-4 p-4">
					<div className="flex items-center gap-2">
						<Input
							readOnly
							aria-label={t("server.users.invites.link")}
							className="font-mono text-xs"
							value={link.url}
							onFocus={(event) => event.target.select()}
						/>
						<CopyButton value={link.url} size="md" variant="primary" />
					</div>
					<p className="text-xs text-fg-muted">
						{t("server.users.invites.once")}
					</p>
					<Link
						to="/server/$server/users"
						params={{ server: server.short_id }}
						className={buttonVariants({
							variant: "secondary",
							className: "w-fit",
						})}
					>
						{t("server.users.invites.done")}
					</Link>
				</Card>
			) : (
				<SubuserForm
					server={server}
					initial={{ email: "", permissions: [] }}
					askEmail={false}
					submitLabel={t("server.users.invites.create")}
					onSubmit={async ({ permissions }) => {
						const path = { server: server.uuid };
						const created = await create.mutateAsync({
							path,
							body: {
								permissions,
								max_uses: uses,
								expires_in_minutes: lifetime,
							},
						});
						await queryClient.invalidateQueries({
							queryKey: listMyServerInvitesQueryKey({ path }),
						});
						setLink(created);
						window.scrollTo({ top: 0 });
					}}
				>
					{(errors) => (
						<div className="grid max-w-lg items-start gap-3 sm:grid-cols-2">
							<InviteUses
								value={uses}
								error={errors.message("max_uses")}
								onChange={(next) => {
									setUses(next);
									errors.clear("max_uses");
								}}
							/>
							<InviteLifetime
								value={lifetime}
								error={errors.message("expires_in_minutes")}
								onChange={(next) => {
									setLifetime(next);
									errors.clear("expires_in_minutes");
								}}
							/>
						</div>
					)}
				</SubuserForm>
			)}
		</div>
	);
}
