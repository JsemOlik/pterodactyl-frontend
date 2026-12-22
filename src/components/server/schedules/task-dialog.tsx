import { useState } from "react";
import { useTranslation } from "react-i18next";
import type {
	MyServer,
	ScheduleTask,
	TaskAction,
	TaskInput,
} from "#/api/generated/types.gen";
import {
	describedBy,
	FormField,
	useServerErrors,
} from "#/components/form/field";
import { ignoredPatterns } from "#/components/server/backups/create-dialog";
import { KeepField } from "#/components/server/schedules/keep-field";
import { Toggle } from "#/components/server/schedules/schedule-dialog";
import {
	allowedActions,
	allowedSignals,
	MAX_TIME_OFFSET,
	type PowerSignal,
} from "#/components/server/schedules/tasks";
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
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
} from "#/components/ui/select";
import { Textarea } from "#/components/ui/textarea";

/** Add a task to a schedule, or change the one given. */
export function TaskDialog({
	server,
	task,
	first,
	onSubmit,
	onClose,
}: {
	server: MyServer;
	task?: ScheduleTask;
	/** It runs first, so its wait counts from the start of the run. */
	first: boolean;
	onSubmit: (input: TaskInput) => Promise<unknown>;
	onClose: () => void;
}) {
	const { t } = useTranslation();
	// Keep the task's own action listed even if the server can't have backups
	// any more, so the select shows it.
	const actions = [
		...new Set([...(task ? [task.action] : []), ...allowedActions(server)]),
	];
	const signals = allowedSignals(server);
	const [action, setAction] = useState<TaskAction>(
		task?.action ?? actions[0] ?? "command",
	);
	const [command, setCommand] = useState(
		task?.action === "command" ? task.payload : "",
	);
	const [signal, setSignal] = useState<PowerSignal>(
		task?.action === "power"
			? (task.payload as PowerSignal)
			: (signals[0] ?? "start"),
	);
	const [ignored, setIgnored] = useState(
		task?.action === "backup" ? task.payload : "",
	);
	const [keep, setKeep] = useState(String(task?.keep ?? ""));
	const [offset, setOffset] = useState(String(task?.time_offset ?? 0));
	const [continueOnFailure, setContinueOnFailure] = useState(
		task?.continue_on_failure ?? false,
	);
	const [pending, setPending] = useState(false);
	const errors = useServerErrors();

	const actionItems = actions.map((value) => ({
		value,
		label: t(`server.schedules.actions.${value}`),
	}));
	const signalItems = signals.map((value) => ({
		value,
		label: t(`server.schedules.signals.${value}`),
	}));
	const payload = () => {
		switch (action) {
			case "command":
				return command.trim();
			case "power":
				return signal;
			case "backup":
				return ignoredPatterns(ignored).join("\n");
		}
	};

	return (
		<Dialog open onOpenChange={(open) => !open && onClose()}>
			<DialogContent>
				<form
					noValidate
					onSubmit={async (event) => {
						event.preventDefault();
						setPending(true);
						try {
							await onSubmit({
								action,
								payload: payload(),
								time_offset: Number(offset) || 0,
								continue_on_failure: continueOnFailure,
								keep: action === "backup" && keep.trim() ? Number(keep) : null,
							});
							onClose();
						} catch (error) {
							errors.capture(error);
						} finally {
							setPending(false);
						}
					}}
				>
					<DialogHeader>
						<DialogTitle>
							{task
								? t("server.schedules.editTaskTitle")
								: t("server.schedules.addTaskTitle")}
						</DialogTitle>
						<DialogDescription>
							{t("server.schedules.taskBody")}
						</DialogDescription>
					</DialogHeader>
					<DialogBody className="flex flex-col gap-4">
						<FormField
							label={t("server.schedules.action")}
							htmlFor="action"
							error={errors.message("action")}
						>
							<Select
								items={actionItems}
								value={action}
								onValueChange={(value) => {
									setAction(value as TaskAction);
									errors.clear();
								}}
							>
								<SelectTrigger
									{...describedBy("action", errors.message("action"))}
								/>
								<SelectContent>
									{actionItems.map((item) => (
										<SelectItem key={item.value} value={item.value}>
											{item.label}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</FormField>

						{action === "command" ? (
							<FormField
								label={t("server.schedules.command")}
								htmlFor="payload"
								error={errors.message("payload")}
							>
								<Input
									{...describedBy("payload", errors.message("payload"))}
									autoFocus
									autoComplete="off"
									spellCheck={false}
									className="font-mono text-xs"
									placeholder="say Restarting in 5 minutes!"
									value={command}
									onChange={(e) => {
										setCommand(e.target.value);
										errors.clear("payload");
									}}
								/>
							</FormField>
						) : null}
						{action === "power" ? (
							<FormField
								label={t("server.schedules.signal")}
								htmlFor="payload"
								error={errors.message("payload")}
							>
								<Select
									items={signalItems}
									value={signal}
									onValueChange={(value) => setSignal(value as PowerSignal)}
								>
									<SelectTrigger
										{...describedBy("payload", errors.message("payload"))}
									/>
									<SelectContent>
										{signalItems.map((item) => (
											<SelectItem key={item.value} value={item.value}>
												{item.label}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
							</FormField>
						) : null}
						{action === "backup" ? (
							<KeepField
								value={keep}
								limit={server.feature_limits.backups}
								error={errors.message("keep")}
								onChange={(value) => {
									setKeep(value);
									errors.clear("keep");
								}}
							/>
						) : null}
						{action === "backup" ? (
							<FormField
								label={t("server.backups.ignored")}
								htmlFor="payload"
								error={errors.message("payload")}
								hint={t("server.schedules.backupHint")}
							>
								<Textarea
									{...describedBy(
										"payload",
										errors.message("payload"),
										t("server.schedules.backupHint"),
									)}
									rows={3}
									spellCheck={false}
									className="font-mono text-xs"
									placeholder={"logs/\n*.log"}
									value={ignored}
									onChange={(e) => setIgnored(e.target.value)}
								/>
							</FormField>
						) : null}

						<FormField
							label={t("server.schedules.offset")}
							htmlFor="time_offset"
							error={errors.message("time_offset")}
							hint={
								first
									? t("server.schedules.offsetHintFirst")
									: t("server.schedules.offsetHint")
							}
						>
							<Input
								{...describedBy(
									"time_offset",
									errors.message("time_offset"),
									true,
								)}
								type="number"
								inputMode="numeric"
								min={0}
								max={MAX_TIME_OFFSET}
								className="w-32 tabular-nums"
								value={offset}
								onChange={(e) => {
									setOffset(e.target.value);
									errors.clear("time_offset");
								}}
							/>
						</FormField>

						<Toggle
							id="continue"
							label={t("server.schedules.continueOnFailure")}
							hint={t("server.schedules.continueOnFailureHint")}
							checked={continueOnFailure}
							onChange={setContinueOnFailure}
						/>
					</DialogBody>
					<DialogFooter>
						<Button type="button" variant="ghost" onClick={onClose}>
							{t("common.cancel")}
						</Button>
						<Button type="submit" variant="primary" disabled={pending}>
							{task ? t("common.save") : t("server.schedules.addTask")}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
