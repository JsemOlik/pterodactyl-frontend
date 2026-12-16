import { useMutation, useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
	getEggOptions,
	updateServerStartupMutation,
} from "#/api/generated/@tanstack/react-query.gen";
import type { ServerResource } from "#/api/generated/types.gen";
import { SettingsSection } from "#/components/account/section";
import { type Pickable, PickOne } from "#/components/admin/pick-one";
import { ImageField, VariableFields } from "#/components/admin/server-fields";
import { useEggChoices, useSavedServer } from "#/components/admin/server-hooks";
import { Toggle } from "#/components/admin/toggle";
import {
	describedBy,
	FormField,
	useServerErrors,
} from "#/components/form/field";
import { Button } from "#/components/ui/button";
import { Textarea } from "#/components/ui/textarea";
import { useServer } from "./route";

export const Route = createFileRoute("/_app/admin/servers/$serverId/startup")({
	component: () => {
		const server = useServer();
		return <StartupForm key={server.updated_at} server={server} />;
	},
});

const valuesOf = (server: ServerResource) =>
	Object.fromEntries(server.variables.map((v) => [v.env_variable, v.value]));

function StartupForm({ server }: { server: ServerResource }) {
	const { t } = useTranslation();
	const update = useMutation(updateServerStartupMutation());
	const saved = useSavedServer();
	const errors = useServerErrors();
	const [egg, setEgg] = useState<Pickable>({
		id: server.egg.id,
		label: server.egg.name,
	});
	const [image, setImage] = useState(server.image);
	const [startup, setStartup] = useState(server.startup);
	const [skipScripts, setSkipScripts] = useState(server.skip_scripts);
	const [environment, setEnvironment] = useState(() => valuesOf(server));
	const { data: eggDetail } = useQuery(
		getEggOptions({ path: { egg: egg.id } }),
	);
	const eggChanged = egg.id !== server.egg.id;

	// The server's own variables, or, once another egg is picked, that egg's.
	const variables = eggChanged
		? [...(eggDetail?.variables ?? [])].sort(
				(a, b) => a.sort_order - b.sort_order || a.id - b.id,
			)
		: server.variables;

	return (
		<form
			noValidate
			className="flex flex-col gap-6"
			onSubmit={async (event) => {
				event.preventDefault();
				errors.clear();
				try {
					await saved(
						await update.mutateAsync({
							path: { server: server.id },
							body: {
								egg_id: egg.id,
								image,
								startup,
								skip_scripts: skipScripts,
								environment,
							},
						}),
					);
				} catch (error) {
					if (!errors.capture(error)) throw error;
				}
			}}
		>
			<SettingsSection
				title={t("admin.serverForm.egg")}
				description={t("admin.server.startupBody")}
			>
				<div className="grid gap-4 sm:grid-cols-2">
					<FormField
						label={t("admin.serverForm.egg")}
						htmlFor="egg_id"
						error={errors.message("egg_id")}
						hint={eggChanged ? t("admin.server.eggChangeHint") : undefined}
					>
						<PickOne
							id="egg_id"
							value={egg}
							placeholder={t("admin.serverForm.pickEgg")}
							title={t("admin.serverForm.pickEgg")}
							description={t("admin.serverForm.pickEggBody")}
							useList={useEggChoices}
							onChange={(item) => {
								setEgg(item);
								if (item.id === server.egg.id) {
									setEnvironment(valuesOf(server));
									setStartup(server.startup);
									setImage(server.image);
								} else {
									setEnvironment({});
								}
							}}
						/>
					</FormField>
					<ImageField
						value={image}
						onChange={setImage}
						images={eggDetail?.docker_images ?? []}
						error={errors.message("image")}
					/>
					<FormField
						label={t("admin.serverForm.startup")}
						htmlFor="startup"
						error={errors.message("startup")}
						hint={t("admin.serverForm.startupHint", {
							example: "{{SERVER_JARFILE}}",
						})}
						className="sm:col-span-2"
					>
						<Textarea
							{...describedBy("startup", errors.message("startup"))}
							rows={2}
							spellCheck={false}
							className="font-mono text-xs"
							value={startup}
							onChange={(event) => setStartup(event.target.value)}
						/>
						{eggDetail && startup !== eggDetail.startup ? (
							<Button
								type="button"
								variant="link"
								size="sm"
								className="w-fit"
								onClick={() => setStartup(eggDetail.startup)}
							>
								{t("admin.server.useEggStartup")}
							</Button>
						) : null}
					</FormField>
					<Toggle
						id="skip_scripts"
						label={t("admin.serverForm.skipScripts")}
						hint={t("admin.serverForm.skipScriptsHint")}
						checked={skipScripts}
						onChange={setSkipScripts}
					/>
				</div>
			</SettingsSection>

			<SettingsSection
				title={t("admin.server.variables")}
				description={t("admin.server.variablesBody")}
			>
				<VariableFields
					variables={variables}
					values={environment}
					error={errors.message}
					onChange={(env, value) => {
						setEnvironment((current) => ({ ...current, [env]: value }));
						errors.clear(`environment.${env}`);
					}}
				/>
			</SettingsSection>

			<div className="flex justify-end">
				<Button type="submit" variant="primary" disabled={update.isPending}>
					{t("common.save")}
				</Button>
			</div>
		</form>
	);
}
