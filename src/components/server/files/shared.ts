import { useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { isApiError } from "#/api/client";
import {
	getMyServerFileDownload,
	getMyServerFileUpload,
} from "#/api/generated";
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

/** Sends files straight to Wings with a one-time URL. They land in `dir`, replacing files of the same name. */
export async function uploadFiles(server: string, dir: string, files: File[]) {
	const { data } = await getMyServerFileUpload({
		path: { server },
		throwOnError: true,
	});
	const form = new FormData();
	for (const file of files) form.append("files", file, file.name);
	const url = new URL(data.url);
	url.searchParams.set("directory", dir);

	const response = await fetch(url, { method: "POST", body: form });
	if (!response.ok) {
		const body = await response.json().catch(() => null);
		throw new Error(
			typeof body?.error === "string"
				? body.error
				: `Upload failed (${response.status})`,
		);
	}
}
