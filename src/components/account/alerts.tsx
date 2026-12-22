import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import {
	getAlertSettingsOptions,
	getAlertSettingsQueryKey,
	updateAlertSettingsMutation,
} from "#/api/generated/@tanstack/react-query.gen";
import type { AlertSettings } from "#/api/generated/types.gen";
import { useAccount } from "#/api/use-account";
import { SettingsSection } from "#/components/account/section";
import { Skeleton } from "#/components/ui/skeleton";
import { Switch } from "#/components/ui/switch";

const SERVER_ALERTS = ["server_stopped", "disk_full", "backup_failed"] as const;
const DEFAULTS: Partial<AlertSettings> = { updates_available: false };

/** Which emails to get when something goes wrong. Each switch saves by itself. */
export function AlertsSection() {
	const { t } = useTranslation();
	const queryClient = useQueryClient();
	const account = useAccount();
	const { data: settings, error } = useQuery(getAlertSettingsOptions());
	const update = useMutation({
		...updateAlertSettingsMutation(),
		onSuccess: (saved) =>
			queryClient.setQueryData(getAlertSettingsQueryKey(), saved),
	});
	const alerts: (keyof AlertSettings)[] = account.root_admin
		? [...SERVER_ALERTS, "node_offline", "updates_available"]
		: [...SERVER_ALERTS, "updates_available"];
	// Shows the new position while it saves, and goes back if that fails.
	const shown = update.isPending ? update.variables.body : settings;

	return (
		<SettingsSection
			title={t("account.alerts.title")}
			description={t("account.alerts.description", { email: account.email })}
		>
			{error && !settings ? (
				<p className="text-sm text-danger">{error.message}</p>
			) : !shown ? (
				<Skeleton className="h-32" />
			) : (
				<ul className="flex flex-col gap-4">
					{alerts.map((alert) => (
						<li key={alert} className="flex items-start gap-3">
							<Switch
								id={alert}
								className="mt-0.5"
								checked={shown[alert] ?? DEFAULTS[alert] ?? true}
								disabled={update.isPending}
								onCheckedChange={(on) =>
									update.mutate({ body: { ...shown, [alert]: on } })
								}
							/>
							<label htmlFor={alert} className="text-sm">
								<span className="font-medium text-fg">
									{t(`account.alerts.${alert}.label`)}
								</span>
								<span className="block text-fg-muted">
									{t(`account.alerts.${alert}.hint`)}
								</span>
							</label>
						</li>
					))}
				</ul>
			)}
		</SettingsSection>
	);
}
