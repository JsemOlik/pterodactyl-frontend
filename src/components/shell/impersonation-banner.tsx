import { useMutation } from "@tanstack/react-query";
import { VenetianMask } from "lucide-react";
import { Trans, useTranslation } from "react-i18next";
import { stopImpersonatingMutation } from "#/api/generated/@tanstack/react-query.gen";
import { useAccount } from "#/api/use-account";
import { SwitchUserButton } from "./switch-user-button";

/** Stays above everything while an admin uses the panel as someone else. Its height is `--banner`. */
export function ImpersonationBanner() {
	const { t } = useTranslation();
	const account = useAccount();
	const stop = useMutation(stopImpersonatingMutation());
	if (!account.impersonation) return null;
	return (
		<section
			aria-label={t("impersonation.label")}
			className="sticky top-0 z-40 h-(--banner) bg-bg"
		>
			<div className="flex h-full items-center justify-center gap-3 border-b border-border bg-warning-soft px-3 text-sm text-warning-soft-fg sm:px-4">
				<VenetianMask className="size-4 shrink-0" aria-hidden />
				<p className="min-w-0 truncate">
					<Trans
						t={t}
						i18nKey="impersonation.banner"
						values={{ username: account.username }}
						components={{ b: <strong className="font-semibold" /> }}
					/>
				</p>
				<SwitchUserButton
					size="sm"
					variant="secondary"
					className="shrink-0"
					to={`/admin/users/${account.impersonation.user_id}`}
					onSwitch={() => stop.mutateAsync({})}
				>
					{t("impersonation.stop")}
				</SwitchUserButton>
			</div>
		</section>
	);
}
