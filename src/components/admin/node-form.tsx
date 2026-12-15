import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { listLocationsOptions } from "#/api/generated/@tanstack/react-query.gen";
import type { NodeInput, NodeResource } from "#/api/generated/types.gen";
import { SettingsSection } from "#/components/account/section";
import {
	describedBy,
	FormField,
	useServerErrors,
} from "#/components/form/field";
import { Button } from "#/components/ui/button";
import { Input } from "#/components/ui/input";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
} from "#/components/ui/select";
import { Switch } from "#/components/ui/switch";
import { Textarea } from "#/components/ui/textarea";

/** Every location, for picking one. The panel has few enough for one page. */
export function useAllLocations() {
	return useQuery({
		...listLocationsOptions({ query: { per_page: 100 } }),
		select: (page) => page.data,
	});
}

export const newNode = (locationId?: number): NodeInput => ({
	name: "",
	description: null,
	location_id: locationId ?? 0,
	public: true,
	fqdn: "",
	scheme: window.location.protocol === "https:" ? "https" : "http",
	behind_proxy: false,
	maintenance_mode: false,
	memory: 0,
	memory_overallocate: 0,
	disk: 0,
	disk_overallocate: 0,
	upload_size: 100,
	daemon_listen: 8080,
	daemon_sftp: 2022,
	daemon_base: "/var/lib/pterodactyl/volumes",
});

export function nodeInput(node: NodeResource): NodeInput {
	return {
		name: node.name,
		description: node.description ?? null,
		location_id: node.location.id,
		public: node.public,
		fqdn: node.fqdn,
		scheme: node.scheme,
		behind_proxy: node.behind_proxy,
		maintenance_mode: node.maintenance_mode,
		memory: node.memory,
		memory_overallocate: node.memory_overallocate,
		disk: node.disk,
		disk_overallocate: node.disk_overallocate,
		upload_size: node.upload_size,
		daemon_listen: node.daemon_listen,
		daemon_sftp: node.daemon_sftp,
		daemon_base: node.daemon_base,
	};
}

/** The node settings form, shared by the create page and the settings tab. */
export function NodeForm({
	initial,
	submitLabel,
	onSubmit,
}: {
	initial: NodeInput;
	submitLabel: string;
	/** Rejects with the API error so 422s land next to their fields. */
	onSubmit: (input: NodeInput) => Promise<unknown>;
}) {
	const { t } = useTranslation();
	const [input, setInput] = useState(initial);
	const [pending, setPending] = useState(false);
	const errors = useServerErrors();
	const { data: locations = [] } = useAllLocations();
	const set = <K extends keyof NodeInput>(key: K, value: NodeInput[K]) => {
		setInput((current) => ({ ...current, [key]: value }));
		errors.clear(key);
	};
	const text = (key: "name" | "fqdn" | "daemon_base") => ({
		...describedBy(key, errors.message(key)),
		value: input[key],
		onChange: (event: React.ChangeEvent<HTMLInputElement>) =>
			set(key, event.target.value),
	});
	const number = (
		key:
			| "memory"
			| "memory_overallocate"
			| "disk"
			| "disk_overallocate"
			| "upload_size"
			| "daemon_listen"
			| "daemon_sftp",
	) => ({
		...describedBy(key, errors.message(key)),
		type: "number",
		inputMode: "numeric" as const,
		value: String(input[key]),
		onChange: (event: React.ChangeEvent<HTMLInputElement>) =>
			set(key, Number(event.target.value)),
	});
	const locationItems = locations.map((location) => ({
		value: String(location.id),
		label: location.long
			? `${location.short} (${location.long})`
			: location.short,
	}));

	return (
		<form
			noValidate
			className="flex flex-col gap-6"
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
			<SettingsSection
				title={t("admin.nodeForm.basics")}
				description={t("admin.nodeForm.basicsBody")}
			>
				<div className="grid gap-4 sm:grid-cols-2">
					<FormField
						label={t("admin.nodes.name")}
						htmlFor="name"
						error={errors.message("name")}
					>
						<Input {...text("name")} autoFocus={initial.name === ""} />
					</FormField>
					<FormField
						label={t("admin.nodes.location")}
						htmlFor="location_id"
						error={errors.message("location_id")}
					>
						<Select
							items={locationItems}
							value={input.location_id ? String(input.location_id) : null}
							onValueChange={(value) => set("location_id", Number(value))}
						>
							<SelectTrigger id="location_id" className="h-8" />
							<SelectContent>
								{locationItems.map((item) => (
									<SelectItem key={item.value} value={item.value}>
										{item.label}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					</FormField>
					<FormField
						label={t("admin.nodeForm.description")}
						htmlFor="description"
						error={errors.message("description")}
						className="sm:col-span-2"
					>
						<Textarea
							{...describedBy("description", errors.message("description"))}
							rows={2}
							value={input.description ?? ""}
							onChange={(e) => set("description", e.target.value || null)}
						/>
					</FormField>
					<Toggle
						id="public"
						label={t("admin.nodeForm.public")}
						hint={t("admin.nodeForm.publicHint")}
						checked={input.public}
						onChange={(value) => set("public", value)}
					/>
				</div>
			</SettingsSection>

			<SettingsSection
				title={t("admin.nodeForm.connection")}
				description={t("admin.nodeForm.connectionBody")}
			>
				<div className="grid gap-4 sm:grid-cols-2">
					<FormField
						label={t("admin.nodes.fqdn")}
						htmlFor="fqdn"
						error={errors.message("fqdn")}
						hint={t("admin.nodes.fqdnHint")}
						className="sm:col-span-2"
					>
						<Input
							{...text("fqdn")}
							spellCheck={false}
							placeholder="node1.example.com"
							className="font-mono"
						/>
					</FormField>
					<Toggle
						id="scheme"
						label={t("admin.nodeForm.scheme")}
						hint={t("admin.nodeForm.schemeHint")}
						checked={input.scheme === "https"}
						onChange={(value) => set("scheme", value ? "https" : "http")}
						error={errors.message("scheme")}
					/>
					<Toggle
						id="behind_proxy"
						label={t("admin.nodeForm.behindProxy")}
						hint={t("admin.nodeForm.behindProxyHint")}
						checked={input.behind_proxy}
						onChange={(value) => set("behind_proxy", value)}
					/>
					<FormField
						label={t("admin.nodeForm.daemonListen")}
						htmlFor="daemon_listen"
						error={errors.message("daemon_listen")}
					>
						<Input {...number("daemon_listen")} />
					</FormField>
					<FormField
						label={t("admin.nodeForm.daemonSftp")}
						htmlFor="daemon_sftp"
						error={errors.message("daemon_sftp")}
					>
						<Input {...number("daemon_sftp")} />
					</FormField>
				</div>
			</SettingsSection>

			<SettingsSection
				title={t("admin.nodeForm.resources")}
				description={t("admin.nodeForm.resourcesBody")}
			>
				<div className="grid gap-4 sm:grid-cols-2">
					<FormField
						label={t("admin.nodeForm.memory")}
						htmlFor="memory"
						error={errors.message("memory")}
					>
						<Input {...number("memory")} />
					</FormField>
					<FormField
						label={t("admin.nodeForm.memoryOverallocate")}
						htmlFor="memory_overallocate"
						error={errors.message("memory_overallocate")}
					>
						<Input {...number("memory_overallocate")} />
					</FormField>
					<FormField
						label={t("admin.nodeForm.disk")}
						htmlFor="disk"
						error={errors.message("disk")}
					>
						<Input {...number("disk")} />
					</FormField>
					<FormField
						label={t("admin.nodeForm.diskOverallocate")}
						htmlFor="disk_overallocate"
						error={errors.message("disk_overallocate")}
					>
						<Input {...number("disk_overallocate")} />
					</FormField>
					<FormField
						label={t("admin.nodeForm.uploadSize")}
						htmlFor="upload_size"
						error={errors.message("upload_size")}
					>
						<Input {...number("upload_size")} />
					</FormField>
					<FormField
						label={t("admin.nodeForm.daemonBase")}
						htmlFor="daemon_base"
						error={errors.message("daemon_base")}
						hint={t("admin.nodeForm.daemonBaseHint")}
					>
						<Input {...text("daemon_base")} className="font-mono" />
					</FormField>
					<Toggle
						id="maintenance_mode"
						label={t("admin.nodeForm.maintenance")}
						hint={t("admin.nodeForm.maintenanceHint")}
						checked={input.maintenance_mode}
						onChange={(value) => set("maintenance_mode", value)}
					/>
				</div>
			</SettingsSection>

			<div className="flex justify-end">
				<Button
					type="submit"
					variant="primary"
					disabled={pending || input.name.trim() === "" || !input.location_id}
				>
					{submitLabel}
				</Button>
			</div>
		</form>
	);
}

function Toggle({
	id,
	label,
	hint,
	checked,
	onChange,
	error,
}: {
	id: string;
	label: string;
	hint: string;
	checked: boolean;
	onChange: (checked: boolean) => void;
	error?: string;
}) {
	return (
		<div className="flex items-start gap-3 sm:col-span-2">
			<Switch
				id={id}
				checked={checked}
				onCheckedChange={onChange}
				aria-labelledby={`${id}-label`}
				aria-describedby={error ? `${id}-error` : `${id}-hint`}
				className="mt-0.5"
			/>
			<div className="flex flex-col gap-0.5">
				<label
					id={`${id}-label`}
					htmlFor={id}
					className="text-sm font-medium text-fg"
				>
					{label}
				</label>
				{error ? (
					<p id={`${id}-error`} role="alert" className="text-xs text-danger">
						{error}
					</p>
				) : (
					<p id={`${id}-hint`} className="text-xs text-fg-subtle">
						{hint}
					</p>
				)}
			</div>
		</div>
	);
}
