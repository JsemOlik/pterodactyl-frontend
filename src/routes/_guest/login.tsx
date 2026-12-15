import { useForm } from "@tanstack/react-form";
import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { Button } from "#/components/ui/button";
import { Card } from "#/components/ui/card";
import { Checkbox } from "#/components/ui/checkbox";
import { Input } from "#/components/ui/input";
import { Label } from "#/components/ui/label";
import { toast } from "#/components/ui/toaster";

export const Route = createFileRoute("/_guest/login")({
	component: LoginPage,
});

// Form UI only. Phase 1 wires this to POST /api/v1/auth/login.
function LoginPage() {
	const { t } = useTranslation();
	const form = useForm({
		defaultValues: { user: "", password: "", remember: true },
		onSubmit: async () => {
			toast(t("auth.notConnected"));
		},
	});

	return (
		<div className="flex flex-col gap-5">
			<div className="flex flex-col gap-1">
				<h1 className="text-xl font-semibold tracking-tight">
					{t("auth.signInTitle")}
				</h1>
				<p className="text-sm text-fg-muted">{t("auth.signInSubtitle")}</p>
			</div>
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
							<div className="flex flex-col gap-1.5">
								<Label htmlFor={field.name}>{t("auth.username")}</Label>
								<Input
									id={field.name}
									name={field.name}
									autoComplete="username"
									autoFocus
									value={field.state.value}
									onBlur={field.handleBlur}
									onChange={(e) => field.handleChange(e.target.value)}
								/>
							</div>
						)}
					</form.Field>
					<form.Field name="password">
						{(field) => (
							<div className="flex flex-col gap-1.5">
								<div className="flex items-center justify-between">
									<Label htmlFor={field.name}>{t("auth.password")}</Label>
									<button
										type="button"
										className="cursor-pointer text-xs text-fg-muted hover:text-fg"
										onClick={() => toast(t("auth.notConnected"))}
									>
										{t("auth.forgotPassword")}
									</button>
								</div>
								<Input
									id={field.name}
									name={field.name}
									type="password"
									autoComplete="current-password"
									value={field.state.value}
									onBlur={field.handleBlur}
									onChange={(e) => field.handleChange(e.target.value)}
								/>
							</div>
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
		</div>
	);
}
