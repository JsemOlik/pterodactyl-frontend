import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import type * as React from "react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
	updateEmailMutation,
	updatePasswordMutation,
} from "#/api/generated/@tanstack/react-query.gen";
import { setAccount } from "#/api/session";
import { useAccount } from "#/api/use-account";
import { AlertsSection } from "#/components/account/alerts";
import { AppearanceSection } from "#/components/account/appearance";
import { SettingsSection } from "#/components/account/section";
import {
	describedBy,
	FormField,
	useServerErrors,
} from "#/components/form/field";
import { Page, PageHeader } from "#/components/shell/page";
import { Badge } from "#/components/ui/badge";
import { Button } from "#/components/ui/button";
import { Input } from "#/components/ui/input";
import { toast } from "#/components/ui/toaster";
import { formatDate } from "#/lib/format";

export const Route = createFileRoute("/_app/account/")({
	component: AccountPage,
});

function AccountPage() {
	const { t } = useTranslation();
	return (
		<Page className="max-w-4xl">
			<PageHeader
				title={t("account.title")}
				description={t("account.description")}
			/>
			<div className="flex flex-col gap-6">
				<Profile />
				<EmailForm />
				<PasswordForm />
				<AlertsSection />
				<AppearanceSection />
			</div>
		</Page>
	);
}

function Profile() {
	const { t } = useTranslation();
	const account = useAccount();
	return (
		<SettingsSection title={t("account.profile.title")}>
			<dl className="grid gap-3 text-sm sm:grid-cols-2">
				<Detail label={t("account.profile.username")}>
					<span className="font-mono">{account.username}</span>
				</Detail>
				<Detail label={t("account.profile.name")}>{account.name}</Detail>
				<Detail label={t("account.profile.role")}>
					<Badge variant={account.root_admin ? "accent" : "neutral"}>
						{account.root_admin
							? t("account.profile.admin")
							: t("account.profile.user")}
					</Badge>
				</Detail>
				<Detail label={t("account.profile.memberSince")}>
					{formatDate(account.created_at)}
				</Detail>
			</dl>
		</SettingsSection>
	);
}

function Detail({
	label,
	children,
}: {
	label: string;
	children: React.ReactNode;
}) {
	return (
		<div className="flex flex-col gap-0.5">
			<dt className="text-xs text-fg-subtle">{label}</dt>
			<dd className="text-fg">{children}</dd>
		</div>
	);
}

function EmailForm() {
	const { t } = useTranslation();
	const queryClient = useQueryClient();
	const account = useAccount();
	const [email, setEmail] = useState(account.email);
	const [password, setPassword] = useState("");
	const errors = useServerErrors();
	const update = useMutation(updateEmailMutation());

	return (
		<SettingsSection
			title={t("account.email.title")}
			description={t("account.email.description")}
		>
			<form
				noValidate
				className="flex flex-col gap-4"
				onSubmit={async (event) => {
					event.preventDefault();
					errors.clear();
					try {
						const updated = await update.mutateAsync({
							body: { email, password },
						});
						setAccount(queryClient, updated);
						setPassword("");
						toast.success(t("account.email.saved"));
					} catch (error) {
						if (!errors.capture(error)) throw error;
					}
				}}
			>
				<FormField
					label={t("account.email.label")}
					htmlFor="email"
					error={errors.message("email")}
				>
					<Input
						{...describedBy("email", errors.message("email"))}
						type="email"
						autoComplete="email"
						value={email}
						onChange={(e) => setEmail(e.target.value)}
					/>
				</FormField>
				<FormField
					label={t("account.email.currentPassword")}
					htmlFor="email_password"
					error={errors.message("password")}
				>
					<Input
						{...describedBy("email_password", errors.message("password"))}
						type="password"
						autoComplete="current-password"
						value={password}
						onChange={(e) => setPassword(e.target.value)}
					/>
				</FormField>
				<div className="flex justify-end">
					<Button
						type="submit"
						variant="primary"
						disabled={
							update.isPending || password === "" || email === account.email
						}
					>
						{t("account.email.submit")}
					</Button>
				</div>
			</form>
		</SettingsSection>
	);
}

function PasswordForm() {
	const { t } = useTranslation();
	const account = useAccount();
	const [current, setCurrent] = useState("");
	const [password, setPassword] = useState("");
	const [confirmation, setConfirmation] = useState("");
	const errors = useServerErrors();
	const update = useMutation(updatePasswordMutation());

	return (
		<SettingsSection
			title={t("account.password.title")}
			description={t("account.password.description")}
		>
			<form
				noValidate
				className="flex flex-col gap-4"
				onSubmit={async (event) => {
					event.preventDefault();
					errors.clear();
					try {
						await update.mutateAsync({
							body: {
								current_password: current,
								password,
								password_confirmation: confirmation,
							},
						});
						setCurrent("");
						setPassword("");
						setConfirmation("");
						toast.success(t("account.password.saved"));
					} catch (error) {
						if (!errors.capture(error)) throw error;
					}
				}}
			>
				{/* Lets password managers tie the new password to this account. */}
				<input
					type="text"
					autoComplete="username"
					hidden
					readOnly
					value={account.username}
				/>
				<FormField
					label={t("account.password.current")}
					htmlFor="current_password"
					error={errors.message("current_password")}
				>
					<Input
						{...describedBy(
							"current_password",
							errors.message("current_password"),
						)}
						type="password"
						autoComplete="current-password"
						value={current}
						onChange={(e) => setCurrent(e.target.value)}
					/>
				</FormField>
				<div className="grid gap-4 sm:grid-cols-2">
					<FormField
						label={t("account.password.new")}
						htmlFor="new_password"
						error={errors.message("password")}
						hint={t("auth.passwordHint")}
					>
						<Input
							{...describedBy("new_password", errors.message("password"), true)}
							type="password"
							autoComplete="new-password"
							value={password}
							onChange={(e) => setPassword(e.target.value)}
						/>
					</FormField>
					<FormField
						label={t("account.password.confirm")}
						htmlFor="password_confirmation"
					>
						<Input
							{...describedBy("password_confirmation")}
							type="password"
							autoComplete="new-password"
							value={confirmation}
							onChange={(e) => setConfirmation(e.target.value)}
						/>
					</FormField>
				</div>
				<div className="flex justify-end">
					<Button
						type="submit"
						variant="primary"
						disabled={update.isPending || current === "" || password === ""}
					>
						{t("account.password.submit")}
					</Button>
				</div>
			</form>
		</SettingsSection>
	);
}
