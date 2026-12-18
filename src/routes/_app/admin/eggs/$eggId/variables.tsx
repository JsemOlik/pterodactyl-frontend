import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import {
	ArrowDown,
	ArrowUp,
	Pencil,
	Plus,
	Trash2,
	Variable,
} from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
	createEggVariableMutation,
	deleteEggVariableMutation,
	getEggQueryKey,
	reorderEggVariablesMutation,
	updateEggVariableMutation,
} from "#/api/generated/@tanstack/react-query.gen";
import type { EggVariableResource } from "#/api/generated/types.gen";
import { move } from "#/components/admin/egg-form";
import { Toggle } from "#/components/admin/toggle";
import { ConfirmDialog } from "#/components/confirm-dialog";
import {
	describedBy,
	FormField,
	useServerErrors,
} from "#/components/form/field";
import { EmptyState } from "#/components/shell/page";
import { Badge } from "#/components/ui/badge";
import { Button } from "#/components/ui/button";
import { Card } from "#/components/ui/card";
import {
	Dialog,
	DialogBody,
	DialogContent,
	DialogFooter,
	DialogHeader,
	DialogPresence,
	DialogTitle,
} from "#/components/ui/dialog";
import { Input } from "#/components/ui/input";
import { Textarea } from "#/components/ui/textarea";
import { toast } from "#/components/ui/toaster";
import { useEgg } from "./route";

export const Route = createFileRoute("/_app/admin/eggs/$eggId/variables")({
	component: EggVariables,
});

function EggVariables() {
	const { t } = useTranslation();
	const egg = useEgg();
	const queryClient = useQueryClient();
	const [editing, setEditing] = useState<EggVariableResource | "new" | null>(
		null,
	);
	const [deleting, setDeleting] = useState<EggVariableResource | null>(null);
	const eggKey = getEggQueryKey({ path: { egg: egg.id } });
	const refresh = () => queryClient.invalidateQueries({ queryKey: eggKey });
	const remove = useMutation({
		...deleteEggVariableMutation(),
		onSuccess: async () => {
			toast.success(t("admin.variables.deleted"));
			await refresh();
		},
	});
	const reorder = useMutation({
		...reorderEggVariablesMutation(),
		onSuccess: (variables) =>
			queryClient.setQueryData(eggKey, { ...egg, variables }),
	});
	const variables = egg.variables;
	const moveTo = (from: number, to: number) =>
		reorder.mutate({
			path: { egg: egg.id },
			body: { ids: move(variables, from, to).map((variable) => variable.id) },
		});

	const createButton = (
		<Button variant="primary" onClick={() => setEditing("new")}>
			<Plus />
			{t("admin.variables.create")}
		</Button>
	);

	return (
		<div className="flex flex-col gap-4">
			<div className="flex flex-wrap items-end justify-between gap-3">
				<p className="max-w-2xl text-sm text-fg-muted">
					{t("admin.variables.description")}
				</p>
				{variables.length > 0 ? createButton : null}
			</div>
			{variables.length === 0 ? (
				<EmptyState
					icon={<Variable />}
					title={t("admin.variables.emptyTitle")}
					action={createButton}
				>
					{t("admin.variables.emptyBody")}
				</EmptyState>
			) : (
				<div className="flex flex-col gap-2">
					{variables.map((variable, index) => (
						<Card key={variable.id} className="flex items-start gap-3 p-3">
							<div className="flex flex-col">
								<Button
									variant="ghost"
									size="icon-sm"
									aria-label={t("admin.variables.moveUp", {
										name: variable.name,
									})}
									disabled={index === 0 || reorder.isPending}
									onClick={() => moveTo(index, index - 1)}
								>
									<ArrowUp />
								</Button>
								<Button
									variant="ghost"
									size="icon-sm"
									aria-label={t("admin.variables.moveDown", {
										name: variable.name,
									})}
									disabled={index === variables.length - 1 || reorder.isPending}
									onClick={() => moveTo(index, index + 1)}
								>
									<ArrowDown />
								</Button>
							</div>
							<div className="flex min-w-0 flex-1 flex-col gap-1">
								<div className="flex flex-wrap items-center gap-2">
									<span className="text-sm font-medium text-fg">
										{variable.name}
									</span>
									<code className="rounded bg-surface-sunken px-1.5 py-0.5 font-mono text-xs text-fg-muted">
										{variable.env_variable}
									</code>
									{!variable.user_viewable ? (
										<Badge variant="outline">
											{t("admin.variables.hidden")}
										</Badge>
									) : variable.user_editable ? (
										<Badge variant="accent">
											{t("admin.variables.editableBadge")}
										</Badge>
									) : (
										<Badge>{t("admin.variables.readOnly")}</Badge>
									)}
								</div>
								{variable.description ? (
									<p className="text-sm text-fg-muted">
										{variable.description}
									</p>
								) : null}
								<dl className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-fg-subtle">
									<div className="flex gap-1">
										<dt>{t("admin.variables.default")}:</dt>
										<dd className="font-mono text-fg-muted">
											{variable.default_value || "—"}
										</dd>
									</div>
									{variable.rules ? (
										<div className="flex gap-1">
											<dt>{t("admin.variables.rules")}:</dt>
											<dd className="font-mono text-fg-muted">
												{variable.rules}
											</dd>
										</div>
									) : null}
								</dl>
							</div>
							<div className="flex gap-1">
								<Button
									variant="ghost"
									size="icon-sm"
									aria-label={t("common.edit")}
									onClick={() => setEditing(variable)}
								>
									<Pencil />
								</Button>
								<Button
									variant="ghost"
									size="icon-sm"
									aria-label={t("common.delete")}
									onClick={() => setDeleting(variable)}
								>
									<Trash2 />
								</Button>
							</div>
						</Card>
					))}
				</div>
			)}

			<DialogPresence value={editing}>
				{(editing) => (
					<VariableDialog
						eggId={egg.id}
						variable={editing === "new" ? null : editing}
						onClose={() => setEditing(null)}
						onSaved={refresh}
					/>
				)}
			</DialogPresence>
			<ConfirmDialog
				open={deleting !== null}
				onOpenChange={(open) => !open && setDeleting(null)}
				title={t("admin.variables.deleteTitle", { name: deleting?.name ?? "" })}
				description={t("admin.variables.deleteBody")}
				confirmLabel={t("common.delete")}
				pending={remove.isPending}
				onConfirm={() =>
					deleting
						? remove.mutateAsync({
								path: { egg: egg.id, egg_variable: deleting.id },
							})
						: Promise.resolve()
				}
			/>
		</div>
	);
}

function VariableDialog({
	eggId,
	variable,
	onClose,
	onSaved,
}: {
	eggId: number;
	variable: EggVariableResource | null;
	onClose: () => void;
	onSaved: () => Promise<unknown>;
}) {
	const { t } = useTranslation();
	const [input, setInput] = useState({
		name: variable?.name ?? "",
		description: variable?.description ?? "",
		env_variable: variable?.env_variable ?? "",
		default_value: variable?.default_value ?? "",
		rules: variable?.rules ?? "",
		user_viewable: variable?.user_viewable ?? true,
		user_editable: variable?.user_editable ?? false,
	});
	const errors = useServerErrors();
	const create = useMutation(createEggVariableMutation());
	const update = useMutation(updateEggVariableMutation());
	const set = <K extends keyof typeof input>(
		key: K,
		value: (typeof input)[K],
	) => {
		setInput((current) => ({ ...current, [key]: value }));
		errors.clear(key);
	};
	const text = (key: "name" | "env_variable" | "default_value" | "rules") => ({
		...describedBy(key, errors.message(key)),
		value: input[key],
		onChange: (event: React.ChangeEvent<HTMLInputElement>) =>
			set(key, event.target.value),
	});

	return (
		<Dialog open onOpenChange={(open) => !open && onClose()}>
			<DialogContent className="sm:max-w-lg">
				<form
					noValidate
					onSubmit={async (event) => {
						event.preventDefault();
						errors.clear();
						const body = {
							...input,
							env_variable: input.env_variable.trim().toUpperCase(),
							description: input.description || null,
							default_value: input.default_value || null,
							rules: input.rules || null,
						};
						try {
							if (variable) {
								await update.mutateAsync({
									path: { egg: eggId, egg_variable: variable.id },
									body,
								});
							} else {
								await create.mutateAsync({ path: { egg: eggId }, body });
							}
							await onSaved();
							toast.success(
								t(
									variable
										? "admin.variables.saved"
										: "admin.variables.created",
								),
							);
							onClose();
						} catch (error) {
							if (!errors.capture(error)) throw error;
						}
					}}
				>
					<DialogHeader>
						<DialogTitle>
							{variable
								? t("admin.variables.editTitle", { name: variable.name })
								: t("admin.variables.createTitle")}
						</DialogTitle>
					</DialogHeader>
					<DialogBody className="grid gap-4 sm:grid-cols-2">
						<FormField
							label={t("admin.variables.name")}
							htmlFor="name"
							error={errors.message("name")}
						>
							<Input {...text("name")} autoFocus />
						</FormField>
						<FormField
							label={t("admin.variables.env")}
							htmlFor="env_variable"
							error={errors.message("env_variable")}
							hint={t("admin.variables.envHint")}
						>
							<Input
								{...text("env_variable")}
								{...describedBy(
									"env_variable",
									errors.message("env_variable"),
									true,
								)}
								spellCheck={false}
								className="font-mono uppercase"
							/>
						</FormField>
						<FormField
							label={t("admin.variables.description_")}
							htmlFor="description"
							error={errors.message("description")}
							className="sm:col-span-2"
						>
							<Textarea
								{...describedBy("description", errors.message("description"))}
								rows={2}
								value={input.description}
								onChange={(e) => set("description", e.target.value)}
							/>
						</FormField>
						<FormField
							label={t("admin.variables.default")}
							htmlFor="default_value"
							error={errors.message("default_value")}
						>
							<Input {...text("default_value")} spellCheck={false} />
						</FormField>
						<FormField
							label={t("admin.variables.rules")}
							htmlFor="rules"
							error={errors.message("rules")}
							hint={t("admin.variables.rulesHint")}
						>
							<Input
								{...text("rules")}
								{...describedBy("rules", errors.message("rules"), true)}
								spellCheck={false}
								className="font-mono text-xs"
							/>
						</FormField>
						<Toggle
							id="user_viewable"
							label={t("admin.variables.viewable")}
							checked={input.user_viewable}
							onChange={(value) => {
								set("user_viewable", value);
								if (!value) set("user_editable", false);
							}}
						/>
						<Toggle
							id="user_editable"
							label={t("admin.variables.editable")}
							checked={input.user_editable}
							onChange={(value) => {
								set("user_editable", value);
								if (value) set("user_viewable", true);
							}}
						/>
					</DialogBody>
					<DialogFooter>
						<Button type="button" variant="ghost" onClick={onClose}>
							{t("common.cancel")}
						</Button>
						<Button
							type="submit"
							variant="primary"
							disabled={
								create.isPending || update.isPending || !input.name.trim()
							}
						>
							{t("common.save")}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
