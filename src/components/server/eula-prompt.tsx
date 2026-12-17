import { useMutation } from "@tanstack/react-query";
import { ExternalLink } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { writeMyServerFileMutation } from "#/api/generated/@tanstack/react-query.gen";
import type { MyServer } from "#/api/generated/types.gen";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from "#/components/ui/alert-dialog";
import { toast } from "#/components/ui/toaster";
import { type ConsoleLine, useServerSocket } from "./socket";
import { can } from "./status";

const EULA_URL = "https://www.minecraft.net/eula";

/** Whether a console line is Minecraft refusing to start until its EULA is accepted. */
export function needsEula(line: ConsoleLine): boolean {
	return (
		line.kind === "output" &&
		line.text.toLowerCase().includes("you need to agree to the eula")
	);
}

/**
 * For eggs with the `eula` feature: when the server stops because its EULA
 * hasn't been accepted, asks the user. Only their click accepts it.
 */
export function EulaPrompt({ server }: { server: MyServer }) {
	const { t } = useTranslation();
	const { subscribe, send } = useServerSocket();
	const [open, setOpen] = useState(false);
	const enabled = server.egg_features.includes("eula");
	const allowed =
		(can(server, "file.update") || can(server, "file.create")) &&
		can(server, "control.start");
	const write = useMutation(writeMyServerFileMutation());

	useEffect(() => {
		if (!enabled) return;
		// The backlog replays first. An old refusal there may already be dealt
		// with, so only lines that arrive from now on open the prompt.
		let live = false;
		const unsubscribe = subscribe((line) => {
			if (live && needsEula(line)) setOpen(true);
		});
		live = true;
		return unsubscribe;
	}, [enabled, subscribe]);

	if (!enabled) return null;

	const accept = async () => {
		try {
			await write.mutateAsync({
				path: { server: server.uuid },
				query: { file: "eula.txt" },
				body: "eula=true\n",
			});
		} catch {
			// The error is shown as a toast; leave the prompt open to retry.
			return;
		}
		send("set state", "restart");
		setOpen(false);
		toast.success(t("server.eula.accepted"));
	};

	return (
		<AlertDialog open={open} onOpenChange={setOpen}>
			<AlertDialogContent>
				<AlertDialogHeader>
					<AlertDialogTitle>{t("server.eula.title")}</AlertDialogTitle>
					<AlertDialogDescription>
						{t(allowed ? "server.eula.body" : "server.eula.notAllowed")}
					</AlertDialogDescription>
				</AlertDialogHeader>
				<a
					href={EULA_URL}
					target="_blank"
					rel="noreferrer"
					className="mx-5 inline-flex w-fit items-center gap-1.5 text-sm text-accent hover:underline"
				>
					{t("server.eula.read")}
					<ExternalLink className="size-3.5" aria-hidden />
				</a>
				<AlertDialogFooter>
					<AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
					{allowed ? (
						<AlertDialogAction
							variant="primary"
							disabled={write.isPending}
							onClick={accept}
						>
							{t("server.eula.accept")}
						</AlertDialogAction>
					) : null}
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	);
}
