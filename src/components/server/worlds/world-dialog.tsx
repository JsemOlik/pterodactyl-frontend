import type * as React from "react";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import {
	describedBy,
	FormField,
	useServerErrors,
} from "#/components/form/field";
import { showFormError } from "#/components/server/files/shared";
import { Button } from "#/components/ui/button";
import { Checkbox } from "#/components/ui/checkbox";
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

export interface WorldForm {
	name: string;
	seed: string;
	keepSettings: boolean;
}

/** Asks for a new world's name and seed, or, to reset `world`, for its new seed. */
export function WorldDialog({
	world,
	onSubmit,
	onClose,
}: {
	/** The world to reset. Without it, this makes a new one. */
	world?: string;
	onSubmit: (form: WorldForm) => Promise<unknown>;
	onClose: () => void;
}) {
	const { t } = useTranslation();
	const [name, setName] = useState("");
	const [seed, setSeed] = useState("");
	const [keepSettings, setKeepSettings] = useState(true);
	const [pending, setPending] = useState(false);
	const errors = useServerErrors();
	const kind = world === undefined ? "create" : "reset";

	return (
		<Dialog open onOpenChange={(open) => !open && !pending && onClose()}>
			<DialogContent>
				<form
					noValidate
					onSubmit={async (event) => {
						event.preventDefault();
						setPending(true);
						try {
							await onSubmit({ name: name.trim(), seed, keepSettings });
							onClose();
						} catch (error) {
							showFormError(error, errors.capture);
						} finally {
							setPending(false);
						}
					}}
				>
					<DialogHeader>
						<DialogTitle>
							{t(`server.worlds.${kind}Title`, { name: world })}
						</DialogTitle>
						<DialogDescription>
							{t(`server.worlds.${kind}Body`)}
						</DialogDescription>
					</DialogHeader>
					<DialogBody className="flex flex-col gap-4">
						{world === undefined ? (
							<FormField
								label={t("server.worlds.name")}
								htmlFor="name"
								error={errors.message("name")}
							>
								<Input
									{...describedBy("name", errors.message("name"))}
									autoFocus
									autoComplete="off"
									maxLength={64}
									value={name}
									onChange={(event) => {
										setName(event.target.value);
										errors.clear("name");
									}}
								/>
							</FormField>
						) : null}
						<FormField
							label={t("server.worlds.seed")}
							htmlFor="seed"
							error={errors.message("seed")}
							hint={t("server.worlds.seedHint")}
						>
							<Input
								{...describedBy("seed", errors.message("seed"), true)}
								autoFocus={world !== undefined}
								autoComplete="off"
								maxLength={100}
								value={seed}
								onChange={(event) => {
									setSeed(event.target.value);
									errors.clear("seed");
								}}
							/>
						</FormField>
						{world !== undefined ? (
							<CheckboxField
								label={t("server.worlds.keepSettings")}
								hint={t("server.worlds.keepSettingsHint")}
								checked={keepSettings}
								onChange={setKeepSettings}
							/>
						) : null}
					</DialogBody>
					<DialogFooter>
						<Button
							type="button"
							variant="ghost"
							disabled={pending}
							onClick={onClose}
						>
							{t("common.cancel")}
						</Button>
						<Button
							type="submit"
							variant={world === undefined ? "primary" : "danger"}
							disabled={pending || (world === undefined && !name.trim())}
						>
							{t(`server.worlds.${kind}`)}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}

export function CheckboxField({
	label,
	hint,
	checked,
	disabled,
	onChange,
}: {
	label: React.ReactNode;
	hint?: React.ReactNode;
	checked: boolean;
	disabled?: boolean;
	onChange: (checked: boolean) => void;
}) {
	const id = useId();
	return (
		<div className="flex items-start gap-2.5">
			<Checkbox
				id={id}
				className="mt-0.5"
				checked={checked}
				disabled={disabled}
				aria-describedby={hint ? `${id}-hint` : undefined}
				onCheckedChange={(value) => onChange(value === true)}
			/>
			<div className="flex flex-col">
				<label htmlFor={id} className="cursor-pointer text-sm text-fg">
					{label}
				</label>
				{hint ? (
					<span id={`${id}-hint`} className="text-xs text-fg-subtle">
						{hint}
					</span>
				) : null}
			</div>
		</div>
	);
}
