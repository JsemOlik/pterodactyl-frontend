import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { ServerDatabase } from "#/api/generated/types.gen";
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
import { isValidName } from "./connection";

export type NewDatabase = { database: string; remote: string };

export function CreateDatabaseDialog({
	onSubmit,
	onClose,
}: {
	onSubmit: (database: NewDatabase) => Promise<ServerDatabase>;
	onClose: () => void;
}) {
	const { t } = useTranslation();
	const [name, setName] = useState("");
	const [remote, setRemote] = useState("%");
	const [pending, setPending] = useState(false);
	const errors = useServerErrors();
	const nameError =
		name && !isValidName(name)
			? t("server.databases.nameInvalid")
			: errors.message("database");

	return (
		<Dialog open onOpenChange={(open) => !open && onClose()}>
			<DialogContent>
				<form
					noValidate
					onSubmit={async (event) => {
						event.preventDefault();
						if (!isValidName(name)) return;
						setPending(true);
						try {
							await onSubmit({
								database: name,
								remote: remote.trim() || "%",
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
						<DialogTitle>{t("server.databases.createTitle")}</DialogTitle>
						<DialogDescription>
							{t("server.databases.createBody")}
						</DialogDescription>
					</DialogHeader>
					<DialogBody className="flex flex-col gap-4">
						<FormField
							label={t("server.databases.name")}
							htmlFor="database"
							error={nameError}
							hint={t("server.databases.nameHint")}
						>
							<Input
								{...describedBy(
									"database",
									nameError,
									t("server.databases.nameHint"),
								)}
								autoFocus
								autoComplete="off"
								spellCheck={false}
								minLength={3}
								maxLength={48}
								value={name}
								onChange={(e) => {
									setName(e.target.value);
									errors.clear("database");
								}}
							/>
						</FormField>
						<FormField
							label={t("server.databases.remote")}
							htmlFor="remote"
							error={errors.message("remote")}
							hint={t("server.databases.remoteHint")}
						>
							<Input
								{...describedBy(
									"remote",
									errors.message("remote"),
									t("server.databases.remoteHint"),
								)}
								autoComplete="off"
								spellCheck={false}
								maxLength={191}
								className="font-mono"
								value={remote}
								onChange={(e) => {
									setRemote(e.target.value);
									errors.clear("remote");
								}}
							/>
						</FormField>
					</DialogBody>
					<DialogFooter>
						<Button type="button" variant="ghost" onClick={onClose}>
							{t("common.cancel")}
						</Button>
						<Button
							type="submit"
							variant="primary"
							disabled={pending || name.length < 3 || !isValidName(name)}
						>
							{t("server.databases.create")}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
