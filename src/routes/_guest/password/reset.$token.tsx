import { useMutation } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { resetPasswordMutation } from "#/api/generated/@tanstack/react-query.gen";
import {
	describedBy,
	FormField,
	useServerErrors,
} from "#/components/form/field";
import { Button } from "#/components/ui/button";
import { Card } from "#/components/ui/card";
import { Input } from "#/components/ui/input";
import { toast } from "#/components/ui/toaster";

export const Route = createFileRoute("/_guest/password/reset/$token")({
	validateSearch: (search: Record<string, unknown>): { email: string } => ({
		email: typeof search.email === "string" ? search.email : "",
	}),
	component: ResetPasswordPage,
});

function ResetPasswordPage() {
	const { t } = useTranslation();
	const navigate = useNavigate();
	const { token } = Route.useParams();
	const { email } = Route.useSearch();
	const [password, setPassword] = useState("");
	const [confirmation, setConfirmation] = useState("");
	const errors = useServerErrors();
	const reset = useMutation(resetPasswordMutation());
	// A bad or used token comes back as an error on `email`.
	const linkError = errors.message("email") ?? errors.message("token");

	return (
		<div className="flex flex-col gap-5">
			<div className="flex flex-col gap-1">
				<h1 className="text-xl font-semibold tracking-tight">
					{t("auth.resetTitle")}
				</h1>
				<p className="text-sm text-fg-muted">{t("auth.resetSubtitle")}</p>
			</div>
			<Card className="p-5">
				<form
					noValidate
					className="flex flex-col gap-4"
					onSubmit={async (event) => {
						event.preventDefault();
						errors.clear();
						try {
							await reset.mutateAsync({
								body: {
									token,
									email,
									password,
									password_confirmation: confirmation,
								},
							});
							toast.success(t("auth.resetDone"));
							void navigate({ to: "/login", search: {} });
						} catch (error) {
							if (!errors.capture(error)) throw error;
						}
					}}
				>
					<FormField label={t("auth.email")} htmlFor="email" error={linkError}>
						{/* Read-only, so password managers save the new password for this account. */}
						<Input
							{...describedBy("email", linkError)}
							type="email"
							autoComplete="username"
							readOnly
							value={email}
						/>
					</FormField>
					<FormField
						label={t("auth.newPassword")}
						htmlFor="password"
						error={errors.message("password")}
						hint={t("auth.passwordHint")}
					>
						<Input
							{...describedBy("password", errors.message("password"), true)}
							type="password"
							autoComplete="new-password"
							autoFocus
							value={password}
							onChange={(e) => setPassword(e.target.value)}
						/>
					</FormField>
					<FormField
						label={t("auth.confirmPassword")}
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
					<Button
						type="submit"
						variant="primary"
						size="lg"
						className="w-full"
						disabled={reset.isPending || password === ""}
					>
						{t("auth.resetSubmit")}
					</Button>
				</form>
			</Card>
			<Link
				to="/login"
				search={{}}
				className="text-center text-sm text-fg-muted hover:text-fg"
			>
				{t("auth.backToSignIn")}
			</Link>
		</div>
	);
}
