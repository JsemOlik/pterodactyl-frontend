import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { KeyRound, Plus } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
	createPasskeyMutation,
	deletePasskeyMutation,
	listPasskeysOptions,
	listPasskeysQueryKey,
	startPasskeyRegistrationMutation,
} from "#/api/generated/@tanstack/react-query.gen";
import type { PasskeyResource } from "#/api/generated/types.gen";
import { ConfirmDialog } from "#/components/confirm-dialog";
import {
	describedBy,
	FormField,
	useServerErrors,
} from "#/components/form/field";
import { Button } from "#/components/ui/button";
import {
	Dialog,
	DialogBody,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogPresence,
	DialogTitle,
} from "#/components/ui/dialog";
import { Input } from "#/components/ui/input";
import { toast } from "#/components/ui/toaster";
import { formatDate, formatRelative } from "#/lib/format";
import { createPasskey, passkeysSupported } from "#/lib/passkeys";
import { SettingsSection } from "./section";

/** The account's passkeys: add, list and remove. */
export function PasskeysSection() {
	const { t } = useTranslation();
	const queryClient = useQueryClient();
	const { data: passkeys } = useQuery(listPasskeysOptions());
	const [adding, setAdding] = useState(false);
	const [removing, setRemoving] = useState<PasskeyResource | null>(null);
	const remove = useMutation({
		...deletePasskeyMutation(),
		onSuccess: async () => {
			await queryClient.invalidateQueries({ queryKey: listPasskeysQueryKey() });
			toast.success(t("account.passkeys.removedToast"));
		},
	});
	const supported = passkeysSupported();

	return (
		<SettingsSection
			title={t("account.passkeys.title")}
			description={t("account.passkeys.description")}
		>
			<div className="flex flex-col gap-4">
				{passkeys && passkeys.length > 0 ? (
					<ul className="flex flex-col divide-y divide-border">
						{passkeys.map((passkey) => (
							<li
								key={passkey.id}
								className="flex items-center gap-3 py-2.5 first:pt-0"
							>
								<span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-surface-sunken text-fg-muted">
									<KeyRound className="size-4.5" />
								</span>
								<div className="min-w-0 flex-1">
									<p className="truncate text-sm font-medium text-fg">
										{passkey.name}
									</p>
									<p className="truncate text-xs text-fg-muted">
										{t("account.passkeys.added", {
											date: formatDate(passkey.created_at),
										})}
										{" · "}
										{passkey.last_used_at
											? t("account.passkeys.lastUsed", {
													when: formatRelative(passkey.last_used_at),
												})
											: t("account.passkeys.neverUsed")}
									</p>
								</div>
								<Button
									variant="ghost"
									size="sm"
									onClick={() => setRemoving(passkey)}
								>
									{t("account.passkeys.remove")}
								</Button>
							</li>
						))}
					</ul>
				) : passkeys ? (
					<div className="flex flex-col gap-0.5">
						<p className="text-sm font-medium text-fg">
							{t("account.passkeys.emptyTitle")}
						</p>
						<p className="text-sm text-fg-muted">
							{t("account.passkeys.emptyBody")}
						</p>
					</div>
				) : null}
				<div className="flex flex-wrap items-center justify-between gap-3">
					{supported ? null : (
						<p className="text-xs text-fg-subtle">
							{t("account.passkeys.unsupported")}
						</p>
					)}
					<Button
						variant="secondary"
						className="ml-auto"
						disabled={!supported}
						onClick={() => setAdding(true)}
					>
						<Plus />
						{t("account.passkeys.add")}
					</Button>
				</div>
			</div>

			<DialogPresence value={adding}>
				{() => <AddPasskeyDialog onClose={() => setAdding(false)} />}
			</DialogPresence>
			<ConfirmDialog
				open={removing !== null}
				onOpenChange={(open) => !open && setRemoving(null)}
				title={t("account.passkeys.removeTitle", {
					name: removing?.name ?? "",
				})}
				description={t("account.passkeys.removeBody")}
				confirmLabel={t("account.passkeys.remove")}
				pending={remove.isPending}
				onConfirm={() =>
					removing
						? remove.mutateAsync({ path: { id: removing.id } })
						: Promise.resolve()
				}
			/>
		</SettingsSection>
	);
}

function AddPasskeyDialog({ onClose }: { onClose: () => void }) {
	const { t } = useTranslation();
	const queryClient = useQueryClient();
	const [name, setName] = useState("");
	const [password, setPassword] = useState("");
	const [waiting, setWaiting] = useState(false);
	const errors = useServerErrors();
	const start = useMutation(startPasskeyRegistrationMutation());
	const create = useMutation(createPasskeyMutation());

	return (
		<Dialog open onOpenChange={(open) => !open && !waiting && onClose()}>
			<DialogContent>
				<form
					noValidate
					onSubmit={async (event) => {
						event.preventDefault();
						errors.clear();
						setWaiting(true);
						try {
							const options = await start.mutateAsync({ body: { password } });
							const credential = await createPasskey(
								options.public_key as Record<string, unknown>,
							);
							if (!credential) {
								toast.error(t("account.passkeys.cancelled"));
								return;
							}
							await create.mutateAsync({
								body: {
									name,
									credential: credential as Record<string, unknown>,
								},
							});
							await queryClient.invalidateQueries({
								queryKey: listPasskeysQueryKey(),
							});
							toast.success(t("account.passkeys.addedToast"));
							onClose();
						} catch (error) {
							if (!errors.capture(error)) throw error;
						} finally {
							setWaiting(false);
						}
					}}
				>
					<DialogHeader>
						<DialogTitle>{t("account.passkeys.addTitle")}</DialogTitle>
						<DialogDescription>
							{t("account.passkeys.addBody")}
						</DialogDescription>
					</DialogHeader>
					<DialogBody className="flex flex-col gap-4">
						<FormField
							label={t("account.passkeys.name")}
							htmlFor="passkey_name"
							error={errors.message("name")}
						>
							<Input
								{...describedBy("passkey_name", errors.message("name"))}
								autoFocus
								maxLength={191}
								placeholder={t("account.passkeys.namePlaceholder")}
								value={name}
								onChange={(e) => setName(e.target.value)}
							/>
						</FormField>
						<FormField
							label={t("account.passkeys.password")}
							htmlFor="passkey_password"
							error={errors.message("password")}
						>
							<Input
								{...describedBy("passkey_password", errors.message("password"))}
								type="password"
								autoComplete="current-password"
								value={password}
								onChange={(e) => setPassword(e.target.value)}
							/>
						</FormField>
						{errors.message("credential") ? (
							<p role="alert" className="text-sm text-danger">
								{errors.message("credential")}
							</p>
						) : null}
					</DialogBody>
					<DialogFooter>
						<Button
							type="button"
							variant="ghost"
							disabled={waiting}
							onClick={onClose}
						>
							{t("common.cancel")}
						</Button>
						<Button
							type="submit"
							variant="primary"
							disabled={waiting || name.trim() === "" || password === ""}
						>
							{t("account.passkeys.continue")}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
