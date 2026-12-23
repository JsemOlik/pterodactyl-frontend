import { useTranslation } from "react-i18next";
import type { StatsRange } from "#/lib/resource-history";
import { cn } from "#/lib/utils";

type Range = "live" | StatsRange | "year";

/** Picks how far back the graphs go. */
export function RangePicker<T extends Range>({
	ranges,
	value,
	onChange,
}: {
	ranges: readonly T[];
	value: T;
	onChange: (range: T) => void;
}) {
	const { t } = useTranslation();
	return (
		// biome-ignore lint/a11y/useSemanticElements: a fieldset can't be laid out as an inline pill in every browser.
		<div
			role="group"
			aria-label={t("server.graphs.range")}
			className="flex rounded-lg border border-border bg-surface p-0.5"
		>
			{ranges.map((range) => (
				<button
					key={range}
					type="button"
					aria-pressed={value === range}
					onClick={() => onChange(range)}
					className={cn(
						"h-7 cursor-pointer rounded-md px-2.5 text-xs text-fg-muted outline-none hover:text-fg focus-visible:ring-2 focus-visible:ring-ring",
						value === range && "bg-active font-medium text-fg",
					)}
				>
					{t(`server.graphs.ranges.${range as Range}`)}
				</button>
			))}
		</div>
	);
}
