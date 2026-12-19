import { createMyServerFolder, getMyServerFileUpload } from "#/api/generated";
import i18n from "#/i18n";

/** Sends one file straight to Wings with a one-time upload URL, reporting the file bytes sent so far. */
export async function uploadFile(
	server: string,
	dir: string,
	file: File,
	signal: AbortSignal,
	progress: (bytes: number) => void,
	filename = file.name,
) {
	// Wings consumes the signed URL on first use, including aborted requests.
	const { data } = await getMyServerFileUpload({
		path: { server },
		signal,
		throwOnError: true,
	});
	signal.throwIfAborted();
	const url = new URL(data.url);
	url.searchParams.set("directory", dir);
	const form = new FormData();
	form.append("files", file, filename);
	await new Promise<void>((resolve, reject) => {
		const xhr = new XMLHttpRequest();
		const abort = () => xhr.abort();
		xhr.upload.onprogress = (event) => {
			// Include only file bytes in the total, excluding multipart framing.
			if (event.lengthComputable && event.total)
				progress(Math.floor(file.size * (event.loaded / event.total)));
		};
		xhr.onload = () => {
			if (xhr.status >= 200 && xhr.status < 300) return resolve();
			const message = xhr.response?.error;
			reject(
				new Error(
					typeof message === "string"
						? message
						: i18n.t("server.files.uploadStatus", { status: xhr.status }),
				),
			);
		};
		xhr.onerror = () => reject(new Error(i18n.t("server.files.uploadNetwork")));
		xhr.onabort = () => reject(signal.reason);
		xhr.onloadend = () => signal.removeEventListener("abort", abort);
		xhr.open("POST", url);
		xhr.responseType = "json";
		signal.addEventListener("abort", abort, { once: true });
		progress(0);
		xhr.send(form);
	});
}

export async function createFolder(
	server: string,
	root: string,
	name: string,
	signal: AbortSignal,
) {
	await createMyServerFolder({
		path: { server },
		body: { root, name },
		signal,
		throwOnError: true,
	});
}
