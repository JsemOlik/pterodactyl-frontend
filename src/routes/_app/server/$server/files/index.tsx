import { useMutation, useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
	Archive,
	ArchiveRestore,
	ChevronDown,
	Copy,
	Download,
	File,
	FileArchive,
	FilePlus,
	Folder,
	FolderPlus,
	Globe,
	House,
	KeyRound,
	MoreHorizontal,
	Pencil,
	Trash2,
	Upload,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { isApiError } from "#/api/client";
import {
	chmodMyServerFilesMutation,
	compressMyServerFilesMutation,
	copyMyServerFileMutation,
	createMyServerFolderMutation,
	decompressMyServerFileMutation,
	deleteMyServerFilesMutation,
	listMyServerFilesOptions,
	pullMyServerFileMutation,
	renameMyServerFilesMutation,
} from "#/api/generated/@tanstack/react-query.gen";
import type { FileObject, MyServer } from "#/api/generated/types.gen";
import { SearchInput } from "#/components/admin/search-input";
import { ConfirmDialog } from "#/components/confirm-dialog";
import { NameDialog } from "#/components/server/files/name-dialog";
import {
	crumbs,
	isArchive,
	isEditable,
	isMode,
	join,
	normalizeDir,
} from "#/components/server/files/paths";
import { SearchResults } from "#/components/server/files/search-results";
import {
	downloadFile,
	toastFileError,
	useRefreshFiles,
} from "#/components/server/files/shared";
import { can } from "#/components/server/status";
import { useMyServer } from "#/components/server/use-server";
import { Button, buttonVariants } from "#/components/ui/button";
import { Checkbox } from "#/components/ui/checkbox";
import { DialogPresence } from "#/components/ui/dialog";
import {
	ContextMenu,
	ContextMenuContent,
	ContextMenuTrigger,
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "#/components/ui/dropdown-menu";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
} from "#/components/ui/select";
import { Skeleton } from "#/components/ui/skeleton";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "#/components/ui/table";
import { toast } from "#/components/ui/toaster";
import { useUploadQueue } from "#/components/uploads/uploads-provider";
import { textParam } from "#/lib/search";
import { formatBytes } from "#/lib/units";
import type { UploadSelection } from "#/lib/uploads/selection";
import { cn } from "#/lib/utils";

export const Route = createFileRoute("/_app/server/$server/files/")({
	validateSearch: (
		search: Record<string, unknown>,
	): { dir?: string; search?: string; inside?: boolean } => ({
		dir: textParam(search.dir),
		// The router reads a search for 25565 in a typed address as a number.
		search: textParam(
			typeof search.search === "number" ? String(search.search) : search.search,
		),
		inside: search.inside === true ? true : undefined,
	}),
	component: FilesPage,
});

type Dialog =
	| { kind: "folder" }
	| { kind: "pull" }
	| { kind: "rename"; file: FileObject }
	| { kind: "chmod"; file: FileObject }
	| { kind: "delete"; names: string[] };

/** Folders first, then by name the way people read them. */
function sortFiles(files: FileObject[]): FileObject[] {
	return [...files].sort(
		(a, b) =>
			Number(b.directory) - Number(a.directory) ||
			a.name.localeCompare(b.name, undefined, { numeric: true }),
	);
}

function FilesPage() {
	const { t } = useTranslation();
	const server = useMyServer();
	const search = Route.useSearch();
	const dir = normalizeDir(search.dir);
	const navigate = useNavigate({ from: Route.fullPath });
	const onSearch = useCallback(
		(query: string | undefined) =>
			navigate({
				search: (prev) => ({ ...prev, search: query }),
				replace: true,
			}),
		[navigate],
	);
	const canLookInside = can(server, "file.read-content");
	const inside = canLookInside && search.inside === true;
	const path = { server: server.uuid };
	const list = useQuery(
		listMyServerFilesOptions({ path, query: { directory: dir } }),
	);
	const files = useMemo(() => sortFiles(list.data ?? []), [list.data]);
	const refresh = useRefreshFiles(server.uuid);
	const [selected, setSelected] = useState<Set<string>>(new Set());
	const [dialog, setDialog] = useState<Dialog | null>(null);

	// A selection only makes sense within one folder.
	// biome-ignore lint/correctness/useExhaustiveDependencies: reset when the folder changes
	useEffect(() => setSelected(new Set()), [dir]);

	// Dialogs show Wings' refusals next to their field; the rest get a toast.
	const onError = toastFileError;
	const createFolder = useMutation(createMyServerFolderMutation());
	const rename = useMutation(renameMyServerFilesMutation());
	const copy = useMutation({
		...copyMyServerFileMutation(),
		onError,
		onSuccess: async () => {
			await refresh();
			toast.success(t("server.files.copied"));
		},
	});
	const remove = useMutation({ ...deleteMyServerFilesMutation(), onError });
	const compress = useMutation({
		...compressMyServerFilesMutation(),
		onError,
		onSuccess: async (archive) => {
			await refresh();
			setSelected(new Set());
			toast.success(t("server.files.compressed", { name: archive.name }));
		},
	});
	const extract = useMutation({
		...decompressMyServerFileMutation(),
		onError,
		onSuccess: async () => {
			await refresh();
			toast.success(t("server.files.extracted"));
		},
	});
	const chmod = useMutation(chmodMyServerFilesMutation());
	const pull = useMutation(pullMyServerFileMutation());

	const toggle = (name: string, on: boolean) =>
		setSelected((current) => {
			const next = new Set(current);
			if (on) next.add(name);
			else next.delete(name);
			return next;
		});
	const allSelected = files.length > 0 && selected.size === files.length;

	const modes = [
		{ value: "names", label: t("server.files.search.names") },
		{ value: "inside", label: t("server.files.search.inside") },
	];
	const missing = isApiError(list.error) && list.error.status === 404;

	return (
		<div className="flex flex-col gap-4">
			<div className="flex flex-wrap items-center justify-between gap-3">
				<Breadcrumbs server={server} dir={dir} />
				<Toolbar
					server={server}
					dir={dir}
					onNewFolder={() => setDialog({ kind: "folder" })}
					onPull={() => setDialog({ kind: "pull" })}
				/>
			</div>

			<div className="flex flex-wrap items-center gap-2">
				<SearchInput
					value={search.search}
					onSearch={onSearch}
					label={
						dir === "/"
							? t("server.files.search.label")
							: t("server.files.search.labelIn", { dir })
					}
				/>
				{canLookInside ? (
					<Select
						items={modes}
						value={inside ? "inside" : "names"}
						onValueChange={(value) =>
							navigate({
								search: (prev) => ({
									...prev,
									inside: value === "inside" ? true : undefined,
								}),
								replace: true,
							})
						}
					>
						<SelectTrigger
							className="w-36"
							aria-label={t("server.files.search.mode")}
						/>
						<SelectContent>
							{modes.map((mode) => (
								<SelectItem key={mode.value} value={mode.value}>
									{mode.label}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				) : null}
			</div>

			{selected.size > 0 && !search.search ? (
				<div className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-surface-raised px-3 py-2 text-sm">
					<span className="mr-auto font-medium">
						{t("server.files.selected", { count: selected.size })}
					</span>
					{can(server, "file.archive") ? (
						<Button
							size="sm"
							disabled={compress.isPending}
							onClick={() =>
								compress.mutate({
									path,
									body: { root: dir, files: [...selected] },
								})
							}
						>
							<Archive />
							{t("server.files.compress")}
						</Button>
					) : null}
					{can(server, "file.delete") ? (
						<Button
							size="sm"
							variant="danger"
							onClick={() =>
								setDialog({ kind: "delete", names: [...selected] })
							}
						>
							<Trash2 />
							{t("common.delete")}
						</Button>
					) : null}
					<Button
						size="sm"
						variant="ghost"
						onClick={() => setSelected(new Set())}
					>
						{t("server.files.clearSelection")}
					</Button>
				</div>
			) : null}

			<UploadDropZone server={server} dir={dir}>
				{search.search ? (
					<SearchResults
						server={server}
						dir={dir}
						query={search.search}
						contents={inside}
					/>
				) : list.isPending ? (
					<div className="flex flex-col gap-2 p-3">
						<Skeleton className="h-8" />
						<Skeleton className="h-8" />
						<Skeleton className="h-8" />
					</div>
				) : missing ? (
					<div className="flex flex-col items-center gap-3 p-10 text-center text-sm text-fg-muted">
						<p>{t("server.files.missing")}</p>
						<Link
							to="/server/$server/files"
							params={{ server: server.short_id }}
							className="text-link hover:underline"
						>
							{t("server.files.backToRoot")}
						</Link>
					</div>
				) : list.isError ? (
					// Stock Wings answers a missing folder with a generic 500, so any
					// failure below the root gets a way back.
					<div className="flex flex-col items-center gap-3 p-10 text-center text-sm">
						<p className="text-danger">{list.error.message}</p>
						{dir !== "/" ? (
							<Link
								to="/server/$server/files"
								params={{ server: server.short_id }}
								className="text-link hover:underline"
							>
								{t("server.files.backToRoot")}
							</Link>
						) : null}
					</div>
				) : files.length === 0 ? (
					<p className="p-10 text-center text-sm text-fg-muted">
						{t("server.files.empty")}
					</p>
				) : (
					<Table>
						<TableHeader>
							<TableRow>
								<TableHead className="w-10">
									<Checkbox
										aria-label={t("server.files.selectAll")}
										checked={allSelected}
										indeterminate={selected.size > 0 && !allSelected}
										onCheckedChange={(on) =>
											setSelected(
												on ? new Set(files.map((f) => f.name)) : new Set(),
											)
										}
									/>
								</TableHead>
								<TableHead>{t("server.files.name")}</TableHead>
								<TableHead className="hidden w-28 text-right sm:table-cell">
									{t("server.files.size")}
								</TableHead>
								<TableHead className="hidden w-48 md:table-cell">
									{t("server.files.modified")}
								</TableHead>
								<TableHead className="w-12">
									<span className="sr-only">{t("server.files.actions")}</span>
								</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{files.map((file) => (
								<FileRow
									key={file.name}
									server={server}
									dir={dir}
									file={file}
									selected={selected.has(file.name)}
									onSelect={(on) => toggle(file.name, on)}
									onRename={() => setDialog({ kind: "rename", file })}
									onChmod={() => setDialog({ kind: "chmod", file })}
									onDelete={() =>
										setDialog({ kind: "delete", names: [file.name] })
									}
									onCopy={() =>
										copy.mutate({
											path,
											body: { location: join(dir, file.name) },
										})
									}
									onCompress={() =>
										compress.mutate({
											path,
											body: { root: dir, files: [file.name] },
										})
									}
									onExtract={() =>
										extract.mutate({
											path,
											body: { root: dir, file: file.name },
										})
									}
								/>
							))}
						</TableBody>
					</Table>
				)}
			</UploadDropZone>

			<DialogPresence value={dialog?.kind === "folder" ? dialog : null}>
				{() => (
					<NameDialog
						title={t("server.files.newFolder")}
						label={t("server.files.folderName")}
						submitLabel={t("server.files.create")}
						onClose={() => setDialog(null)}
						onSubmit={async (name) => {
							await createFolder.mutateAsync({
								path,
								body: { root: dir, name },
							});
							await refresh();
						}}
					/>
				)}
			</DialogPresence>
			<DialogPresence value={dialog?.kind === "rename" ? dialog : null}>
				{(dialog) => (
					<NameDialog
						title={t("server.files.renameTitle", { name: dialog.file.name })}
						label={t("server.files.newName")}
						hint={t("server.files.renameHint")}
						initial={dialog.file.name}
						submitLabel={t("server.files.rename")}
						onClose={() => setDialog(null)}
						onSubmit={async (to) => {
							if (to === dialog.file.name) return;
							await rename.mutateAsync({
								path,
								body: { root: dir, files: [{ from: dialog.file.name, to }] },
							});
							await refresh();
							toast.success(t("server.files.renamed"));
						}}
					/>
				)}
			</DialogPresence>
			<DialogPresence value={dialog?.kind === "chmod" ? dialog : null}>
				{(dialog) => (
					<NameDialog
						title={t("server.files.chmodTitle", { name: dialog.file.name })}
						label={t("server.files.mode")}
						hint={t("server.files.modeHint")}
						initial={dialog.file.mode_bits}
						submitLabel={t("common.save")}
						mono
						invalid={(mode) =>
							isMode(mode) ? null : t("server.files.badMode")
						}
						onClose={() => setDialog(null)}
						onSubmit={async (mode) => {
							await chmod.mutateAsync({
								path,
								body: { root: dir, files: [{ file: dialog.file.name, mode }] },
							});
							await refresh();
							toast.success(t("server.files.chmodSaved"));
						}}
					/>
				)}
			</DialogPresence>
			<DialogPresence value={dialog?.kind === "pull" ? dialog : null}>
				{() => (
					<NameDialog
						title={t("server.files.pullTitle")}
						description={t("server.files.pullBody", { dir })}
						label={t("server.files.pullUrl")}
						placeholder="https://example.com/plugin.jar"
						submitLabel={t("server.files.pull")}
						mono
						invalid={(url) =>
							/^https?:\/\/\S+$/.test(url) ? null : t("server.files.badUrl")
						}
						onClose={() => setDialog(null)}
						onSubmit={async (url) => {
							await pull.mutateAsync({
								path,
								body: { url, directory: dir, use_header: true },
							});
							toast.success(t("server.files.pulling"));
							// Wings downloads in the background; look again in a moment.
							window.setTimeout(refresh, 3000);
						}}
					/>
				)}
			</DialogPresence>
			<ConfirmDialog
				open={dialog?.kind === "delete"}
				onOpenChange={(open) => !open && setDialog(null)}
				title={
					dialog?.kind === "delete" && dialog.names.length === 1
						? t("server.files.deleteOne", { name: dialog.names[0] })
						: t("server.files.deleteMany", {
								count: dialog?.kind === "delete" ? dialog.names.length : 0,
							})
				}
				description={t("server.files.deleteBody")}
				confirmLabel={t("common.delete")}
				pending={remove.isPending}
				onConfirm={async () => {
					if (dialog?.kind !== "delete") return;
					await remove.mutateAsync({
						path,
						body: { root: dir, files: dialog.names },
					});
					setSelected(new Set());
					await refresh();
					toast.success(t("server.files.deleted"));
				}}
			/>
		</div>
	);
}

function Breadcrumbs({ server, dir }: { server: MyServer; dir: string }) {
	const { t } = useTranslation();
	const params = { server: server.short_id };
	const steps = crumbs(dir);
	const linkClass = "rounded-sm px-1 hover:bg-hover hover:text-fg";

	return (
		<nav aria-label={t("server.files.location")} className="min-w-0">
			<ol className="flex flex-wrap items-center gap-0.5 font-mono text-sm text-fg-muted">
				<li>
					<Link
						to="/server/$server/files"
						params={params}
						className={cn(linkClass, "inline-flex items-center gap-1")}
						aria-current={steps.length === 0 ? "page" : undefined}
					>
						<House className="size-3.5" aria-hidden />
						<span className="sr-only">{t("server.files.root")}</span>
					</Link>
				</li>
				{steps.map((step, index) => (
					<li key={step.path} className="flex items-center gap-0.5">
						<span aria-hidden className="text-fg-subtle">
							/
						</span>
						{index === steps.length - 1 ? (
							<span aria-current="page" className="px-1 text-fg">
								{step.name}
							</span>
						) : (
							<Link
								to="/server/$server/files"
								params={params}
								search={{ dir: step.path }}
								className={linkClass}
							>
								{step.name}
							</Link>
						)}
					</li>
				))}
			</ol>
		</nav>
	);
}

function Toolbar({
	server,
	dir,
	onNewFolder,
	onPull,
}: {
	server: MyServer;
	dir: string;
	onNewFolder: () => void;
	onPull: () => void;
}) {
	const { t } = useTranslation();
	const uploads = useUploadQueue();
	const input = useRef<HTMLInputElement>(null);
	const folderInput = useRef<HTMLInputElement>(null);
	const uploadSelection = useUploadSelection(server, dir);

	async function chooseFolder() {
		// Directory handles include empty folders. The input fallback only
		// exposes files and their paths relative to the selected folder.
		const browser = window as Window & {
			showDirectoryPicker?: () => Promise<FileSystemDirectoryHandle>;
		};
		if (typeof browser.showDirectoryPicker !== "function") {
			folderInput.current?.click();
			return;
		}
		try {
			uploadSelection(await browser.showDirectoryPicker());
		} catch (error) {
			if (error instanceof DOMException && error.name === "AbortError") return;
			toast.error(t("server.files.folderPickerFailed"));
		}
	}
	const canCreate = can(server, "file.create");
	const canUpload = canCreate && can(server, "file.update");

	return (
		<div className="flex flex-wrap items-center gap-2">
			{canCreate ? (
				<>
					<Button onClick={onNewFolder}>
						<FolderPlus />
						{t("server.files.newFolder")}
					</Button>
					<Link
						to="/server/$server/files/edit"
						params={{ server: server.short_id }}
						search={{ dir, new: true }}
						className={buttonVariants()}
					>
						<FilePlus />
						{t("server.files.newFile")}
					</Link>
				</>
			) : null}
			{canUpload ? (
				<>
					<Button onClick={onPull}>
						<Globe />
						{t("server.files.pull")}
					</Button>
					<DropdownMenu>
						<DropdownMenuTrigger render={<Button variant="primary" />}>
							<Upload />
							{t("server.files.upload")}
							<ChevronDown className="size-3.5" />
						</DropdownMenuTrigger>
						<DropdownMenuContent align="end">
							<DropdownMenuItem onClick={() => input.current?.click()}>
								<File />
								{t("server.files.pickFiles")}
							</DropdownMenuItem>
							<DropdownMenuItem onClick={chooseFolder}>
								<Folder />
								{t("server.files.pickFolder")}
							</DropdownMenuItem>
						</DropdownMenuContent>
					</DropdownMenu>
					<input
						ref={input}
						type="file"
						multiple
						hidden
						onChange={(event) => {
							const chosen = [...(event.target.files ?? [])];
							event.target.value = "";
							if (chosen.length) uploads.add(server, dir, chosen);
						}}
					/>
					<input
						ref={folderInput}
						type="file"
						webkitdirectory=""
						hidden
						onChange={(event) => {
							const files = Array.from(event.currentTarget.files ?? []);
							event.currentTarget.value = "";
							if (!files.length) {
								toast.info(t("server.files.emptySelection"));
								return;
							}
							if (files.some((file) => !file.webkitRelativePath)) {
								toast.error(t("server.files.folderPickerFailed"));
								return;
							}
							uploadSelection(files);
						}}
					/>
				</>
			) : null}
		</div>
	);
}

function useUploadSelection(server: MyServer, dir: string) {
	const { t } = useTranslation();
	const uploads = useUploadQueue();
	return (selection: UploadSelection) => {
		const controller = new AbortController();
		let toastId: string | number | undefined;
		const id = setTimeout(() => {
			toastId = toast.loading(t("server.files.readingSelection"), {
				action: {
					label: t("common.cancel"),
					onClick: () => controller.abort(),
				},
			});
		}, 300);
		void uploads
			.addSelection(server, dir, selection, controller)
			.catch(() => {
				if (!controller.signal.aborted)
					toast.error(t("server.files.selectionFailed"));
			})
			.finally(() => {
				clearTimeout(id);
				if (toastId !== undefined) toast.dismiss(toastId);
			});
	};
}

/** The listing, which also takes files dropped onto it. */
function UploadDropZone({
	server,
	dir,
	children,
}: {
	server: MyServer;
	dir: string;
	children: React.ReactNode;
}) {
	const { t } = useTranslation();
	const uploadSelection = useUploadSelection(server, dir);
	const [over, setOver] = useState(false);

	const enabled = can(server, "file.create") && can(server, "file.update");
	const hasFiles = (event: React.DragEvent) =>
		event.dataTransfer.types.includes("Files");

	return (
		// biome-ignore lint/a11y/noStaticElementInteractions: dropping is a shortcut; the Upload button does the same
		<div
			className={cn(
				"relative overflow-clip rounded-lg border border-border bg-surface",
				over && "border-accent ring-2 ring-accent/30",
			)}
			onDragOver={(event) => {
				if (!enabled || !hasFiles(event)) return;
				event.preventDefault();
				setOver(true);
			}}
			onDragLeave={(event) => {
				if (!event.currentTarget.contains(event.relatedTarget as Node | null))
					setOver(false);
			}}
			onDrop={(event) => {
				if (!enabled || !hasFiles(event)) return;
				event.preventDefault();
				setOver(false);
				uploadSelection(event.dataTransfer);
			}}
		>
			{children}
			{over ? (
				<div className="pointer-events-none absolute inset-0 z-10 bg-surface/80 p-2">
					<div className="sticky top-[calc(4rem+var(--banner))] mx-auto flex w-fit max-w-full items-center gap-3 rounded-lg border border-border-strong bg-surface-raised px-4 py-2.5 text-sm shadow-xs">
						<Upload aria-hidden className="size-5 shrink-0 text-link" />
						<div className="min-w-0">
							<p className="font-medium text-fg">
								{t("server.files.dropToUpload")}
							</p>
							<p
								className="truncate text-left font-mono text-xs text-fg-muted"
								dir="rtl"
							>
								<bdi dir="ltr">{dir}</bdi>
							</p>
						</div>
					</div>
				</div>
			) : null}
		</div>
	);
}

const dateFormat = new Intl.DateTimeFormat(undefined, {
	dateStyle: "medium",
	timeStyle: "short",
});

function FileRow({
	server,
	dir,
	file,
	selected,
	onSelect,
	onRename,
	onChmod,
	onDelete,
	onCopy,
	onCompress,
	onExtract,
}: {
	server: MyServer;
	dir: string;
	file: FileObject;
	selected: boolean;
	onSelect: (on: boolean) => void;
	onRename: () => void;
	onChmod: () => void;
	onDelete: () => void;
	onCopy: () => void;
	onCompress: () => void;
	onExtract: () => void;
}) {
	const { t } = useTranslation();
	const params = { server: server.short_id };
	const location = join(dir, file.name);
	const archive = file.file && isArchive(file.name);
	const editable = isEditable(file) && can(server, "file.read-content");
	const Icon = file.directory ? Folder : archive ? FileArchive : File;
	// The name's link covers the whole row (its ::after), so the row clicks like a button;
	// the checkbox and the menu button sit above it.
	const nameClass =
		"flex w-fit max-w-full min-w-0 items-center gap-2 outline-none group-hover:underline after:absolute after:inset-0 after:content-[''] focus-visible:after:rounded-sm focus-visible:after:ring-2 focus-visible:after:ring-accent/50 focus-visible:after:ring-inset";

	const items = (
		<>
			{can(server, "file.update") ? (
				<DropdownMenuItem onClick={onRename}>
					<Pencil />
					{t("server.files.renameOrMove")}
				</DropdownMenuItem>
			) : null}
			{file.file && can(server, "file.create") ? (
				<DropdownMenuItem onClick={onCopy}>
					<Copy />
					{t("server.files.copy")}
				</DropdownMenuItem>
			) : null}
			{file.file && can(server, "file.read-content") ? (
				<DropdownMenuItem
					onClick={() =>
						downloadFile(server.uuid, location).catch((error: Error) =>
							toast.error(error.message),
						)
					}
				>
					<Download />
					{t("server.files.download")}
				</DropdownMenuItem>
			) : null}
			{can(server, "file.update") ? (
				<DropdownMenuItem onClick={onChmod}>
					<KeyRound />
					{t("server.files.permissions")}
				</DropdownMenuItem>
			) : null}
			{can(server, "file.archive") ? (
				<DropdownMenuItem onClick={onCompress}>
					<Archive />
					{t("server.files.compress")}
				</DropdownMenuItem>
			) : null}
			{archive && can(server, "file.create") && can(server, "file.update") ? (
				<DropdownMenuItem onClick={onExtract}>
					<ArchiveRestore />
					{t("server.files.extract")}
				</DropdownMenuItem>
			) : null}
			{can(server, "file.delete") ? (
				<>
					<DropdownMenuSeparator />
					<DropdownMenuItem variant="danger" onClick={onDelete}>
						<Trash2 />
						{t("common.delete")}
					</DropdownMenuItem>
				</>
			) : null}
		</>
	);

	return (
		<ContextMenu>
			<ContextMenuTrigger
				render={
					<TableRow
						data-state={selected ? "selected" : undefined}
						className="group relative data-popup-open:bg-hover"
					/>
				}
			>
				<TableCell className="relative z-10">
					<Checkbox
						aria-label={t("server.files.select", { name: file.name })}
						checked={selected}
						onCheckedChange={(on) => onSelect(on === true)}
					/>
				</TableCell>
				<TableCell className="max-w-0 w-full">
					{file.directory ? (
						<Link
							to="/server/$server/files"
							params={params}
							search={{ dir: location }}
							className={cn(
								nameClass,
								"text-folder-fg [font-weight:var(--folder-weight)]",
							)}
						>
							<Icon
								className="size-4 shrink-0 fill-(--folder-fill) text-folder"
								aria-hidden
							/>
							<span className="truncate">{file.name}</span>
						</Link>
					) : editable ? (
						<Link
							to="/server/$server/files/edit"
							params={params}
							search={{ file: location }}
							className={nameClass}
						>
							<Icon className="size-4 shrink-0 text-fg-subtle" aria-hidden />
							<span className="truncate">{file.name}</span>
						</Link>
					) : (
						<span className="flex min-w-0 items-center gap-2">
							<Icon className="size-4 shrink-0 text-fg-subtle" aria-hidden />
							<span className="truncate">{file.name}</span>
						</span>
					)}
				</TableCell>
				<TableCell className="hidden text-right text-fg-muted tabular-nums sm:table-cell">
					{file.directory ? "" : formatBytes(file.size)}
				</TableCell>
				<TableCell className="hidden text-fg-muted md:table-cell">
					{dateFormat.format(new Date(file.modified))}
				</TableCell>
				<TableCell className="relative z-10">
					<DropdownMenu>
						<DropdownMenuTrigger
							render={
								<Button
									variant="ghost"
									size="icon"
									aria-label={t("server.files.actionsFor", { name: file.name })}
								/>
							}
						>
							<MoreHorizontal />
						</DropdownMenuTrigger>
						<DropdownMenuContent align="end" className="min-w-44">
							{items}
						</DropdownMenuContent>
					</DropdownMenu>
				</TableCell>
			</ContextMenuTrigger>
			<ContextMenuContent className="min-w-44">{items}</ContextMenuContent>
		</ContextMenu>
	);
}
