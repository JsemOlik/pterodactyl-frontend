import {
	useMutation,
	useQueryClient,
	useSuspenseQuery,
} from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { KeyRound, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
	createApiKeyMutation,
	deleteApiKeyMutation,
	listApiKeysOptions,
	listApiKeysQueryKey,
} from "#/api/generated/@tanstack/react-query.gen";
import type { ApiKeyResource } from "#/api/generated/types.gen";
import { ConfirmDialog } from "#/components/confirm-dialog";
import { CopyButton } from "#/components/copy-button";
import {
	describedBy,
	FormField,
	useServerErrors,
} from "#/components/form/field";
import { EmptyState, Page, PageHeader } from "#/components/shell/page";
import { Badge } from "#/components/ui/badge";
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
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
} from "#/components/ui/select";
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
import { formatDate, formatRelative } from "#/lib/format";

export const Route = createFileRoute("/_app/account/api-keys")({
	// Query owns the cache; the loader only warms it before the page renders.
	loader: async ({ context }) => {
		await context.queryClient.ensureQueryData(listApiKeysOptions());
	},
	component: ApiKeysPage,
});

function ApiKeysPage() {
	const { t } = useTranslation();
	const { data: keys } = useSuspenseQuery(listApiKeysOptions());
	const [creating, setCreating] = useState(false);
	const [revoking, setRevoking] = useState<ApiKeyResource | null>(null);
	const queryClient = useQueryClient();
	const revoke = useMutation({
		...deleteApiKeyMutation(),
		onSuccess: () => {
			toast.success(t("account.apiKeys.revokedToast"));
			return queryClient.invalidateQueries({ queryKey: listApiKeysQueryKey() });
		},
	});

	const createButton = (
		<Button variant="primary" onClick={() => setCreating(true)}>
			<Plus />
			{t("account.apiKeys.create")}
		</Button>
	);

	return (
		<Page className="max-w-5xl 2xl:max-w-6xl">
			<PageHeader
				title={t("account.apiKeys.title")}
				description={t("account.apiKeys.description")}
				actions={keys.length > 0 ? createButton : null}
			/>
			{keys.length === 0 ? (
				<EmptyState
					icon={<KeyRound />}
					title={t("account.apiKeys.emptyTitle")}
					action={createButton}
				>
					{t("account.apiKeys.emptyBody")}
				</EmptyState>
			) : (
				<Card>
					<Table>
						<TableHeader>
							<TableRow>
								<TableHead>{t("account.apiKeys.identifier")}</TableHead>
								<TableHead>{t("account.apiKeys.descriptionLabel")}</TableHead>
								<TableHead>{t("account.apiKeys.allowedIps")}</TableHead>
								<TableHead>{t("account.apiKeys.lastUsed")}</TableHead>
								<TableHead>{t("account.apiKeys.expires")}</TableHead>
								<TableHead className="w-0" />
							</TableRow>
						</TableHeader>
						<TableBody>
							{keys.map((key) => (
								<TableRow key={key.identifier}>
									<TableCell className="font-mono text-xs">
										{key.identifier}
									</TableCell>
									<TableCell className="max-w-56 truncate">
										{key.description}
									</TableCell>
									<TableCell className="text-xs text-fg-muted">
										{key.allowed_ips.length > 0
											? key.allowed_ips.join(", ")
											: t("account.apiKeys.anyIp")}
									</TableCell>
									<TableCell className="text-fg-muted">
										{key.last_used_at
											? formatRelative(key.last_used_at)
											: t("account.apiKeys.neverUsed")}
									</TableCell>
									<TableCell className="text-fg-muted">
										<Expiry value={key.expires_at} />
									</TableCell>
									<TableCell>
										<Button
											variant="ghost"
											size="icon-sm"
											aria-label={t("account.apiKeys.revoke")}
											onClick={() => setRevoking(key)}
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

			<DialogPresence value={creating}>
				{() => <CreateKeyDialog onClose={() => setCreating(false)} />}
			</DialogPresence>
			<ConfirmDialog
				open={revoking !== null}
				onOpenChange={(open) => !open && setRevoking(null)}
				title={t("account.apiKeys.revokeTitle", {
					identifier: revoking?.identifier ?? "",
				})}
				description={t("account.apiKeys.revokeBody")}
				confirmLabel={t("account.apiKeys.revoke")}
				pending={revoke.isPending}
				onConfirm={() =>
					revoking
						? revoke.mutateAsync({ path: { identifier: revoking.identifier } })
						: Promise.resolve()
				}
			/>
		</Page>
	);
}

function Expiry({ value }: { value?: string | null }) {
	const { t } = useTranslation();
	if (!value) return <>{t("common.never")}</>;
	if (new Date(value) <= new Date()) {
		return <Badge variant="danger">{t("account.apiKeys.expired")}</Badge>;
	}
	return <>{formatDate(value)}</>;
}

const expiryOptions = ["never", "30", "90", "365"] as const;
type ExpiryOption = (typeof expiryOptions)[number];

function expiresAt(option: ExpiryOption): string | undefined {
	if (option === "never") return undefined;
	return new Date(
		Date.now() + Number(option) * 24 * 60 * 60 * 1000,
	).toISOString();
}

function CreateKeyDialog({ onClose }: { onClose: () => void }) {
	const { t } = useTranslation();
	const queryClient = useQueryClient();
	const [description, setDescription] = useState("");
	const [allowedIps, setAllowedIps] = useState("");
	const [expiry, setExpiry] = useState<ExpiryOption>("never");
	const [token, setToken] = useState<string | null>(null);
	const errors = useServerErrors();
	const create = useMutation(createApiKeyMutation());
	const items = expiryOptions.map((value) => ({
		value,
		label:
			value === "never"
				? t("account.apiKeys.never")
				: t("account.apiKeys.days", { count: Number(value) }),
	}));

	if (token) {
		return (
			<Dialog open onOpenChange={() => {}}>
				<DialogContent showClose={false}>
					<DialogHeader>
						<DialogTitle>{t("account.apiKeys.createdTitle")}</DialogTitle>
						<DialogDescription>
							{t("account.apiKeys.createdBody")}
						</DialogDescription>
					</DialogHeader>
					<DialogBody className="flex flex-col gap-3">
						<code className="rounded-lg border border-border bg-surface-sunken p-3 font-mono text-sm break-all">
							{token}
						</code>
						<div>
							<CopyButton value={token} />
						</div>
					</DialogBody>
					<DialogFooter>
						<Button variant="primary" onClick={onClose}>
							{t("account.apiKeys.done")}
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		);
	}

	return (
		<Dialog open onOpenChange={(open) => !open && onClose()}>
			<DialogContent>
				<form
					noValidate
					onSubmit={async (event) => {
						event.preventDefault();
						errors.clear();
						try {
							const created = await create.mutateAsync({
								body: {
									description,
									allowed_ips: allowedIps
										.split(/[\s,]+/)
										.map((entry) => entry.trim())
										.filter(Boolean),
									expires_at: expiresAt(expiry),
								},
							});
							await queryClient.invalidateQueries({
								queryKey: listApiKeysQueryKey(),
							});
							setToken(created.token);
						} catch (error) {
							if (!errors.capture(error)) throw error;
						}
					}}
				>
					<DialogHeader>
						<DialogTitle>{t("account.apiKeys.createTitle")}</DialogTitle>
						<DialogDescription>
							{t("account.apiKeys.description")}
						</DialogDescription>
					</DialogHeader>
					<DialogBody className="flex flex-col gap-4">
						<FormField
							label={t("account.apiKeys.descriptionLabel")}
							htmlFor="key_description"
							error={errors.message("description")}
						>
							<Input
								{...describedBy(
									"key_description",
									errors.message("description"),
								)}
								autoFocus
								placeholder={t("account.apiKeys.descriptionPlaceholder")}
								value={description}
								onChange={(e) => setDescription(e.target.value)}
							/>
						</FormField>
						<FormField
							label={t("account.apiKeys.allowedIps")}
							htmlFor="allowed_ips"
							error={errors.message("allowed_ips")}
							hint={t("account.apiKeys.allowedIpsHint")}
						>
							<Textarea
								{...describedBy(
									"allowed_ips",
									errors.message("allowed_ips"),
									true,
								)}
								rows={3}
								spellCheck={false}
								placeholder={"203.0.113.7\n10.0.0.0/8"}
								className="font-mono text-xs"
								value={allowedIps}
								onChange={(e) => setAllowedIps(e.target.value)}
							/>
						</FormField>
						<FormField
							label={t("account.apiKeys.expires")}
							htmlFor="expires_at"
							error={errors.message("expires_at")}
						>
							<Select
								items={items}
								value={expiry}
								onValueChange={(value) => setExpiry(value as ExpiryOption)}
							>
								<SelectTrigger id="expires_at" className="h-8" />
								<SelectContent>
									{items.map((item) => (
										<SelectItem key={item.value} value={item.value}>
											{item.label}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</FormField>
					</DialogBody>
					<DialogFooter>
						<Button type="button" variant="ghost" onClick={onClose}>
							{t("common.cancel")}
						</Button>
						<Button
							type="submit"
							variant="primary"
							disabled={create.isPending || description.trim() === ""}
						>
							{t("account.apiKeys.create")}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
