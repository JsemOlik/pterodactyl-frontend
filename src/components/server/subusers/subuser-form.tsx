import { type ReactNode, useState } from "react";
import { useTranslation } from "react-i18next";
import { isApiError } from "#/api/client";
import type { MyServer, Permission } from "#/api/generated/types.gen";
import {
	describedBy,
	FormField,
	useServerErrors,
} from "#/components/form/field";
import { Button } from "#/components/ui/button";
import { Card } from "#/components/ui/card";
import { Checkbox } from "#/components/ui/checkbox";
import { Input } from "#/components/ui/input";
import {
	availableGroups,
	canGrant,
	editable,
	type GrantablePermission,
	type PermissionGroup,
	toggleGroup,
} from "./permissions";

export type SubuserInput = { email: string; permissions: Permission[] };

/**
 * The email (only when adding someone) and the permission checklist. Without
 * `onSubmit` it only shows what the subuser can do.
 */
export function SubuserForm({
	server,
	initial,
	askEmail,
	submitLabel,
	onSubmit,
	children,
}: {
	server: MyServer;
	initial: SubuserInput;
	askEmail: boolean;
	submitLabel: string;
	/** Rejects with the API error so 422s land next to their fields. */
	onSubmit?: (input: SubuserInput) => Promise<unknown>;
	/** More fields above the permissions. */
	children?: (errors: ReturnType<typeof useServerErrors>) => ReactNode;
}) {
	const { t } = useTranslation();
	const [email, setEmail] = useState(initial.email);
	const [selected, setSelected] = useState(() => editable(initial.permissions));
	const [pending, setPending] = useState(false);
	const errors = useServerErrors();
	const readOnly = !onSubmit;
	const groups = availableGroups(server);
	const allPermissions = groups.flatMap((group) => group.permissions);
	const grantable = (permission: Permission) =>
		!readOnly && canGrant(server, permission, initial.permissions);
	const permissionsError =
		errors.message("permissions") ??
		Object.entries(errors.errors).find(([field]) =>
			field.startsWith("permissions."),
		)?.[1][0];

	return (
		<form
			noValidate
			className="flex flex-col gap-5"
			onSubmit={async (event) => {
				event.preventDefault();
				if (!onSubmit) return;
				errors.clear();
				setPending(true);
				try {
					await onSubmit({ email: email.trim(), permissions: selected });
				} catch (error) {
					if (!errors.capture(error)) throw error;
					// The list is long; bring the field back into view.
					if (isApiError(error) && error.errors.email) {
						document.getElementById("email")?.focus();
					}
				} finally {
					setPending(false);
				}
			}}
		>
			{askEmail ? (
				<FormField
					label={t("server.users.email")}
					htmlFor="email"
					error={errors.message("email")}
					hint={t("server.users.emailHint")}
					className="max-w-md"
				>
					<Input
						{...describedBy("email", errors.message("email"), true)}
						type="email"
						autoFocus
						autoComplete="off"
						spellCheck={false}
						placeholder="name@example.com"
						value={email}
						onChange={(e) => {
							setEmail(e.target.value);
							errors.clear("email");
						}}
					/>
				</FormField>
			) : null}
			{children?.(errors)}

			<div className="flex flex-col gap-3">
				<div className="flex flex-wrap items-end justify-between gap-2">
					<div>
						<h3 className="text-sm font-medium text-fg">
							{t("server.users.permissions")}
						</h3>
						<p className="text-xs text-fg-muted">
							{readOnly
								? t("server.users.permissionsReadOnly")
								: server.permissions.includes("*")
									? t("server.users.permissionsHint")
									: t("server.users.permissionsHintSubuser")}
						</p>
					</div>
					{readOnly ? null : (
						<div className="flex gap-1">
							<Button
								type="button"
								variant="ghost"
								size="sm"
								onClick={() =>
									setSelected((current) =>
										toggleGroup(current, allPermissions, true, grantable),
									)
								}
							>
								{t("server.users.selectAll")}
							</Button>
							<Button
								type="button"
								variant="ghost"
								size="sm"
								onClick={() =>
									setSelected((current) =>
										toggleGroup(current, allPermissions, false, grantable),
									)
								}
							>
								{t("server.users.selectNone")}
							</Button>
						</div>
					)}
				</div>
				{permissionsError ? (
					<p role="alert" className="text-xs text-danger">
						{permissionsError}
					</p>
				) : null}
				<div className="grid gap-3 lg:grid-cols-2">
					{groups.map((group) => (
						<GroupCard
							key={group.key}
							group={group}
							selected={selected}
							grantable={grantable}
							onChange={(next) => {
								setSelected(next);
								errors.clear("permissions");
							}}
						/>
					))}
				</div>
			</div>

			{readOnly ? null : (
				<div className="sticky bottom-0 -mx-1 flex justify-end border-t border-border bg-bg/90 px-1 py-3 backdrop-blur">
					<Button
						type="submit"
						variant="primary"
						disabled={
							pending || selected.length === 0 || (askEmail && !email.trim())
						}
					>
						{submitLabel}
					</Button>
				</div>
			)}
		</form>
	);
}

function GroupCard({
	group,
	selected,
	grantable,
	onChange,
}: {
	group: {
		key: PermissionGroup["key"];
		permissions: readonly GrantablePermission[];
	};
	selected: Permission[];
	grantable: (permission: Permission) => boolean;
	onChange: (next: Permission[]) => void;
}) {
	const { t } = useTranslation();
	const permissions: ReadonlyArray<GrantablePermission> = group.permissions;
	const ticked = permissions.filter((p) => selected.includes(p)).length;
	const anyGrantable = permissions.some(grantable);
	const headingId = `group-${group.key}`;

	return (
		<Card className="flex flex-col gap-0 p-0">
			<div className="flex items-start gap-3 border-b border-border px-4 py-3">
				<Checkbox
					aria-labelledby={headingId}
					className="mt-0.5"
					checked={ticked === permissions.length}
					indeterminate={ticked > 0 && ticked < permissions.length}
					disabled={!anyGrantable}
					onCheckedChange={(on) =>
						onChange(toggleGroup(selected, permissions, on, grantable))
					}
				/>
				<div className="min-w-0">
					<p id={headingId} className="text-sm font-medium text-fg">
						{t(`server.users.groups.${group.key}.title`)}
					</p>
					<p className="text-xs text-fg-muted">
						{t(`server.users.groups.${group.key}.description`)}
					</p>
				</div>
			</div>
			<ul className="flex flex-col py-1">
				{permissions.map((permission) => {
					const id = `perm-${permission}`;
					const allowed = grantable(permission);
					return (
						<li key={permission}>
							<label
								htmlFor={id}
								className={
									allowed
										? "flex cursor-pointer items-start gap-3 px-4 py-2 hover:bg-hover"
										: "flex items-start gap-3 px-4 py-2 opacity-60"
								}
							>
								<Checkbox
									id={id}
									aria-labelledby={`${id}-name`}
									aria-describedby={`${id}-description`}
									className="mt-0.5"
									checked={selected.includes(permission)}
									disabled={!allowed}
									onCheckedChange={(on) =>
										onChange(
											on
												? [...selected, permission]
												: selected.filter((p) => p !== permission),
										)
									}
								/>
								<span className="flex min-w-0 flex-col">
									<span id={`${id}-name`} className="text-sm text-fg">
										{t(`server.users.groups.${permission}.label`)}
									</span>
									<span
										id={`${id}-description`}
										className="text-xs text-fg-muted"
									>
										{t(`server.users.groups.${permission}.description`)}
									</span>
								</span>
							</label>
						</li>
					);
				})}
			</ul>
		</Card>
	);
}
