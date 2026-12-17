import { useState } from "react";
import { useTranslation } from "react-i18next";
import { describedBy, FormField } from "#/components/form/field";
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
import { fileErrorMessage } from "./shared";

/**
 * Asks for one value, like a folder name or a new mode, and stays open with
 * Wings' answer when it refuses.
 */
export function NameDialog({
	title,
	description,
	label,
	hint,
	initial = "",
	placeholder,
	submitLabel,
	mono,
	invalid,
	onSubmit,
	onClose,
}: {
	title: string;
	description?: string;
	label: string;
	hint?: string;
	initial?: string;
	placeholder?: string;
	submitLabel: string;
	mono?: boolean;
	/** A reason the value can't be sent yet, checked before submitting. */
	invalid?: (value: string) => string | null;
	onSubmit: (value: string) => Promise<unknown>;
	onClose: () => void;
}) {
	const { t } = useTranslation();
	const [value, setValue] = useState(initial);
	const [error, setError] = useState<string | null>(null);
	const [pending, setPending] = useState(false);

	return (
		<Dialog open onOpenChange={(open) => !open && onClose()}>
			<DialogContent>
				<form
					noValidate
					onSubmit={async (event) => {
						event.preventDefault();
						const trimmed = value.trim();
						const reason = invalid?.(trimmed) ?? null;
						if (reason) {
							setError(reason);
							return;
						}
						setError(null);
						setPending(true);
						try {
							await onSubmit(trimmed);
							onClose();
						} catch (caught) {
							// Other errors are shown as a toast by the app.
							setError(fileErrorMessage(caught));
						} finally {
							setPending(false);
						}
					}}
				>
					<DialogHeader>
						<DialogTitle>{title}</DialogTitle>
						{description ? (
							<DialogDescription>{description}</DialogDescription>
						) : null}
					</DialogHeader>
					<DialogBody>
						<FormField
							label={label}
							htmlFor="value"
							error={error ?? undefined}
							hint={hint}
						>
							<Input
								{...describedBy("value", error ?? undefined, hint)}
								autoFocus
								spellCheck={false}
								autoComplete="off"
								className={mono ? "font-mono" : undefined}
								placeholder={placeholder}
								value={value}
								onChange={(e) => {
									setValue(e.target.value);
									setError(null);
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
							disabled={pending || !value.trim()}
						>
							{submitLabel}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
