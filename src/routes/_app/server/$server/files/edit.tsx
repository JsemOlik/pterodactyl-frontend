import { useMutation, useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useBlocker } from "@tanstack/react-router";
import { ArrowLeft, Download, Save } from "lucide-react";
import { useEffect, useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { isApiError } from "#/api/client";
import {
	getMyServerFileContentsOptions,
	writeMyServerFileMutation,
} from "#/api/generated/@tanstack/react-query.gen";
import type { MyServer } from "#/api/generated/types.gen";
import { ConfirmDialog } from "#/components/confirm-dialog";
import { describedBy, FormField } from "#/components/form/field";
import { join, normalizeDir, split } from "#/components/server/files/paths";
import {
	downloadFile,
	fileErrorMessage,
	useRefreshFiles,
} from "#/components/server/files/shared";
import { can } from "#/components/server/status";
import { useMyServer } from "#/components/server/use-server";
import { Badge } from "#/components/ui/badge";
import { Button, buttonVariants } from "#/components/ui/button";
import { Input } from "#/components/ui/input";
import { Kbd } from "#/components/ui/kbd";
import { Skeleton } from "#/components/ui/skeleton";
import { toast } from "#/components/ui/toaster";
import { textParam } from "#/lib/search";

export const Route = createFileRoute("/_app/server/$server/files/edit")({
	validateSearch: (
		search: Record<string, unknown>,
	): { file?: string; dir?: string; new?: boolean } => ({
		file: textParam(search.file),
		dir: textParam(search.dir),
		new: search.new === true || search.new === "true" ? true : undefined,
	}),
	component: EditPage,
});

function EditPage() {
	const server = useMyServer();
	const search = Route.useSearch();

	if (search.new || !search.file) {
		return <Editor server={server} dir={normalizeDir(search.dir)} initial="" />;
	}
	return <ExistingFile server={server} file={normalizeDir(search.file)} />;
}

function ExistingFile({ server, file }: { server: MyServer; file: string }) {
	const { t } = useTranslation();
	const contents = useQuery({
		...getMyServerFileContentsOptions({
			path: { server: server.uuid },
			query: { file },
		}),
		// Edits here are the newest version; don't swap the text out underneath.
		staleTime: Number.POSITIVE_INFINITY,
		gcTime: 0,
	});
	const { dir, name } = split(file);

	if (contents.isPending) {
		return (
			<div className="flex flex-col gap-3">
				<Skeleton className="h-8 w-64" />
				<Skeleton className="h-[60vh]" />
			</div>
		);
	}
	if (contents.isError) {
		const status = isApiError(contents.error) ? contents.error.status : 0;
		return (
			<div className="flex flex-col gap-4">
				<BackLink server={server} dir={dir} />
				<div className="flex flex-col items-start gap-3 rounded-lg border border-border bg-surface p-6 text-sm">
					<p>
						{status === 413
							? t("server.files.tooLarge", { name })
							: status === 404
								? t("server.files.fileMissing", { name })
								: (fileErrorMessage(contents.error) ?? contents.error.message)}
					</p>
					{status === 413 && can(server, "file.read-content") ? (
						<Button
							onClick={() =>
								downloadFile(server.uuid, file).catch((error: Error) =>
									toast.error(error.message),
								)
							}
						>
							<Download />
							{t("server.files.download")}
						</Button>
					) : null}
				</div>
			</div>
		);
	}

	return (
		<Editor
			server={server}
			dir={dir}
			file={file}
			initial={typeof contents.data === "string" ? contents.data : ""}
		/>
	);
}

/** Edits `file`, or a new file in `dir` when there's no `file`. */
function Editor({
	server,
	dir,
	file,
	initial,
}: {
	server: MyServer;
	dir: string;
	file?: string;
	initial: string;
}) {
	const { t } = useTranslation();
	const navigate = Route.useNavigate();
	const refresh = useRefreshFiles(server.uuid);
	const editorId = useId();
	const [saved, setSaved] = useState(initial);
	const [content, setContent] = useState(initial);
	const [name, setName] = useState("");
	const [nameError, setNameError] = useState<string | null>(null);
	const write = useMutation(writeMyServerFileMutation());
	const creating = file === undefined;
	const dirty = content !== saved || (creating && content !== "");
	// Changing an existing file needs file.update; making one needs file.create.
	const writable = can(server, creating ? "file.create" : "file.update");

	const blocker = useBlocker({
		shouldBlockFn: () => dirty && !write.isPending,
		enableBeforeUnload: () => dirty,
		withResolver: true,
	});

	useEffect(() => {
		setSaved(initial);
		setContent(initial);
	}, [initial]);

	const save = async () => {
		if (!writable || write.isPending) return;
		let target = file;
		if (creating) {
			const trimmed = name.trim();
			if (!trimmed || trimmed.includes("/")) {
				setNameError(t("server.files.badFileName"));
				return;
			}
			target = join(dir, trimmed);
		}
		if (!target) return;
		try {
			await write.mutateAsync({
				path: { server: server.uuid },
				query: { file: target },
				body: content,
			});
		} catch (error) {
			const message = fileErrorMessage(error);
			if (message) toast.error(message);
			return;
		}
		setSaved(content);
		await refresh();
		toast.success(t("server.files.saved", { name: split(target).name }));
		if (creating) {
			// Now it exists, keep editing it as a normal file.
			await navigate({
				search: { file: target },
				replace: true,
				ignoreBlocker: true,
			});
		}
	};

	return (
		<div className="flex flex-col gap-3">
			<div className="flex flex-wrap items-center justify-between gap-3">
				<div className="flex min-w-0 items-center gap-3">
					<BackLink server={server} dir={dir} />
					{file ? (
						<h2 className="truncate font-mono text-sm text-fg">{file}</h2>
					) : null}
					{dirty ? <Badge>{t("server.files.unsaved")}</Badge> : null}
				</div>
				<div className="flex items-center gap-2">
					{file && can(server, "file.read-content") ? (
						<Button
							onClick={() =>
								downloadFile(server.uuid, file).catch((error: Error) =>
									toast.error(error.message),
								)
							}
						>
							<Download />
							{t("server.files.download")}
						</Button>
					) : null}
					{writable ? (
						<Button
							variant="primary"
							disabled={write.isPending || (!dirty && !creating)}
							onClick={save}
						>
							<Save />
							{t("common.save")}
							<Kbd className="ml-1 hidden sm:inline-flex">⌘S</Kbd>
						</Button>
					) : null}
				</div>
			</div>

			{creating ? (
				<FormField
					label={t("server.files.fileName")}
					htmlFor="file-name"
					error={nameError ?? undefined}
					hint={t("server.files.fileNameHint", { dir })}
					className="max-w-md"
				>
					<Input
						{...describedBy("file-name", nameError ?? undefined, true)}
						autoFocus
						spellCheck={false}
						autoComplete="off"
						className="font-mono"
						placeholder="server.properties"
						value={name}
						onChange={(e) => {
							setName(e.target.value);
							setNameError(null);
						}}
					/>
				</FormField>
			) : null}

			<label htmlFor={editorId} className="sr-only">
				{t("server.files.contents")}
			</label>
			<textarea
				id={editorId}
				value={content}
				readOnly={!writable}
				spellCheck={false}
				autoCapitalize="off"
				autoComplete="off"
				wrap="off"
				onChange={(e) => setContent(e.target.value)}
				onKeyDown={(event) => {
					if ((event.metaKey || event.ctrlKey) && event.key === "s") {
						event.preventDefault();
						save();
					}
				}}
				className="h-[65vh] min-h-64 w-full resize-y rounded-lg border border-border bg-surface p-3 font-mono text-[13px] leading-5 text-fg outline-none focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/30"
			/>
			{!writable ? (
				<p className="text-xs text-fg-subtle">{t("server.files.readOnly")}</p>
			) : null}

			<ConfirmDialog
				open={blocker.status === "blocked"}
				onOpenChange={(open) => !open && blocker.reset?.()}
				title={t("server.files.leaveTitle")}
				description={t("server.files.leaveBody")}
				confirmLabel={t("server.files.leave")}
				onConfirm={async () => blocker.proceed?.()}
			/>
		</div>
	);
}

function BackLink({ server, dir }: { server: MyServer; dir: string }) {
	const { t } = useTranslation();
	return (
		<Link
			to="/server/$server/files"
			params={{ server: server.short_id }}
			search={{ dir: dir === "/" ? undefined : dir }}
			className={buttonVariants({ variant: "ghost", size: "sm" })}
		>
			<ArrowLeft />
			{t("server.files.back")}
		</Link>
	);
}
