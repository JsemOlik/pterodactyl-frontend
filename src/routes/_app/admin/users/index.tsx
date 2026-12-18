import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { listUsersOptions } from "#/api/generated/@tanstack/react-query.gen";
import { useAdminAccess } from "#/api/use-admin-access";
import { SearchInput } from "#/components/admin/search-input";
import { Pagination } from "#/components/pagination";
import { Page, PageHeader } from "#/components/shell/page";
import { Badge } from "#/components/ui/badge";
import { buttonVariants } from "#/components/ui/button";
import { Card } from "#/components/ui/card";
import { Skeleton } from "#/components/ui/skeleton";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "#/components/ui/table";
import { UserAvatar } from "#/components/user-avatar";
import { formatDate } from "#/lib/format";
import { pageParam, textParam } from "#/lib/search";

const PER_PAGE = 50;

export const Route = createFileRoute("/_app/admin/users/")({
	validateSearch: (
		search: Record<string, unknown>,
	): { search?: string; page?: number } => ({
		search: textParam(search.search),
		page: pageParam(search.page),
	}),
	component: UsersPage,
});

function UsersPage() {
	const { t } = useTranslation();
	const { search, page = 1 } = Route.useSearch();
	const navigate = useNavigate({ from: Route.fullPath });
	const canManage = useAdminAccess().can("users", "write");
	const { data, isPending } = useQuery({
		...listUsersOptions({ query: { search, page, per_page: PER_PAGE } }),
		placeholderData: keepPreviousData,
	});
	const onSearch = useCallback(
		(value: string | undefined) =>
			navigate({
				search: (prev) => ({ ...prev, search: value, page: undefined }),
				replace: true,
			}),
		[navigate],
	);

	return (
		<Page>
			<PageHeader
				title={t("admin.users.title")}
				description={t("admin.users.description")}
				actions={
					canManage && (
						<Link
							to="/admin/users/new"
							className={buttonVariants({ variant: "primary" })}
						>
							<Plus />
							{t("admin.users.create")}
						</Link>
					)
				}
			/>
			<div className="flex flex-wrap items-center gap-2">
				<SearchInput value={search} onSearch={onSearch} />
			</div>
			<Card>
				{isPending || !data ? (
					<div className="flex flex-col gap-2 p-4">
						<Skeleton className="h-6" />
						<Skeleton className="h-6" />
						<Skeleton className="h-6" />
					</div>
				) : data.total === 0 ? (
					<p className="p-6 text-center text-sm text-fg-muted">
						{t("admin.users.noResults")}
					</p>
				) : (
					<Table>
						<TableHeader>
							<TableRow>
								<TableHead>{t("admin.users.user")}</TableHead>
								<TableHead>{t("admin.users.email")}</TableHead>
								<TableHead>{t("admin.users.security")}</TableHead>
								<TableHead className="text-right">
									{t("admin.users.joined")}
								</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{data.data.map((user) => (
								<TableRow key={user.id}>
									<TableCell>
										<div className="flex items-center gap-3">
											<UserAvatar
												email={user.email}
												name={user.name || user.username}
											/>
											<div className="min-w-0">
												<div className="flex items-center gap-2">
													<Link
														to="/admin/users/$userId"
														params={{ userId: user.id }}
														className="font-medium hover:underline"
													>
														{user.username}
													</Link>
													{user.root_admin ? (
														<Badge variant="accent">
															{t("admin.users.admin")}
														</Badge>
													) : null}
													{user.roles.map((role) => (
														<Badge key={role.id}>{role.name}</Badge>
													))}
												</div>
												<div className="text-xs text-fg-muted">{user.name}</div>
											</div>
										</div>
									</TableCell>
									<TableCell className="text-fg-muted">{user.email}</TableCell>
									<TableCell>
										{user.two_factor_enabled ? (
											<Badge variant="success">
												{t("admin.users.twoFactorOn")}
											</Badge>
										) : (
											<span className="text-xs text-fg-subtle">
												{t("admin.users.twoFactorOff")}
											</span>
										)}
									</TableCell>
									<TableCell className="text-right text-fg-muted tabular-nums">
										{formatDate(user.created_at)}
									</TableCell>
								</TableRow>
							))}
						</TableBody>
					</Table>
				)}
			</Card>
			{data ? (
				<Pagination page={data.current_page} lastPage={data.last_page} />
			) : null}
		</Page>
	);
}
