import { lazy, Suspense } from "react";
import { Skeleton } from "#/components/ui/skeleton";
import { cn } from "#/lib/utils";

export interface CodeEditorProps {
	value: string;
	onChange: (value: string) => void;
	/** ⌘S / Ctrl+S inside the editor. */
	onSave: () => void;
	/** Picks the syntax highlighting; may be empty while a new file has no name yet. */
	fileName: string;
	readOnly?: boolean;
	/** The line to start at, counted from 1. */
	line?: number;
	/** The accessible name of the text area. */
	label: string;
}

// Monaco is a few MB, so it only loads once someone opens a file.
const MonacoEditor = lazy(() => import("./monaco-editor"));

/** A code editor (Monaco) that follows the panel's theme. */
export function CodeEditor({
	className,
	...props
}: CodeEditorProps & { className?: string }) {
	return (
		<div
			className={cn(
				"overflow-hidden rounded-lg border border-border bg-surface focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/30",
				className,
			)}
		>
			<Suspense fallback={<Skeleton className="size-full rounded-none" />}>
				<MonacoEditor {...props} />
			</Suspense>
		</div>
	);
}
