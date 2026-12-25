import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ConfirmDialog } from "#/components/confirm-dialog";
import { Button } from "#/components/ui/button";
import { useUploadQueue } from "#/components/uploads/uploads-provider";
import { totals } from "#/lib/uploads/queue";
import { announceUserSwitch } from "#/lib/user-switch";

/**
 * Starts or stops impersonating with `onSwitch`, then loads the panel from scratch at `to`, so nothing the previous
 * user saw is left in memory. Uploads belong to the previous user too, so it asks before canceling those.
 */
export function SwitchUserButton({
	onSwitch,
	to,
	children,
	...props
}: Omit<React.ComponentProps<typeof Button>, "onClick"> & {
	onSwitch: () => Promise<unknown>;
	to: string;
}) {
	const { t } = useTranslation();
	const uploads = useUploadQueue();
	const [confirming, setConfirming] = useState(false);
	const [pending, setPending] = useState(false);
	const go = async () => {
		setPending(true);
		try {
			await onSwitch();
		} catch (error) {
			setPending(false);
			throw error;
		}
		uploads.cancel();
		announceUserSwitch();
		window.location.assign(to);
	};
	return (
		<>
			<Button
				{...props}
				disabled={pending || props.disabled}
				onClick={() => {
					if (totals(uploads.snapshot().entries).pending) setConfirming(true);
					// A failed mutation already shows a toast.
					else go().catch(() => {});
				}}
			>
				{children}
			</Button>
			<ConfirmDialog
				open={confirming}
				onOpenChange={setConfirming}
				title={t("impersonation.uploadsTitle")}
				description={t("impersonation.uploadsBody")}
				confirmLabel={children}
				pending={pending}
				onConfirm={go}
			/>
		</>
	);
}
