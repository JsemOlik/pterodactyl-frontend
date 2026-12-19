import { Popover } from "@base-ui/react/popover";
import { Link } from "@tanstack/react-router";
import { ArrowUpFromLine, Check, CircleAlert, RotateCw, X } from "lucide-react";
import { useEffect, useState, useSyncExternalStore } from "react";
import { useTranslation } from "react-i18next";
import { useShell } from "#/components/shell/shell-state";
import { Button } from "#/components/ui/button";
import { popupClass } from "#/components/ui/dropdown-menu";
import { formatBytes, formatUptime } from "#/lib/units";
import { cn } from "#/lib/utils";
import { join } from "./paths";
import { estimates, totals } from "./uploads";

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

function TransferStats({
	speed,
	seconds,
}: {
	speed?: number;
	seconds?: number;
}) {
	const { t } = useTranslation();
	return (
		<div className="flex flex-wrap justify-between gap-x-2 text-xs text-fg-muted">
			{speed === undefined ? (
				t("server.files.uploadEstimating")
			) : (
				<>
					<span>
						{t("server.files.uploadSpeed", {
							speed: formatBytes(Math.round(speed)),
						})}
					</span>
					<span>
						{seconds
							? t("server.files.uploadRemaining", {
									time: formatUptime(seconds * 1000),
								})
							: t("server.files.uploadWaiting")}
					</span>
				</>
			)}
		</div>
	);
}

export function UploadPanel() {
	const { t } = useTranslation();
	const { uploads: queue } = useShell();
	const [open, setOpen] = useState(false);
	const entries = useSyncExternalStore(queue.subscribe, queue.snapshot);
	const { sent, size, pending, done, failed } = totals(entries);
	const { speed, overallSpeed, fileSeconds, totalSeconds, queued } =
		estimates(entries);
	const canceled = entries.length - pending - done - failed;
	const bytes = (sent: number, size: number) =>
		t("server.files.uploadBytes", {
			sent: formatBytes(sent),
			size: formatBytes(size),
		});
	const busy = pending > 0;
	useEffect(() => {
		if (!busy) return;
		const warn = (event: BeforeUnloadEvent) => {
			event.preventDefault();
			event.returnValue = true;
		};
		window.addEventListener("beforeunload", warn);
		return () => window.removeEventListener("beforeunload", warn);
	}, [busy]);
	if (!entries.length) return null;
	const label = t("server.files.uploads");
	const count = t("server.files.uploadCount", { done, count: entries.length });
	const percent = size ? Math.floor((100 * sent) / size) : 0;
	const Icon = failed
		? CircleAlert
		: busy
			? ArrowUpFromLine
			: canceled
				? X
				: Check;
	return (
		<Popover.Root open={open} onOpenChange={setOpen}>
			<Popover.Trigger
				render={
					<Button variant="ghost" className="gap-2 px-2 text-xs tabular-nums" />
				}
				aria-label={label}
				title={count}
			>
				<Icon className={failed ? "text-danger" : "text-fg"} />
				{busy ? (
					<>
						<span className="hidden w-16 sm:block">
							<Meter sent={sent} size={size} label={label} />
						</span>
						{percent}%
					</>
				) : (
					<span>
						{done}/{entries.length}
					</span>
				)}
			</Popover.Trigger>
			<Popover.Portal>
				<Popover.Positioner align="end" sideOffset={8} className="z-50">
					<Popover.Popup
						className={cn(
							popupClass,
							"w-[min(26rem,calc(100vw-1.5rem))] max-h-(--available-height) overflow-auto p-0 tabular-nums",
						)}
					>
						<div className="space-y-2 p-3">
							<div className="flex items-center justify-between gap-2">
								<Popover.Title className="font-semibold">{label}</Popover.Title>
								{busy ? (
									<Button size="sm" onClick={() => queue.cancel()}>
										{t("server.files.cancelAll")}
									</Button>
								) : (
									<Button
										size="sm"
										onClick={() => {
											setOpen(false);
											queue.clear();
										}}
									>
										{t("server.files.clearUploads")}
									</Button>
								)}
							</div>
							<div
								className="flex flex-wrap gap-x-2 text-xs text-fg-muted"
								aria-live="polite"
							>
								<span>{count}</span>
								{canceled > 0 && (
									<span>
										{t("server.files.cancelCount", { count: canceled })}
									</span>
								)}
								{failed > 0 && (
									<span className="text-danger">
										{t("server.files.uploadFailed", { count: failed })}
									</span>
								)}
								{busy && <span className="ml-auto">{bytes(sent, size)}</span>}
							</div>
							{busy && <Meter sent={sent} size={size} label={label} />}
							{busy &&
								(sent === size ? (
									<p className="text-xs text-fg-muted">
										{t("server.files.finishing")}
									</p>
								) : (
									<TransferStats speed={overallSpeed} seconds={totalSeconds} />
								))}
						</div>
						<ul className="max-h-80 divide-y divide-border overflow-auto border-t border-border">
							{entries.map(({ server, id, dir, file, status, sent, error }) => {
								const queuedSeconds = queued.get(id);
								const active = status === "sending";
								const cancelable = active || status === "queued";
								const path = join(dir, file.name);
								const destination = `${server.name} · ${path}`;
								return (
									<li key={id} className="flex items-center gap-3 px-3 py-2">
										<div className="min-w-0 flex-1 space-y-1.5">
											<Link
												to="/server/$server/files"
												params={{ server: server.short_id }}
												search={{ dir }}
												onClick={() => setOpen(false)}
												title={destination}
												className="block truncate text-xs text-fg-muted hover:underline"
											>
												{server.name} · {dir}
											</Link>
											<div className="flex flex-wrap items-center gap-x-3">
												<span
													className="mr-auto truncate font-medium"
													title={path}
												>
													{file.name}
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
												<Meter
													sent={sent}
													size={file.size}
													label={destination}
												/>
											)}
											{active && sent < file.size && (
												<TransferStats speed={speed} seconds={fileSeconds} />
											)}
											{queuedSeconds !== undefined && (
												<p className="text-xs text-fg-muted">
													{t("server.files.uploadQueuedEta", {
														time: formatUptime(queuedSeconds * 1000),
													})}
												</p>
											)}
											{error && (
												<p className="text-xs text-danger wrap-anywhere">
													{error}
												</p>
											)}
										</div>
										{cancelable && (
											<Button
												variant="ghost"
												size="icon-sm"
												aria-label={t("server.files.cancelUpload", {
													name: destination,
												})}
												onClick={() => queue.cancel(id)}
											>
												<X />
											</Button>
										)}
										{status === "failed" && (
											<Button
												size="sm"
												aria-label={t("server.files.retryUpload", {
													name: destination,
												})}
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
					</Popover.Popup>
				</Popover.Positioner>
			</Popover.Portal>
		</Popover.Root>
	);
}
