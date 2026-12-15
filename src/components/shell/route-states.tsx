import {
	type ErrorComponentProps,
	Link,
	useRouter,
} from "@tanstack/react-router";
import { RotateCw } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button, buttonVariants } from "#/components/ui/button";
import { LogoMark } from "./logo";

function Frame({ children }: { children: React.ReactNode }) {
	return (
		<div className="flex min-h-[60dvh] flex-1 flex-col items-center justify-center gap-5 px-6 py-16 text-center">
			{children}
		</div>
	);
}

export function NotFound() {
	const { t } = useTranslation();
	return (
		<Frame>
			<LogoMark className="size-8 opacity-90" />
			<div className="flex max-w-sm flex-col gap-1.5">
				<p className="font-mono text-xs text-fg-subtle">
					{t("errors.notFoundCode")}
				</p>
				<h1 className="text-xl font-semibold tracking-tight">
					{t("errors.notFoundTitle")}
				</h1>
				<p className="text-sm text-fg-muted">{t("errors.notFoundBody")}</p>
			</div>
			<Link to="/" className={buttonVariants({ variant: "secondary" })}>
				{t("errors.goHome")}
			</Link>
		</Frame>
	);
}

export function RouteError({ error, reset }: ErrorComponentProps) {
	const { t } = useTranslation();
	const router = useRouter();
	const message = error instanceof Error ? error.message : String(error);

	return (
		<Frame>
			<div className="flex max-w-md flex-col gap-1.5">
				<h1 className="text-xl font-semibold tracking-tight">
					{t("errors.errorTitle")}
				</h1>
				<p className="text-sm text-fg-muted">{t("errors.errorBody")}</p>
			</div>
			<div className="flex gap-2">
				<Button
					variant="primary"
					onClick={() => {
						reset();
						void router.invalidate();
					}}
				>
					<RotateCw />
					{t("errors.retry")}
				</Button>
				<Button onClick={() => window.location.reload()}>
					{t("errors.reload")}
				</Button>
			</div>
			{message ? (
				<details className="w-full max-w-md text-left">
					<summary className="cursor-pointer text-xs text-fg-subtle hover:text-fg-muted">
						{t("errors.details")}
					</summary>
					<pre className="mt-2 overflow-x-auto rounded-md border border-border bg-surface-sunken p-3 font-mono text-xs whitespace-pre-wrap text-fg-muted">
						{message}
					</pre>
				</details>
			) : null}
		</Frame>
	);
}
