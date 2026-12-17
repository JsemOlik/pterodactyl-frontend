import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { Backup } from "#/api/generated/types.gen";
import { Button } from "#/components/ui/button";
import { Checkbox } from "#/components/ui/checkbox";
import {
	Dialog,
	DialogBody,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "#/components/ui/dialog";

/** Asks before replacing the server's files, and whether to empty it first. */
export function RestoreBackupDialog({
	backup,
	onRestore,
	onClose,
}: {
	backup: Backup;
	onRestore: (truncate: boolean) => Promise<unknown>;
	onClose: () => void;
}) {
	const { t } = useTranslation();
	const [truncate, setTruncate] = useState(false);
	const [pending, setPending] = useState(false);

	return (
		<Dialog open onOpenChange={(open) => !open && onClose()}>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>
						{t("server.backups.restoreTitle", { name: backup.name })}
					</DialogTitle>
					<DialogDescription>
						{t("server.backups.restoreBody")}
					</DialogDescription>
				</DialogHeader>
				<DialogBody>
					<div className="flex items-start gap-3">
						<Checkbox
							aria-labelledby="truncate-label"
							aria-describedby="truncate-hint"
							className="mt-0.5"
							checked={truncate}
							onCheckedChange={setTruncate}
						/>
						<div className="flex flex-col">
							<span id="truncate-label" className="text-sm font-medium text-fg">
								{t("server.backups.truncate")}
							</span>
							<span id="truncate-hint" className="text-xs text-fg-muted">
								{t("server.backups.truncateHint")}
							</span>
						</div>
					</div>
				</DialogBody>
				<DialogFooter>
					<Button type="button" variant="ghost" onClick={onClose}>
						{t("common.cancel")}
					</Button>
					<Button
						variant={truncate ? "danger" : "primary"}
						disabled={pending}
						onClick={async () => {
							setPending(true);
							try {
								await onRestore(truncate);
								onClose();
							} catch {
								// Already shown as a toast; stay open to retry or cancel.
							} finally {
								setPending(false);
							}
						}}
					>
						{t("server.backups.restore")}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
