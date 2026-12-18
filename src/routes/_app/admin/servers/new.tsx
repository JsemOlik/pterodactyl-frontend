import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
	createServerMutation,
	getEggOptions,
	listAllocationsOptions,
	listNodesOptions,
	listServersQueryKey,
} from "#/api/generated/@tanstack/react-query.gen";
import type { StoreServer } from "#/api/generated/types.gen";
import { SettingsSection } from "#/components/account/section";
import { useAllLocations } from "#/components/admin/node-form";
import { type Pickable, PickOne } from "#/components/admin/pick-one";
import {
	defaultLimits,
	ImageField,
	LimitFields,
	type Limits,
	VariableFields,
} from "#/components/admin/server-fields";
import { useEggChoices, useUserChoices } from "#/components/admin/server-hooks";
import { Toggle } from "#/components/admin/toggle";
import {
	describedBy,
	FormField,
	useServerErrors,
} from "#/components/form/field";
import { Page, PageHeader } from "#/components/shell/page";
import { Button } from "#/components/ui/button";
import { Checkbox } from "#/components/ui/checkbox";
import { Input } from "#/components/ui/input";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
} from "#/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "#/components/ui/tabs";
import { Textarea } from "#/components/ui/textarea";
import { toast } from "#/components/ui/toaster";

export const Route = createFileRoute("/_app/admin/servers/new")({
	component: NewServerPage,
});

type Placement = "manual" | "automatic";

function NewServerPage() {
	const { t } = useTranslation();
	const navigate = useNavigate();
	const queryClient = useQueryClient();
	const create = useMutation(createServerMutation());
	const errors = useServerErrors();
	const [pending, setPending] = useState(false);

	const [name, setName] = useState("");
	const [description, setDescription] = useState("");
	const [externalId, setExternalId] = useState("");
	const [owner, setOwner] = useState<Pickable | null>(null);
	const [egg, setEgg] = useState<Pickable | null>(null);
	const [image, setImage] = useState("");
	const [startup, setStartup] = useState("");
	const [environment, setEnvironment] = useState<Record<string, string>>({});
	const [placement, setPlacement] = useState<Placement>("manual");
	const [nodeId, setNodeId] = useState<number | null>(null);
	const [allocationId, setAllocationId] = useState<number | null>(null);
	const [additional, setAdditional] = useState<Set<number>>(new Set());
	const [locationIds, setLocationIds] = useState<Set<number>>(new Set());
	const [limits, setLimits] = useState<Limits>(defaultLimits);
	const [skipScripts, setSkipScripts] = useState(false);
	const [startOnCompletion, setStartOnCompletion] = useState(true);

	const { data: eggDetail } = useQuery({
		...getEggOptions({ path: { egg: egg?.id ?? 0 } }),
		enabled: egg !== null,
	});
	const variables = [...(eggDetail?.variables ?? [])].sort(
		(a, b) => a.sort_order - b.sort_order || a.id - b.id,
	);
	// A newly picked egg brings its own image, command, and defaults.
	useEffect(() => {
		if (!eggDetail) return;
		setImage(eggDetail.docker_images[0]?.image ?? "");
		setStartup(eggDetail.startup);
		setEnvironment(
			Object.fromEntries(
				eggDetail.variables.map((v) => [v.env_variable, v.default_value]),
			),
		);
	}, [eggDetail]);

	const { data: nodes = [] } = useQuery({
		...listNodesOptions({ query: { per_page: 100 } }),
		select: (result) => result.data,
	});
	const { data: freeAllocations = [] } = useQuery({
		...listAllocationsOptions({
			path: { node: nodeId ?? 0 },
			query: { assigned: false, per_page: 100 },
		}),
		enabled: nodeId !== null,
		select: (result) => result.data,
	});
	const { data: locations = [] } = useAllLocations();

	const clear = (...fields: string[]) => {
		for (const field of fields) errors.clear(field);
	};
	const nodeItems = nodes.map((node) => ({
		value: String(node.id),
		label: `${node.name} (${node.location.short})`,
	}));
	const allocationItems = freeAllocations.map((allocation) => ({
		value: String(allocation.id),
		label: `${allocation.ip_alias ?? allocation.ip}:${allocation.port}`,
	}));

	const body = (): StoreServer => ({
		name,
		description: description || null,
		external_id: externalId || null,
		owner_id: owner?.id ?? 0,
		egg_id: egg?.id ?? 0,
		image: image || null,
		startup: startup || null,
		environment,
		skip_scripts: skipScripts,
		start_on_completion: startOnCompletion,
		memory: limits.memory,
		swap: limits.swap,
		disk: limits.disk,
		io: limits.io,
		cpu: limits.cpu,
		threads: limits.threads || null,
		oom_disabled: limits.oom_disabled,
		allocation_limit: limits.allocation_limit,
		database_limit: limits.database_limit,
		backup_limit: limits.backup_limit,
		...(placement === "manual"
			? {
					allocation_id: allocationId,
					additional_allocation_ids: [...additional].filter(
						(id) => id !== allocationId,
					),
				}
			: { deployment: { location_ids: [...locationIds] } }),
	});

	return (
		<Page className="max-w-5xl 2xl:max-w-6xl">
			<Link
				to="/admin/servers"
				className="flex w-fit items-center gap-1 text-sm text-fg-muted hover:text-fg"
			>
				<ChevronLeft className="size-4" />
				{t("admin.server.back")}
			</Link>
			<PageHeader
				title={t("admin.servers.createTitle")}
				description={t("admin.servers.createDescription")}
			/>
			<form
				noValidate
				className="flex flex-col gap-6"
				onSubmit={async (event) => {
					event.preventDefault();
					errors.clear();
					setPending(true);
					try {
						const server = await create.mutateAsync({ body: body() });
						await queryClient.invalidateQueries({
							queryKey: listServersQueryKey(),
						});
						toast.success(t("admin.servers.created"));
						await navigate({
							to: "/admin/servers/$serverId",
							params: { serverId: server.id },
						});
					} catch (error) {
						if (!errors.capture(error)) throw error;
					} finally {
						setPending(false);
					}
				}}
			>
				<SettingsSection
					title={t("admin.serverForm.details")}
					description={t("admin.serverForm.detailsBody")}
				>
					<div className="grid gap-4 sm:grid-cols-2">
						<FormField
							label={t("admin.servers.name")}
							htmlFor="name"
							error={errors.message("name")}
						>
							<Input
								{...describedBy("name", errors.message("name"))}
								autoFocus
								value={name}
								onChange={(event) => {
									setName(event.target.value);
									clear("name");
								}}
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
								invalid={Boolean(errors.message("owner_id"))}
								onChange={(item) => {
									setOwner(item);
									clear("owner_id");
								}}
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
								onChange={(event) => {
									setExternalId(event.target.value);
									clear("external_id");
								}}
							/>
						</FormField>
					</div>
				</SettingsSection>

				<SettingsSection
					title={t("admin.serverForm.placement")}
					description={t("admin.serverForm.placementBody")}
				>
					<div className="flex flex-col gap-4">
						<Tabs
							value={placement}
							onValueChange={(value) => {
								setPlacement(value as Placement);
								clear("allocation_id", "deployment.location_ids");
							}}
						>
							<TabsList>
								<TabsTrigger value="manual">
									{t("admin.serverForm.manual")}
								</TabsTrigger>
								<TabsTrigger value="automatic">
									{t("admin.serverForm.automatic")}
								</TabsTrigger>
							</TabsList>
						</Tabs>
						{placement === "manual" ? (
							<div className="grid gap-4 sm:grid-cols-2">
								<FormField label={t("admin.servers.node")} htmlFor="node_id">
									<Select
										items={nodeItems}
										value={nodeId ? String(nodeId) : null}
										onValueChange={(value) => {
											setNodeId(Number(value));
											setAllocationId(null);
											setAdditional(new Set());
										}}
									>
										<SelectTrigger id="node_id" className="h-8" />
										<SelectContent>
											{nodeItems.map((item) => (
												<SelectItem key={item.value} value={item.value}>
													{item.label}
												</SelectItem>
											))}
										</SelectContent>
									</Select>
								</FormField>
								<FormField
									label={t("admin.serverForm.primaryAllocation")}
									htmlFor="allocation_id"
									error={errors.message("allocation_id")}
									hint={
										nodeId !== null && freeAllocations.length === 0
											? t("admin.serverForm.noFreeAllocations")
											: undefined
									}
								>
									<Select
										items={allocationItems}
										value={allocationId ? String(allocationId) : null}
										disabled={nodeId === null || allocationItems.length === 0}
										onValueChange={(value) => {
											setAllocationId(Number(value));
											clear("allocation_id");
										}}
									>
										<SelectTrigger
											id="allocation_id"
											className="h-8"
											aria-invalid={Boolean(errors.message("allocation_id"))}
										/>
										<SelectContent>
											{allocationItems.map((item) => (
												<SelectItem key={item.value} value={item.value}>
													{item.label}
												</SelectItem>
											))}
										</SelectContent>
									</Select>
								</FormField>
								{allocationId !== null && freeAllocations.length > 1 ? (
									<fieldset className="flex flex-col gap-2 sm:col-span-2">
										<legend className="mb-1.5 text-sm font-medium text-fg">
											{t("admin.serverForm.additionalAllocations")}
										</legend>
										<div className="flex flex-wrap gap-x-4 gap-y-2">
											{freeAllocations
												.filter((allocation) => allocation.id !== allocationId)
												.map((allocation) => {
													const label = `${allocation.ip_alias ?? allocation.ip}:${allocation.port}`;
													return (
														// biome-ignore lint/a11y/noLabelWithoutControl: the Checkbox inside is the control.
														<label
															key={allocation.id}
															className="flex items-center gap-2 font-mono text-xs"
														>
															<Checkbox
																aria-label={label}
																checked={additional.has(allocation.id)}
																onCheckedChange={(on) =>
																	setAdditional((current) => {
																		const next = new Set(current);
																		if (on) next.add(allocation.id);
																		else next.delete(allocation.id);
																		return next;
																	})
																}
															/>
															{label}
														</label>
													);
												})}
										</div>
										{Object.keys(errors.errors).some((key) =>
											key.startsWith("additional_allocation_ids"),
										) ? (
											<p role="alert" className="text-xs text-danger">
												{
													Object.entries(errors.errors)
														.filter(([key]) =>
															key.startsWith("additional_allocation_ids"),
														)
														.flatMap(([, messages]) => messages)[0]
												}
											</p>
										) : null}
									</fieldset>
								) : null}
							</div>
						) : (
							<fieldset className="flex flex-col gap-2">
								<legend className="mb-1.5 text-sm font-medium text-fg">
									{t("admin.serverForm.locations")}
								</legend>
								<p className="text-xs text-fg-subtle">
									{t("admin.serverForm.locationsHint")}
								</p>
								<div className="flex flex-wrap gap-x-4 gap-y-2">
									{locations.map((location) => (
										// biome-ignore lint/a11y/noLabelWithoutControl: the Checkbox inside is the control.
										<label
											key={location.id}
											className="flex items-center gap-2 text-sm"
										>
											<Checkbox
												aria-label={location.short}
												checked={locationIds.has(location.id)}
												onCheckedChange={(on) => {
													clear("deployment.location_ids");
													setLocationIds((current) => {
														const next = new Set(current);
														if (on) next.add(location.id);
														else next.delete(location.id);
														return next;
													});
												}}
											/>
											{location.short}
											{location.long ? (
												<span className="text-fg-muted">{location.long}</span>
											) : null}
										</label>
									))}
								</div>
								{errors.message("deployment.location_ids") ? (
									<p role="alert" className="text-xs text-danger">
										{errors.message("deployment.location_ids")}
									</p>
								) : null}
							</fieldset>
						)}
					</div>
				</SettingsSection>

				<SettingsSection
					title={t("admin.serverForm.egg")}
					description={t("admin.serverForm.eggBody")}
				>
					<div className="flex flex-col gap-6">
						<div className="grid gap-4 sm:grid-cols-2">
							<FormField
								label={t("admin.serverForm.egg")}
								htmlFor="egg_id"
								error={errors.message("egg_id")}
							>
								<PickOne
									id="egg_id"
									value={egg}
									placeholder={t("admin.serverForm.pickEgg")}
									title={t("admin.serverForm.pickEgg")}
									description={t("admin.serverForm.pickEggBody")}
									useList={useEggChoices}
									invalid={Boolean(errors.message("egg_id"))}
									onChange={(item) => {
										setEgg(item);
										clear("egg_id");
									}}
								/>
							</FormField>
							<ImageField
								value={image}
								onChange={(value) => {
									setImage(value);
									clear("image");
								}}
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
							</FormField>
						</div>
						{eggDetail ? (
							<VariableFields
								variables={variables}
								values={environment}
								error={errors.message}
								onChange={(env, value) => {
									setEnvironment((current) => ({ ...current, [env]: value }));
									clear(`environment.${env}`);
								}}
							/>
						) : null}
					</div>
				</SettingsSection>

				<SettingsSection
					title={t("admin.serverForm.limits")}
					description={t("admin.serverForm.limitsBody")}
				>
					<LimitFields
						limits={limits}
						error={errors.message}
						onChange={(key, value) => {
							setLimits((current) => ({ ...current, [key]: value }));
							clear(key);
						}}
					/>
				</SettingsSection>

				<SettingsSection
					title={t("admin.serverForm.install")}
					description={t("admin.serverForm.installBody")}
				>
					<div className="grid gap-4">
						<Toggle
							id="start_on_completion"
							label={t("admin.serverForm.startOnCompletion")}
							checked={startOnCompletion}
							onChange={setStartOnCompletion}
						/>
						<Toggle
							id="skip_scripts"
							label={t("admin.serverForm.skipScripts")}
							hint={t("admin.serverForm.skipScriptsHint")}
							checked={skipScripts}
							onChange={setSkipScripts}
						/>
					</div>
				</SettingsSection>

				<div className="flex justify-end">
					<Button
						type="submit"
						variant="primary"
						disabled={pending || name.trim() === "" || !owner || !egg}
					>
						{pending
							? t("admin.serverForm.creating")
							: t("admin.servers.create")}
					</Button>
				</div>
			</form>
		</Page>
	);
}
