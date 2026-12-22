import { useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { isApiError } from "#/api/client";
import { getMyServerFileDownload } from "#/api/generated";
import { listMyServerFilesQueryKey } from "#/api/generated/@tanstack/react-query.gen";
import { toast } from "#/components/ui/toaster";

/**
 * What went wrong with a file request, for showing next to a form. Wings'
 * refusals (a name that's taken, a path outside the server) arrive as 422s
 * with only a message, which the app's global handler leaves unshown.
 */
export function fileErrorMessage(error: unknown): string | null {
	if (!isApiError(error) || !error.isValidation) return null;
	const first = Object.values(error.errors)[0]?.[0];
	return first ?? error.message;
}

/** Shows a refusal from Wings that no form will show. Use as a mutation's `onError`. */
export function toastFileError(error: unknown) {
	const message = fileErrorMessage(error);
	if (message) toast.error(message);
}

/**
 * Shows an error from a form's request: at its fields with `capture` if it
 * names any, and as a toast otherwise.
 */
export function showFormError(
	error: unknown,
	capture: (error: unknown) => boolean,
) {
	if (!isApiError(error)) {
		toast.error(error instanceof Error ? error.message : String(error));
	} else if (Object.keys(error.errors).length > 0) {
		capture(error);
	} else {
		// Anything else from the panel is already a toast.
		toastFileError(error);
	}
}

/** Refetches every listed directory of the server. */
export function useRefreshFiles(server: string) {
	const queryClient = useQueryClient();
	return useCallback(
		() =>
			queryClient.invalidateQueries({
				queryKey: listMyServerFilesQueryKey({ path: { server } }),
			}),
		[queryClient, server],
	);
}

/** Downloads a file straight from Wings with a one-time URL. */
export async function downloadFile(server: string, file: string) {
	const { data } = await getMyServerFileDownload({
		path: { server },
		query: { file },
		throwOnError: true,
	});
	const link = document.createElement("a");
	link.href = data.url;
	link.rel = "noreferrer";
	document.body.append(link);
	link.click();
	link.remove();
}
