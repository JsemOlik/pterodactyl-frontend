import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { File, FileArchive, Folder } from "lucide-react";
import { useTranslation } from "react-i18next";
import { searchMyServerFilesOptions } from "#/api/generated/@tanstack/react-query.gen";
import type { FileMatch, MyServer } from "#/api/generated/types.gen";
import { can } from "#/components/server/status";
import { Skeleton } from "#/components/ui/skeleton";
import { splitMatches } from "#/lib/highlight";
import { formatBytes } from "#/lib/units";
import { cn } from "#/lib/utils";
import { isArchive, isEditable, join } from "./paths";

/** Shorter searches match nearly everything. */
export const MIN_SEARCH = 2;

/** What a search found in `dir` and below it, by name or inside the files. */
export function SearchResults({
	server,
	dir,
	query,
	contents,
}: {
	server: MyServer;
	dir: string;
	query: string;
	contents: boolean;
}) {
	const { t } = useTranslation();
	const search = useQuery({
		...searchMyServerFilesOptions({
			path: { server: server.uuid },
			query: { query, directory: dir, contents },
		}),
		enabled: query.length >= MIN_SEARCH,
		retry: false,
		staleTime: 30_000,
		placeholderData: keepPreviousData,
	});

	if (query.length < MIN_SEARCH) {
		return <Message>{t("server.files.search.short")}</Message>;
	}
	if (search.isError) {
		return <Message danger>{search.error.message}</Message>;
	}
	if (!search.data) {
		return (
			<div className="flex flex-col gap-2 p-3">
				<p aria-live="polite" className="text-sm text-fg-muted">
					{t("server.files.search.searching")}
				</p>
				<Skeleton className="h-8" />
				<Skeleton className="h-8" />
			</div>
		);
	}

	const { matches, incomplete } = search.data;
	return (
		<div className={cn(search.isPlaceholderData && "opacity-60")}>
			<p
				aria-live="polite"
				className="border-b border-border px-3.5 py-2.5 text-xs text-fg-muted"
			>
				{search.isPlaceholderData
					? t("server.files.search.searching")
					: t("server.files.search.found", { count: matches.length })}
				{incomplete && !search.isPlaceholderData
					? ` ${t("server.files.search.incomplete")}`
					: null}
			</p>
			{matches.length === 0 ? (
				<Message>
					{t(
						contents
							? "server.files.search.nothingInside"
							: "server.files.search.nothing",
					)}
				</Message>
			) : (
				<ul className="divide-y divide-border">
					{matches.map((match) => (
						<Match
							key={join(match.directory, match.file.name)}
							server={server}
							match={match}
							query={query}
							contents={contents}
						/>
					))}
				</ul>
			)}
		</div>
	);
}

function Message({
	danger,
	children,
}: {
	danger?: boolean;
	children: React.ReactNode;
}) {
	return (
		<p
			className={cn(
				"p-10 text-center text-sm",
				danger ? "text-danger" : "text-fg-muted",
			)}
		>
			{children}
		</p>
	);
}

function Match({
	server,
	match: { directory, file, lines },
	query,
	contents,
}: {
	server: MyServer;
	match: FileMatch;
	query: string;
	contents: boolean;
}) {
	const { t } = useTranslation();
	const params = { server: server.short_id };
	const path = join(directory, file.name);
	// What was found inside is text, whatever Wings makes of its type.
	const editable =
		can(server, "file.read-content") && (contents || isEditable(file));
	const Icon = file.directory
		? Folder
		: isArchive(file.name)
			? FileArchive
			: File;
	const name = (
		<>
			<Icon
				aria-hidden
				className={cn(
					"size-4 shrink-0",
					file.directory
						? "fill-(--folder-fill) text-folder"
						: "text-fg-subtle",
				)}
			/>
			<span className="truncate text-fg">
				{contents ? file.name : <Highlight text={file.name} query={query} />}
			</span>
		</>
	);
	const nameClass =
		"flex min-w-0 items-center gap-2 rounded-sm outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring";

	return (
		<li className="flex flex-col gap-1.5 px-3.5 py-2.5 text-sm">
			<div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-0.5">
				{file.directory ? (
					<Link
						to="/server/$server/files"
						params={params}
						search={{ dir: path }}
						className={nameClass}
					>
						{name}
					</Link>
				) : editable ? (
					<Link
						to="/server/$server/files/edit"
						params={params}
						search={{ file: path }}
						className={nameClass}
					>
						{name}
					</Link>
				) : (
					<span className="flex min-w-0 items-center gap-2">{name}</span>
				)}
				<Link
					to="/server/$server/files"
					params={params}
					search={{ dir: directory === "/" ? undefined : directory }}
					title={t("server.files.search.openFolder")}
					className="min-w-0 truncate rounded-sm font-mono text-xs text-fg-subtle outline-none hover:text-fg hover:underline focus-visible:ring-2 focus-visible:ring-ring"
				>
					{directory}
				</Link>
				{file.directory ? null : (
					<span className="ml-auto text-xs text-fg-subtle tabular-nums">
						{formatBytes(file.size)}
					</span>
				)}
			</div>
			{lines.length > 0 ? (
				<ul className="ml-6 flex flex-col overflow-hidden rounded-md bg-surface-sunken py-1 font-mono text-xs">
					{lines.map((line) => (
						<li key={line.number}>
							<Link
								to="/server/$server/files/edit"
								params={params}
								search={{ file: path, line: line.number }}
								className="flex gap-3 px-2.5 py-0.5 text-fg-muted outline-none hover:bg-hover hover:text-fg focus-visible:bg-hover"
							>
								<span className="w-8 shrink-0 text-right text-fg-subtle tabular-nums select-none">
									{line.number}
								</span>
								<span className="min-w-0 break-all">
									<Highlight text={line.text} query={query} />
								</span>
							</Link>
						</li>
					))}
				</ul>
			) : null}
		</li>
	);
}

function Highlight({ text, query }: { text: string; query: string }) {
	return splitMatches(text, query).map((part, index) =>
		index % 2 === 1 ? (
			<mark
				// biome-ignore lint/suspicious/noArrayIndexKey: the parts have nothing else, and never move.
				key={index}
				className="rounded-xs bg-accent/25 text-fg"
			>
				{part}
			</mark>
		) : (
			part
		),
	);
}
