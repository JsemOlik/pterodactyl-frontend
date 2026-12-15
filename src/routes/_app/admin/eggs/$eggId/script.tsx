import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
	getEggQueryKey,
	updateEggMutation,
} from "#/api/generated/@tanstack/react-query.gen";
import { eggInput } from "#/components/admin/egg-form";
import { Toggle } from "#/components/admin/toggle";
import {
	describedBy,
	FormField,
	useServerErrors,
} from "#/components/form/field";
import { Button } from "#/components/ui/button";
import { Card } from "#/components/ui/card";
import { Input } from "#/components/ui/input";
import { Textarea } from "#/components/ui/textarea";
import { toast } from "#/components/ui/toaster";
import { useEgg } from "./route";

export const Route = createFileRoute("/_app/admin/eggs/$eggId/script")({
	component: EggScript,
});

function EggScript() {
	const { t } = useTranslation();
	const egg = useEgg();
	const queryClient = useQueryClient();
	const [container, setContainer] = useState(egg.script_container);
	const [entry, setEntry] = useState(egg.script_entry);
	const [privileged, setPrivileged] = useState(egg.script_is_privileged);
	const [script, setScript] = useState(egg.script_install ?? "");
	const errors = useServerErrors();
	const update = useMutation(updateEggMutation());

	return (
		<form
			noValidate
			className="flex flex-col gap-4"
			onSubmit={async (event) => {
				event.preventDefault();
				errors.clear();
				try {
					const saved = await update.mutateAsync({
						path: { egg: egg.id },
						body: {
							...eggInput(egg),
							script_container: container,
							script_entry: entry,
							script_is_privileged: privileged,
							script_install: script || null,
						},
					});
					queryClient.setQueryData(
						getEggQueryKey({ path: { egg: egg.id } }),
						saved,
					);
					toast.success(t("admin.eggScript.saved"));
				} catch (error) {
					if (!errors.capture(error)) throw error;
				}
			}}
		>
			<p className="text-sm text-fg-muted">
				{t("admin.eggScript.description")}
			</p>
			<Card className="grid gap-4 p-4 sm:grid-cols-2">
				<FormField
					label={t("admin.eggScript.container")}
					htmlFor="script_container"
					error={errors.message("script_container")}
				>
					<Input
						{...describedBy(
							"script_container",
							errors.message("script_container"),
						)}
						spellCheck={false}
						className="font-mono text-xs"
						value={container}
						onChange={(e) => setContainer(e.target.value)}
					/>
				</FormField>
				<FormField
					label={t("admin.eggScript.entry")}
					htmlFor="script_entry"
					error={errors.message("script_entry")}
					hint={t("admin.eggScript.entryHint")}
				>
					<Input
						{...describedBy(
							"script_entry",
							errors.message("script_entry"),
							true,
						)}
						spellCheck={false}
						className="font-mono text-xs"
						value={entry}
						onChange={(e) => setEntry(e.target.value)}
					/>
				</FormField>
				<Toggle
					id="script_is_privileged"
					label={t("admin.eggScript.privileged")}
					hint={t("admin.eggScript.privilegedHint")}
					checked={privileged}
					onChange={setPrivileged}
				/>
				<FormField
					label={t("admin.eggScript.script")}
					htmlFor="script_install"
					error={errors.message("script_install")}
					className="sm:col-span-2"
				>
					<Textarea
						{...describedBy("script_install", errors.message("script_install"))}
						rows={24}
						spellCheck={false}
						wrap="off"
						className="font-mono text-xs leading-5"
						value={script}
						onChange={(e) => setScript(e.target.value)}
					/>
				</FormField>
			</Card>
			<div className="flex justify-end">
				<Button type="submit" variant="primary" disabled={update.isPending}>
					{t("admin.eggForm.save")}
				</Button>
			</div>
		</form>
	);
}
