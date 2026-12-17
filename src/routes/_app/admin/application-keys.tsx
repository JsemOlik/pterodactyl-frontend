import {
	useMutation,
	useQueryClient,
	useSuspenseQuery,
} from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Plug, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
	createApplicationKeyMutation,
	deleteApplicationKeyMutation,
	listApplicationKeysOptions,
	listApplicationKeysQueryKey,
} from "#/api/generated/@tanstack/react-query.gen";
import type {
	Access,
	ApplicationKeyResource,
	Scopes,
} from "#/api/generated/types.gen";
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
import { formatRelative } from "#/lib/format";
import { cn } from "#/lib/utils";

export const Route = createFileRoute("/_app/admin/application-keys")({
	loader: async ({ context }) => {
		await context.queryClient.ensureQueryData(listApplicationKeysOptions());
	},
	component: ApplicationKeysPage,
});

const resources = [
	"servers",
	"nodes",
	"allocations",
	"users",
	"locations",
	"eggs",
	"database_hosts",
	"server_databases",
] as const satisfies readonly (keyof Scopes)[];

const levels: Access[] = ["none", "read", "write"];

function ApplicationKeysPage() {
	const { t } = useTranslation();
	const { data: keys } = useSuspenseQuery(listApplicationKeysOptions());
	const [creating, setCreating] = useState(false);
	const [revoking, setRevoking] = useState<ApplicationKeyResource | null>(null);
	const queryClient = useQueryClient();
	const revoke = useMutation({
		...deleteApplicationKeyMutation(),
		onSuccess: () => {
			toast.success(t("admin.applicationKeys.revokedToast"));
			return queryClient.invalidateQueries({
				queryKey: listApplicationKeysQueryKey(),
			});
		},
	});

	const createButton = (
		<Button variant="primary" onClick={() => setCreating(true)}>
			<Plus />
			{t("admin.applicationKeys.create")}
		</Button>
	);

	return (
		<Page className="max-w-5xl">
			<PageHeader
				title={t("admin.applicationKeys.title")}
				description={t("admin.applicationKeys.description")}
				actions={keys.length > 0 ? createButton : null}
			/>
			{keys.length === 0 ? (
				<EmptyState
					icon={<Plug />}
					title={t("admin.applicationKeys.emptyTitle")}
					action={createButton}
				>
					{t("admin.applicationKeys.emptyBody")}
				</EmptyState>
			) : (
				<Card>
					<Table>
						<TableHeader>
							<TableRow>
								<TableHead>{t("admin.applicationKeys.identifier")}</TableHead>
								<TableHead>
									{t("admin.applicationKeys.descriptionLabel")}
								</TableHead>
								<TableHead>{t("admin.applicationKeys.access")}</TableHead>
								<TableHead>{t("admin.applicationKeys.createdBy")}</TableHead>
								<TableHead>{t("admin.applicationKeys.lastUsed")}</TableHead>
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
									<TableCell>
										<AccessSummary scopes={key.scopes} />
									</TableCell>
									<TableCell className="text-fg-muted">
										{key.owner.username}
									</TableCell>
									<TableCell className="text-fg-muted">
										{key.last_used_at
											? formatRelative(key.last_used_at)
											: t("admin.applicationKeys.neverUsed")}
									</TableCell>
									<TableCell>
										<Button
											variant="ghost"
											size="icon-sm"
											aria-label={t("admin.applicationKeys.revoke")}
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

			{creating ? <CreateKeyDialog onClose={() => setCreating(false)} /> : null}
			<ConfirmDialog
				open={revoking !== null}
				onOpenChange={(open) => !open && setRevoking(null)}
				title={t("admin.applicationKeys.revokeTitle", {
					identifier: revoking?.identifier ?? "",
				})}
				description={t("admin.applicationKeys.revokeBody")}
				confirmLabel={t("admin.applicationKeys.revoke")}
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

/** "Full access", "Read only", or how many resources the key may change and read. */
function AccessSummary({ scopes }: { scopes: Scopes }) {
	const { t } = useTranslation();
	const values = resources.map((resource) => scopes[resource] ?? "none");
	if (values.every((value) => value === "write")) {
		return <Badge variant="warning">{t("admin.applicationKeys.full")}</Badge>;
	}
	if (values.every((value) => value === "read")) {
		return <Badge>{t("admin.applicationKeys.readOnly")}</Badge>;
	}
	const count = (access: Access) =>
		values.filter((value) => value === access).length;
	const parts = [
		count("write") > 0 &&
			t("admin.applicationKeys.writes", { count: count("write") }),
		count("read") > 0 &&
			t("admin.applicationKeys.reads", { count: count("read") }),
	].filter(Boolean);
	return (
		<span className="text-fg-muted">
			{parts.length > 0
				? parts.join(" · ")
				: t("admin.applicationKeys.noAccess")}
		</span>
	);
}

function CreateKeyDialog({ onClose }: { onClose: () => void }) {
	const { t } = useTranslation();
	const queryClient = useQueryClient();
	const [description, setDescription] = useState("");
	const [allowedIps, setAllowedIps] = useState("");
	const [scopes, setScopes] = useState<Scopes>(() => ({
		servers: "read",
		nodes: "read",
		allocations: "read",
		users: "read",
		locations: "read",
		eggs: "read",
		database_hosts: "read",
		server_databases: "read",
	}));
	const [token, setToken] = useState<string | null>(null);
	const errors = useServerErrors();
	const create = useMutation(createApplicationKeyMutation());
	const setAll = (access: Access) =>
		setScopes(
			Object.fromEntries(
				resources.map((resource) => [resource, access]),
			) as Scopes,
		);

	if (token) {
		return (
			<Dialog open onOpenChange={() => {}}>
				<DialogContent showClose={false}>
					<DialogHeader>
						<DialogTitle>{t("admin.applicationKeys.createdTitle")}</DialogTitle>
						<DialogDescription>
							{t("admin.applicationKeys.createdBody")}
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
							{t("admin.applicationKeys.done")}
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		);
	}

	return (
		<Dialog open onOpenChange={(open) => !open && onClose()}>
			<DialogContent className="w-[min(36rem,calc(100vw-2rem))]">
				<form
					noValidate
					className="flex min-h-0 flex-col"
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
									scopes,
								},
							});
							await queryClient.invalidateQueries({
								queryKey: listApplicationKeysQueryKey(),
							});
							setToken(created.token);
						} catch (error) {
							if (!errors.capture(error)) throw error;
						}
					}}
				>
					<DialogHeader>
						<DialogTitle>{t("admin.applicationKeys.createTitle")}</DialogTitle>
						<DialogDescription>
							{t("admin.applicationKeys.createBody")}
						</DialogDescription>
					</DialogHeader>
					<DialogBody className="flex flex-col gap-4">
						<FormField
							label={t("admin.applicationKeys.descriptionLabel")}
							htmlFor="key_description"
							error={errors.message("description")}
						>
							<Input
								{...describedBy(
									"key_description",
									errors.message("description"),
								)}
								autoFocus
								placeholder={t("admin.applicationKeys.descriptionPlaceholder")}
								value={description}
								onChange={(e) => setDescription(e.target.value)}
							/>
						</FormField>
						<fieldset className="flex flex-col gap-2">
							<div className="flex items-center justify-between gap-3">
								<legend className="text-sm font-medium">
									{t("admin.applicationKeys.permissions")}
								</legend>
								<div className="flex gap-1">
									{levels.map((level) => (
										<Button
											key={level}
											type="button"
											variant="ghost"
											size="sm"
											onClick={() => setAll(level)}
										>
											{t(`admin.applicationKeys.all.${level}`)}
										</Button>
									))}
								</div>
							</div>
							<div className="divide-y divide-border rounded-lg border border-border">
								{resources.map((resource) => (
									<div
										key={resource}
										className="flex items-center justify-between gap-3 px-3 py-2"
									>
										<span className="text-sm" id={`scope_${resource}`}>
											{t(`admin.applicationKeys.resources.${resource}`)}
										</span>
										<AccessPicker
											name={`scope_${resource}_access`}
											labelledBy={`scope_${resource}`}
											value={scopes[resource] ?? "none"}
											onChange={(access) =>
												setScopes((current) => ({
													...current,
													[resource]: access,
												}))
											}
										/>
									</div>
								))}
							</div>
						</fieldset>
						<FormField
							label={t("admin.applicationKeys.allowedIps")}
							htmlFor="allowed_ips"
							error={errors.message("allowed_ips")}
							hint={t("admin.applicationKeys.allowedIpsHint")}
						>
							<Textarea
								{...describedBy(
									"allowed_ips",
									errors.message("allowed_ips"),
									true,
								)}
								rows={2}
								spellCheck={false}
								placeholder={"203.0.113.7\n10.0.0.0/8"}
								className="font-mono text-xs"
								value={allowedIps}
								onChange={(e) => setAllowedIps(e.target.value)}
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
							disabled={create.isPending || description.trim() === ""}
						>
							{t("admin.applicationKeys.create")}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}

/** None, read or write, as a row of three radio buttons. */
function AccessPicker({
	name,
	value,
	onChange,
	labelledBy,
}: {
	name: string;
	value: Access;
	onChange: (value: Access) => void;
	labelledBy: string;
}) {
	const { t } = useTranslation();
	return (
		<fieldset
			aria-labelledby={labelledBy}
			className="inline-flex rounded-md border border-border p-0.5"
		>
			{levels.map((level) => (
				<label
					key={level}
					className={cn(
						"cursor-pointer rounded px-2.5 py-1 text-xs font-medium text-fg-muted transition-colors hover:text-fg has-focus-visible:outline-2 has-focus-visible:outline-ring",
						value === level &&
							(level === "write"
								? "bg-warning-soft text-warning-soft-fg"
								: "bg-active text-fg"),
					)}
				>
					<input
						type="radio"
						className="sr-only"
						name={name}
						value={level}
						checked={value === level}
						onChange={() => onChange(level)}
					/>
					{t(`admin.applicationKeys.levels.${level}`)}
				</label>
			))}
		</fieldset>
	);
}
