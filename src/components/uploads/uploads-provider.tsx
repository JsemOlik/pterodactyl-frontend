import { useQueryClient } from "@tanstack/react-query";
import {
	createContext,
	type ReactNode,
	useContext,
	useEffect,
	useState,
	useSyncExternalStore,
} from "react";
import { listMyServerFilesQueryKey } from "#/api/generated/@tanstack/react-query.gen";
import { DialogPresence } from "#/components/ui/dialog";
import { toast } from "#/components/ui/toaster";
import i18n from "#/i18n";
import { UploadQueue } from "#/lib/uploads/queue";
import { ConflictDialog } from "./conflict-dialog";

const UploadsContext = createContext<UploadQueue | null>(null);

/** Keeps uploads going while people move around the panel. */
export function UploadsProvider({ children }: { children: ReactNode }) {
	const queryClient = useQueryClient();
	const [queue] = useState(
		() =>
			new UploadQueue({
				refresh: (server) =>
					queryClient.invalidateQueries({
						queryKey: listMyServerFilesQueryKey({ path: { server } }),
					}),
				settled: ({ done, failed }) => {
					if (failed)
						toast.error(
							i18n.t("server.files.uploadsFailed", { count: failed }),
						);
					else if (done)
						toast.success(i18n.t("server.files.uploaded", { count: done }));
				},
			}),
	);
	useEffect(() => () => queue.cancel(), [queue]);

	return (
		<UploadsContext.Provider value={queue}>
			{children}
			<UploadPrompts />
		</UploadsContext.Provider>
	);
}

export function useUploadQueue(): UploadQueue {
	const queue = useContext(UploadsContext);
	if (!queue)
		throw new Error("useUploadQueue must be used inside <UploadsProvider>");
	return queue;
}

/** The uploads and the current speed, redrawn at most a few times a second. */
export function useUploads() {
	const queue = useUploadQueue();
	return useSyncExternalStore(queue.subscribe, queue.snapshot);
}

function UploadPrompts() {
	const { entries, conflict } = useUploads();
	const busy = entries.some(
		(item) => item.status === "queued" || item.status === "sending",
	);
	useEffect(() => {
		if (!busy) return;
		const warn = (event: BeforeUnloadEvent) => {
			event.preventDefault();
			event.returnValue = true;
		};
		window.addEventListener("beforeunload", warn);
		return () => window.removeEventListener("beforeunload", warn);
	}, [busy]);
	return (
		<DialogPresence value={conflict}>
			{(value) => <ConflictDialog key={value.item.id} conflict={value} />}
		</DialogPresence>
	);
}
