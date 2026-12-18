import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Trash2, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
	deleteServerIconMutation,
	listMyServersQueryKey,
	reinstallMyServerMutation,
	renameMyServerMutation,
	uploadServerIconMutation,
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
import { ServerIcon } from "#/components/server/server-icon";
import { can } from "#/components/server/status";
import { useMyServer, useStoreMyServer } from "#/components/server/use-server";
import { Button } from "#/components/ui/button";
import { Input } from "#/components/ui/input";
import { Textarea } from "#/components/ui/textarea";
import { toast } from "#/components/ui/toaster";
import { MAX_ICON_BYTES, squareIcon } from "#/lib/square-image";

export const Route = createFileRoute("/_app/server/$server/settings")({
	component: SettingsPage,
});

function SettingsPage() {
	const server = useMyServer();
	return (
		<div className="flex flex-col gap-6">
			{can(server, "settings.rename") ? (
				<>
					<RenameForm
						key={`${server.name}\n${server.description}`}
						server={server}
					/>
					<IconForm server={server} />
				</>
			) : null}
			{server.capabilities.includes("sftp") && can(server, "file.sftp") ? (
				<Sftp server={server} />
			) : null}
			{can(server, "settings.reinstall") ? <Reinstall server={server} /> : null}
		</div>
	);
}

function IconForm({ server }: { server: MyServer }) {
	const { t } = useTranslation();
	const queryClient = useQueryClient();
	const store = useStoreMyServer();
	const input = useRef<HTMLInputElement>(null);
	const errors = useServerErrors();
	const [problem, setProblem] = useState<string | null>(null);
	const upload = useMutation(uploadServerIconMutation());
	const remove = useMutation(deleteServerIconMutation());
	const pending = upload.isPending || remove.isPending;

	const saved = async (next: MyServer, message: string) => {
		store(next);
		await queryClient.invalidateQueries({ queryKey: listMyServersQueryKey() });
		toast.success(message);
	};

	return (
		<SettingsSection
			title={t("server.settings.icon")}
			description={t("server.settings.iconBody")}
		>
			<div className="flex flex-col gap-3">
				<div className="flex items-center gap-4">
					<ServerIcon server={server} className="size-16 text-2xl" />
					<div className="flex flex-wrap gap-2">
						<input
							ref={input}
							type="file"
							className="sr-only"
							tabIndex={-1}
							aria-hidden
							accept="image/png,image/jpeg,image/webp,image/gif"
							onChange={async (event) => {
								const file = event.target.files?.[0];
								event.target.value = "";
								if (!file) return;
								errors.clear();
								setProblem(null);
								let icon: File;
								try {
									icon = await squareIcon(file);
								} catch {
									setProblem(t("server.settings.iconUnreadable"));
									return;
								}
								if (icon.size > MAX_ICON_BYTES) {
									setProblem(t("server.settings.iconTooLarge"));
									return;
								}
								try {
									await saved(
										await upload.mutateAsync({
											path: { server: server.uuid },
											body: { icon },
										}),
										t("server.settings.iconUploaded"),
									);
								} catch (caught) {
									if (!errors.capture(caught)) throw caught;
								}
							}}
						/>
						<Button
							type="button"
							variant="secondary"
							disabled={pending}
							onClick={() => input.current?.click()}
						>
							<Upload />
							{server.icon
								? t("server.settings.iconReplace")
								: t("server.settings.iconUpload")}
						</Button>
						{server.icon ? (
							<Button
								type="button"
								variant="ghost"
								disabled={pending}
								onClick={async () => {
									errors.clear();
									setProblem(null);
									await saved(
										await remove.mutateAsync({
											path: { server: server.uuid },
										}),
										t("server.settings.iconRemoved"),
									);
								}}
							>
								<Trash2 />
								{t("server.settings.iconRemove")}
							</Button>
						) : null}
					</div>
				</div>
				{problem || errors.message("icon") ? (
					<p role="alert" className="text-sm text-danger">
						{problem ?? errors.message("icon")}
					</p>
				) : null}
				<p className="text-xs text-fg-subtle">
					{t("server.settings.iconHint")}
				</p>
			</div>
		</SettingsSection>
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
