import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { ScheduleInput, TaskInput } from "#/api/generated/types.gen";
import { useServerErrors } from "#/components/form/field";
import { Button } from "#/components/ui/button";
import {
	Dialog,
	DialogBody,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "#/components/ui/dialog";
import { CRON_PRESETS } from "#/lib/cron";
import { KeepField } from "./keep-field";

const TIMETABLES = ["everySixHours", "daily", "weekly"] as const;

/** Makes a schedule that only backs the server up, in one step. */
export function AutomaticBackupsDialog({
	limit,
	onSubmit,
	onClose,
}: {
	/** How many backups the server can have. */
	limit: number;
	onSubmit: (schedule: ScheduleInput, task: TaskInput) => Promise<unknown>;
	onClose: () => void;
}) {
	const { t } = useTranslation();
	const [when, setWhen] = useState<(typeof TIMETABLES)[number]>("daily");
	const [keep, setKeep] = useState(String(Math.min(7, limit)));
	const [pending, setPending] = useState(false);
	const errors = useServerErrors();

	return (
		<Dialog open onOpenChange={(open) => !open && onClose()}>
			<DialogContent>
				<form
					noValidate
					onSubmit={async (event) => {
						event.preventDefault();
						setPending(true);
						try {
							await onSubmit(
								{
									name: t("server.schedules.automatic.name"),
									cron: { ...CRON_PRESETS[when] },
								},
								{ action: "backup", time_offset: 0, keep: Number(keep) },
							);
							onClose();
						} catch (error) {
							// Anything but a validation error is already a toast.
							errors.capture(error);
						} finally {
							setPending(false);
						}
					}}
				>
					<DialogHeader>
						<DialogTitle>{t("server.schedules.automatic.title")}</DialogTitle>
						<DialogDescription>
							{t("server.schedules.automatic.body")}
						</DialogDescription>
					</DialogHeader>
					<DialogBody className="flex flex-col gap-4">
						<fieldset className="flex flex-col gap-2">
							<legend className="mb-1.5 text-sm font-medium text-fg">
								{t("server.schedules.when")}
							</legend>
							<div className="flex flex-wrap gap-1.5">
								{TIMETABLES.map((key) => (
									<Button
										key={key}
										type="button"
										size="sm"
										variant={when === key ? "primary" : "secondary"}
										aria-pressed={when === key}
										onClick={() => setWhen(key)}
									>
										{t(`server.schedules.presets.${key}`)}
									</Button>
								))}
							</div>
						</fieldset>
						<KeepField
							required
							value={keep}
							limit={limit}
							error={errors.message("keep")}
							onChange={(value) => {
								setKeep(value);
								errors.clear("keep");
							}}
						/>
					</DialogBody>
					<DialogFooter>
						<Button type="button" variant="ghost" onClick={onClose}>
							{t("common.cancel")}
						</Button>
						<Button type="submit" variant="primary" disabled={pending}>
							{t("server.schedules.automatic.create")}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
