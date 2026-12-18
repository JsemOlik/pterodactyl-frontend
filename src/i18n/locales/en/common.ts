import { account } from "./account";
import { admin } from "./admin";
import { auth } from "./auth";
import { server } from "./server";

// Shell and shared strings. Keys are grouped by where they appear.
export const common = {
	app: {
		name: "Pterodactyl",
	},
	nav: {
		servers: "Servers",
		allServers: "All servers",
		account: "Account",
		accountOverview: "Overview",
		accountSecurity: "Security",
		accountSshKeys: "SSH keys",
		accountApiKeys: "API keys",
		accountActivity: "Activity",
		admin: "Admin",
		adminOverview: "Overview",
		adminLocations: "Locations",
		adminUsers: "Users",
		adminServers: "Servers",
		adminNodes: "Nodes",
		adminEggs: "Eggs",
		adminTags: "Tags",
		adminMounts: "Mounts",
		adminDatabaseHosts: "Database hosts",
		adminRoles: "Roles",
		adminApplicationKeys: "Application keys",
		adminSettings: "Settings",
		collapse: "Collapse sidebar",
		expand: "Expand sidebar",
		openMenu: "Open menu",
		mainNavigation: "Main navigation",
	},
	topbar: {
		search: "Search or jump to…",
		theme: "Theme",
		userMenu: "Account menu",
	},
	theme: {
		light: "Light",
		dark: "Dark",
		classic: "Classic Pterodactyl",
		system: "System",
		panelDefault: "Panel default",
		toggle: "Toggle theme",
	},
	user: {
		account: "Account settings",
		signOut: "Sign out",
	},
	command: {
		placeholder: "Type a command or search…",
		empty: "No results.",
		navigation: "Go to",
		preferences: "Preferences",
		switchTheme: "Switch to {{theme}} theme",
		usePanelTheme: "Use the panel's default theme",
		title: "Command menu",
	},
	servers: {
		title: "Servers",
		description: "Servers you own or have been added to.",
		emptyTitle: "No servers yet",
		emptyBody:
			"When an administrator creates a server for you, or you are added as a subuser, it will show up here.",
		emptyAllBody: "No servers exist yet. Create one from the admin area.",
		noResults: "No servers match.",
		unavailable: "Unavailable",
		scope: "Which servers to show",
		scopes: {
			mine: "Mine",
			all: "All servers",
		},
	},
	server,
	account,
	admin,
	placeholder: {
		comingSoon:
			"This page is wired into the shell and will be built in a later phase.",
	},
	auth,
	errors: {
		notFoundCode: "404",
		notFoundTitle: "Page not found",
		notFoundBody: "The address may be mistyped, or the page has moved.",
		goHome: "Go to servers",
		errorTitle: "Something went wrong",
		errorBody:
			"The page hit an unexpected error. Try again, or reload if it keeps happening.",
		retry: "Try again",
		reload: "Reload page",
		details: "Error details",
	},
	common: {
		cancel: "Cancel",
		close: "Close",
		comingSoon: "Coming soon",
		save: "Save",
		copy: "Copy",
		copied: "Copied",
		delete: "Delete",
		continue: "Continue",
		never: "Never",
		edit: "Edit",
		yes: "Yes",
		no: "No",
	},
} as const;
