import { useMutation } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { updateServerDetailsMutation } from "#/api/generated/@tanstack/react-query.gen";
import type { ServerResource } from "#/api/generated/types.gen";
import { SettingsSection } from "#/components/account/section";
import { type Pickable, PickOne } from "#/components/admin/pick-one";
import {
	useSavedServer,
	useUserChoices,
} from "#/components/admin/server-hooks";
import { CopyButton } from "#/components/copy-button";
import {
	describedBy,
	FormField,
	useServerErrors,
} from "#/components/form/field";
import { Button } from "#/components/ui/button";
import { Input } from "#/components/ui/input";
import { Textarea } from "#/components/ui/textarea";
import { formatDateTime } from "#/lib/format";
import { useServer } from "./route";

export const Route = createFileRoute("/_app/admin/servers/$serverId/")({
	component: ServerOverview,
});

function ServerOverview() {
	const server = useServer();
	return (
		<div className="flex flex-col gap-6">
			<About server={server} />
			<DetailsForm key={server.updated_at} server={server} />
		</div>
	);
}

function About({ server }: { server: ServerResource }) {
	const { t } = useTranslation();
	const primary = server.allocations.find((allocation) => allocation.primary);
	const rows: [string, React.ReactNode][] = [
		[t("admin.server.uuid"), <Copyable key="uuid" value={server.uuid} />],
		[
			t("admin.server.shortId"),
			<Copyable key="short" value={server.short_id} />,
		],
		[
			t("admin.servers.address"),
			primary ? (
				<Copyable
					key="address"
					value={`${primary.ip_alias ?? primary.ip}:${primary.port}`}
				/>
			) : (
				"—"
			),
		],
		[t("admin.servers.node"), server.node.name],
		[t("admin.serverForm.egg"), server.egg.name],
		[
			t("admin.server.installedAt"),
			server.installed_at
				? formatDateTime(server.installed_at)
				: t("admin.server.notInstalled"),
		],
		[t("admin.server.createdAt"), formatDateTime(server.created_at)],
	];

	return (
		<SettingsSection
			title={t("admin.server.about")}
			description={t("admin.server.aboutBody")}
		>
			<dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-[auto_1fr]">
				{rows.map(([label, value]) => (
					<div key={label} className="contents">
						<dt className="text-fg-muted">{label}</dt>
						<dd className="min-w-0 text-fg">{value}</dd>
					</div>
				))}
			</dl>
		</SettingsSection>
	);
}

function Copyable({ value }: { value: string }) {
	return (
		<span className="flex items-center gap-1">
			<code className="truncate font-mono text-xs">{value}</code>
			<CopyButton value={value} iconOnly variant="ghost" size="icon-sm" />
		</span>
	);
}

function DetailsForm({ server }: { server: ServerResource }) {
	const { t } = useTranslation();
	const update = useMutation(updateServerDetailsMutation());
	const saved = useSavedServer();
	const errors = useServerErrors();
	const [name, setName] = useState(server.name);
	const [description, setDescription] = useState(server.description);
	const [externalId, setExternalId] = useState(server.external_id ?? "");
	const [owner, setOwner] = useState<Pickable>({
		id: server.owner.id,
		label: server.owner.username,
		detail: server.owner.email,
	});

	return (
		<form
			noValidate
			onSubmit={async (event) => {
				event.preventDefault();
				errors.clear();
				try {
					await saved(
						await update.mutateAsync({
							path: { server: server.id },
							body: {
								name,
								description,
								external_id: externalId || null,
								owner_id: owner.id,
							},
						}),
					);
				} catch (error) {
					if (!errors.capture(error)) throw error;
				}
			}}
		>
			<SettingsSection
				title={t("admin.serverForm.details")}
				description={t("admin.server.detailsBody")}
			>
				<div className="grid gap-4 sm:grid-cols-2">
					<FormField
						label={t("admin.servers.name")}
						htmlFor="name"
						error={errors.message("name")}
					>
						<Input
							{...describedBy("name", errors.message("name"))}
							value={name}
							onChange={(event) => setName(event.target.value)}
						/>
					</FormField>
					<FormField
						label={t("admin.servers.owner")}
						htmlFor="owner_id"
						error={errors.message("owner_id")}
					>
						<PickOne
							id="owner_id"
							value={owner}
							placeholder={t("admin.serverForm.pickOwner")}
							title={t("admin.serverForm.pickOwner")}
							description={t("admin.serverForm.pickOwnerBody")}
							useList={useUserChoices}
							onChange={setOwner}
						/>
					</FormField>
					<FormField
						label={t("admin.serverForm.description")}
						htmlFor="description"
						error={errors.message("description")}
						className="sm:col-span-2"
					>
						<Textarea
							{...describedBy("description", errors.message("description"))}
							rows={2}
							value={description}
							onChange={(event) => setDescription(event.target.value)}
						/>
					</FormField>
					<FormField
						label={t("admin.serverForm.externalId")}
						htmlFor="external_id"
						error={errors.message("external_id")}
						hint={t("admin.serverForm.externalIdHint")}
					>
						<Input
							{...describedBy("external_id", errors.message("external_id"))}
							value={externalId}
							onChange={(event) => setExternalId(event.target.value)}
						/>
					</FormField>
				</div>
				<div className="mt-4 flex justify-end">
					<Button
						type="submit"
						variant="primary"
						disabled={update.isPending || name.trim() === ""}
					>
						{t("common.save")}
					</Button>
				</div>
			</SettingsSection>
		</form>
	);
}
