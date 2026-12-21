import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Download, ShieldAlert, ShieldCheck, ShieldOff } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
	disableTwoFactorMutation,
	enableTwoFactorMutation,
	setupTwoFactorMutation,
} from "#/api/generated/@tanstack/react-query.gen";
import type { TwoFactorSetup } from "#/api/generated/types.gen";
import { accountQueryKey, mustSetUpTwoFactor } from "#/api/session";
import { useAccount } from "#/api/use-account";
import { PasskeysSection } from "#/components/account/passkeys";
import { SettingsSection } from "#/components/account/section";
import { CopyButton } from "#/components/copy-button";
import {
	describedBy,
	FormField,
	useServerErrors,
} from "#/components/form/field";
import { Page, PageHeader } from "#/components/shell/page";
import { Badge } from "#/components/ui/badge";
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

export const Route = createFileRoute("/_app/account/security")({
	component: SecurityPage,
});

function SecurityPage() {
	const { t } = useTranslation();
	const account = useAccount();
	const [setup, setSetup] = useState<TwoFactorSetup | null>(null);
	const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);
	const [disabling, setDisabling] = useState(false);
	const start = useMutation(setupTwoFactorMutation());

	return (
		<Page className="max-w-4xl">
			<PageHeader
				title={t("account.security.nav")}
				description={t("account.description")}
			/>
			{mustSetUpTwoFactor(account) ? (
				<div
					role="alert"
					className="flex gap-3 rounded-lg border border-warning/30 bg-warning-soft px-4 py-3 text-sm text-warning-soft-fg"
				>
					<ShieldAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
					<div>
						<p className="font-medium">{t("account.security.requiredTitle")}</p>
						<p className="mt-0.5 opacity-90">
							{t("account.security.requiredBody")}
						</p>
					</div>
				</div>
			) : null}
			<SettingsSection
				title={t("account.security.title")}
				description={t("account.security.description")}
				aside={
					<Badge variant={account.two_factor_enabled ? "success" : "neutral"}>
						{account.two_factor_enabled
							? t("account.security.enabled")
							: t("account.security.disabled")}
					</Badge>
				}
			>
				<div className="flex flex-wrap items-center justify-between gap-3">
					<div className="flex items-center gap-3 text-sm text-fg-muted">
						{account.two_factor_enabled ? (
							<ShieldCheck className="size-5 text-success" />
						) : (
							<ShieldOff className="size-5 text-fg-subtle" />
						)}
						{account.two_factor_enabled
							? t("account.security.enabled")
							: t("account.security.disabled")}
					</div>
					{account.two_factor_enabled && account.two_factor_required ? (
						<span className="text-sm text-fg-subtle">
							{t("account.security.requiredByPanel")}
						</span>
					) : account.two_factor_enabled ? (
						<Button variant="secondary" onClick={() => setDisabling(true)}>
							{t("account.security.disable")}
						</Button>
					) : (
						<Button
							variant="primary"
							disabled={start.isPending}
							onClick={async () => setSetup(await start.mutateAsync({}))}
						>
							{t("account.security.enable")}
						</Button>
					)}
				</div>
			</SettingsSection>
			<PasskeysSection />

			<DialogPresence value={setup}>
				{(setup) => (
					<EnableDialog
						setup={setup}
						onClose={() => setSetup(null)}
						onEnabled={(codes) => {
							setSetup(null);
							setRecoveryCodes(codes);
						}}
					/>
				)}
			</DialogPresence>
			<DialogPresence value={recoveryCodes}>
				{(recoveryCodes) => (
					<RecoveryCodesDialog
						codes={recoveryCodes}
						onClose={() => setRecoveryCodes(null)}
					/>
				)}
			</DialogPresence>
			<DialogPresence value={disabling}>
				{() => <DisableDialog onClose={() => setDisabling(false)} />}
			</DialogPresence>
		</Page>
	);
}

function EnableDialog({
	setup,
	onClose,
	onEnabled,
}: {
	setup: TwoFactorSetup;
	onClose: () => void;
	onEnabled: (codes: string[]) => void;
}) {
	const { t } = useTranslation();
	const queryClient = useQueryClient();
	const [code, setCode] = useState("");
	const [password, setPassword] = useState("");
	const errors = useServerErrors();
	const enable = useMutation(enableTwoFactorMutation());

	return (
		<Dialog open onOpenChange={(open) => !open && onClose()}>
			<DialogContent>
				<form
					noValidate
					onSubmit={async (event) => {
						event.preventDefault();
						errors.clear();
						try {
							const result = await enable.mutateAsync({
								body: { code, password },
							});
							await queryClient.invalidateQueries({
								queryKey: accountQueryKey(),
							});
							toast.success(t("account.security.enabledToast"));
							onEnabled(result.recovery_codes);
						} catch (error) {
							if (!errors.capture(error)) throw error;
						}
					}}
				>
					<DialogHeader>
						<DialogTitle>{t("account.security.scanTitle")}</DialogTitle>
						<DialogDescription>
							{t("account.security.scanBody")}
						</DialogDescription>
					</DialogHeader>
					<DialogBody className="flex flex-col gap-4">
						<div className="flex flex-col items-center gap-3">
							{/* White quiet zone so the code scans in dark mode too. */}
							<div className="rounded-lg bg-white p-3 shadow-xs">
								<QRCodeSVG
									value={setup.otpauth_url}
									size={168}
									marginSize={0}
								/>
							</div>
							<p className="text-xs text-fg-subtle">
								{t("account.security.manualEntry")}
							</p>
							<div className="flex items-center gap-2">
								<code className="rounded-md bg-surface-sunken px-2 py-1 font-mono text-xs break-all">
									{setup.secret}
								</code>
								<CopyButton value={setup.secret} iconOnly />
							</div>
						</div>
						<FormField
							label={t("account.security.code")}
							htmlFor="code"
							error={errors.message("code")}
						>
							<Input
								{...describedBy("code", errors.message("code"))}
								autoFocus
								autoComplete="one-time-code"
								inputMode="numeric"
								placeholder="123456"
								className="font-mono tracking-widest"
								value={code}
								onChange={(e) => setCode(e.target.value)}
							/>
						</FormField>
						<FormField
							label={t("account.security.password")}
							htmlFor="password"
							error={errors.message("password")}
						>
							<Input
								{...describedBy("password", errors.message("password"))}
								type="password"
								autoComplete="current-password"
								value={password}
								onChange={(e) => setPassword(e.target.value)}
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
							disabled={enable.isPending || code === "" || password === ""}
						>
							{t("account.security.confirm")}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}

function RecoveryCodesDialog({
	codes,
	onClose,
}: {
	codes: string[];
	onClose: () => void;
}) {
	const { t } = useTranslation();
	const text = codes.join("\n");
	const download = () => {
		const url = URL.createObjectURL(
			new Blob([`${text}\n`], { type: "text/plain" }),
		);
		const link = document.createElement("a");
		link.href = url;
		link.download = "pterodactyl-recovery-codes.txt";
		link.click();
		URL.revokeObjectURL(url);
	};

	return (
		// Closing only through the button, so the codes aren't dismissed by accident.
		<Dialog open onOpenChange={() => {}}>
			<DialogContent showClose={false}>
				<DialogHeader>
					<DialogTitle>{t("account.security.recoveryTitle")}</DialogTitle>
					<DialogDescription>
						{t("account.security.recoveryBody")}
					</DialogDescription>
				</DialogHeader>
				<DialogBody className="flex flex-col gap-3">
					<ul className="grid grid-cols-2 gap-x-6 gap-y-1.5 rounded-lg border border-border bg-surface-sunken p-4 font-mono text-sm">
						{codes.map((code) => (
							<li key={code}>{code}</li>
						))}
					</ul>
					<div className="flex gap-2">
						<CopyButton value={text} label={t("account.security.copyCodes")} />
						<Button variant="secondary" size="sm" onClick={download}>
							<Download />
							{t("account.security.downloadCodes")}
						</Button>
					</div>
				</DialogBody>
				<DialogFooter>
					<Button variant="primary" onClick={onClose}>
						{t("account.security.savedCodes")}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}

function DisableDialog({ onClose }: { onClose: () => void }) {
	const { t } = useTranslation();
	const queryClient = useQueryClient();
	const [password, setPassword] = useState("");
	const errors = useServerErrors();
	const disable = useMutation(disableTwoFactorMutation());

	return (
		<Dialog open onOpenChange={(open) => !open && onClose()}>
			<DialogContent>
				<form
					noValidate
					onSubmit={async (event) => {
						event.preventDefault();
						errors.clear();
						try {
							await disable.mutateAsync({ body: { password } });
							await queryClient.invalidateQueries({
								queryKey: accountQueryKey(),
							});
							toast.success(t("account.security.disabledToast"));
							onClose();
						} catch (error) {
							if (!errors.capture(error)) throw error;
						}
					}}
				>
					<DialogHeader>
						<DialogTitle>{t("account.security.disableTitle")}</DialogTitle>
						<DialogDescription>
							{t("account.security.disableBody")}
						</DialogDescription>
					</DialogHeader>
					<DialogBody>
						<FormField
							label={t("account.security.password")}
							htmlFor="disable_password"
							error={errors.message("password")}
						>
							<Input
								{...describedBy("disable_password", errors.message("password"))}
								type="password"
								autoComplete="current-password"
								autoFocus
								value={password}
								onChange={(e) => setPassword(e.target.value)}
							/>
						</FormField>
					</DialogBody>
					<DialogFooter>
						<Button type="button" variant="ghost" onClick={onClose}>
							{t("common.cancel")}
						</Button>
						<Button
							type="submit"
							variant="danger"
							disabled={disable.isPending || password === ""}
						>
							{t("account.security.disable")}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
