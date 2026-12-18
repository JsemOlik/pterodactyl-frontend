import type { Access } from "#/api/generated/types.gen";
import { cn } from "#/lib/utils";

export const accessLevels: Access[] = ["none", "read", "write"];

/** None, read or write, as a row of three radio buttons. */
export function AccessPicker({
	name,
	value,
	onChange,
	labelledBy,
	labels,
}: {
	name: string;
	value: Access;
	onChange: (value: Access) => void;
	labelledBy: string;
	labels: Record<Access, string>;
}) {
	return (
		<fieldset
			aria-labelledby={labelledBy}
			className="inline-flex rounded-md border border-border p-0.5"
		>
			{accessLevels.map((level) => (
				<label
					key={level}
					className={cn(
						"cursor-pointer rounded px-2.5 py-1 text-xs font-medium text-fg-muted transition-colors hover:text-fg has-focus-visible:outline-2 has-focus-visible:outline-ring",
						value === level &&
							(level === "write"
								? "bg-warning-soft text-warning-soft-fg"
								: "bg-active text-fg"),
					)}
				>
					<input
						type="radio"
						className="sr-only"
						name={name}
						value={level}
						checked={value === level}
						onChange={() => onChange(level)}
					/>
					{labels[level]}
				</label>
			))}
		</fieldset>
	);
}
