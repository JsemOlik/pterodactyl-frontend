import {
	useMutation,
	useQueryClient,
	useSuspenseQuery,
} from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Info, Send, Trash2, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { Trans, useTranslation } from "react-i18next";
import {
	deleteLogoMutation,
	getSettingsOptions,
	getSettingsQueryKey,
	sendTestEmailMutation,
	updateGeneralSettingsMutation,
	updateIntegrationSettingsMutation,
	updateMailSettingsMutation,
	updateSecuritySettingsMutation,
	uploadLogoMutation,
} from "#/api/generated/@tanstack/react-query.gen";
import type {
	SettingsResource,
	Theme,
	TwoFactorPolicy,
} from "#/api/generated/types.gen";
import { accountQueryKey } from "#/api/session";
import { useAccount } from "#/api/use-account";
import { panelMetaQueryKey } from "#/api/use-panel-name";
import { SettingsSection } from "#/components/account/section";
import {
	describedBy,
	FormField,
	useServerErrors,
} from "#/components/form/field";
import { LogoMark } from "#/components/shell/logo";
import { Page, PageHeader } from "#/components/shell/page";
import { Button } from "#/components/ui/button";
import { Input } from "#/components/ui/input";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
} from "#/components/ui/select";
import { toast } from "#/components/ui/toaster";
import { THEMES } from "#/lib/theme";

export const Route = createFileRoute("/_app/admin/settings")({
	loader: async ({ context }) => {
		await context.queryClient.ensureQueryData(getSettingsOptions());
	},
	component: SettingsPage,
});

function SettingsPage() {
	const { t } = useTranslation();
	const { data: settings } = useSuspenseQuery(getSettingsOptions());
	return (
		<Page className="max-w-4xl">
			<PageHeader
				title={t("admin.settings.title")}
				description={t("admin.settings.description")}
			/>
			<div className="flex flex-col gap-6">
				<GeneralForm settings={settings} />
				<BrandingForm settings={settings} />
				<SecurityForm settings={settings} />
				<IntegrationsForm settings={settings} />
				<MailForm settings={settings} />
			</div>
		</Page>
	);
}

/** Puts the saved settings in the cache, and refreshes the name the shell shows. */
function useSaved() {
	const queryClient = useQueryClient();
	return (saved: SettingsResource) => {
		queryClient.setQueryData(getSettingsQueryKey(), saved);
		return queryClient.invalidateQueries({ queryKey: panelMetaQueryKey() });
	};
}

function GeneralForm({ settings }: { settings: SettingsResource }) {
	const { t } = useTranslation();
	const [name, setName] = useState(settings.general.name);
	const [defaultTheme, setDefaultTheme] = useState<Theme>(
		settings.general.default_theme,
	);
	const errors = useServerErrors();
	const update = useMutation(updateGeneralSettingsMutation());
	const saved = useSaved();
	const themes = THEMES.map((value) => ({
		value,
		label: t(`theme.${value}`),
	}));
	const unchanged =
		name.trim() === settings.general.name &&
		defaultTheme === settings.general.default_theme;

	return (
		<SettingsSection
			title={t("admin.settings.general.title")}
			description={t("admin.settings.general.description")}
		>
			<form
				noValidate
				className="flex flex-col gap-4"
				onSubmit={async (event) => {
					event.preventDefault();
					errors.clear();
					try {
						await saved(
							await update.mutateAsync({
								body: { name, default_theme: defaultTheme },
							}),
						);
						toast.success(t("admin.settings.saved"));
					} catch (error) {
						if (!errors.capture(error)) throw error;
					}
				}}
			>
				<FormField
					label={t("admin.settings.general.name")}
					htmlFor="panel_name"
					error={errors.message("name")}
					hint={t("admin.settings.general.nameHint")}
				>
					<Input
						{...describedBy("panel_name", errors.message("name"), true)}
						value={name}
						onChange={(e) => setName(e.target.value)}
					/>
				</FormField>
				<FormField
					label={t("admin.settings.general.defaultTheme")}
					htmlFor="default_theme"
					error={errors.message("default_theme")}
					hint={t("admin.settings.general.defaultThemeHint")}
				>
					<Select
						items={themes}
						value={defaultTheme}
						onValueChange={(value) => setDefaultTheme(value as Theme)}
					>
						<SelectTrigger id="default_theme" className="h-8" />
						<SelectContent>
							{themes.map((item) => (
								<SelectItem key={item.value} value={item.value}>
									{item.label}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				</FormField>
				<div className="flex justify-end">
					<Button
						type="submit"
						variant="primary"
						disabled={update.isPending || name.trim() === "" || unchanged}
					>
						{t("admin.settings.save")}
					</Button>
				</div>
			</form>
		</SettingsSection>
	);
}

function BrandingForm({ settings }: { settings: SettingsResource }) {
	const { t } = useTranslation();
	const input = useRef<HTMLInputElement>(null);
	const errors = useServerErrors();
	const upload = useMutation(uploadLogoMutation());
	const remove = useMutation(deleteLogoMutation());
	const saved = useSaved();
	const logo = settings.branding.logo_url;
	const pending = upload.isPending || remove.isPending;

	return (
		<SettingsSection
			title={t("admin.settings.branding.title")}
			description={t("admin.settings.branding.description")}
		>
			<div className="flex flex-col gap-3">
				<div className="flex items-center gap-4">
					<div className="flex size-16 shrink-0 items-center justify-center rounded-lg border border-border bg-surface-sunken p-2">
						{logo ? (
							<img
								src={logo}
								alt={t("admin.settings.branding.current")}
								className="max-h-full max-w-full object-contain"
							/>
						) : (
							<LogoMark className="size-10" />
						)}
					</div>
					<div className="flex flex-wrap gap-2">
						<input
							ref={input}
							type="file"
							className="sr-only"
							tabIndex={-1}
							aria-hidden
							accept="image/svg+xml,image/png,image/jpeg,image/webp,image/avif,image/gif,image/x-icon,.ico"
							onChange={async (event) => {
								const file = event.target.files?.[0];
								event.target.value = "";
								if (!file) return;
								errors.clear();
								try {
									await saved(
										await upload.mutateAsync({ body: { logo: file } }),
									);
									toast.success(t("admin.settings.branding.uploaded"));
								} catch (error) {
									if (!errors.capture(error)) throw error;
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
							{logo
								? t("admin.settings.branding.replace")
								: t("admin.settings.branding.upload")}
						</Button>
						{logo ? (
							<Button
								type="button"
								variant="ghost"
								disabled={pending}
								onClick={async () => {
									errors.clear();
									await saved(await remove.mutateAsync({}));
									toast.success(t("admin.settings.branding.removed"));
								}}
							>
								<Trash2 />
								{t("admin.settings.branding.remove")}
							</Button>
						) : null}
					</div>
				</div>
				{errors.message("logo") ? (
					<p role="alert" className="text-sm text-danger">
						{errors.message("logo")}
					</p>
				) : null}
				<p className="text-xs text-fg-subtle">
					{t("admin.settings.branding.hint")}
				</p>
			</div>
		</SettingsSection>
	);
}

const policies = [
	"optional",
	"admins",
	"everyone",
] as const satisfies readonly TwoFactorPolicy[];

function SecurityForm({ settings }: { settings: SettingsResource }) {
	const { t } = useTranslation();
	const queryClient = useQueryClient();
	const account = useAccount();
	const current = settings.security.two_factor;
	const [policy, setPolicy] = useState<TwoFactorPolicy>(current);
	const errors = useServerErrors();
	const update = useMutation(updateSecuritySettingsMutation());
	const saved = useSaved();
	const items = policies.map((value) => ({
		value,
		label: t(`admin.settings.security.policies.${value}`),
	}));
	// The panel refuses this too: requiring it would shut the admin out of this page.
	const locked = !account.two_factor_enabled && current === "optional";

	return (
		<SettingsSection
			title={t("admin.settings.security.title")}
			description={t("admin.settings.security.description")}
		>
			<form
				noValidate
				className="flex flex-col gap-4"
				onSubmit={async (event) => {
					event.preventDefault();
					errors.clear();
					try {
						await saved(
							await update.mutateAsync({ body: { two_factor: policy } }),
						);
						await queryClient.invalidateQueries({
							queryKey: accountQueryKey(),
						});
						toast.success(t("admin.settings.saved"));
					} catch (error) {
						if (!errors.capture(error)) throw error;
					}
				}}
			>
				<FormField
					label={t("admin.settings.security.twoFactor")}
					htmlFor="two_factor_policy"
					error={errors.message("two_factor")}
					hint={t("admin.settings.security.twoFactorHint")}
				>
					<Select
						items={items}
						value={policy}
						disabled={locked}
						onValueChange={(value) => setPolicy(value as TwoFactorPolicy)}
					>
						<SelectTrigger id="two_factor_policy" className="h-8" />
						<SelectContent>
							{items.map((item) => (
								<SelectItem key={item.value} value={item.value}>
									{item.label}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				</FormField>
				<div className="flex flex-wrap items-center justify-end gap-3">
					{locked ? (
						<p className="mr-auto text-sm text-fg-muted">
							<Trans
								i18nKey="admin.settings.security.ownFirst"
								components={{
									setup: (
										<Link
											to="/account/security"
											className="font-medium text-link hover:underline"
										/>
									),
								}}
							/>
						</p>
					) : null}
					<Button
						type="submit"
						variant="primary"
						disabled={update.isPending || locked || policy === current}
					>
						{t("admin.settings.save")}
					</Button>
				</div>
			</form>
		</SettingsSection>
	);
}

function IntegrationsForm({ settings }: { settings: SettingsResource }) {
	const { t } = useTranslation();
	const [key, setKey] = useState("");
	const errors = useServerErrors();
	const update = useMutation(updateIntegrationSettingsMutation());
	const saved = useSaved();
	const hasKey = settings.integrations.has_curseforge_key;
	const save = async (curseforge_key: string | null) => {
		errors.clear();
		try {
			await saved(await update.mutateAsync({ body: { curseforge_key } }));
			setKey("");
			toast.success(t("admin.settings.saved"));
		} catch (error) {
			if (!errors.capture(error)) throw error;
		}
	};

	return (
		<SettingsSection
			title={t("admin.settings.integrations.title")}
			description={t("admin.settings.integrations.description")}
		>
			<form
				noValidate
				className="flex flex-col gap-4"
				onSubmit={(event) => {
					event.preventDefault();
					return save(key.trim());
				}}
			>
				<FormField
					label={t("admin.settings.integrations.curseforge")}
					htmlFor="curseforge_key"
					error={errors.message("curseforge_key")}
					hint={
						hasKey ? (
							t("admin.settings.integrations.curseforgeSaved")
						) : (
							<Trans
								i18nKey="admin.settings.integrations.curseforgeHint"
								components={{
									console: (
										// biome-ignore lint/a11y/useAnchorContent: the translation has the text.
										<a
											href="https://console.curseforge.com"
											target="_blank"
											rel="noreferrer"
											className="text-link hover:underline"
										/>
									),
								}}
							/>
						)
					}
				>
					<Input
						{...describedBy(
							"curseforge_key",
							errors.message("curseforge_key"),
							true,
						)}
						type="password"
						autoComplete="off"
						placeholder={hasKey ? "••••••••" : undefined}
						value={key}
						onChange={(e) => setKey(e.target.value)}
					/>
				</FormField>
				<div className="flex justify-end gap-2">
					{hasKey ? (
						<Button
							type="button"
							variant="ghost"
							disabled={update.isPending}
							onClick={() => save(null)}
						>
							<Trash2 />
							{t("admin.settings.integrations.remove")}
						</Button>
					) : null}
					<Button
						type="submit"
						variant="primary"
						disabled={update.isPending || key.trim() === ""}
					>
						{t("admin.settings.save")}
					</Button>
				</div>
			</form>
		</SettingsSection>
	);
}

const encryptions = ["starttls", "tls", "none"] as const;

function MailForm({ settings }: { settings: SettingsResource }) {
	const { t } = useTranslation();
	const account = useAccount();
	const mail = settings.mail;
	const [host, setHost] = useState(mail.host ?? "");
	const [port, setPort] = useState(String(mail.port ?? 587));
	const [encryption, setEncryption] = useState(mail.encryption);
	const [username, setUsername] = useState(mail.username ?? "");
	const [password, setPassword] = useState("");
	const [clearPassword, setClearPassword] = useState(false);
	const [fromAddress, setFromAddress] = useState(mail.from_address);
	const [fromName, setFromName] = useState(mail.from_name);
	const errors = useServerErrors();
	const update = useMutation(updateMailSettingsMutation());
	const test = useMutation(sendTestEmailMutation());
	const saved = useSaved();
	const items = encryptions.map((value) => ({
		value,
		label: t(`admin.settings.mail.encryptions.${value}`),
	}));

	// A failure shows the mail server's error, like every failed request.
	const sendTest = () =>
		test.mutate(
			{},
			{
				onSuccess: () =>
					toast.success(
						t("admin.settings.mail.testSent", { email: account.email }),
					),
			},
		);
	const testButton = (
		<Button
			type="button"
			variant="secondary"
			disabled={test.isPending}
			onClick={sendTest}
		>
			<Send />
			{t("admin.settings.mail.test")}
		</Button>
	);

	if (!mail.editable) {
		return (
			<SettingsSection
				title={t("admin.settings.mail.title")}
				description={t("admin.settings.mail.description")}
			>
				<div className="flex flex-col gap-4">
					<p className="flex gap-2 text-sm text-fg-muted">
						<Info className="mt-0.5 size-4 shrink-0" />
						<span>
							<Trans
								i18nKey="admin.settings.mail.notSmtp"
								values={{ mailer: mail.mailer }}
								components={{ code: <code className="font-mono text-fg" /> }}
							/>
						</span>
					</p>
					<dl className="grid gap-1 text-sm">
						<dt className="text-xs text-fg-subtle">
							{t("admin.settings.mail.from")}
						</dt>
						<dd>
							{mail.from_name} &lt;{mail.from_address}&gt;
						</dd>
					</dl>
					<div className="flex justify-end">{testButton}</div>
				</div>
			</SettingsSection>
		);
	}

	const passwordHint = clearPassword
		? t("admin.settings.mail.passwordCleared")
		: mail.has_password
			? t("admin.settings.mail.passwordKept")
			: undefined;

	return (
		<SettingsSection
			title={t("admin.settings.mail.title")}
			description={t("admin.settings.mail.description")}
		>
			<form
				noValidate
				className="flex flex-col gap-4"
				onSubmit={async (event) => {
					event.preventDefault();
					errors.clear();
					try {
						const result = await update.mutateAsync({
							body: {
								host,
								port: Number(port),
								encryption,
								username: username.trim() === "" ? null : username,
								// Left out, the saved password stays.
								...(clearPassword
									? { password: "" }
									: password !== ""
										? { password }
										: {}),
								from_address: fromAddress,
								from_name: fromName,
							},
						});
						await saved(result);
						setPassword("");
						setClearPassword(false);
						toast.success(t("admin.settings.saved"));
					} catch (error) {
						if (!errors.capture(error)) throw error;
					}
				}}
			>
				<div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_6rem_9rem]">
					<FormField
						label={t("admin.settings.mail.host")}
						htmlFor="mail_host"
						error={errors.message("host")}
					>
						<Input
							{...describedBy("mail_host", errors.message("host"))}
							placeholder="smtp.example.com"
							value={host}
							onChange={(e) => setHost(e.target.value)}
						/>
					</FormField>
					<FormField
						label={t("admin.settings.mail.port")}
						htmlFor="mail_port"
						error={errors.message("port")}
					>
						<Input
							{...describedBy("mail_port", errors.message("port"))}
							inputMode="numeric"
							value={port}
							onChange={(e) => setPort(e.target.value.replace(/\D/g, ""))}
						/>
					</FormField>
					<FormField
						label={t("admin.settings.mail.encryption")}
						htmlFor="mail_encryption"
						error={errors.message("encryption")}
					>
						<Select
							items={items}
							value={encryption}
							onValueChange={(value) => setEncryption(value as string)}
						>
							<SelectTrigger id="mail_encryption" className="h-8" />
							<SelectContent>
								{items.map((item) => (
									<SelectItem key={item.value} value={item.value}>
										{item.label}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					</FormField>
				</div>
				<div className="grid gap-4 sm:grid-cols-2">
					<FormField
						label={t("admin.settings.mail.username")}
						htmlFor="mail_username"
						error={errors.message("username")}
					>
						<Input
							{...describedBy("mail_username", errors.message("username"))}
							autoComplete="off"
							value={username}
							onChange={(e) => setUsername(e.target.value)}
						/>
					</FormField>
					<FormField
						label={t("admin.settings.mail.password")}
						htmlFor="mail_password"
						error={errors.message("password")}
						hint={passwordHint}
					>
						<div className="flex gap-2">
							<Input
								{...describedBy(
									"mail_password",
									errors.message("password"),
									passwordHint !== undefined,
								)}
								type="password"
								autoComplete="new-password"
								placeholder={
									mail.has_password && !clearPassword ? "••••••••" : undefined
								}
								disabled={clearPassword}
								value={password}
								onChange={(e) => setPassword(e.target.value)}
							/>
							{mail.has_password ? (
								<Button
									type="button"
									variant="ghost"
									onClick={() => {
										setPassword("");
										setClearPassword(!clearPassword);
									}}
								>
									{clearPassword
										? t("admin.settings.mail.keepPassword")
										: t("admin.settings.mail.removePassword")}
								</Button>
							) : null}
						</div>
					</FormField>
				</div>
				<div className="grid gap-4 sm:grid-cols-2">
					<FormField
						label={t("admin.settings.mail.fromAddress")}
						htmlFor="mail_from_address"
						error={errors.message("from_address")}
					>
						<Input
							{...describedBy(
								"mail_from_address",
								errors.message("from_address"),
							)}
							type="email"
							value={fromAddress}
							onChange={(e) => setFromAddress(e.target.value)}
						/>
					</FormField>
					<FormField
						label={t("admin.settings.mail.fromName")}
						htmlFor="mail_from_name"
						error={errors.message("from_name")}
					>
						<Input
							{...describedBy("mail_from_name", errors.message("from_name"))}
							value={fromName}
							onChange={(e) => setFromName(e.target.value)}
						/>
					</FormField>
				</div>
				<div className="flex flex-wrap items-center justify-between gap-2">
					<p className="text-xs text-fg-subtle">
						{t("admin.settings.mail.testHint", { email: account.email })}
					</p>
					<div className="flex gap-2">
						{testButton}
						<Button
							type="submit"
							variant="primary"
							disabled={update.isPending || host.trim() === "" || port === ""}
						>
							{t("admin.settings.save")}
						</Button>
					</div>
				</div>
			</form>
		</SettingsSection>
	);
}
