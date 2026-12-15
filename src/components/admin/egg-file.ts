import type { TFunction } from "i18next";
import { isApiError } from "#/api/client";
import { exportEgg } from "#/api/generated/sdk.gen";
import { toast } from "#/components/ui/toaster";

/** Asks for a `.json` file and returns it parsed, or null if none was picked or it isn't JSON. */
export function pickEggFile(
	t: TFunction,
): Promise<Record<string, unknown> | null> {
	return new Promise((resolve) => {
		const input = document.createElement("input");
		input.type = "file";
		input.accept = "application/json,.json";
		input.addEventListener("change", async () => {
			const file = input.files?.[0];
			if (!file) return resolve(null);
			try {
				resolve(JSON.parse(await file.text()));
			} catch {
				toast.error(t("admin.eggs.notJson"));
				resolve(null);
			}
		});
		input.addEventListener("cancel", () => resolve(null));
		input.click();
	});
}

/** Shows why an egg file was refused. Returns false for errors that aren't about the file. */
export function reportImportError(error: unknown, t: TFunction): boolean {
	if (!isApiError(error) || !error.isValidation) return false;
	toast.error(
		t("admin.eggs.importFailed", {
			reason: error.fieldError("file") ?? error.message,
		}),
	);
	return true;
}

/** Downloads the egg as a PTDL_v2 file. */
export async function downloadEgg(egg: { id: number; name: string }) {
	const { data } = await exportEgg({
		path: { egg: egg.id },
		throwOnError: true,
	});
	const slug = egg.name
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-|-$/g, "");
	const url = URL.createObjectURL(
		new Blob([`${JSON.stringify(data, null, 4)}\n`], {
			type: "application/json",
		}),
	);
	const link = document.createElement("a");
	link.href = url;
	link.download = `egg-${slug || egg.id}.json`;
	link.click();
	URL.revokeObjectURL(url);
}
