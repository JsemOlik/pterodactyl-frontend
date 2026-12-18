import { useForm } from "@tanstack/react-form";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { KeyRound } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { isApiError } from "#/api/client";
import {
	loginCheckpointMutation,
	loginMutation,
	passkeyLoginMutation,
	startPasskeyLoginMutation,
} from "#/api/generated/@tanstack/react-query.gen";
import type { AccountResource } from "#/api/generated/types.gen";
import { safeRedirect, setAccount } from "#/api/session";
import {
	describedBy,
	FormField,
	useServerErrors,
} from "#/components/form/field";
import { Button } from "#/components/ui/button";
import { Card } from "#/components/ui/card";
import { Checkbox } from "#/components/ui/checkbox";
import { Input } from "#/components/ui/input";
import { Label } from "#/components/ui/label";
import { toast } from "#/components/ui/toaster";
import { passkeysSupported, requestPasskey } from "#/lib/passkeys";

export const Route = createFileRoute("/_guest/login")({
	validateSearch: (search: Record<string, unknown>): { redirect?: string } => ({
		redirect: typeof search.redirect === "string" ? search.redirect : undefined,
	}),
	component: LoginPage,
});

function LoginPage() {
	const [step, setStep] = useState<"credentials" | "two-factor">("credentials");
	const [passkeyAvailable, setPasskeyAvailable] = useState(false);
	const queryClient = useQueryClient();
	const navigate = useNavigate();
	const { redirect } = Route.useSearch();

	const finish = (account: AccountResource) => {
		setAccount(queryClient, account);
		void navigate({ to: safeRedirect(redirect) });
	};

	return step === "credentials" ? (
		<CredentialsStep
			onTwoFactor={(passkey) => {
				setPasskeyAvailable(passkey);
				setStep("two-factor");
			}}
			onDone={finish}
		/>
	) : (
		<TwoFactorStep
			passkeyAvailable={passkeyAvailable}
			onBack={() => setStep("credentials")}
			onDone={finish}
		/>
	);
}

/**
 * Gets a challenge from the panel and asks the browser for a passkey to answer it. `answer` resolves to
 * `null` when the user cancels, so callers only report real failures.
 */
function usePasskeyAnswer() {
	const options = useMutation(startPasskeyLoginMutation());
	return {
		pending: options.isPending,
		answer: async () => {
			const { public_key } = await options.mutateAsync({});
			return requestPasskey(public_key as Record<string, unknown>);
		},
	};
}

function Heading({ title, subtitle }: { title: string; subtitle: string }) {
	return (
		<div className="flex flex-col gap-1">
			<h1 className="text-xl font-semibold tracking-tight">{title}</h1>
			<p className="text-sm text-fg-muted">{subtitle}</p>
		</div>
	);
}

function CredentialsStep({
	onTwoFactor,
	onDone,
}: {
	onTwoFactor: (passkeyAvailable: boolean) => void;
	onDone: (account: AccountResource) => void;
}) {
	const { t } = useTranslation();
	const errors = useServerErrors();
	const login = useMutation(loginMutation());
	const passkey = usePasskeyAnswer();
	const passkeyLogin = useMutation(passkeyLoginMutation());
	const [passkeyBusy, setPasskeyBusy] = useState(false);
	const form = useForm({
		defaultValues: { user: "", password: "", remember: true },
		onSubmit: async ({ value }) => {
			errors.clear();
			try {
				const result = await login.mutateAsync({ body: value });
				if (result.two_factor_required) onTwoFactor(result.passkey_available);
				else if (result.account) onDone(result.account);
			} catch (error) {
				if (!errors.capture(error)) throw error;
			}
		},
	});

	return (
		<div className="flex flex-col gap-5">
			<Heading
				title={t("auth.signInTitle")}
				subtitle={t("auth.signInSubtitle")}
			/>
			<Card className="p-5">
				<form
					noValidate
					className="flex flex-col gap-4"
					onSubmit={(event) => {
						event.preventDefault();
						void form.handleSubmit();
					}}
				>
					<form.Field name="user">
						{(field) => (
							<FormField
								label={t("auth.username")}
								htmlFor="user"
								error={errors.message("user")}
							>
								<Input
									{...describedBy("user", errors.message("user"))}
									autoComplete="username"
									autoFocus
									value={field.state.value}
									onBlur={field.handleBlur}
									onChange={(e) => field.handleChange(e.target.value)}
								/>
							</FormField>
						)}
					</form.Field>
					<form.Field name="password">
						{(field) => (
							<FormField
								label={t("auth.password")}
								htmlFor="password"
								error={errors.message("password")}
								aside={
									<Link
										to="/password/forgot"
										className="text-xs text-fg-muted hover:text-fg"
									>
										{t("auth.forgotPassword")}
									</Link>
								}
							>
								<Input
									{...describedBy("password", errors.message("password"))}
									type="password"
									autoComplete="current-password"
									value={field.state.value}
									onBlur={field.handleBlur}
									onChange={(e) => field.handleChange(e.target.value)}
								/>
							</FormField>
						)}
					</form.Field>
					<form.Field name="remember">
						{(field) => (
							<Label className="cursor-pointer font-normal text-fg-muted">
								<Checkbox
									checked={field.state.value}
									onCheckedChange={(checked) => field.handleChange(checked)}
								/>
								{t("auth.remember")}
							</Label>
						)}
					</form.Field>
					<form.Subscribe selector={(state) => state.isSubmitting}>
						{(isSubmitting) => (
							<Button
								type="submit"
								variant="primary"
								size="lg"
								className="mt-1 w-full"
								disabled={isSubmitting}
							>
								{t("auth.submit")}
							</Button>
						)}
					</form.Subscribe>
				</form>
			</Card>
			{passkeysSupported() ? (
				<div className="flex flex-col gap-3">
					<div className="flex items-center gap-3 text-xs text-fg-subtle">
						<span className="h-px flex-1 bg-border" />
						{t("auth.or")}
						<span className="h-px flex-1 bg-border" />
					</div>
					<Button
						type="button"
						variant="secondary"
						size="lg"
						className="w-full"
						disabled={passkeyBusy || passkey.pending}
						onClick={async () => {
							errors.clear();
							setPasskeyBusy(true);
							try {
								const credential = await passkey.answer();
								if (!credential) return;
								const result = await passkeyLogin.mutateAsync({
									body: {
										credential: credential as Record<string, unknown>,
										remember: form.state.values.remember,
									},
								});
								if (result.account) onDone(result.account);
							} catch (error) {
								if (!errors.capture(error))
									toast.error(t("auth.passkeyFailed"));
							} finally {
								setPasskeyBusy(false);
							}
						}}
					>
						<KeyRound />
						{t("auth.passkeySignIn")}
					</Button>
					{errors.message("credential") ? (
						<p role="alert" className="text-center text-sm text-danger">
							{errors.message("credential")}
						</p>
					) : null}
				</div>
			) : null}
		</div>
	);
}

function TwoFactorStep({
	passkeyAvailable,
	onBack,
	onDone,
}: {
	passkeyAvailable: boolean;
	onBack: () => void;
	onDone: (account: AccountResource) => void;
}) {
	const { t } = useTranslation();
	const [useRecovery, setUseRecovery] = useState(false);
	const [value, setValue] = useState("");
	const errors = useServerErrors();
	const checkpoint = useMutation(loginCheckpointMutation());
	const passkey = usePasskeyAnswer();
	const field = useRecovery ? "recovery_code" : "code";
	const error =
		errors.message(field) ??
		errors.message("code") ??
		errors.message("passkey");

	const submit = async (passkeyAnswer?: Record<string, unknown>) => {
		errors.clear();
		try {
			const result = await checkpoint.mutateAsync({
				body: passkeyAnswer
					? { passkey: passkeyAnswer }
					: useRecovery
						? { recovery_code: value }
						: { code: value },
			});
			if (result.account) onDone(result.account);
		} catch (caught) {
			if (!errors.capture(caught)) throw caught;
			// The pending sign-in lapses after five minutes: start over.
			const expired =
				isApiError(caught) && /expired/i.test(caught.fieldError("code") ?? "");
			if (expired) {
				toast.error(caught.message);
				onBack();
			}
		}
	};

	return (
		<div className="flex flex-col gap-5">
			<Heading
				title={t("auth.twoFactorTitle")}
				subtitle={
					useRecovery ? t("auth.recoverySubtitle") : t("auth.twoFactorSubtitle")
				}
			/>
			<Card className="p-5">
				<form
					noValidate
					className="flex flex-col gap-4"
					onSubmit={(event) => {
						event.preventDefault();
						void submit();
					}}
				>
					<FormField
						label={useRecovery ? t("auth.recoveryCode") : t("auth.code")}
						htmlFor={field}
						error={error}
					>
						<Input
							key={field}
							{...describedBy(field, error)}
							autoFocus
							autoComplete="one-time-code"
							inputMode={useRecovery ? "text" : "numeric"}
							placeholder={useRecovery ? "xxxxx-xxxxx" : "123456"}
							className="font-mono tracking-widest"
							value={value}
							onChange={(e) => {
								setValue(e.target.value);
								errors.clear();
							}}
						/>
					</FormField>
					<Button
						type="submit"
						variant="primary"
						size="lg"
						className="w-full"
						disabled={checkpoint.isPending || value.trim() === ""}
					>
						{t("auth.verify")}
					</Button>
				</form>
			</Card>
			<div className="flex flex-col items-center gap-2 text-sm">
				{passkeyAvailable && passkeysSupported() ? (
					<button
						type="button"
						className="inline-flex cursor-pointer items-center gap-1.5 text-fg-muted hover:text-fg disabled:cursor-default disabled:opacity-60"
						disabled={passkey.pending || checkpoint.isPending}
						onClick={async () => {
							errors.clear();
							try {
								const credential = await passkey.answer();
								if (credential) {
									await submit(credential as Record<string, unknown>);
								}
							} catch {
								toast.error(t("auth.passkeyFailed"));
							}
						}}
					>
						<KeyRound className="size-4" />
						{t("auth.passkeyInstead")}
					</button>
				) : null}
				<button
					type="button"
					className="cursor-pointer text-fg-muted hover:text-fg"
					onClick={() => {
						setUseRecovery((current) => !current);
						setValue("");
						errors.clear();
					}}
				>
					{useRecovery ? t("auth.useAuthenticator") : t("auth.useRecoveryCode")}
				</button>
				<button
					type="button"
					className="cursor-pointer text-fg-subtle hover:text-fg"
					onClick={onBack}
				>
					{t("auth.backToSignIn")}
				</button>
			</div>
		</div>
	);
}
