import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { PlayerAction } from "#/api/generated/types.gen";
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
import { isPlayerName } from "#/lib/players";

/** The actions that ask something first: whom, why, or whether you're sure. */
export type AskedAction = Extract<
	PlayerAction,
	"kick" | "ban" | "op" | "whitelist_add"
>;

/** Asks for the player when there's none yet, and for a reason when they'll see one. */
export function ActionDialog({
	action,
	player,
	known,
	onSubmit,
	onClose,
}: {
	action: AskedAction;
	player?: string;
	/** Names to suggest. */
	known: string[];
	onSubmit: (player: string, reason?: string) => Promise<unknown>;
	onClose: () => void;
}) {
	const { t } = useTranslation();
	const [name, setName] = useState(player ?? "");
	const [reason, setReason] = useState("");
	const [error, setError] = useState<string>();
	const [pending, setPending] = useState(false);
	const asksReason = action === "kick" || action === "ban";

	return (
		<Dialog
			onOpenChange={(open) => {
				if (!open) onClose();
			}}
		>
			<DialogContent>
				<form
					noValidate
					onSubmit={async (event) => {
						event.preventDefault();
						const target = name.trim();
						if (!isPlayerName(target)) {
							setError(t("server.players.badName"));
							return;
						}
						setPending(true);
						try {
							await onSubmit(target, reason.trim() || undefined);
							onClose();
						} catch {
							// Failed requests already show why.
						} finally {
							setPending(false);
						}
					}}
				>
					<DialogHeader>
						<DialogTitle>
							{player
								? t(`server.players.ask.${action}.title`, { name: player })
								: t(`server.players.ask.${action}.add`)}
						</DialogTitle>
						<DialogDescription>
							{t(`server.players.ask.${action}.body`)}
						</DialogDescription>
					</DialogHeader>
					{player && !asksReason ? null : (
						<DialogBody className="flex flex-col gap-4">
							{player ? null : (
								<FormField
									label={t("server.players.name")}
									htmlFor="player"
									error={error}
								>
									<Input
										{...describedBy("player", error, false)}
										autoFocus
										autoComplete="off"
										spellCheck={false}
										list="known-players"
										value={name}
										onChange={(event) => {
											setName(event.target.value);
											setError(undefined);
										}}
									/>
									<datalist id="known-players">
										{known.map((entry) => (
											<option key={entry} value={entry} />
										))}
									</datalist>
								</FormField>
							)}
							{asksReason ? (
								<FormField
									label={t("server.players.reason")}
									htmlFor="reason"
									hint={t("server.players.reasonHint")}
								>
									<Input
										{...describedBy("reason", undefined, true)}
										autoFocus={player !== undefined}
										autoComplete="off"
										maxLength={200}
										value={reason}
										onChange={(event) => setReason(event.target.value)}
									/>
								</FormField>
							) : null}
						</DialogBody>
					)}
					<DialogFooter>
						<Button type="button" variant="ghost" onClick={onClose}>
							{t("common.cancel")}
						</Button>
						<Button
							type="submit"
							variant={asksReason ? "danger" : "primary"}
							disabled={pending || !name.trim()}
						>
							{t(`server.players.actions.${action}`)}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
