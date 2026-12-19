import { useBlocker } from "@tanstack/react-router";
import { ArrowUpFromLine, ChevronDown, RotateCw, X } from "lucide-react";
import { useEffect, useId, useState, useSyncExternalStore } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "#/components/ui/button";
import { formatBytes } from "#/lib/units";
import { join } from "./paths";
import { totals, type UploadQueue } from "./uploads";

function Meter({
	sent,
	size,
	label,
}: {
	sent: number;
	size: number;
	label: string;
}) {
	const percent = size ? Math.floor((100 * sent) / size) : 0;
	return (
		<progress
			aria-label={label}
			value={percent}
			max={100}
			className="block h-1.5 w-full appearance-none overflow-hidden rounded-full bg-active [&::-webkit-progress-bar]:bg-transparent [&::-webkit-progress-value]:bg-accent [&::-moz-progress-bar]:bg-accent [.classic_&::-webkit-progress-value]:bg-sky-300 [.classic_&::-moz-progress-bar]:bg-sky-300"
		/>
	);
}

export function UploadPanel({ queue }: { queue: UploadQueue }) {
	const { t } = useTranslation();
	const id = useId();
	const [expanded, setExpanded] = useState(false);
	const entries = useSyncExternalStore(queue.subscribe, queue.snapshot);
	const { sent, size, pending, done, failed } = totals(entries);
	const canceled = entries.length - pending - done - failed;
	const bytes = (sent: number, size: number) =>
		t("server.files.uploadBytes", {
			sent: formatBytes(sent),
			size: formatBytes(size),
		});
	useEffect(() => () => queue.cancel(), [queue]);
	useBlocker({
		shouldBlockFn: ({ current, next }) =>
			Boolean(pending) &&
			current.pathname !== next.pathname &&
			!window.confirm(t("server.files.leaveUploads")),
		enableBeforeUnload: Boolean(pending),
	});
	if (!entries.length) return null;
	const label = t("server.files.uploads");
	return (
		<section
			aria-label={label}
			className="rounded-lg border border-border bg-surface text-sm tabular-nums"
		>
			<div className="flex items-center gap-2 pr-3">
				<button
					type="button"
					className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-lg p-3 text-left hover:bg-hover"
					aria-expanded={expanded}
					aria-controls={id}
					onClick={() => setExpanded(!expanded)}
				>
					<ArrowUpFromLine className="size-4 shrink-0 text-accent-soft-fg" />
					<div className="min-w-0 flex-1 space-y-2">
						<div className="flex flex-wrap items-center gap-x-3 gap-y-1">
							<span className="font-medium">{label}</span>
							<span className="text-xs text-fg-muted" aria-live="polite">
								{t("server.files.uploadCount", { done, count: entries.length })}
							</span>
							{canceled > 0 && (
								<span className="text-xs text-fg-muted">
									{t("server.files.cancelCount", { count: canceled })}
								</span>
							)}
							{failed > 0 && (
								<span className="text-xs text-danger">
									{t("server.files.uploadFailed", { count: failed })}
								</span>
							)}
							{pending > 0 && (
								<span className="ml-auto text-xs text-fg-muted">
									{bytes(sent, size)} ·{" "}
									{size ? Math.floor((100 * sent) / size) : 0}%
								</span>
							)}
						</div>
						{pending > 0 && <Meter sent={sent} size={size} label={label} />}
					</div>
					<ChevronDown className={expanded ? "size-4 rotate-180" : "size-4"} />
				</button>
				{pending ? (
					<Button size="sm" onClick={() => queue.cancel()}>
						{t("server.files.cancelAll")}
					</Button>
				) : (
					<Button
						variant="ghost"
						size="icon-sm"
						aria-label={t("common.close")}
						onClick={() => {
							queue.clear();
							setExpanded(false);
						}}
					>
						<X />
					</Button>
				)}
			</div>
			<ul
				hidden={!expanded}
				id={id}
				className="max-h-72 divide-y divide-border overflow-auto border-t border-border"
			>
				{expanded &&
					entries.map(({ id, dir, file, status, sent, error }) => {
						const active = status === "sending";
						const cancelable = active || status === "queued";
						const path = join(dir, file.name);
						return (
							<li key={id} className="flex items-center gap-3 px-3 py-2">
								<div className="min-w-0 flex-1 space-y-1.5">
									<div className="flex flex-wrap items-center gap-x-3">
										<span className="mr-auto truncate font-medium" title={path}>
											{path}
										</span>
										<span className="text-xs text-fg-muted">
											{active
												? sent === file.size
													? t("server.files.finishing")
													: bytes(sent, file.size)
												: formatBytes(file.size)}
											{status === "queued" && (
												<> · {t("server.files.queued")}</>
											)}
											{status === "done" && (
												<> · {t("server.files.complete")}</>
											)}
											{status === "canceled" && (
												<> · {t("server.files.canceled")}</>
											)}
										</span>
									</div>
									{active && (
										<Meter sent={sent} size={file.size} label={path} />
									)}
									{error && (
										<p className="text-xs text-danger wrap-anywhere">{error}</p>
									)}
								</div>
								{cancelable && (
									<Button
										variant="ghost"
										size="icon-sm"
										aria-label={t("server.files.cancelUpload", { name: path })}
										onClick={() => queue.cancel(id)}
									>
										<X />
									</Button>
								)}
								{status === "failed" && (
									<Button
										size="sm"
										aria-label={t("server.files.retryUpload", { name: path })}
										onClick={() => queue.retry(id)}
									>
										<RotateCw />
										{t("errors.retry")}
									</Button>
								)}
							</li>
						);
					})}
			</ul>
		</section>
	);
}
