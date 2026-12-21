import { Search } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Input } from "#/components/ui/input";

/** A search box that reports its value once typing pauses. */
export function SearchInput({
	value,
	onSearch,
	label,
}: {
	value: string | undefined;
	onSearch: (value: string | undefined) => void;
	/** What it searches, when "Search…" isn't enough. */
	label?: string;
}) {
	const { t } = useTranslation();
	const [text, setText] = useState(value ?? "");

	useEffect(() => setText(value ?? ""), [value]);

	useEffect(() => {
		const trimmed = text.trim() || undefined;
		if (trimmed === value) return;
		const timer = setTimeout(() => onSearch(trimmed), 300);
		return () => clearTimeout(timer);
	}, [text, value, onSearch]);

	return (
		<div className="relative w-full max-w-xs">
			<Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-fg-subtle" />
			<Input
				type="search"
				aria-label={label ?? t("admin.search")}
				placeholder={label ?? t("admin.search")}
				className="pl-8"
				value={text}
				onChange={(event) => setText(event.target.value)}
			/>
		</div>
	);
}
