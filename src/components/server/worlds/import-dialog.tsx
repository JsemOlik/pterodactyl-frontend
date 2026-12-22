import { FileArchive } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
	describedBy,
	FormField,
	useServerErrors,
} from "#/components/form/field";
import { showFormError } from "#/components/server/files/shared";
import { Button } from "#/components/ui/button";
import {
	Dialog,
	DialogBody,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "#/components/ui/dialog";
import { Input } from "#/components/ui/input";
import { Progress } from "#/components/ui/progress";
import { toast } from "#/components/ui/toaster";
import { formatBytes } from "#/lib/units";
import { uploadFile } from "#/lib/uploads/send";
import {
	isWorldArchive,
	uploadName,
	WORLD_ARCHIVES,
	worldNameFor,
} from "#/lib/worlds";
import { CheckboxField } from "./world-dialog";

/** Uploads an archive, or takes one that's on the server, and has the panel unpack the world in it. */
export function ImportWorldDialog({
	server,
	archive,
	taken,
	canDelete,
	onImport,
	onClose,
}: {
	server: string;
	/** An archive on the server. Without it, the user picks a file to upload. */
	archive?: string;
	/** The names of the worlds there are. */
	taken: string[];
	canDelete: boolean;
	onImport: (body: {
		archive: string;
		name: string;
		delete_archive: boolean;
	}) => Promise<unknown>;
	onClose: () => void;
}) {
	const { t } = useTranslation();
	const input = useRef<HTMLInputElement>(null);
	const abort = useRef<AbortController>(null);
	const [file, setFile] = useState<File>();
	const [over, setOver] = useState(false);
	// What the file is called on the server, once it's there.
	const [uploaded, setUploaded] = useState<string>();
	const [sent, setSent] = useState<number>();
	const [name, setName] = useState(archive ? worldNameFor(archive, taken) : "");
	const [deleteArchive, setDeleteArchive] = useState(false);
	const [pending, setPending] = useState(false);
	const errors = useServerErrors();
	const source = archive ?? file?.name;

	useEffect(() => () => abort.current?.abort(), []);
	useEffect(() => {
		if (sent === undefined) return;
		const warn = (event: BeforeUnloadEvent) => event.preventDefault();
		window.addEventListener("beforeunload", warn);
		return () => window.removeEventListener("beforeunload", warn);
	}, [sent]);

	const pick = (picked: File | undefined) => {
		if (!picked) return;
		if (!isWorldArchive(picked.name)) {
			toast.error(t("server.worlds.notArchive"));
			return;
		}
		setFile(picked);
		setUploaded(undefined);
		setName(worldNameFor(picked.name, taken));
		errors.clear();
	};

	const submit = async () => {
		setPending(true);
		try {
			let stored = archive ?? uploaded;
			if (!stored && file) {
				const controller = new AbortController();
				abort.current = controller;
				stored = uploadName(file.name, Date.now().toString(36));
				await uploadFile(server, "/", file, controller.signal, setSent, stored);
				setUploaded(stored);
			}
			setSent(undefined);
			if (!stored) return;
			await onImport({
				archive: stored,
				name: name.trim(),
				delete_archive: canDelete && (archive ? deleteArchive : true),
			});
			onClose();
		} catch (error) {
			if (!abort.current?.signal.aborted) {
				showFormError(error, errors.capture);
			}
		} finally {
			setSent(undefined);
			setPending(false);
		}
	};

	return (
		<Dialog open onOpenChange={(open) => !open && !pending && onClose()}>
			<DialogContent>
				<form
					noValidate
					onSubmit={(event) => {
						event.preventDefault();
						void submit();
					}}
				>
					<DialogHeader>
						<DialogTitle>{t("server.worlds.importTitle")}</DialogTitle>
						<DialogDescription>
							{t("server.worlds.importBody")}
						</DialogDescription>
					</DialogHeader>
					<DialogBody className="flex flex-col gap-4">
						{archive ? (
							<p className="flex items-center gap-2 text-sm text-fg">
								<FileArchive className="size-4 shrink-0 text-fg-subtle" />
								<span className="break-all">{archive}</span>
							</p>
						) : (
							<>
								<input
									ref={input}
									type="file"
									accept={WORLD_ARCHIVES}
									className="hidden"
									aria-label={t("server.worlds.pick")}
									onChange={(event) => {
										pick(event.target.files?.[0]);
										event.target.value = "";
									}}
								/>
								<button
									type="button"
									disabled={pending}
									data-over={over || undefined}
									onClick={() => input.current?.click()}
									onDragOver={(event) => {
										event.preventDefault();
										setOver(true);
									}}
									onDragLeave={() => setOver(false)}
									onDrop={(event) => {
										event.preventDefault();
										setOver(false);
										pick(event.dataTransfer.files[0]);
									}}
									className="flex cursor-pointer flex-col items-center gap-1.5 rounded-lg border border-dashed border-border-strong px-4 py-6 text-center transition-colors hover:bg-hover disabled:cursor-default data-over:border-accent data-over:bg-accent-soft"
								>
									<FileArchive className="size-5 text-fg-subtle" />
									<span className="text-sm font-medium break-all text-fg">
										{file ? file.name : t("server.worlds.pick")}
									</span>
									<span className="text-xs text-fg-subtle">
										{file
											? formatBytes(file.size)
											: t("server.worlds.pickHint")}
									</span>
								</button>
							</>
						)}
						{file && sent !== undefined ? (
							<div className="flex flex-col gap-1.5">
								<Progress
									value={sent}
									max={Math.max(file.size, 1)}
									aria-label={t("server.worlds.uploading")}
								/>
								<p className="text-xs text-fg-muted tabular-nums">
									{t("server.worlds.uploaded", {
										sent: formatBytes(sent),
										total: formatBytes(file.size),
									})}
								</p>
							</div>
						) : null}
						{source ? (
							<FormField
								label={t("server.worlds.importName")}
								htmlFor="name"
								error={errors.message("name")}
							>
								<Input
									{...describedBy("name", errors.message("name"))}
									autoComplete="off"
									maxLength={64}
									disabled={pending}
									value={name}
									onChange={(event) => {
										setName(event.target.value);
										errors.clear("name");
									}}
								/>
							</FormField>
						) : null}
						{archive && canDelete ? (
							<CheckboxField
								label={t("server.worlds.deleteArchiveAfter")}
								checked={deleteArchive}
								disabled={pending}
								onChange={setDeleteArchive}
							/>
						) : null}
					</DialogBody>
					<DialogFooter>
						<Button
							type="button"
							variant="ghost"
							disabled={pending && sent === undefined}
							onClick={() =>
								sent === undefined ? onClose() : abort.current?.abort()
							}
						>
							{sent === undefined
								? t("common.cancel")
								: t("server.worlds.cancelUpload")}
						</Button>
						<Button
							type="submit"
							variant="primary"
							disabled={pending || !source || !name.trim()}
						>
							{sent === undefined
								? t("server.worlds.import")
								: t("server.worlds.uploading")}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
