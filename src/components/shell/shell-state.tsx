import { useQueryClient } from "@tanstack/react-query";
import {
	createContext,
	type ReactNode,
	useCallback,
	useContext,
	useEffect,
	useMemo,
	useState,
} from "react";
import { listMyServerFilesQueryKey } from "#/api/generated/@tanstack/react-query.gen";
import { UploadQueue } from "#/components/server/files/uploads";

const SIDEBAR_KEY = "panel:sidebar-collapsed";

interface ShellState {
	uploads: UploadQueue;
	sidebarCollapsed: boolean;
	toggleSidebar: () => void;
	mobileNavOpen: boolean;
	setMobileNavOpen: (open: boolean) => void;
	commandOpen: boolean;
	setCommandOpen: (open: boolean) => void;
}

const ShellContext = createContext<ShellState | null>(null);

function readCollapsed(): boolean {
	try {
		return localStorage.getItem(SIDEBAR_KEY) === "1";
	} catch {
		return false;
	}
}

export function ShellProvider({ children }: { children: ReactNode }) {
	const queryClient = useQueryClient();
	const [uploads] = useState(
		() =>
			new UploadQueue((server) =>
				queryClient.invalidateQueries({
					queryKey: listMyServerFilesQueryKey({ path: { server } }),
				}),
			),
	);
	useEffect(() => () => uploads.cancel(), [uploads]);
	const [sidebarCollapsed, setCollapsed] = useState(readCollapsed);
	const [mobileNavOpen, setMobileNavOpen] = useState(false);
	const [commandOpen, setCommandOpen] = useState(false);

	const toggleSidebar = useCallback(() => {
		setCollapsed((prev) => {
			const next = !prev;
			try {
				localStorage.setItem(SIDEBAR_KEY, next ? "1" : "0");
			} catch {
				// Not persisted; still toggles for this session.
			}
			return next;
		});
	}, []);

	// ⌘K / Ctrl+K opens the palette, ⌘B / Ctrl+B toggles the sidebar.
	useEffect(() => {
		const onKeyDown = (event: KeyboardEvent) => {
			if (!(event.metaKey || event.ctrlKey) || event.altKey) return;
			const key = event.key.toLowerCase();
			if (key === "k") {
				event.preventDefault();
				setCommandOpen((open) => !open);
			} else if (key === "b") {
				event.preventDefault();
				toggleSidebar();
			}
		};
		window.addEventListener("keydown", onKeyDown);
		return () => window.removeEventListener("keydown", onKeyDown);
	}, [toggleSidebar]);

	const value = useMemo(
		() => ({
			uploads,
			sidebarCollapsed,
			toggleSidebar,
			mobileNavOpen,
			setMobileNavOpen,
			commandOpen,
			setCommandOpen,
		}),
		[uploads, sidebarCollapsed, toggleSidebar, mobileNavOpen, commandOpen],
	);

	return (
		<ShellContext.Provider value={value}>{children}</ShellContext.Provider>
	);
}

export function useShell(): ShellState {
	const ctx = useContext(ShellContext);
	if (!ctx) throw new Error("useShell must be used inside <ShellProvider>");
	return ctx;
}

/** "⌘" on Apple platforms, "Ctrl" elsewhere. */
export const modKey =
	typeof navigator !== "undefined" &&
	/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)
		? "⌘"
		: "Ctrl";
