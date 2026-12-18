import { ChevronsUpDown } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { SearchInput } from "#/components/admin/search-input";
import { Button } from "#/components/ui/button";
import {
	Dialog,
	DialogBody,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogPresence,
	DialogTitle,
} from "#/components/ui/dialog";
import { Skeleton } from "#/components/ui/skeleton";
import { cn } from "#/lib/utils";

export interface Pickable {
	id: number;
	label: string;
	/** A second, quieter line, like an email address. */
	detail?: string;
}

/**
 * Picks one item from a searchable list too long for a select, like users or
 * eggs. The list shows the first page of matches, so search narrows it down.
 */
export function PickOne({
	id,
	value,
	placeholder,
	title,
	description,
	useList,
	onChange,
	invalid,
	describedBy,
}: {
	id: string;
	value: Pickable | null;
	placeholder: string;
	title: string;
	description: string;
	/** A hook returning the first page of items matching the search. */
	useList: (
		search: string | undefined,
	) => { data: Pickable[]; total: number } | undefined;
	onChange: (item: Pickable) => void;
	invalid?: boolean;
	describedBy?: string;
}) {
	const [open, setOpen] = useState(false);

	return (
		<>
			<Button
				id={id}
				type="button"
				variant="secondary"
				aria-invalid={invalid}
				aria-describedby={describedBy}
				onClick={() => setOpen(true)}
				className="h-8 justify-between font-normal"
			>
				<span className={cn("truncate", !value && "text-fg-subtle")}>
					{value ? value.label : placeholder}
				</span>
				<ChevronsUpDown className="text-fg-subtle" />
			</Button>
			<DialogPresence value={open}>
				{() => (
					<PickOneDialog
						title={title}
						description={description}
						useList={useList}
						selected={value?.id}
						onPick={(item) => {
							onChange(item);
							setOpen(false);
						}}
						onClose={() => setOpen(false)}
					/>
				)}
			</DialogPresence>
		</>
	);
}

function PickOneDialog({
	title,
	description,
	useList,
	selected,
	onPick,
	onClose,
}: {
	title: string;
	description: string;
	useList: (
		search: string | undefined,
	) => { data: Pickable[]; total: number } | undefined;
	selected?: number;
	onPick: (item: Pickable) => void;
	onClose: () => void;
}) {
	const { t } = useTranslation();
	const [search, setSearch] = useState<string | undefined>();
	const data = useList(search);

	return (
		<Dialog open onOpenChange={(open) => !open && onClose()}>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>{title}</DialogTitle>
					<DialogDescription>{description}</DialogDescription>
				</DialogHeader>
				<DialogBody className="flex flex-col gap-3">
					<SearchInput value={search} onSearch={setSearch} />
					<div className="flex max-h-80 flex-col gap-0.5 overflow-y-auto rounded-lg border border-border p-1">
						{!data ? (
							<div className="flex flex-col gap-1 p-1">
								<Skeleton className="h-8" />
								<Skeleton className="h-8" />
							</div>
						) : data.data.length === 0 ? (
							<p className="p-3 text-center text-sm text-fg-muted">
								{t("admin.picker.noResults")}
							</p>
						) : (
							data.data.map((item) => (
								<button
									key={item.id}
									type="button"
									aria-pressed={item.id === selected}
									onClick={() => onPick(item)}
									className={cn(
										"flex flex-col items-start rounded-md px-2 py-1.5 text-left text-sm outline-none hover:bg-hover focus-visible:ring-2 focus-visible:ring-ring",
										item.id === selected && "bg-active",
									)}
								>
									<span className="font-medium text-fg">{item.label}</span>
									{item.detail ? (
										<span className="text-xs text-fg-muted">{item.detail}</span>
									) : null}
								</button>
							))
						)}
					</div>
					{data && data.total > data.data.length ? (
						<p className="text-xs text-fg-subtle">
							{t("admin.picker.limited")}
						</p>
					) : null}
				</DialogBody>
			</DialogContent>
		</Dialog>
	);
}
