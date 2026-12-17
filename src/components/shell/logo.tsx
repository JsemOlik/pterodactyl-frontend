import { usePanelLogo } from "#/api/use-panel-name";
import { cn } from "#/lib/utils";

/** The panel's uploaded logo, or the default mark: a folded wing. */
export function LogoMark({ className }: { className?: string }) {
	const logo = usePanelLogo();
	if (logo) {
		return (
			<img
				src={logo}
				alt=""
				className={cn("size-5 shrink-0 rounded object-contain", className)}
			/>
		);
	}
	return (
		// biome-ignore lint/a11y/noSvgWithoutTitle: decorative; the brand name is always rendered next to it or as an aria-label.
		<svg
			viewBox="0 0 24 24"
			aria-hidden
			className={cn("size-5 shrink-0", className)}
			fill="none"
		>
			<rect width="24" height="24" rx="6" className="fill-fg" />
			<path
				d="M5.5 15.5 12 6l2.4 5.2L18.5 9l-3 8.5-3.4-3.2-6.6 1.2Z"
				className="fill-bg"
			/>
		</svg>
	);
}
