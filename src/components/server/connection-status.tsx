import { useTranslation } from "react-i18next";
import type { useServerSocket } from "./socket";
export function ConnectionStatus({
	status,
	error,
}: {
	status: ReturnType<typeof useServerSocket>["status"];
	error: string | null;
}) {
	const { t } = useTranslation();
	if (status === "connected") return null;
	return (
		<output
			className={
				status === "failed" ? "text-sm text-danger" : "text-sm text-fg-muted"
			}
		>
			{status === "failed" && error
				? t("server.console.failedBecause", { error })
				: t(`server.console.${status}`)}
		</output>
	);
}
