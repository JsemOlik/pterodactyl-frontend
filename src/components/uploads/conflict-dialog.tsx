import { FileWarning } from "lucide-react";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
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
import { formatBytes } from "#/lib/units";
import type { Conflict } from "#/lib/uploads/queue";

const date = new Intl.DateTimeFormat(undefined, {
	dateStyle: "medium",
	timeStyle: "short",
});

export function ConflictDialog({ conflict }: { conflict: Conflict }) {
	const { t } = useTranslation();
	const id = useId();
	const [all, setAll] = useState(false);
	const { item, existing, suggestion, canOverwrite, more, choose } = conflict;
	return (
		<Dialog
			open
			disablePointerDismissal
			onOpenChange={(open) => {
				if (!open) choose("skip", false);
			}}
		>
			<DialogContent showClose={false}>
				<DialogHeader className="pr-5">
					<DialogTitle className="flex items-center gap-2">
						<FileWarning className="size-5 text-fg-muted" />
						{t("server.files.conflictTitle")}
					</DialogTitle>
					<DialogDescription className="wrap-anywhere">
						{item.server.name} · <span className="font-mono">{item.dir}</span>
					</DialogDescription>
				</DialogHeader>
				<DialogBody className="space-y-4 text-sm">
					<div className="rounded-lg border border-border bg-surface p-3">
						<p className="font-medium wrap-anywhere">{existing.name}</p>
						{canOverwrite ? (
							<dl className="mt-2 grid grid-cols-2 gap-3 text-xs">
								{[
									{
										label: t("server.files.existingFile"),
										size: existing.size,
										modified: Date.parse(existing.modified),
									},
									{
										label: t("server.files.incomingFile"),
										size: item.source.size,
										modified:
											"kind" in item.source ? NaN : item.source.lastModified,
									},
								].map(({ label, size, modified }) => (
									<div key={label} className="space-y-0.5">
										<dt className="text-fg-muted">{label}</dt>
										<dd className="font-medium tabular-nums">
											{formatBytes(size)}
										</dd>
										{Number.isFinite(modified) && (
											<dd className="text-fg-muted">{date.format(modified)}</dd>
										)}
									</div>
								))}
							</dl>
						) : (
							<p className="mt-1 text-fg-muted">
								{t("server.files.protectedConflict")}
							</p>
						)}
					</div>
					<p className="text-fg-muted wrap-anywhere">
						{t("server.files.copyHint")}{" "}
						<span className="block font-mono text-fg">{suggestion}</span>
					</p>
					{more && (
						<label
							htmlFor={id}
							className="flex cursor-pointer items-center gap-2"
						>
							<Checkbox id={id} checked={all} onCheckedChange={setAll} />
							{t("server.files.applyConflicts")}
						</label>
					)}
				</DialogBody>
				<DialogFooter className="flex-col sm:flex-row">
					<Button
						variant="ghost"
						className="sm:mr-auto"
						onClick={() => choose("skip", all)}
					>
						{t("server.files.skip")}
					</Button>
					<Button onClick={() => choose("keep", all)}>
						{t("server.files.keepBoth")}
					</Button>
					{canOverwrite && (
						<Button variant="danger" onClick={() => choose("overwrite", all)}>
							{t("server.files.overwrite")}
						</Button>
					)}
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
