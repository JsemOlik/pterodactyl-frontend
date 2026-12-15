import { Check, Copy } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, type ButtonProps } from "#/components/ui/button";

export function CopyButton({
	value,
	label,
	iconOnly = false,
	...props
}: Omit<ButtonProps, "onClick"> & {
	value: string;
	label?: string;
	/** Just the icon, for tight spots; the label becomes the accessible name. */
	iconOnly?: boolean;
}) {
	const { t } = useTranslation();
	const [copied, setCopied] = useState(false);

	useEffect(() => {
		if (!copied) return;
		const timer = setTimeout(() => setCopied(false), 1500);
		return () => clearTimeout(timer);
	}, [copied]);

	return (
		<Button
			variant="secondary"
			size={iconOnly ? "icon-sm" : "sm"}
			aria-label={iconOnly ? (label ?? t("common.copy")) : undefined}
			{...props}
			onClick={async () => {
				await navigator.clipboard.writeText(value);
				setCopied(true);
			}}
		>
			{copied ? <Check /> : <Copy />}
			{iconOnly
				? null
				: copied
					? t("common.copied")
					: (label ?? t("common.copy"))}
		</Button>
	);
}
