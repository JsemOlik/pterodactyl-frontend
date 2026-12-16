import { useTranslation } from "react-i18next";
import type { ServerStatus } from "#/api/generated/types.gen";
import { Badge } from "#/components/ui/badge";

const variants = {
	installing: "accent",
	install_failed: "danger",
	reinstall_failed: "danger",
	suspended: "warning",
	restoring_backup: "accent",
} as const;

/** Why a server isn't running normally. Nothing when it's installed and usable. */
export function ServerStatusBadge({
	status,
	className,
}: {
	status?: ServerStatus | null;
	className?: string;
}) {
	const { t } = useTranslation();
	if (!status) return null;
	return (
		<Badge variant={variants[status]} className={className}>
			{t(`admin.servers.status.${status}`)}
		</Badge>
	);
}
