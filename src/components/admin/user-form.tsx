import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { listRolesOptions } from "#/api/generated/@tanstack/react-query.gen";
import type {
	StoreUser,
	UpdateUser,
	UserResource,
} from "#/api/generated/types.gen";
import { Toggle } from "#/components/admin/toggle";
import {
	describedBy,
	FormField,
	useServerErrors,
} from "#/components/form/field";
import { Button } from "#/components/ui/button";
import { Checkbox } from "#/components/ui/checkbox";
import { Input } from "#/components/ui/input";
import { Label } from "#/components/ui/label";

/** What the form edits. */
export type UserInput = Required<Omit<UpdateUser, "role_ids">> & {
	role_ids: number[];
};
/** What the form sends; fits both creating and updating a user. */
export type UserBody = StoreUser & UpdateUser;

export const blankUser: UserInput = {
	username: "",
	email: "",
	name: "",
	password: "",
	root_admin: false,
	external_id: "",
	role_ids: [],
};

/** The form's starting values for a user; the password stays blank, which keeps theirs. */
export const userInput = (user: UserResource): UserInput => ({
	username: user.username,
	email: user.email,
	name: user.name,
	password: "",
	root_admin: user.root_admin,
	external_id: user.external_id ?? "",
	role_ids: user.roles.map((role) => role.id),
});

/** What to send: a blank password or external ID is left out, and roles only when they may be changed. */
const userBody = (input: UserInput, grants: boolean): UserBody => ({
	username: input.username.trim(),
	email: input.email.trim(),
	name: input.name.trim(),
	password: input.password ? input.password : null,
	root_admin: input.root_admin,
	external_id: input.external_id?.trim() || null,
	role_ids: grants ? input.role_ids : undefined,
});

export function UserForm({
	initial,
	editing = false,
	yourself = false,
	grants = false,
	submitLabel,
	onSubmit,
}: {
	initial: UserInput;
	/** A saved user, whose password may be left blank. */
	editing?: boolean;
	/** The signed-in admin, who can't drop their own admin access or set their password here. */
	yourself?: boolean;
	/** Whether the signed-in admin may make admins and give out roles: root admins only. */
	grants?: boolean;
	submitLabel: string;
	/** Rejects with the API error so 422s land next to their fields. */
	onSubmit: (body: UserBody) => Promise<unknown>;
}) {
	const { t } = useTranslation();
	const [input, setInput] = useState(initial);
	const [pending, setPending] = useState(false);
	const errors = useServerErrors();
	const { data: roles = [] } = useQuery({
		...listRolesOptions(),
		enabled: grants,
	});
	const set = <K extends keyof UserInput>(key: K, value: UserInput[K]) => {
		setInput((current) => ({ ...current, [key]: value }));
		errors.clear(key);
	};
	const passwordHint = editing
		? t("admin.users.passwordKeep")
		: t("admin.users.passwordInvite");

	return (
		<form
			noValidate
			onSubmit={async (event) => {
				event.preventDefault();
				errors.clear();
				setPending(true);
				try {
					await onSubmit(userBody(input, grants));
				} catch (error) {
					if (!errors.capture(error)) throw error;
				} finally {
					setPending(false);
				}
			}}
		>
			<div className="grid gap-4 sm:grid-cols-2">
				<FormField
					label={t("admin.users.username")}
					htmlFor="username"
					error={errors.message("username")}
				>
					<Input
						{...describedBy("username", errors.message("username"))}
						autoFocus={!editing}
						autoComplete="off"
						spellCheck={false}
						maxLength={191}
						value={input.username}
						onChange={(e) => set("username", e.target.value)}
					/>
				</FormField>
				<FormField
					label={t("admin.users.email")}
					htmlFor="email"
					error={errors.message("email")}
				>
					<Input
						{...describedBy("email", errors.message("email"))}
						type="email"
						autoComplete="off"
						spellCheck={false}
						maxLength={191}
						value={input.email}
						onChange={(e) => set("email", e.target.value)}
					/>
				</FormField>
				<FormField
					label={t("admin.users.name")}
					htmlFor="name"
					error={errors.message("name")}
				>
					<Input
						{...describedBy("name", errors.message("name"))}
						autoComplete="off"
						maxLength={191}
						value={input.name}
						onChange={(e) => set("name", e.target.value)}
					/>
				</FormField>
				<FormField
					label={t("admin.users.externalId")}
					htmlFor="external_id"
					error={errors.message("external_id")}
					hint={t("admin.users.externalIdHint")}
				>
					<Input
						{...describedBy("external_id", errors.message("external_id"), true)}
						autoComplete="off"
						spellCheck={false}
						className="font-mono"
						maxLength={191}
						value={input.external_id ?? ""}
						onChange={(e) => set("external_id", e.target.value)}
					/>
				</FormField>
				{yourself ? null : (
					<FormField
						label={t("admin.users.password")}
						htmlFor="password"
						error={errors.message("password")}
						hint={passwordHint}
					>
						<Input
							{...describedBy(
								"password",
								errors.message("password"),
								passwordHint,
							)}
							type="password"
							autoComplete="new-password"
							value={input.password ?? ""}
							onChange={(e) => set("password", e.target.value)}
						/>
					</FormField>
				)}
				{yourself || !grants ? null : (
					<Toggle
						id="root_admin"
						label={t("admin.users.rootAdmin")}
						hint={t("admin.users.rootAdminHint")}
						checked={input.root_admin}
						onChange={(checked) => set("root_admin", checked)}
						error={errors.message("root_admin")}
					/>
				)}
				{grants && !input.root_admin && roles.length > 0 ? (
					<fieldset className="flex flex-col gap-2 sm:col-span-2">
						<legend className="text-sm font-medium text-fg">
							{t("admin.users.roles")}
						</legend>
						<p className="text-xs text-fg-muted">
							{t("admin.users.rolesHint")}
						</p>
						<div className="flex flex-col gap-2 pt-1">
							{roles.map((role) => {
								const checked = input.role_ids.includes(role.id);
								return (
									<Label
										key={role.id}
										className="cursor-pointer items-start font-normal"
									>
										<Checkbox
											aria-labelledby={`role_${role.id}_name`}
											className="mt-0.5"
											checked={checked}
											onCheckedChange={(next) =>
												set(
													"role_ids",
													next
														? [...input.role_ids, role.id]
														: input.role_ids.filter((id) => id !== role.id),
												)
											}
										/>
										<span className="flex flex-col">
											<span id={`role_${role.id}_name`}>{role.name}</span>
											{role.description ? (
												<span className="text-xs text-fg-muted">
													{role.description}
												</span>
											) : null}
										</span>
									</Label>
								);
							})}
						</div>
						{errors.message("role_ids") ? (
							<p role="alert" className="text-xs text-danger">
								{errors.message("role_ids")}
							</p>
						) : null}
					</fieldset>
				) : null}
				{yourself ? (
					<p className="text-xs text-fg-muted sm:col-span-2">
						{t("admin.users.yourself")}
					</p>
				) : null}
				<div className="flex justify-end sm:col-span-2">
					<Button
						type="submit"
						variant="primary"
						disabled={
							pending ||
							!input.username.trim() ||
							!input.email.trim() ||
							!input.name.trim()
						}
					>
						{submitLabel}
					</Button>
				</div>
			</div>
		</form>
	);
}
