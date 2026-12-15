import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { MountInput, MountResource } from "#/api/generated/types.gen";
import { Toggle } from "#/components/admin/toggle";
import {
	describedBy,
	FormField,
	useServerErrors,
} from "#/components/form/field";
import { Button } from "#/components/ui/button";
import { Input } from "#/components/ui/input";

export const blankMount: MountInput = {
	name: "",
	description: null,
	source: "",
	target: "",
	read_only: false,
	user_mountable: false,
};

export function mountInput(mount: MountResource): MountInput {
	return {
		name: mount.name,
		description: mount.description ?? null,
		source: mount.source,
		target: mount.target,
		read_only: mount.read_only,
		user_mountable: mount.user_mountable,
	};
}

export function MountForm({
	initial,
	submitLabel,
	onSubmit,
}: {
	initial: MountInput;
	submitLabel: string;
	/** Rejects with the API error so 422s land next to their fields. */
	onSubmit: (input: MountInput) => Promise<unknown>;
}) {
	const { t } = useTranslation();
	const [input, setInput] = useState(initial);
	const [pending, setPending] = useState(false);
	const errors = useServerErrors();
	const set = <K extends keyof MountInput>(key: K, value: MountInput[K]) => {
		setInput((current) => ({ ...current, [key]: value }));
		errors.clear(key);
	};

	return (
		<form
			noValidate
			onSubmit={async (event) => {
				event.preventDefault();
				errors.clear();
				setPending(true);
				try {
					await onSubmit(input);
				} catch (error) {
					if (!errors.capture(error)) throw error;
				} finally {
					setPending(false);
				}
			}}
		>
			<div className="grid gap-4 sm:grid-cols-2">
				<FormField
					label={t("admin.mounts.name")}
					htmlFor="name"
					error={errors.message("name")}
				>
					<Input
						{...describedBy("name", errors.message("name"))}
						autoFocus={initial.name === ""}
						value={input.name}
						onChange={(e) => set("name", e.target.value)}
					/>
				</FormField>
				<FormField
					label={t("admin.mounts.description_")}
					htmlFor="description"
					error={errors.message("description")}
				>
					<Input
						{...describedBy("description", errors.message("description"))}
						value={input.description ?? ""}
						onChange={(e) => set("description", e.target.value || null)}
					/>
				</FormField>
				<FormField
					label={t("admin.mounts.source")}
					htmlFor="source"
					error={errors.message("source")}
					hint={t("admin.mounts.sourceHint")}
				>
					<Input
						{...describedBy("source", errors.message("source"), true)}
						spellCheck={false}
						className="font-mono"
						placeholder="/mnt/maps"
						value={input.source}
						onChange={(e) => set("source", e.target.value)}
					/>
				</FormField>
				<FormField
					label={t("admin.mounts.target")}
					htmlFor="target"
					error={errors.message("target")}
					hint={t("admin.mounts.targetHint")}
				>
					<Input
						{...describedBy("target", errors.message("target"), true)}
						spellCheck={false}
						className="font-mono"
						placeholder="/home/container/maps"
						value={input.target}
						onChange={(e) => set("target", e.target.value)}
					/>
				</FormField>
				<Toggle
					id="read_only"
					label={t("admin.mounts.readOnly")}
					hint={t("admin.mounts.readOnlyHint")}
					checked={input.read_only}
					onChange={(value) => set("read_only", value)}
				/>
				<Toggle
					id="user_mountable"
					label={t("admin.mounts.userMountable")}
					hint={t("admin.mounts.userMountableHint")}
					checked={input.user_mountable}
					onChange={(value) => set("user_mountable", value)}
				/>
				<div className="flex justify-end sm:col-span-2">
					<Button
						type="submit"
						variant="primary"
						disabled={
							pending ||
							!input.name.trim() ||
							!input.source.trim() ||
							!input.target.trim()
						}
					>
						{submitLabel}
					</Button>
				</div>
			</div>
		</form>
	);
}
