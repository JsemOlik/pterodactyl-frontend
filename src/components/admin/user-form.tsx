import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { UpdateUser, UserResource } from "#/api/generated/types.gen";
import { Toggle } from "#/components/admin/toggle";
import {
	describedBy,
	FormField,
	useServerErrors,
} from "#/components/form/field";
import { Button } from "#/components/ui/button";
import { Input } from "#/components/ui/input";

export const blankUser: UpdateUser = {
	username: "",
	email: "",
	name: "",
	password: "",
	root_admin: false,
	external_id: "",
};

/** The form's starting values for a user; the password stays blank, which keeps theirs. */
export const userInput = (user: UserResource): UpdateUser => ({
	username: user.username,
	email: user.email,
	name: user.name,
	password: "",
	root_admin: user.root_admin,
	external_id: user.external_id ?? "",
});

/** What to send: a blank password or external ID is left out. */
const userBody = (input: UpdateUser): UpdateUser => ({
	...input,
	username: input.username.trim(),
	email: input.email.trim(),
	name: input.name.trim(),
	password: input.password ? input.password : null,
	external_id: input.external_id?.trim() || null,
});

export function UserForm({
	initial,
	editing = false,
	yourself = false,
	submitLabel,
	onSubmit,
}: {
	initial: UpdateUser;
	/** A saved user, whose password may be left blank. */
	editing?: boolean;
	/** The signed-in admin, who can't drop their own admin access or set their password here. */
	yourself?: boolean;
	submitLabel: string;
	/** Rejects with the API error so 422s land next to their fields. */
	onSubmit: (input: UpdateUser) => Promise<unknown>;
}) {
	const { t } = useTranslation();
	const [input, setInput] = useState(initial);
	const [pending, setPending] = useState(false);
	const errors = useServerErrors();
	const set = <K extends keyof UpdateUser>(key: K, value: UpdateUser[K]) => {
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
					await onSubmit(userBody(input));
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
				{yourself ? null : (
					<Toggle
						id="root_admin"
						label={t("admin.users.rootAdmin")}
						hint={t("admin.users.rootAdminHint")}
						checked={input.root_admin}
						onChange={(checked) => set("root_admin", checked)}
						error={errors.message("root_admin")}
					/>
				)}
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
