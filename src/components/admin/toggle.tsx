import { Switch } from "#/components/ui/switch";

/** A switch with its label and hint, for settings forms. */
export function Toggle({
	id,
	label,
	hint,
	checked,
	onChange,
	error,
}: {
	id: string;
	label: string;
	hint?: string;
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
				aria-describedby={
					error ? `${id}-error` : hint ? `${id}-hint` : undefined
				}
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
				) : hint ? (
					<p id={`${id}-hint`} className="text-xs text-fg-subtle">
						{hint}
					</p>
				) : null}
			</div>
		</div>
	);
}
