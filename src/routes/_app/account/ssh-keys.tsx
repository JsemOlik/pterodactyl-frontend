import {
	useMutation,
	useQueryClient,
	useSuspenseQuery,
} from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { KeySquare, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
	createSshKeyMutation,
	deleteSshKeyMutation,
	listSshKeysOptions,
	listSshKeysQueryKey,
} from "#/api/generated/@tanstack/react-query.gen";
import type { SshKeyResource } from "#/api/generated/types.gen";
import { ConfirmDialog } from "#/components/confirm-dialog";
import {
	describedBy,
	FormField,
	useServerErrors,
} from "#/components/form/field";
import { EmptyState, Page, PageHeader } from "#/components/shell/page";
import { Button } from "#/components/ui/button";
import { Card } from "#/components/ui/card";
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
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "#/components/ui/table";
import { Textarea } from "#/components/ui/textarea";
import { toast } from "#/components/ui/toaster";
import { formatDate } from "#/lib/format";

export const Route = createFileRoute("/_app/account/ssh-keys")({
	// Query owns the cache; the loader only warms it before the page renders.
	loader: async ({ context }) => {
		await context.queryClient.ensureQueryData(listSshKeysOptions());
	},
	component: SshKeysPage,
});

function SshKeysPage() {
	const { t } = useTranslation();
	const { data: keys } = useSuspenseQuery(listSshKeysOptions());
	const [adding, setAdding] = useState(false);
	const [removing, setRemoving] = useState<SshKeyResource | null>(null);
	const queryClient = useQueryClient();
	const remove = useMutation({
		...deleteSshKeyMutation(),
		onSuccess: () => {
			toast.success(t("account.sshKeys.removedToast"));
			return queryClient.invalidateQueries({ queryKey: listSshKeysQueryKey() });
		},
	});

	const addButton = (
		<Button variant="primary" onClick={() => setAdding(true)}>
			<Plus />
			{t("account.sshKeys.add")}
		</Button>
	);

	return (
		<Page className="max-w-4xl">
			<PageHeader
				title={t("account.sshKeys.title")}
				description={t("account.sshKeys.description")}
				actions={keys.length > 0 ? addButton : null}
			/>
			{keys.length === 0 ? (
				<EmptyState
					icon={<KeySquare />}
					title={t("account.sshKeys.emptyTitle")}
					action={addButton}
				>
					{t("account.sshKeys.emptyBody")}
				</EmptyState>
			) : (
				<Card>
					<Table>
						<TableHeader>
							<TableRow>
								<TableHead>{t("account.sshKeys.name")}</TableHead>
								<TableHead>{t("account.sshKeys.fingerprint")}</TableHead>
								<TableHead>{t("account.sshKeys.added")}</TableHead>
								<TableHead className="w-0" />
							</TableRow>
						</TableHeader>
						<TableBody>
							{keys.map((key) => (
								<TableRow key={key.id}>
									<TableCell className="font-medium">{key.name}</TableCell>
									<TableCell className="font-mono text-xs text-fg-muted">
										{key.fingerprint}
									</TableCell>
									<TableCell className="text-fg-muted">
										{formatDate(key.created_at)}
									</TableCell>
									<TableCell>
										<Button
											variant="ghost"
											size="icon-sm"
											aria-label={t("account.sshKeys.remove")}
											onClick={() => setRemoving(key)}
										>
											<Trash2 />
										</Button>
									</TableCell>
								</TableRow>
							))}
						</TableBody>
					</Table>
				</Card>
			)}

			<DialogPresence value={adding}>
				{() => <AddKeyDialog onClose={() => setAdding(false)} />}
			</DialogPresence>
			<ConfirmDialog
				open={removing !== null}
				onOpenChange={(open) => !open && setRemoving(null)}
				title={t("account.sshKeys.removeTitle", { name: removing?.name ?? "" })}
				description={t("account.sshKeys.removeBody")}
				confirmLabel={t("account.sshKeys.remove")}
				pending={remove.isPending}
				onConfirm={() =>
					removing
						? remove.mutateAsync({ path: { id: removing.id } })
						: Promise.resolve()
				}
			/>
		</Page>
	);
}

function AddKeyDialog({ onClose }: { onClose: () => void }) {
	const { t } = useTranslation();
	const queryClient = useQueryClient();
	const [name, setName] = useState("");
	const [publicKey, setPublicKey] = useState("");
	const errors = useServerErrors();
	const create = useMutation(createSshKeyMutation());

	return (
		<Dialog open onOpenChange={(open) => !open && onClose()}>
			<DialogContent>
				<form
					noValidate
					onSubmit={async (event) => {
						event.preventDefault();
						errors.clear();
						try {
							await create.mutateAsync({
								body: { name, public_key: publicKey },
							});
							await queryClient.invalidateQueries({
								queryKey: listSshKeysQueryKey(),
							});
							toast.success(t("account.sshKeys.addedToast"));
							onClose();
						} catch (error) {
							if (!errors.capture(error)) throw error;
						}
					}}
				>
					<DialogHeader>
						<DialogTitle>{t("account.sshKeys.addTitle")}</DialogTitle>
						<DialogDescription>
							{t("account.sshKeys.addBody")}
						</DialogDescription>
					</DialogHeader>
					<DialogBody className="flex flex-col gap-4">
						<FormField
							label={t("account.sshKeys.name")}
							htmlFor="key_name"
							error={errors.message("name")}
						>
							<Input
								{...describedBy("key_name", errors.message("name"))}
								autoFocus
								placeholder={t("account.sshKeys.namePlaceholder")}
								value={name}
								onChange={(e) => setName(e.target.value)}
							/>
						</FormField>
						<FormField
							label={t("account.sshKeys.publicKey")}
							htmlFor="public_key"
							error={errors.message("public_key")}
						>
							<Textarea
								{...describedBy("public_key", errors.message("public_key"))}
								rows={5}
								spellCheck={false}
								placeholder="ssh-ed25519 AAAA…"
								className="font-mono text-xs break-all"
								value={publicKey}
								onChange={(e) => setPublicKey(e.target.value)}
							/>
						</FormField>
					</DialogBody>
					<DialogFooter>
						<Button type="button" variant="ghost" onClick={onClose}>
							{t("common.cancel")}
						</Button>
						<Button
							type="submit"
							variant="primary"
							disabled={
								create.isPending ||
								name.trim() === "" ||
								publicKey.trim() === ""
							}
						>
							{t("account.sshKeys.add")}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
