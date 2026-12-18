import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { ServerDatabase } from "#/api/generated/types.gen";
import { CopyButton } from "#/components/copy-button";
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
import { endpoint, jdbcUrl } from "./connection";

/** How to connect to the database, with each value ready to copy. */
export function DatabaseDetailsDialog({
	database,
	onClose,
}: {
	database: ServerDatabase;
	onClose: () => void;
}) {
	const { t } = useTranslation();
	const [shown, setShown] = useState(false);
	const password = database.password ?? null;

	return (
		<Dialog open onOpenChange={(open) => !open && onClose()}>
			<DialogContent className="sm:max-w-lg">
				<DialogHeader>
					<DialogTitle>{database.name}</DialogTitle>
					<DialogDescription>
						{t("server.databases.detailsBody")}
					</DialogDescription>
				</DialogHeader>
				<DialogBody>
					<dl className="flex flex-col gap-3">
						<Detail
							label={t("server.databases.endpoint")}
							value={endpoint(database)}
						/>
						<Detail label={t("server.databases.name")} value={database.name} />
						<Detail
							label={t("server.databases.username")}
							value={database.username}
						/>
						{password !== null ? (
							<Detail
								label={t("server.databases.password")}
								value={password}
								display={shown ? password : "•".repeat(16)}
								extra={
									<Button
										variant="secondary"
										size="icon-sm"
										aria-label={
											shown
												? t("server.databases.hidePassword")
												: t("server.databases.showPassword")
										}
										aria-pressed={shown}
										onClick={() => setShown(!shown)}
									>
										{shown ? <EyeOff /> : <Eye />}
									</Button>
								}
							/>
						) : null}
						<Detail
							label={t("server.databases.remote")}
							value={database.remote}
							copy={false}
						/>
						{password !== null ? (
							<Detail
								label={t("server.databases.jdbc")}
								value={jdbcUrl(database, password)}
								display={jdbcUrl(database, shown ? password : "********")}
							/>
						) : null}
					</dl>
				</DialogBody>
				<DialogFooter>
					<Button variant="ghost" onClick={onClose}>
						{t("common.close")}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}

export function Detail({
	label,
	value,
	display = value,
	copy = true,
	extra,
}: {
	label: string;
	value: string;
	display?: string;
	copy?: boolean;
	extra?: React.ReactNode;
}) {
	return (
		<div className="flex flex-col gap-1">
			<dt className="text-xs font-medium text-fg-muted">{label}</dt>
			<dd className="flex items-center gap-2">
				<code className="min-w-0 flex-1 truncate rounded-md border border-border bg-surface-sunken px-2.5 py-1.5 font-mono text-sm text-fg">
					{display}
				</code>
				{extra}
				{copy ? <CopyButton value={value} label={label} iconOnly /> : null}
			</dd>
		</div>
	);
}
