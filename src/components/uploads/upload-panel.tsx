import { Link } from "@tanstack/react-router";
import {
	ArrowUpFromLine,
	Check,
	CircleAlert,
	CircleCheck,
	CircleX,
	Clock,
	Folder,
	LoaderCircle,
	RotateCw,
	SkipForward,
	X,
} from "lucide-react";
import { memo, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "#/components/ui/button";
import {
	Popover,
	PopoverContent,
	PopoverTitle,
	PopoverTrigger,
} from "#/components/ui/popover";
import { Progress } from "#/components/ui/progress";
import { formatBytes, formatUptime } from "#/lib/units";
import {
	estimate,
	totals,
	type Upload,
	type UploadQueue,
} from "#/lib/uploads/queue";
import { cn } from "#/lib/utils";
import { useUploadQueue, useUploads } from "./uploads-provider";

/** How long a batch that went fine stays in the top bar. */
const CLEAR_AFTER_MS = 5000;

const percentOf = (sent: number, size: number) =>
	size ? Math.floor((100 * sent) / size) : 100;

/** The top bar's upload button and the panel it opens. Hidden while there are no uploads. */
export function UploadPanel() {
	const { t } = useTranslation();
	const queue = useUploadQueue();
	const { entries, speed } = useUploads();
	const [open, setOpen] = useState(false);
	const [dismiss, setDismiss] = useState<"closing" | "exiting" | null>(null);
	const trigger = useRef<HTMLDivElement>(null);
	const { sent, size, pending, done, skipped, failed } = totals(entries);
	const busy = pending > 0;
	const exiting = dismiss === "exiting" && !busy;

	// Let the menu close first, then collapse the trigger. Keep a new
	// batch visible even if it arrives during the exit animation.
	useEffect(() => {
		if (busy || open) {
			setDismiss(null);
			return;
		}
		if (!entries.length) return;
		if (exiting) {
			let canceled = false;
			const animations = trigger.current?.getAnimations() ?? [];
			void Promise.allSettled(animations.map((a) => a.finished)).then(() => {
				if (!canceled && queue.snapshot().entries === entries) {
					queue.clear();
					setDismiss(null);
				}
			});
			return () => {
				canceled = true;
			};
		}
		if (failed || dismiss) return;
		const timer = setTimeout(() => setDismiss("exiting"), CLEAR_AFTER_MS);
		return () => clearTimeout(timer);
	}, [busy, failed, open, entries, queue, dismiss, exiting]);
	if (!entries.length) return null;
	const label = t("server.files.uploads");
	const percent = percentOf(sent, size);

	return (
		<Popover
			open={open}
			onOpenChange={setOpen}
			onOpenChangeComplete={(shown) => {
				if (!shown && dismiss === "closing") setDismiss("exiting");
			}}
		>
			<div
				ref={trigger}
				inert={exiting}
				className={cn(
					"grid transition-[grid-template-columns,opacity,translate] ease-(--ease-enter) starting:grid-cols-[0fr] starting:translate-y-1 starting:opacity-0",
					exiting
						? "grid-cols-[0fr] translate-y-1 opacity-0 duration-150 ease-(--ease-exit)"
						: "grid-cols-[1fr] duration-200",
				)}
			>
				<div className="min-w-0 overflow-clip">
					<PopoverTrigger
						render={
							<Button
								variant="ghost"
								className="gap-2 px-2 text-xs tabular-nums"
							/>
						}
						aria-label={label}
					>
						{busy ? (
							<>
								<ArrowUpFromLine />
								<Progress
									value={percent}
									aria-label={label}
									className="hidden w-16 sm:block"
								/>
								{percent}%
							</>
						) : failed > 0 ? (
							<>
								<CircleAlert className="text-danger" />
								<span className="text-danger">
									{t("server.files.uploadFailed", { count: failed })}
								</span>
							</>
						) : (
							<>
								{skipped > 0 ? (
									<SkipForward />
								) : (
									<Check className="text-success" />
								)}
								{skipped === entries.length
									? t("server.files.skippedCount", { count: skipped })
									: t("server.files.uploadCount", {
											done,
											count: entries.length,
										})}
							</>
						)}
					</PopoverTrigger>
				</div>
			</div>
			<PopoverContent
				align="end"
				className={cn(
					"w-[min(26rem,calc(100vw-1.5rem))] tabular-nums",
					"transition-[opacity,scale,translate] duration-250 data-starting-style:-translate-y-2 data-starting-style:scale-95 data-ending-style:-translate-y-1 data-ending-style:scale-[0.97] data-ending-style:duration-150",
				)}
			>
				<Summary
					entries={entries}
					speed={speed}
					onCancelAll={() => queue.cancel()}
					onClear={() => {
						setDismiss("closing");
						setOpen(false);
					}}
				/>
				<ul className="max-h-80 overflow-auto border-t border-border py-1">
					{groups(entries).map((group) => (
						<li key={group.key}>
							<Destination
								upload={group.entries[0]}
								onNavigate={() => setOpen(false)}
							/>
							<ul>
								{group.entries.map((item) => (
									<UploadRow key={item.id} item={item} queue={queue} />
								))}
							</ul>
						</li>
					))}
				</ul>
			</PopoverContent>
		</Popover>
	);
}

/** Uploads to the same folder of the same server, in the order they were added. */
function groups(entries: readonly Upload[]) {
	const byDestination = new Map<string, { key: string; entries: Upload[] }>();
	for (const item of entries) {
		const key = `${item.server.uuid}:${item.dir}`;
		const group = byDestination.get(key);
		if (group) group.entries.push(item);
		else byDestination.set(key, { key, entries: [item] });
	}
	return [...byDestination.values()];
}

function Summary({
	entries,
	speed,
	onCancelAll,
	onClear,
}: {
	entries: readonly Upload[];
	speed?: number;
	onCancelAll: () => void;
	onClear: () => void;
}) {
	const { t } = useTranslation();
	const { sent, size, pending, done, skipped, failed, canceled } =
		totals(entries);
	const busy = pending > 0;
	const { seconds } = estimate(entries, speed);

	return (
		<div className="flex flex-col gap-2 p-3">
			<div className="flex items-center justify-between gap-2">
				<PopoverTitle>{t("server.files.uploads")}</PopoverTitle>
				{busy ? (
					<Button size="sm" onClick={onCancelAll}>
						{t("server.files.cancelAll")}
					</Button>
				) : (
					<Button size="sm" onClick={onClear}>
						{t("server.files.clearUploads")}
					</Button>
				)}
			</div>
			<div
				className="flex flex-wrap items-baseline gap-x-3 text-xs text-fg-muted"
				aria-live="polite"
			>
				<span className="text-fg">
					{t("server.files.uploadCount", { done, count: entries.length })}
				</span>
				{failed > 0 ? (
					<span className="text-danger">
						{t("server.files.uploadFailed", { count: failed })}
					</span>
				) : null}
				{skipped > 0 && (
					<span>{t("server.files.skippedCount", { count: skipped })}</span>
				)}
				{canceled > 0 ? (
					<span>{t("server.files.cancelCount", { count: canceled })}</span>
				) : null}
				{busy ? (
					<span className="ml-auto">
						{t("server.files.uploadBytes", {
							sent: formatBytes(sent),
							size: formatBytes(size),
						})}
					</span>
				) : null}
			</div>
			{busy ? (
				<>
					<Progress
						value={percentOf(sent, size)}
						aria-label={t("server.files.uploads")}
					/>
					<div className="flex justify-between gap-2 text-xs text-fg-muted">
						{sent >= size ? (
							<span>{t("server.files.finishing")}</span>
						) : speed === undefined ? (
							<span>{t("server.files.uploadEstimating")}</span>
						) : (
							<>
								<span>
									{t("server.files.uploadSpeed", {
										speed: formatBytes(Math.round(speed)),
									})}
								</span>
								{seconds ? (
									<span>
										{t("server.files.uploadRemaining", {
											time: formatUptime(seconds * 1000),
										})}
									</span>
								) : null}
							</>
						)}
					</div>
				</>
			) : null}
		</div>
	);
}

function Destination({
	upload,
	onNavigate,
}: {
	upload: Upload;
	onNavigate: () => void;
}) {
	return (
		<Link
			to="/server/$server/files"
			params={{ server: upload.server.short_id }}
			search={{ dir: upload.dir === "/" ? undefined : upload.dir }}
			onClick={onNavigate}
			className="flex min-w-0 items-center gap-1.5 px-3 pt-2 pb-1 text-xs text-fg-muted hover:text-fg"
		>
			<Folder className="size-3.5 shrink-0 fill-(--folder-fill) text-folder" />
			<span className="truncate">
				{upload.server.name}
				<span className="text-fg-faint"> · </span>
				<span className="font-mono">{upload.dir}</span>
			</span>
		</Link>
	);
}

const statusIcons = {
	skipped: { icon: SkipForward, className: "text-fg-muted" },
	queued: { icon: Clock, className: "text-fg-faint" },
	sending: { icon: LoaderCircle, className: "animate-spin text-progress" },
	done: { icon: CircleCheck, className: "text-success" },
	failed: { icon: CircleAlert, className: "text-danger" },
	canceled: { icon: CircleX, className: "text-fg-faint" },
} as const;

const statusLabels = {
	skipped: "server.files.skipped",
	queued: "server.files.queued",
	sending: "server.files.sending",
	done: "server.files.complete",
	failed: "server.files.failed",
	canceled: "server.files.canceled",
} as const;

/** Memoized: a folder can hold thousands of files, and only the one being sent changes. */
const UploadRow = memo(function UploadRow({
	item,
	queue,
}: {
	item: Upload;
	queue: UploadQueue;
}) {
	const { t } = useTranslation();
	const { icon: Icon, className } = statusIcons[item.status];
	const sending = item.status === "sending";
	const folder = "kind" in item.source;
	const filename = item.filename ?? item.source.name;
	const name = `${item.server.name} · ${item.dir === "/" ? "" : item.dir}/${filename}`;

	return (
		<li className="grid grid-cols-[1rem_minmax(0,1fr)_1.75rem] items-center gap-x-2.5 px-3 py-1.5">
			<Icon className={cn("size-4", className)} aria-hidden />
			<div className="min-w-0">
				<div className="flex items-baseline justify-between gap-3">
					<span
						className={cn(
							"truncate text-sm",
							item.status === "canceled" && "text-fg-subtle line-through",
						)}
						title={filename}
					>
						{filename}
						<span className="sr-only">, {t(statusLabels[item.status])}</span>
					</span>
					<span className="shrink-0 text-xs text-fg-muted">
						{item.status === "skipped"
							? t("server.files.skipped")
							: folder
								? t("server.files.location")
								: sending
									? item.sent >= item.source.size
										? t("server.files.finishing")
										: t("server.files.uploadBytes", {
												sent: formatBytes(item.sent),
												size: formatBytes(item.source.size),
											})
									: formatBytes(item.source.size)}
					</span>
				</div>
				{sending && !folder ? (
					<Progress
						value={percentOf(item.sent, item.source.size)}
						aria-label={filename}
						className="mt-1.5"
					/>
				) : null}
				{item.error ? (
					<p className="mt-0.5 text-xs text-danger wrap-anywhere">
						{item.error}
					</p>
				) : null}
			</div>
			{sending || item.status === "queued" ? (
				<Button
					variant="ghost"
					size="icon-sm"
					aria-label={t("server.files.cancelUpload", { name })}
					onClick={() => queue.cancel(item.id)}
				>
					<X />
				</Button>
			) : item.status === "failed" ? (
				<Button
					variant="ghost"
					size="icon-sm"
					aria-label={t("server.files.retryUpload", { name })}
					title={t("errors.retry")}
					onClick={() => queue.retry(item.id)}
				>
					<RotateCw />
				</Button>
			) : (
				<span aria-hidden />
			)}
		</li>
	);
});
