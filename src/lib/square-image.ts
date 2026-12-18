/** Server icons are shown at most 48px wide; 256px stays sharp on high-density screens. */
export const ICON_SIZE = 256;

/** Icons over this are rejected by the panel. */
export const MAX_ICON_BYTES = 1024 * 1024;

/** The largest centred square of a `width` × `height` image, as `[x, y, side]`. */
export function centreSquare(
	width: number,
	height: number,
): [number, number, number] {
	const side = Math.min(width, height);
	return [(width - side) / 2, (height - side) / 2, side];
}

/**
 * Crops an image to its centred square and scales it to {@link ICON_SIZE}, as WebP (PNG where the
 * browser can't encode WebP). A GIF under the size limit is kept as it is, so it stays animated.
 */
export async function squareIcon(file: File): Promise<File> {
	if (file.type === "image/gif" && file.size <= MAX_ICON_BYTES) return file;

	const bitmap = await createImageBitmap(file);
	const [x, y, side] = centreSquare(bitmap.width, bitmap.height);
	const size = Math.min(ICON_SIZE, side);
	const canvas = document.createElement("canvas");
	canvas.width = size;
	canvas.height = size;
	const context = canvas.getContext("2d");
	if (!context) throw new Error("Canvas isn't available.");
	context.imageSmoothingQuality = "high";
	context.drawImage(bitmap, x, y, side, side, 0, 0, size, size);
	bitmap.close();

	const blob = await new Promise<Blob | null>((resolve) =>
		canvas.toBlob(resolve, "image/webp", 0.9),
	);
	if (!blob) throw new Error("Couldn't encode the icon.");
	const extension = blob.type === "image/webp" ? "webp" : "png";
	return new File([blob], `icon.${extension}`, { type: blob.type });
}
