import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
	listMyServersQueryKey,
	reinstallMyServerMutation,
	renameMyServerMutation,
} from "#/api/generated/@tanstack/react-query.gen";
import type { MyServer } from "#/api/generated/types.gen";
import { useAccount } from "#/api/use-account";
import { SettingsSection } from "#/components/account/section";
import { ConfirmDialog } from "#/components/confirm-dialog";
import { CopyButton } from "#/components/copy-button";
import {
	describedBy,
	FormField,
	useServerErrors,
} from "#/components/form/field";
import { can } from "#/components/server/status";
import { useMyServer, useStoreMyServer } from "#/components/server/use-server";
import { Button } from "#/components/ui/button";
import { Input } from "#/components/ui/input";
import { Textarea } from "#/components/ui/textarea";
import { toast } from "#/components/ui/toaster";

export const Route = createFileRoute("/_app/server/$server/settings")({
	component: SettingsPage,
});

function SettingsPage() {
	const server = useMyServer();
	return (
		<div className="flex flex-col gap-6">
			{can(server, "settings.rename") ? (
				<RenameForm
					key={`${server.name}\n${server.description}`}
					server={server}
				/>
			) : null}
			<Sftp server={server} />
			{can(server, "settings.reinstall") ? <Reinstall server={server} /> : null}
		</div>
	);
}

function RenameForm({ server }: { server: MyServer }) {
	const { t } = useTranslation();
	const queryClient = useQueryClient();
	const store = useStoreMyServer();
	const rename = useMutation(renameMyServerMutation());
	const errors = useServerErrors();
	const [name, setName] = useState(server.name);
	const [description, setDescription] = useState(server.description);

	return (
		<form
			noValidate
			onSubmit={async (event) => {
				event.preventDefault();
				errors.clear();
				try {
					store(
						await rename.mutateAsync({
							path: { server: server.uuid },
							body: { name, description },
						}),
					);
					await queryClient.invalidateQueries({
						queryKey: listMyServersQueryKey(),
					});
					toast.success(t("server.settings.renamed"));
				} catch (caught) {
					if (!errors.capture(caught)) throw caught;
				}
			}}
		>
			<SettingsSection
				title={t("server.settings.details")}
				description={t("server.settings.detailsBody")}
			>
				<div className="flex flex-col gap-4">
					<FormField
						label={t("server.settings.name")}
						htmlFor="name"
						error={errors.message("name")}
					>
						<Input
							{...describedBy("name", errors.message("name"))}
							value={name}
							maxLength={191}
							onChange={(event) => setName(event.target.value)}
						/>
					</FormField>
					<FormField
						label={t("server.settings.description")}
						htmlFor="description"
						error={errors.message("description")}
					>
						<Textarea
							{...describedBy("description", errors.message("description"))}
							rows={2}
							value={description}
							onChange={(event) => setDescription(event.target.value)}
						/>
					</FormField>
					<div className="flex justify-end">
						<Button
							type="submit"
							variant="primary"
							disabled={
								rename.isPending ||
								name.trim() === "" ||
								(name === server.name && description === server.description)
							}
						>
							{t("common.save")}
						</Button>
					</div>
				</div>
			</SettingsSection>
		</form>
	);
}

function Sftp({ server }: { server: MyServer }) {
	const { t } = useTranslation();
	const account = useAccount();
	const address = `sftp://${server.sftp.host}:${server.sftp.port}`;
	const username = `${account.username}.${server.short_id}`;

	return (
		<SettingsSection
			title={t("server.settings.sftp")}
			description={t("server.settings.sftpBody")}
		>
			<dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-[auto_1fr]">
				<dt className="text-fg-muted">{t("server.settings.sftpAddress")}</dt>
				<dd className="flex min-w-0 items-center gap-1">
					<code className="truncate font-mono text-xs">{address}</code>
					<CopyButton value={address} iconOnly variant="ghost" size="icon-sm" />
				</dd>
				<dt className="text-fg-muted">{t("server.settings.sftpUsername")}</dt>
				<dd className="flex min-w-0 items-center gap-1">
					<code className="truncate font-mono text-xs">{username}</code>
					<CopyButton
						value={username}
						iconOnly
						variant="ghost"
						size="icon-sm"
					/>
				</dd>
			</dl>
			<p className="mt-3 text-xs text-fg-subtle">
				{t("server.settings.sftpPassword")}
			</p>
		</SettingsSection>
	);
}

function Reinstall({ server }: { server: MyServer }) {
	const { t } = useTranslation();
	const store = useStoreMyServer();
	const [confirming, setConfirming] = useState(false);
	const reinstall = useMutation({
		...reinstallMyServerMutation(),
		onSuccess: (saved) => {
			store(saved);
			toast.success(t("server.settings.reinstalling"));
		},
	});

	return (
		<SettingsSection
			title={t("server.settings.reinstall")}
			description={t("server.settings.reinstallBody")}
		>
			<Button variant="danger" onClick={() => setConfirming(true)}>
				{t("server.settings.reinstall")}
			</Button>
			<ConfirmDialog
				open={confirming}
				onOpenChange={setConfirming}
				title={t("server.settings.reinstallConfirmTitle")}
				description={t("server.settings.reinstallConfirmBody")}
				confirmLabel={t("server.settings.reinstall")}
				pending={reinstall.isPending}
				onConfirm={() =>
					reinstall.mutateAsync({ path: { server: server.uuid } })
				}
			/>
		</SettingsSection>
	);
}
