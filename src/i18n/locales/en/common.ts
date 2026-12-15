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
		admin: "Admin",
		adminOverview: "Overview",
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
		system: "System",
		toggle: "Toggle theme",
	},
	user: {
		placeholderName: "Signed-in user",
		placeholderEmail: "Not connected to the API yet",
		account: "Account settings",
		signOut: "Sign out",
	},
	command: {
		placeholder: "Type a command or search…",
		empty: "No results.",
		navigation: "Go to",
		preferences: "Preferences",
		switchTheme: "Switch to {{theme}} theme",
		title: "Command menu",
	},
	servers: {
		title: "Servers",
		description: "Servers you own or have been added to.",
		emptyTitle: "No servers yet",
		emptyBody:
			"When an administrator creates a server for you, or you are added as a subuser, it will show up here.",
		emptyAdmin: "Create a server",
	},
	account: {
		title: "Account",
		description: "Your profile, password, two-factor authentication and keys.",
	},
	admin: {
		title: "Admin",
		description: "Manage nodes, servers, users and eggs across the panel.",
	},
	placeholder: {
		comingSoon:
			"This page is wired into the shell and will be built in a later phase.",
	},
	auth: {
		signInTitle: "Sign in",
		signInSubtitle: "Use your panel account to continue.",
		username: "Email or username",
		password: "Password",
		forgotPassword: "Forgot password?",
		remember: "Keep me signed in",
		submit: "Sign in",
		notConnected: "Sign-in is not connected to the API yet.",
	},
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
	},
} as const;
