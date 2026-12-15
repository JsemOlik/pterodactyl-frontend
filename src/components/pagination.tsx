import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { buttonVariants } from "#/components/ui/button";

/**
 * Previous/next links for a paginated list whose page lives in the `page`
 * search param. Page 1 is left out of the URL.
 */
export function Pagination({
	page,
	lastPage,
}: {
	page: number;
	lastPage: number;
}) {
	const { t } = useTranslation();
	if (lastPage <= 1) return null;

	return (
		<nav className="flex items-center justify-between text-sm text-fg-muted">
			<span>{t("admin.pagination.pageOf", { page, last: lastPage })}</span>
			<div className="flex gap-2">
				<Link
					to="."
					search={(prev) => ({
						...prev,
						page: page > 2 ? page - 1 : undefined,
					})}
					disabled={page <= 1}
					className={buttonVariants({ variant: "secondary", size: "sm" })}
				>
					{t("admin.pagination.previous")}
				</Link>
				<Link
					to="."
					search={(prev) => ({ ...prev, page: page + 1 })}
					disabled={page >= lastPage}
					className={buttonVariants({ variant: "secondary", size: "sm" })}
				>
					{t("admin.pagination.next")}
				</Link>
			</div>
		</nav>
	);
}
