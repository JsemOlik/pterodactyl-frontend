import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { Backup } from "#/api/generated/types.gen";
import {
	describedBy,
	FormField,
	useServerErrors,
} from "#/components/form/field";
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
import { Switch } from "#/components/ui/switch";
import { Textarea } from "#/components/ui/textarea";

export type NewBackup = {
	name?: string;
	is_locked: boolean;
	ignored_files: string[];
};

/** The patterns from the textarea, one per non-blank line. */
export const ignoredPatterns = (text: string) =>
	text
		.split("\n")
		.map((line) => line.trim())
		.filter(Boolean);

export function CreateBackupDialog({
	onSubmit,
	onClose,
}: {
	onSubmit: (backup: NewBackup) => Promise<Backup>;
	onClose: () => void;
}) {
	const { t } = useTranslation();
	const [name, setName] = useState("");
	const [ignored, setIgnored] = useState("");
	const [locked, setLocked] = useState(false);
	const [pending, setPending] = useState(false);
	const errors = useServerErrors();
	const ignoredError = Object.entries(errors.errors).find(([field]) =>
		field.startsWith("ignored_files"),
	)?.[1][0];

	return (
		<Dialog open onOpenChange={(open) => !open && onClose()}>
			<DialogContent>
				<form
					noValidate
					onSubmit={async (event) => {
						event.preventDefault();
						setPending(true);
						try {
							await onSubmit({
								name: name.trim() || undefined,
								is_locked: locked,
								ignored_files: ignoredPatterns(ignored),
							});
							onClose();
						} catch (error) {
							// Anything but a validation error is already a toast.
							errors.capture(error);
						} finally {
							setPending(false);
						}
					}}
				>
					<DialogHeader>
						<DialogTitle>{t("server.backups.createTitle")}</DialogTitle>
						<DialogDescription>
							{t("server.backups.createBody")}
						</DialogDescription>
					</DialogHeader>
					<DialogBody className="flex flex-col gap-4">
						<FormField
							label={t("server.backups.name")}
							htmlFor="name"
							error={errors.message("name")}
						>
							<Input
								{...describedBy("name", errors.message("name"))}
								autoFocus
								autoComplete="off"
								maxLength={191}
								placeholder={t("server.backups.namePlaceholder")}
								value={name}
								onChange={(e) => {
									setName(e.target.value);
									errors.clear("name");
								}}
							/>
						</FormField>
						<FormField
							label={t("server.backups.ignored")}
							htmlFor="ignored_files"
							error={ignoredError}
							hint={t("server.backups.ignoredHint")}
						>
							<Textarea
								{...describedBy(
									"ignored_files",
									ignoredError,
									t("server.backups.ignoredHint"),
								)}
								rows={4}
								spellCheck={false}
								className="font-mono text-xs"
								placeholder={"logs/\n*.log"}
								value={ignored}
								onChange={(e) => {
									setIgnored(e.target.value);
									errors.clear();
								}}
							/>
						</FormField>
						<div className="flex items-start justify-between gap-4">
							<div className="flex flex-col">
								<span id="lock-label" className="text-sm font-medium text-fg">
									{t("server.backups.lockNew")}
								</span>
								<span id="lock-hint" className="text-xs text-fg-muted">
									{t("server.backups.lockNewHint")}
								</span>
							</div>
							<Switch
								aria-labelledby="lock-label"
								aria-describedby="lock-hint"
								checked={locked}
								onCheckedChange={setLocked}
							/>
						</div>
					</DialogBody>
					<DialogFooter>
						<Button type="button" variant="ghost" onClick={onClose}>
							{t("common.cancel")}
						</Button>
						<Button type="submit" variant="primary" disabled={pending}>
							{t("server.backups.create")}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
