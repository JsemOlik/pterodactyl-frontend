import { useTranslation } from "react-i18next";
import { describedBy, FormField } from "#/components/form/field";
import { Input } from "#/components/ui/input";

/** How many of its own backups a backup task keeps. */
export function KeepField({
	value,
	limit,
	required = false,
	error,
	onChange,
}: {
	value: string;
	/** How many backups the server can have. */
	limit: number;
	required?: boolean;
	error?: string;
	onChange: (value: string) => void;
}) {
	const { t } = useTranslation();
	return (
		<FormField
			label={t("server.schedules.keep")}
			htmlFor="keep"
			error={error}
			hint={t(
				required
					? "server.schedules.keepHint"
					: "server.schedules.keepOptional",
				{ limit },
			)}
		>
			<Input
				{...describedBy("keep", error, true)}
				type="number"
				inputMode="numeric"
				min={1}
				max={limit}
				className="w-32 tabular-nums"
				value={value}
				onChange={(e) => onChange(e.target.value)}
			/>
		</FormField>
	);
}
