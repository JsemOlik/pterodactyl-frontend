import { useQuery } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, Ban, Plus, X } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { listTagsOptions } from "#/api/generated/@tanstack/react-query.gen";
import type {
	DockerImage,
	EggIcon,
	EggInput,
	EggResource,
} from "#/api/generated/types.gen";
import { SettingsSection } from "#/components/account/section";
import { TagBadge } from "#/components/admin/tag-badge";
import { Toggle } from "#/components/admin/toggle";
import {
	describedBy,
	FormField,
	useServerErrors,
} from "#/components/form/field";
import { Button } from "#/components/ui/button";
import { Input } from "#/components/ui/input";
import { Textarea } from "#/components/ui/textarea";
import { kindOptions } from "#/kinds";
import { defaultEggIcon } from "#/kinds/engines";
import { eggIconClass, eggIcons } from "#/lib/egg-icons";
import { cn } from "#/lib/utils";

export const blankEgg: EggInput = {
	kind: "game",
	name: "",
	author: "",
	description: null,
	icon: null,
	docker_images: [{ name: "", image: "" }],
	startup: "",
	features: [],
	file_denylist: [],
	update_url: null,
	config_files: {},
	config_startup: {},
	config_logs: {},
	config_stop: null,
	script_install: null,
	script_container: "alpine:3.4",
	script_entry: "ash",
	script_is_privileged: true,
	force_outgoing_ip: false,
	tag_ids: [],
};

/** The full settings of an egg, as its update endpoint takes them. */
export function eggInput(egg: EggResource): EggInput {
	return {
		kind: egg.kind,
		name: egg.name,
		author: egg.author,
		description: egg.description ?? null,
		icon: egg.icon ?? null,
		docker_images: egg.docker_images,
		startup: egg.startup,
		features: egg.features,
		file_denylist: egg.file_denylist,
		update_url: egg.update_url ?? null,
		config_files: egg.config_files,
		config_startup: egg.config_startup,
		config_logs: egg.config_logs,
		config_stop: egg.config_stop ?? null,
		script_install: egg.script_install ?? null,
		script_container: egg.script_container,
		script_entry: egg.script_entry,
		script_is_privileged: egg.script_is_privileged,
		force_outgoing_ip: egg.force_outgoing_ip,
		tag_ids: egg.tags.map((tag) => tag.id),
	};
}

type JsonField = "config_files" | "config_startup" | "config_logs";
const jsonFields: JsonField[] = [
	"config_startup",
	"config_files",
	"config_logs",
];

const lines = (text: string) =>
	text
		.split("\n")
		.map((line) => line.trim())
		.filter(Boolean);

/** Parses a JSON object field, or says why it can't. */
export function parseObject(
	text: string,
):
	| { value: Record<string, unknown> }
	| { error: "invalidJson" | "jsonObject" } {
	let value: unknown;
	try {
		value = JSON.parse(text.trim() || "{}");
	} catch {
		return { error: "invalidJson" };
	}
	if (typeof value !== "object" || value === null || Array.isArray(value)) {
		return { error: "jsonObject" };
	}
	return { value: value as Record<string, unknown> };
}

/** An egg's settings, everything but the install script. */
export function EggForm({
	initial,
	submitLabel,
	onSubmit,
}: {
	initial: EggInput;
	submitLabel: string;
	/** Rejects with the API error so 422s land next to their fields. */
	onSubmit: (input: EggInput) => Promise<unknown>;
}) {
	const { t } = useTranslation();
	const [input, setInput] = useState(initial);
	const [json, setJson] = useState<Record<JsonField, string>>(() => ({
		config_files: JSON.stringify(initial.config_files, null, 2),
		config_startup: JSON.stringify(initial.config_startup, null, 2),
		config_logs: JSON.stringify(initial.config_logs, null, 2),
	}));
	const [features, setFeatures] = useState((initial.features ?? []).join("\n"));
	const [denylist, setDenylist] = useState(
		(initial.file_denylist ?? []).join("\n"),
	);
	const [jsonErrors, setJsonErrors] = useState<
		Partial<Record<JsonField, string>>
	>({});
	const [pending, setPending] = useState(false);
	const errors = useServerErrors();
	const { data: tags = [] } = useQuery(listTagsOptions());
	const set = <K extends keyof EggInput>(key: K, value: EggInput[K]) => {
		setInput((current) => ({ ...current, [key]: value }));
		errors.clear(key);
	};
	const images = input.docker_images;
	const setImages = (next: DockerImage[]) => set("docker_images", next);
	const imageError = (index: number, field: "name" | "image") =>
		errors.message(`docker_images.${index}.${field}`);
	const fieldError = (field: JsonField) =>
		jsonErrors[field] ?? errors.message(field);
	const selectedTags = new Set(input.tag_ids ?? []);

	return (
		<form
			noValidate
			className="flex flex-col gap-6"
			onSubmit={async (event) => {
				event.preventDefault();
				errors.clear();
				const parsed: Partial<Record<JsonField, Record<string, unknown>>> = {};
				const problems: Partial<Record<JsonField, string>> = {};
				for (const field of jsonFields) {
					const result = parseObject(json[field]);
					if ("error" in result)
						problems[field] = t(`admin.eggForm.${result.error}`);
					else parsed[field] = result.value;
				}
				setJsonErrors(problems);
				if (Object.keys(problems).length > 0) return;

				setPending(true);
				try {
					await onSubmit({
						...input,
						...parsed,
						features: lines(features),
						file_denylist: lines(denylist),
					});
				} catch (error) {
					if (!errors.capture(error)) throw error;
				} finally {
					setPending(false);
				}
			}}
		>
			<SettingsSection
				title={t("admin.eggForm.basics")}
				description={t("admin.eggForm.basicsBody")}
			>
				<div className="grid gap-4 sm:grid-cols-2">
					<FormField
						label={t("admin.eggForm.name")}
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
						label={t("admin.eggForm.author")}
						htmlFor="author"
						error={errors.message("author")}
						hint={t("admin.eggForm.authorHint")}
					>
						<Input
							{...describedBy("author", errors.message("author"), true)}
							value={input.author}
							onChange={(e) => set("author", e.target.value)}
						/>
					</FormField>
					<FormField
						label={t("admin.eggForm.description")}
						htmlFor="description"
						error={errors.message("description")}
						className="sm:col-span-2"
					>
						<Textarea
							{...describedBy("description", errors.message("description"))}
							rows={3}
							value={input.description ?? ""}
							onChange={(e) => set("description", e.target.value || null)}
						/>
					</FormField>
					<FormField
						label={t("admin.eggForm.kind")}
						htmlFor="kind"
						error={errors.message("kind")}
					>
						<select
							id="kind"
							className="h-8 rounded-md border border-border-strong bg-surface px-2 text-sm text-fg"
							value={input.kind ?? "game"}
							onChange={(e) => {
								const kind = kindOptions.find((k) => k === e.target.value);
								if (kind) set("kind", kind);
							}}
						>
							{kindOptions.map((kind) => (
								<option key={kind} value={kind}>
									{t(`admin.eggForm.${kind}`)}
								</option>
							))}
						</select>
					</FormField>
					<IconPicker
						fallback={defaultEggIcon(input.kind, lines(features))}
						value={input.icon ?? null}
						onChange={(icon) => set("icon", icon)}
						error={errors.message("icon")}
					/>
					<fieldset className="flex flex-col gap-1.5 sm:col-span-2">
						<legend className="mb-1.5 text-sm font-medium text-fg">
							{t("admin.eggForm.tags")}
						</legend>
						{tags.length === 0 ? (
							<p className="text-xs text-fg-subtle">
								{t("admin.eggForm.noTags")}
							</p>
						) : (
							<div className="flex flex-wrap gap-1.5">
								{tags.map((tag) => {
									const on = selectedTags.has(tag.id);
									return (
										<button
											key={tag.id}
											type="button"
											aria-pressed={on}
											onClick={() =>
												set(
													"tag_ids",
													on
														? [...selectedTags].filter((id) => id !== tag.id)
														: [...selectedTags, tag.id],
												)
											}
											className={cn(
												"rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring",
												on ? "" : "opacity-50 hover:opacity-80",
											)}
										>
											<TagBadge tag={tag} />
										</button>
									);
								})}
							</div>
						)}
					</fieldset>
					<FormField
						label={t("admin.eggForm.updateUrl")}
						htmlFor="update_url"
						error={errors.message("update_url")}
						hint={t("admin.eggForm.updateUrlHint")}
						className="sm:col-span-2"
					>
						<Input
							{...describedBy("update_url", errors.message("update_url"), true)}
							type="url"
							spellCheck={false}
							value={input.update_url ?? ""}
							onChange={(e) => set("update_url", e.target.value || null)}
						/>
					</FormField>
				</div>
			</SettingsSection>

			<SettingsSection
				title={t("admin.eggForm.images")}
				description={t("admin.eggForm.imagesBody")}
			>
				<div className="flex flex-col gap-3">
					{images.map((image, index) => (
						<div
							// biome-ignore lint/suspicious/noArrayIndexKey: rows have no identity of their own.
							key={index}
							className="grid grid-cols-[minmax(0,10rem)_minmax(0,1fr)_auto] items-start gap-2"
						>
							<FormField
								label={t("admin.eggForm.imageLabel")}
								htmlFor={`image-name-${index}`}
								error={imageError(index, "name")}
							>
								<Input
									{...describedBy(
										`image-name-${index}`,
										imageError(index, "name"),
									)}
									value={image.name}
									placeholder="Java 21"
									onChange={(e) =>
										setImages(
											images.map((item, i) =>
												i === index ? { ...item, name: e.target.value } : item,
											),
										)
									}
								/>
							</FormField>
							<FormField
								label={t("admin.eggForm.image")}
								htmlFor={`image-${index}`}
								error={imageError(index, "image")}
							>
								<Input
									{...describedBy(`image-${index}`, imageError(index, "image"))}
									spellCheck={false}
									className="font-mono text-xs"
									placeholder="ghcr.io/pterodactyl/yolks:java_21"
									value={image.image}
									onChange={(e) =>
										setImages(
											images.map((item, i) =>
												i === index ? { ...item, image: e.target.value } : item,
											),
										)
									}
								/>
							</FormField>
							<div className="flex gap-0.5 pt-6">
								<Button
									type="button"
									variant="ghost"
									size="icon-sm"
									aria-label={t("admin.eggForm.moveUp")}
									disabled={index === 0}
									onClick={() => setImages(move(images, index, index - 1))}
								>
									<ArrowUp />
								</Button>
								<Button
									type="button"
									variant="ghost"
									size="icon-sm"
									aria-label={t("admin.eggForm.moveDown")}
									disabled={index === images.length - 1}
									onClick={() => setImages(move(images, index, index + 1))}
								>
									<ArrowDown />
								</Button>
								<Button
									type="button"
									variant="ghost"
									size="icon-sm"
									aria-label={t("admin.eggForm.removeImage")}
									disabled={images.length === 1}
									onClick={() =>
										setImages(images.filter((_, i) => i !== index))
									}
								>
									<X />
								</Button>
							</div>
						</div>
					))}
					{errors.message("docker_images") ? (
						<p role="alert" className="text-xs text-danger">
							{errors.message("docker_images")}
						</p>
					) : null}
					<div>
						<Button
							type="button"
							size="sm"
							onClick={() => setImages([...images, { name: "", image: "" }])}
						>
							<Plus />
							{t("admin.eggForm.addImage")}
						</Button>
					</div>
				</div>
			</SettingsSection>

			<SettingsSection
				title={t("admin.eggForm.startup")}
				description={t("admin.eggForm.startupBody")}
			>
				<div className="flex flex-col gap-4">
					<FormField
						label={t("admin.eggForm.startupCommand")}
						htmlFor="startup"
						error={errors.message("startup")}
						hint={t("admin.eggForm.startupCommandHint", {
							example: "{{SERVER_MEMORY}}",
						})}
					>
						<Textarea
							{...describedBy("startup", errors.message("startup"), true)}
							rows={3}
							spellCheck={false}
							className="font-mono text-xs"
							value={input.startup}
							onChange={(e) => set("startup", e.target.value)}
						/>
					</FormField>
					<FormField
						label={t("admin.eggForm.stop")}
						htmlFor="config_stop"
						error={errors.message("config_stop")}
						hint={t("admin.eggForm.stopHint")}
					>
						<Input
							{...describedBy(
								"config_stop",
								errors.message("config_stop"),
								true,
							)}
							spellCheck={false}
							className="font-mono"
							value={input.config_stop ?? ""}
							onChange={(e) => set("config_stop", e.target.value || null)}
						/>
					</FormField>
					{jsonFields.map((field) => {
						const key = {
							config_startup: "configStartup",
							config_files: "configFiles",
							config_logs: "configLogs",
						}[field] as "configStartup" | "configFiles" | "configLogs";
						return (
							<FormField
								key={field}
								label={t(`admin.eggForm.${key}`)}
								htmlFor={field}
								error={fieldError(field)}
								hint={t(`admin.eggForm.${key}Hint`)}
							>
								<Textarea
									{...describedBy(field, fieldError(field), true)}
									rows={field === "config_files" ? 10 : 3}
									spellCheck={false}
									className="font-mono text-xs"
									value={json[field]}
									onChange={(e) => {
										setJson((current) => ({
											...current,
											[field]: e.target.value,
										}));
										setJsonErrors(({ [field]: _, ...rest }) => rest);
									}}
								/>
							</FormField>
						);
					})}
				</div>
			</SettingsSection>

			<SettingsSection
				title={t("admin.eggForm.advanced")}
				description={t("admin.eggForm.advancedBody")}
			>
				<div className="grid gap-4 sm:grid-cols-2">
					<FormField
						label={t("admin.eggForm.features")}
						htmlFor="features"
						error={errors.message("features")}
						hint={t("admin.eggForm.featuresHint")}
					>
						<Textarea
							{...describedBy("features", errors.message("features"), true)}
							rows={3}
							spellCheck={false}
							className="font-mono text-xs"
							value={features}
							onChange={(e) => setFeatures(e.target.value)}
						/>
					</FormField>
					<FormField
						label={t("admin.eggForm.fileDenylist")}
						htmlFor="file_denylist"
						error={errors.message("file_denylist")}
						hint={t("admin.eggForm.fileDenylistHint")}
					>
						<Textarea
							{...describedBy(
								"file_denylist",
								errors.message("file_denylist"),
								true,
							)}
							rows={3}
							spellCheck={false}
							className="font-mono text-xs"
							value={denylist}
							onChange={(e) => setDenylist(e.target.value)}
						/>
					</FormField>
					<Toggle
						id="force_outgoing_ip"
						label={t("admin.eggForm.forceOutgoingIp")}
						hint={t("admin.eggForm.forceOutgoingIpHint")}
						checked={input.force_outgoing_ip}
						onChange={(value) => set("force_outgoing_ip", value)}
					/>
				</div>
			</SettingsSection>

			<div className="flex justify-end">
				<Button
					type="submit"
					variant="primary"
					disabled={pending || !input.name.trim()}
				>
					{submitLabel}
				</Button>
			</div>
		</form>
	);
}

/** Picks the built-in egg icon shown for this egg's servers that have none of their own. */
function IconPicker({
	fallback,
	value,
	onChange,
	error,
}: {
	fallback: EggIcon | null;
	value: EggIcon | null;
	onChange: (icon: EggIcon | null) => void;
	error?: string;
}) {
	const { t } = useTranslation();
	const preview = fallback ? eggIcons[fallback] : null;
	const choices: { icon: EggIcon | null; label: string; src: string | null }[] =
		[
			{
				icon: null,
				label: preview
					? t("admin.eggForm.defaultLogo", { name: preview.label })
					: t("admin.eggForm.noIcon"),
				src: preview?.src ?? null,
			},
			...(
				Object.entries(eggIcons) as [EggIcon, { src: string; label: string }][]
			).map(([icon, { src, label }]) => ({ icon, label, src })),
		];
	return (
		<fieldset className="flex flex-col gap-1.5 sm:col-span-2">
			<legend className="mb-1 text-sm font-medium text-fg">
				{t("admin.eggForm.icon")}
			</legend>
			<p className="mb-1.5 text-xs text-fg-subtle">
				{t("admin.eggForm.iconHint")}
			</p>
			<div className="flex flex-wrap gap-2">
				{choices.map(({ icon, label, src }) => (
					<label
						key={icon ?? "none"}
						title={label}
						className={cn(
							"flex size-12 cursor-pointer items-center justify-center rounded-lg border-2 border-transparent p-1 transition-colors hover:bg-hover",
							"has-checked:border-accent has-checked:bg-accent-soft has-focus-visible:ring-2 has-focus-visible:ring-ring",
							icon === null && preview && "w-auto gap-2 pr-3",
						)}
					>
						<input
							type="radio"
							name="egg-icon"
							className="sr-only"
							aria-label={label}
							checked={value === icon}
							onChange={() => onChange(icon)}
						/>
						{src ? (
							<img
								src={src}
								alt=""
								draggable={false}
								className={cn(
									"size-9 rounded-md object-cover",
									eggIconClass(icon ?? fallback),
								)}
							/>
						) : (
							<Ban className="size-5 text-fg-subtle" aria-hidden />
						)}
						{icon === null && preview ? (
							<span className="text-xs font-medium text-fg">
								{t("admin.eggForm.defaultLabel")}
							</span>
						) : null}
					</label>
				))}
			</div>
			{error ? <p className="text-xs text-danger">{error}</p> : null}
		</fieldset>
	);
}

export function move<T>(items: T[], from: number, to: number): T[] {
	const next = [...items];
	const [item] = next.splice(from, 1);
	next.splice(to, 0, item);
	return next;
}
