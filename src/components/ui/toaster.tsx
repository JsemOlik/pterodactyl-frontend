import { Toaster as Sonner, type ToasterProps } from "sonner";
import { useTheme } from "#/lib/theme";

export { toast } from "sonner";

export function Toaster(props: ToasterProps) {
	const { resolvedTheme } = useTheme();
	return (
		<Sonner
			theme={resolvedTheme}
			position="bottom-right"
			gap={8}
			toastOptions={{
				classNames: {
					toast:
						"!rounded-lg !border !border-border !bg-surface-raised !text-fg !shadow-popover !text-sm !py-3 !px-3.5",
					description: "!text-fg-muted !text-xs",
					actionButton: "!bg-accent !text-accent-fg !rounded-md !text-xs",
					cancelButton: "!bg-active !text-fg !rounded-md !text-xs",
					icon: "!text-fg-muted",
					error: "[&_[data-icon]]:!text-danger",
					success: "[&_[data-icon]]:!text-success",
					warning: "[&_[data-icon]]:!text-warning",
				},
			}}
			{...props}
		/>
	);
}
