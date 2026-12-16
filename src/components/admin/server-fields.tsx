import { useTranslation } from "react-i18next";
import { Toggle } from "#/components/admin/toggle";
import { describedBy, FormField } from "#/components/form/field";
import { Badge } from "#/components/ui/badge";
import { Input } from "#/components/ui/input";

export interface VariableField {
	env_variable: string;
	name: string;
	description: string;
	rules: string;
	default_value: string;
	user_viewable: boolean;
	user_editable: boolean;
}

/**
 * Inputs for an egg's variables, keyed by environment variable. Errors come
 * back from the API as `environment.NAME`.
 */
export function VariableFields({
	variables,
	values,
	onChange,
	error,
}: {
	variables: VariableField[];
	values: Record<string, string>;
	onChange: (env: string, value: string) => void;
	error: (field: string) => string | undefined;
}) {
	const { t } = useTranslation();
	if (variables.length === 0) {
		return (
			<p className="text-sm text-fg-muted">
				{t("admin.serverForm.noVariables")}
			</p>
		);
	}

	return (
		<div className="grid gap-4 sm:grid-cols-2">
			{variables.map((variable) => {
				const id = `environment.${variable.env_variable}`;
				const message = error(id);
				return (
					<FormField
						key={variable.env_variable}
						htmlFor={id}
						error={message}
						hint={variable.description || undefined}
						label={
							<span className="flex items-center gap-2">
								{variable.name}
								{!variable.user_viewable ? (
									<Badge variant="outline">{t("admin.variables.hidden")}</Badge>
								) : !variable.user_editable ? (
									<Badge variant="outline">
										{t("admin.variables.readOnly")}
									</Badge>
								) : null}
							</span>
						}
						aside={
							<code className="font-mono text-xs text-fg-subtle">
								{variable.env_variable}
							</code>
						}
					>
						<Input
							{...describedBy(id, message, variable.description)}
							value={values[variable.env_variable] ?? ""}
							placeholder={variable.default_value}
							spellCheck={false}
							onChange={(event) =>
								onChange(variable.env_variable, event.target.value)
							}
						/>
					</FormField>
				);
			})}
		</div>
	);
}

export interface Limits {
	memory: number;
	swap: number;
	disk: number;
	io: number;
	cpu: number;
	threads: string;
	oom_disabled: boolean;
	allocation_limit: number;
	database_limit: number;
	backup_limit: number;
}

export const defaultLimits: Limits = {
	memory: 1024,
	swap: 0,
	disk: 5120,
	io: 500,
	cpu: 0,
	threads: "",
	oom_disabled: true,
	allocation_limit: 0,
	database_limit: 0,
	backup_limit: 0,
};

type NumericLimit = Exclude<keyof Limits, "threads" | "oom_disabled">;

/** Memory, CPU, disk and feature limits, shared by the create form and the build tab. */
export function LimitFields({
	limits,
	onChange,
	error,
}: {
	limits: Limits;
	onChange: <K extends keyof Limits>(key: K, value: Limits[K]) => void;
	error: (field: string) => string | undefined;
}) {
	const { t } = useTranslation();
	const number = (key: NumericLimit) => (
		<FormField
			label={t(`admin.serverForm.${key}`)}
			htmlFor={key}
			error={error(key)}
			hint={t(`admin.serverForm.${key}Hint`, { defaultValue: "" }) || undefined}
		>
			<Input
				{...describedBy(key, error(key))}
				type="number"
				inputMode="numeric"
				value={String(limits[key])}
				onChange={(event) => onChange(key, Number(event.target.value))}
			/>
		</FormField>
	);

	return (
		<div className="flex flex-col gap-6">
			<div className="grid gap-4 sm:grid-cols-2">
				{number("memory")}
				{number("swap")}
				{number("disk")}
				{number("cpu")}
				{number("io")}
				<FormField
					label={t("admin.serverForm.threads")}
					htmlFor="threads"
					error={error("threads")}
					hint={t("admin.serverForm.threadsHint")}
				>
					<Input
						{...describedBy("threads", error("threads"))}
						value={limits.threads}
						placeholder="0-1,3"
						spellCheck={false}
						className="font-mono"
						onChange={(event) => onChange("threads", event.target.value)}
					/>
				</FormField>
				<Toggle
					id="oom_disabled"
					label={t("admin.serverForm.oomKiller")}
					hint={t("admin.serverForm.oomKillerHint")}
					checked={!limits.oom_disabled}
					onChange={(on) => onChange("oom_disabled", !on)}
				/>
			</div>
			<div className="grid gap-4 sm:grid-cols-3">
				{number("allocation_limit")}
				{number("database_limit")}
				{number("backup_limit")}
			</div>
		</div>
	);
}

/** The Docker image: one of the egg's, or any other an admin types in. */
export function ImageField({
	value,
	onChange,
	images,
	error,
}: {
	value: string;
	onChange: (value: string) => void;
	images: { name: string; image: string }[];
	error?: string;
}) {
	const { t } = useTranslation();
	return (
		<FormField
			label={t("admin.serverForm.image")}
			htmlFor="image"
			error={error}
			hint={t("admin.serverForm.imageHint")}
		>
			<Input
				{...describedBy("image", error)}
				list="egg-images"
				spellCheck={false}
				className="font-mono text-xs"
				value={value}
				onChange={(event) => onChange(event.target.value)}
			/>
			<datalist id="egg-images">
				{images.map((image) => (
					<option key={image.image} value={image.image}>
						{image.name}
					</option>
				))}
			</datalist>
		</FormField>
	);
}
