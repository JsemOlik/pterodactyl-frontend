import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
	getMyServerStartupOptions,
	getMyServerStartupQueryKey,
	updateMyServerImageMutation,
	updateMyServerVariableMutation,
} from "#/api/generated/@tanstack/react-query.gen";
import type {
	MyServer,
	Startup,
	StartupVariable,
} from "#/api/generated/types.gen";
import { SettingsSection } from "#/components/account/section";
import {
	describedBy,
	FormField,
	useServerErrors,
} from "#/components/form/field";
import { can } from "#/components/server/status";
import { useMyServer, useStoreMyServer } from "#/components/server/use-server";
import { Badge } from "#/components/ui/badge";
import { Input } from "#/components/ui/input";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
} from "#/components/ui/select";
import { Skeleton } from "#/components/ui/skeleton";
import { toast } from "#/components/ui/toaster";

export const Route = createFileRoute("/_app/server/$server/startup")({
	component: StartupPage,
});

function StartupPage() {
	const server = useMyServer();
	const { data: startup } = useQuery(
		getMyServerStartupOptions({ path: { server: server.uuid } }),
	);

	if (!startup) {
		return (
			<div className="flex flex-col gap-3">
				<Skeleton className="h-24" />
				<Skeleton className="h-40" />
			</div>
		);
	}
	return (
		<div className="flex flex-col gap-6">
			<Command server={server} startup={startup} />
			<Variables server={server} startup={startup} />
		</div>
	);
}

function Command({ server, startup }: { server: MyServer; startup: Startup }) {
	const { t } = useTranslation();
	const store = useStoreMyServer();
	const update = useMutation(updateMyServerImageMutation());
	const images = startup.docker_images;
	// Only an image from the egg's list can be swapped for another of them.
	const fromEgg = images.some((image) => image.image === server.image);
	const choosable =
		can(server, "startup.docker-image") && fromEgg && images.length > 1;
	const imageHint = choosable
		? t("server.startup.imageHint")
		: !fromEgg
			? t("server.startup.imageFixed")
			: images.length === 1
				? t("server.startup.imageOnly")
				: undefined;

	return (
		<SettingsSection
			title={t("server.startup.command")}
			description={t("server.startup.commandBody")}
		>
			<div className="flex flex-col gap-4">
				<pre className="overflow-x-auto rounded-lg border border-border bg-surface-sunken p-3 font-mono text-xs whitespace-pre-wrap break-all text-fg">
					{startup.startup_command}
				</pre>
				<FormField
					label={t("server.startup.image")}
					htmlFor="docker_image"
					hint={imageHint}
				>
					{choosable ? (
						<Select
							items={images.map((image) => ({
								value: image.image,
								label: image.name,
							}))}
							value={server.image}
							disabled={update.isPending}
							onValueChange={async (value) => {
								if (!value || value === server.image) return;
								const saved = await update.mutateAsync({
									path: { server: server.uuid },
									body: { docker_image: value },
								});
								store(saved);
								toast.success(t("server.startup.imageSaved"));
							}}
						>
							<SelectTrigger id="docker_image" className="w-full sm:w-80" />
							<SelectContent>
								{images.map((image) => (
									<SelectItem key={image.image} value={image.image}>
										{image.name}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					) : (
						<Input
							id="docker_image"
							value={server.image}
							readOnly
							className="font-mono text-xs"
						/>
					)}
				</FormField>
			</div>
		</SettingsSection>
	);
}

function Variables({
	server,
	startup,
}: {
	server: MyServer;
	startup: Startup;
}) {
	const { t } = useTranslation();
	return (
		<SettingsSection
			title={t("server.startup.variables")}
			description={t("server.startup.variablesBody")}
		>
			{startup.variables.length === 0 ? (
				<p className="text-sm text-fg-muted">
					{t("server.startup.noVariables")}
				</p>
			) : (
				<div className="grid gap-4 sm:grid-cols-2">
					{startup.variables.map((variable) => (
						<VariableField
							key={variable.env_variable}
							server={server}
							variable={variable}
							editable={variable.is_editable && can(server, "startup.update")}
						/>
					))}
				</div>
			)}
		</SettingsSection>
	);
}

/** One variable; saves when the field loses focus with a changed value. */
function VariableField({
	server,
	variable,
	editable,
}: {
	server: MyServer;
	variable: StartupVariable;
	editable: boolean;
}) {
	const { t } = useTranslation();
	const queryClient = useQueryClient();
	const update = useMutation(updateMyServerVariableMutation());
	const errors = useServerErrors();
	const [value, setValue] = useState(variable.server_value);
	const id = `variable-${variable.env_variable}`;
	const error = errors.message("value") ?? errors.message("key");

	const save = async () => {
		if (value === variable.server_value) return;
		errors.clear();
		try {
			const startup = await update.mutateAsync({
				path: { server: server.uuid },
				body: { key: variable.env_variable, value },
			});
			queryClient.setQueryData(
				getMyServerStartupQueryKey({ path: { server: server.uuid } }),
				startup,
			);
			toast.success(t("server.startup.variableSaved", { name: variable.name }));
		} catch (caught) {
			if (!errors.capture(caught)) throw caught;
		}
	};

	return (
		<FormField
			label={
				<span className="flex items-center gap-2">
					{variable.name}
					{!editable ? <Badge>{t("server.startup.readOnly")}</Badge> : null}
				</span>
			}
			htmlFor={id}
			error={error}
			hint={variable.description || undefined}
		>
			<Input
				{...describedBy(id, error, variable.description)}
				value={value}
				placeholder={variable.default_value}
				readOnly={!editable}
				disabled={update.isPending}
				className="font-mono text-xs"
				onChange={(event) => {
					setValue(event.target.value);
					errors.clear();
				}}
				onBlur={save}
				onKeyDown={(event) => {
					if (event.key === "Enter") event.currentTarget.blur();
				}}
			/>
			<span className="font-mono text-[11px] text-fg-subtle">
				{variable.env_variable}
			</span>
		</FormField>
	);
}
