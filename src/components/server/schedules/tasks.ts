import type {
	MyServer,
	ScheduleTask,
	TaskAction,
} from "#/api/generated/types.gen";
import { can } from "#/components/server/status";

export const POWER_SIGNALS = ["start", "stop", "restart", "kill"] as const;
export type PowerSignal = (typeof POWER_SIGNALS)[number];

/** The longest wait between tasks the panel allows, in seconds. */
export const MAX_TIME_OFFSET = 900;

/** The permission a task needs besides `schedule.update`, as the panel checks it. */
export function taskPermission(action: TaskAction, payload: string): string {
	switch (action) {
		case "command":
			return "control.console";
		case "backup":
			return "backup.create";
		case "power":
			switch (payload.trim()) {
				case "start":
					return "control.start";
				case "restart":
					return "control.restart";
				default:
					return "control.stop";
			}
	}
}

/** Whether the user may add a task like this one, or change this one. */
export function canManageTask(
	server: Pick<MyServer, "permissions" | "capabilities">,
	task: Pick<ScheduleTask, "action" | "payload">,
): boolean {
	return (
		can(server, "schedule.update") &&
		(task.action !== "command" || server.capabilities.includes("console")) &&
		(task.action !== "backup" || server.capabilities.includes("backups")) &&
		can(server, taskPermission(task.action, task.payload))
	);
}

/** The power signals the user may schedule. */
export function allowedSignals(
	server: Pick<MyServer, "permissions">,
): PowerSignal[] {
	return POWER_SIGNALS.filter((signal) =>
		can(server, taskPermission("power", signal)),
	);
}

/** The actions the user may add, given their permissions and the backup limit. */
export function allowedActions(
	server: Pick<MyServer, "permissions" | "feature_limits" | "capabilities">,
): TaskAction[] {
	const actions: TaskAction[] = [];
	if (server.capabilities.includes("console") && can(server, "control.console"))
		actions.push("command");
	if (allowedSignals(server).length > 0) actions.push("power");
	if (
		server.capabilities.includes("backups") &&
		can(server, "backup.create") &&
		server.feature_limits.backups > 0
	) {
		actions.push("backup");
	}
	return actions;
}

/** Seconds as "45s", "2m" or "2m 30s". */
export function formatOffset(seconds: number): string {
	const minutes = Math.floor(seconds / 60);
	const rest = seconds % 60;
	if (minutes === 0) return `${rest}s`;
	return rest === 0 ? `${minutes}m` : `${minutes}m ${rest}s`;
}
