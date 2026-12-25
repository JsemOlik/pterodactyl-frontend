import { Link } from "@tanstack/react-router";
import {
	Bird,
	Building2,
	LogOut,
	Menu,
	Monitor,
	Moon,
	Search,
	Sun,
	UserRound,
} from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useAccount } from "#/api/use-account";
import { usePanelName } from "#/api/use-panel-name";
import { useSignOut } from "#/api/use-sign-out";
import { ConfirmDialog } from "#/components/confirm-dialog";
import { Button } from "#/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuGroup,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuRadioGroup,
	DropdownMenuRadioItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "#/components/ui/dropdown-menu";
import { Kbd } from "#/components/ui/kbd";
import { Tooltip } from "#/components/ui/tooltip";
import { UploadPanel } from "#/components/uploads/upload-panel";
import { useUploadQueue } from "#/components/uploads/uploads-provider";
import { UserAvatar } from "#/components/user-avatar";
import { type ThemePreference, useTheme } from "#/lib/theme";
import { totals } from "#/lib/uploads/queue";
import { LogoMark } from "./logo";
import { modKey, useShell } from "./shell-state";

function CommandTrigger() {
	const { t } = useTranslation();
	const { setCommandOpen } = useShell();
	return (
		<button
			type="button"
			onClick={() => setCommandOpen(true)}
			aria-haspopup="dialog"
			aria-keyshortcuts="Meta+K Control+K"
			className="group flex h-8 w-full max-w-sm min-w-0 cursor-pointer items-center gap-2 rounded-md border border-border bg-surface px-2.5 text-sm text-fg-subtle shadow-xs transition-colors duration-100 hover:border-border-strong hover:text-fg-muted dark:bg-surface-raised"
		>
			<Search className="size-3.5 shrink-0" aria-hidden />
			<span className="truncate">{t("topbar.search")}</span>
			<span className="ml-auto hidden items-center gap-0.5 sm:flex" aria-hidden>
				<Kbd>{modKey}</Kbd>
				<Kbd>K</Kbd>
			</span>
		</button>
	);
}

const themeIcons = {
	light: Sun,
	dark: Moon,
	classic: Bird,
	system: Monitor,
} as const;

export function ThemeMenu() {
	const { t } = useTranslation();
	const { choice, resolvedTheme, setTheme } = useTheme();
	const Icon = resolvedTheme === "dark" ? Moon : Sun;
	return (
		<DropdownMenu>
			<Tooltip content={t("topbar.theme")}>
				<DropdownMenuTrigger
					render={
						<Button
							variant="ghost"
							size="icon"
							aria-label={t("theme.toggle")}
						/>
					}
				>
					<Icon />
				</DropdownMenuTrigger>
			</Tooltip>
			<DropdownMenuContent align="end" className="min-w-36">
				<DropdownMenuRadioGroup
					value={choice ?? "default"}
					onValueChange={(value) =>
						setTheme(value === "default" ? null : (value as ThemePreference))
					}
				>
					<DropdownMenuRadioItem value="default">
						<Building2 />
						{t("theme.panelDefault")}
					</DropdownMenuRadioItem>
					{(Object.keys(themeIcons) as ThemePreference[]).map((value) => {
						const ItemIcon = themeIcons[value];
						return (
							<DropdownMenuRadioItem key={value} value={value}>
								<ItemIcon />
								{t(`theme.${value}`)}
							</DropdownMenuRadioItem>
						);
					})}
				</DropdownMenuRadioGroup>
			</DropdownMenuContent>
		</DropdownMenu>
	);
}

function UserMenu() {
	const { t } = useTranslation();
	const account = useAccount();
	const signOut = useSignOut();
	const uploads = useUploadQueue();
	const [confirming, setConfirming] = useState(false);
	const leave = async () => {
		uploads.cancel();
		signOut();
	};
	return (
		<>
			<DropdownMenu>
				<DropdownMenuTrigger
					aria-label={t("topbar.userMenu")}
					className="inline-flex size-8 cursor-pointer items-center justify-center rounded-full outline-offset-2 hover:opacity-90"
				>
					<UserAvatar
						email={account.email}
						name={account.name || account.username}
						size={28}
						className="bg-gradient-to-br from-gray-300 to-gray-400 text-gray-900 dark:from-gray-600 dark:to-gray-700 dark:text-gray-50"
					/>
				</DropdownMenuTrigger>
				<DropdownMenuContent align="end" className="min-w-56">
					<DropdownMenuGroup>
						<DropdownMenuLabel className="flex flex-col gap-0.5 pb-1.5">
							<span className="text-sm font-medium text-fg">
								{account.name || account.username}
							</span>
							<span className="truncate">{account.email}</span>
						</DropdownMenuLabel>
					</DropdownMenuGroup>
					<DropdownMenuSeparator />
					<DropdownMenuItem render={<Link to="/account" />}>
						<UserRound />
						{t("user.account")}
					</DropdownMenuItem>
					<DropdownMenuSeparator />
					<DropdownMenuItem
						onClick={() => {
							if (totals(uploads.snapshot().entries).pending)
								setConfirming(true);
							else void leave();
						}}
					>
						<LogOut />
						{t("user.signOut")}
					</DropdownMenuItem>
				</DropdownMenuContent>
			</DropdownMenu>
			<ConfirmDialog
				open={confirming}
				onOpenChange={setConfirming}
				title={t("server.files.signOutUploadsTitle")}
				description={t("server.files.signOutUploads")}
				confirmLabel={t("user.signOut")}
				onConfirm={leave}
			/>
		</>
	);
}

export function TopBar() {
	const { t } = useTranslation();
	const panelName = usePanelName();
	const { setMobileNavOpen } = useShell();
	return (
		<header className="sticky top-(--banner) z-30 flex h-12 shrink-0 items-center gap-2 border-b border-border bg-bg/85 px-3 backdrop-blur-md sm:px-4">
			<Button
				variant="ghost"
				size="icon"
				className="md:hidden"
				aria-label={t("nav.openMenu")}
				onClick={() => setMobileNavOpen(true)}
			>
				<Menu />
			</Button>
			<Link to="/" className="md:hidden" aria-label={panelName}>
				<LogoMark />
			</Link>
			<div className="flex min-w-0 flex-1 justify-center md:justify-start">
				<CommandTrigger />
			</div>
			<div className="flex items-center gap-1">
				<UploadPanel />
				<ThemeMenu />
				<UserMenu />
			</div>
		</header>
	);
}
