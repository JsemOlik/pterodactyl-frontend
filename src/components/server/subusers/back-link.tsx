import { Link } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { MyServer } from "#/api/generated/types.gen";

export function BackToUsers({ server }: { server: MyServer }) {
	const { t } = useTranslation();
	return (
		<Link
			to="/server/$server/users"
			params={{ server: server.short_id }}
			className="flex w-fit items-center gap-1 text-sm text-fg-muted hover:text-fg"
		>
			<ChevronLeft className="size-4" />
			{t("server.users.back")}
		</Link>
	);
}
