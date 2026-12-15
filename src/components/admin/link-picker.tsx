import { useState } from "react";
import { useTranslation } from "react-i18next";
import { SearchInput } from "#/components/admin/search-input";
import { Button } from "#/components/ui/button";
import { Checkbox } from "#/components/ui/checkbox";
import {
	Dialog,
	DialogBody,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "#/components/ui/dialog";
import { Skeleton } from "#/components/ui/skeleton";

export interface Linkable {
	id: number;
	name: string;
}

/**
 * Picks the full set of linked items from a searchable list. The list shows
 * the first page of matches, so search narrows down a long one.
 */
export function LinkPicker({
	title,
	description,
	current,
	useList,
	pending,
	onSave,
	onClose,
}: {
	title: string;
	description: string;
	current: Linkable[];
	/** A hook returning the first page of items matching the search. */
	useList: (
		search: string | undefined,
	) => { data: Linkable[]; total: number } | undefined;
	pending: boolean;
	onSave: (ids: number[]) => Promise<unknown>;
	onClose: () => void;
}) {
	const { t } = useTranslation();
	const [search, setSearch] = useState<string | undefined>();
	const [selected, setSelected] = useState(
		() => new Set(current.map((item) => item.id)),
	);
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
					<div className="flex max-h-72 flex-col gap-0.5 overflow-y-auto rounded-lg border border-border p-1">
						{!data ? (
							<div className="flex flex-col gap-1 p-1">
								<Skeleton className="h-6" />
								<Skeleton className="h-6" />
							</div>
						) : data.data.length === 0 ? (
							<p className="p-3 text-center text-sm text-fg-muted">
								{t("admin.picker.noResults")}
							</p>
						) : (
							data.data.map((item) => (
								// biome-ignore lint/a11y/noLabelWithoutControl: the Checkbox inside is the control.
								<label
									key={item.id}
									className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-hover"
								>
									<Checkbox
										aria-label={item.name}
										checked={selected.has(item.id)}
										onCheckedChange={(on) =>
											setSelected((currentSet) => {
												const next = new Set(currentSet);
												if (on) next.add(item.id);
												else next.delete(item.id);
												return next;
											})
										}
									/>
									{item.name}
								</label>
							))
						)}
					</div>
					<p className="text-xs text-fg-subtle">
						{t("admin.picker.selected", { count: selected.size })}
						{data && data.total > data.data.length
							? ` · ${t("admin.picker.limited")}`
							: null}
					</p>
				</DialogBody>
				<DialogFooter>
					<Button type="button" variant="ghost" onClick={onClose}>
						{t("common.cancel")}
					</Button>
					<Button
						variant="primary"
						disabled={pending}
						onClick={async () => {
							await onSave([...selected]);
							onClose();
						}}
					>
						{t("common.save")}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
