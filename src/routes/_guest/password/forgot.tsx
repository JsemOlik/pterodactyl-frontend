import { useMutation } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { MailCheck } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { forgotPasswordMutation } from "#/api/generated/@tanstack/react-query.gen";
import {
	describedBy,
	FormField,
	useServerErrors,
} from "#/components/form/field";
import { Button } from "#/components/ui/button";
import { Card } from "#/components/ui/card";
import { Input } from "#/components/ui/input";

export const Route = createFileRoute("/_guest/password/forgot")({
	component: ForgotPasswordPage,
});

function ForgotPasswordPage() {
	const { t } = useTranslation();
	const [email, setEmail] = useState("");
	const [sentTo, setSentTo] = useState<string | null>(null);
	const errors = useServerErrors();
	const forgot = useMutation(forgotPasswordMutation());

	if (sentTo) {
		return (
			<div className="flex flex-col items-center gap-4 text-center">
				<div className="flex size-10 items-center justify-center rounded-lg border border-border bg-surface text-fg-subtle shadow-xs">
					<MailCheck className="size-5" />
				</div>
				<div className="flex flex-col gap-1">
					<h1 className="text-xl font-semibold tracking-tight">
						{t("auth.linkSentTitle")}
					</h1>
					<p className="text-sm text-fg-muted">
						{t("auth.linkSent", { email: sentTo })}
					</p>
				</div>
				<Link
					to="/login"
					search={{}}
					className="text-sm text-fg-muted hover:text-fg"
				>
					{t("auth.backToSignIn")}
				</Link>
			</div>
		);
	}

	return (
		<div className="flex flex-col gap-5">
			<div className="flex flex-col gap-1">
				<h1 className="text-xl font-semibold tracking-tight">
					{t("auth.forgotTitle")}
				</h1>
				<p className="text-sm text-fg-muted">{t("auth.forgotSubtitle")}</p>
			</div>
			<Card className="p-5">
				<form
					noValidate
					className="flex flex-col gap-4"
					onSubmit={async (event) => {
						event.preventDefault();
						errors.clear();
						try {
							await forgot.mutateAsync({ body: { email } });
							setSentTo(email);
						} catch (error) {
							if (!errors.capture(error)) throw error;
						}
					}}
				>
					<FormField
						label={t("auth.email")}
						htmlFor="email"
						error={errors.message("email")}
					>
						<Input
							{...describedBy("email", errors.message("email"))}
							type="email"
							autoComplete="email"
							autoFocus
							value={email}
							onChange={(e) => setEmail(e.target.value)}
						/>
					</FormField>
					<Button
						type="submit"
						variant="primary"
						size="lg"
						className="w-full"
						disabled={forgot.isPending || email.trim() === ""}
					>
						{t("auth.sendLink")}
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
