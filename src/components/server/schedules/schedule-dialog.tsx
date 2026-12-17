import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { Cron, Schedule, ScheduleInput } from "#/api/generated/types.gen";
import {
	describedBy,
	FormField,
	useServerErrors,
} from "#/components/form/field";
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
import { Input } from "#/components/ui/input";
import { Switch } from "#/components/ui/switch";
import {
	CRON_FIELDS,
	CRON_PRESETS,
	type CronPreset,
	cronPreset,
} from "#/lib/cron";

/** Create a schedule, or change the one given. */
export function ScheduleDialog({
	schedule,
	onSubmit,
	onClose,
}: {
	schedule?: Schedule;
	onSubmit: (input: ScheduleInput) => Promise<unknown>;
	onClose: () => void;
}) {
	const { t } = useTranslation();
	const [name, setName] = useState(schedule?.name ?? "");
	const [cron, setCron] = useState<Cron>(
		schedule?.cron ?? { ...CRON_PRESETS.daily },
	);
	const [active, setActive] = useState(schedule?.is_active ?? true);
	const [onlineOnly, setOnlineOnly] = useState(
		schedule?.only_when_online ?? false,
	);
	const [pending, setPending] = useState(false);
	const errors = useServerErrors();
	const preset = cronPreset(cron);
	// The panel reports a timetable that never runs on `cron`, and a missing
	// field on `cron.<field>`.
	const cronError =
		errors.message("cron") ??
		Object.entries(errors.errors).find(([field]) =>
			field.startsWith("cron."),
		)?.[1][0];

	const choose = (next: Cron) => {
		setCron(next);
		errors.clear();
	};

	return (
		<Dialog open onOpenChange={(open) => !open && onClose()}>
			<DialogContent className="sm:max-w-lg">
				<form
					noValidate
					onSubmit={async (event) => {
						event.preventDefault();
						setPending(true);
						try {
							await onSubmit({
								name: name.trim(),
								cron,
								is_active: active,
								only_when_online: onlineOnly,
							});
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
						<DialogTitle>
							{schedule
								? t("server.schedules.editTitle")
								: t("server.schedules.createTitle")}
						</DialogTitle>
						<DialogDescription>
							{t("server.schedules.dialogBody")}
						</DialogDescription>
					</DialogHeader>
					<DialogBody className="flex flex-col gap-4">
						<FormField
							label={t("server.schedules.name")}
							htmlFor="name"
							error={errors.message("name")}
						>
							<Input
								{...describedBy("name", errors.message("name"))}
								autoFocus
								autoComplete="off"
								maxLength={191}
								placeholder={t("server.schedules.namePlaceholder")}
								value={name}
								onChange={(e) => {
									setName(e.target.value);
									errors.clear("name");
								}}
							/>
						</FormField>

						<fieldset
							className="flex flex-col gap-2"
							aria-describedby={cronError ? "cron-error" : "cron-hint"}
						>
							<legend className="mb-1.5 text-sm font-medium text-fg">
								{t("server.schedules.when")}
							</legend>
							<div className="flex flex-wrap gap-1.5">
								{(Object.keys(CRON_PRESETS) as CronPreset[]).map((key) => (
									<Button
										key={key}
										type="button"
										size="sm"
										variant={preset === key ? "primary" : "secondary"}
										aria-pressed={preset === key}
										onClick={() => choose({ ...CRON_PRESETS[key] })}
									>
										{t(`server.schedules.presets.${key}`)}
									</Button>
								))}
							</div>
							<div className="grid grid-cols-5 gap-2">
								{CRON_FIELDS.map((field) => (
									<div key={field} className="flex flex-col gap-1">
										<label
											htmlFor={`cron-${field}`}
											className="text-xs text-fg-muted"
										>
											{t(`server.schedules.fields.${field}`)}
										</label>
										<Input
											id={`cron-${field}`}
											name={`cron.${field}`}
											aria-invalid={cronError ? true : undefined}
											autoComplete="off"
											spellCheck={false}
											maxLength={191}
											className="font-mono text-xs"
											value={cron[field]}
											onChange={(e) =>
												choose({ ...cron, [field]: e.target.value })
											}
										/>
									</div>
								))}
							</div>
							{cronError ? (
								<p id="cron-error" role="alert" className="text-xs text-danger">
									{cronError}
								</p>
							) : (
								<p id="cron-hint" className="text-xs text-fg-subtle">
									{t("server.schedules.cronHint")}
								</p>
							)}
						</fieldset>

						<Toggle
							id="active"
							label={t("server.schedules.active")}
							hint={t("server.schedules.activeHint")}
							checked={active}
							onChange={setActive}
						/>
						<Toggle
							id="online-only"
							label={t("server.schedules.onlineOnly")}
							hint={t("server.schedules.onlineOnlyHint")}
							checked={onlineOnly}
							onChange={setOnlineOnly}
						/>
					</DialogBody>
					<DialogFooter>
						<Button type="button" variant="ghost" onClick={onClose}>
							{t("common.cancel")}
						</Button>
						<Button type="submit" variant="primary" disabled={pending}>
							{schedule ? t("common.save") : t("server.schedules.create")}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}

export function Toggle({
	id,
	label,
	hint,
	checked,
	onChange,
}: {
	id: string;
	label: string;
	hint: string;
	checked: boolean;
	onChange: (checked: boolean) => void;
}) {
	return (
		<div className="flex items-start justify-between gap-4">
			<div className="flex flex-col">
				<span id={`${id}-label`} className="text-sm font-medium text-fg">
					{label}
				</span>
				<span id={`${id}-hint`} className="text-xs text-fg-muted">
					{hint}
				</span>
			</div>
			<Switch
				aria-labelledby={`${id}-label`}
				aria-describedby={`${id}-hint`}
				checked={checked}
				onCheckedChange={onChange}
			/>
		</div>
	);
}
