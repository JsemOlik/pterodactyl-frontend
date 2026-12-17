/** A single server's pages, as its owner (or a subuser) sees them. */
export const server = {
	back: "Servers",
	tabs: {
		console: "Console",
		files: "Files",
		users: "Users",
		startup: "Startup",
		network: "Network",
		settings: "Settings",
	},
	state: {
		running: "Running",
		starting: "Starting",
		stopping: "Stopping",
		offline: "Offline",
		unknown: "Connecting",
	},
	power: {
		start: "Start",
		restart: "Restart",
		stop: "Stop",
		kill: "Kill",
	},
	notice: {
		installing: {
			badge: "Installing",
			title: "This server is being installed",
			body: "Most of its pages open once the install finishes.",
		},
		install_failed: {
			badge: "Install failed",
			title: "This server's install failed",
			body: "Ask an administrator to look at the install log and reinstall it.",
		},
		reinstall_failed: {
			badge: "Reinstall failed",
			title: "This server's reinstall failed",
			body: "Ask an administrator to look at the install log, or try reinstalling again.",
		},
		suspended: {
			badge: "Suspended",
			title: "This server is suspended",
			body: "It can't be started or changed until an administrator unsuspends it.",
		},
		restoring_backup: {
			badge: "Restoring",
			title: "A backup is being restored",
			body: "The server is available again once the restore finishes.",
		},
		maintenance: {
			badge: "Maintenance",
			title: "This server's node is under maintenance",
			body: "The server can't be managed until the maintenance is over.",
		},
	},
	console: {
		output: "Console output",
		command: "Command",
		commandPlaceholder: "Type a command…",
		commandOffline: "Start the server to send commands",
		connecting: "Connecting to the server…",
		reconnecting: "Lost the connection to the server. Reconnecting…",
		failed: "Couldn't connect to the server.",
		failedBecause: "Couldn't connect to the server: {{error}}",
	},
	users: {
		title: "Users",
		body: "People you let use this server, and what each of them can do.",
		add: "Add user",
		addTitle: "Add a user",
		addBody:
			"Choose what they can do. Someone without an account gets an email to set a password.",
		back: "Users",
		email: "Email",
		emailHint: "If they don't have an account yet, one is made for them.",
		permissions: "Permissions",
		permissionsHint: "The console connection is always included.",
		permissionsHintSubuser:
			"You can only give permissions you have yourself. The console connection is always included.",
		permissionsReadOnly:
			"You can see this user's permissions but not change them.",
		selectAll: "Select all",
		selectNone: "Select none",
		added: "Added {{email}}.",
		saved: "Permissions saved.",
		you: "You",
		twoFactor: "2FA",
		permissionCount_one: "{{count}} permission",
		permissionCount_other: "{{count}} permissions",
		emptyTitle: "No other users yet",
		emptyBody:
			"Add someone to let them use this server with the permissions you pick.",
		openNamed: "Open {{name}}",
		removeNamed: "Remove {{name}}",
		remove: "Remove",
		removeTitle: "Remove {{name}}?",
		removeBody:
			"They lose access right away, and their open console and SFTP sessions are closed.",
		removed: "User removed.",
		notFound: "This user doesn't have access to this server.",
		groups: {
			control: {
				title: "Console and power",
				description: "Run commands and start or stop the server.",
				console: {
					label: "Send commands",
					description: "Type commands into the server console.",
				},
				start: {
					label: "Start",
					description: "Start the server when it's offline.",
				},
				stop: {
					label: "Stop",
					description: "Stop the server, or kill it while it's stopping.",
				},
				restart: {
					label: "Restart",
					description: "Restart the server.",
				},
			},
			user: {
				title: "Users",
				description: "Manage who else can use this server.",
				create: {
					label: "Add users",
					description: "Invite people. They can only get permissions you have.",
				},
				read: {
					label: "See users",
					description: "See who has access and what they can do.",
				},
				update: {
					label: "Change permissions",
					description: "Change what other users can do.",
				},
				delete: {
					label: "Remove users",
					description: "Take away someone's access.",
				},
			},
			file: {
				title: "Files",
				description: "Work with the server's files.",
				create: {
					label: "Create",
					description: "Create files and folders, and upload.",
				},
				read: {
					label: "Browse",
					description: "List files and folders.",
				},
				"read-content": {
					label: "Open and download",
					description: "Read files' contents and download them.",
				},
				update: {
					label: "Edit",
					description: "Change files, rename, move and set permissions.",
				},
				delete: {
					label: "Delete",
					description: "Delete files and folders.",
				},
				archive: {
					label: "Archives",
					description: "Compress files and extract archives.",
				},
				sftp: {
					label: "SFTP",
					description:
						"Sign in over SFTP. What they can do there follows the permissions above.",
				},
			},
			backup: {
				title: "Backups",
				description: "Make and restore backups.",
				create: {
					label: "Create",
					description: "Make new backups.",
				},
				read: {
					label: "See",
					description: "See the list of backups.",
				},
				delete: {
					label: "Delete",
					description: "Delete backups.",
				},
				download: {
					label: "Download",
					description: "Download backups.",
				},
				restore: {
					label: "Restore",
					description: "Restore a backup, replacing the server's files.",
				},
			},
			allocation: {
				title: "Network",
				description: "The server's IP addresses and ports.",
				read: {
					label: "See",
					description: "See the server's addresses and ports.",
				},
				create: {
					label: "Add",
					description: "Add ports, up to the server's limit.",
				},
				update: {
					label: "Change",
					description: "Change notes and the primary address.",
				},
				delete: {
					label: "Remove",
					description: "Remove ports.",
				},
			},
			startup: {
				title: "Startup",
				description: "How the server starts.",
				read: {
					label: "See",
					description: "See the startup command and variables.",
				},
				update: {
					label: "Change variables",
					description: "Change the startup variables.",
				},
				"docker-image": {
					label: "Change image",
					description: "Pick another of the egg's Docker images.",
				},
			},
			database: {
				title: "Databases",
				description: "The server's databases.",
				create: {
					label: "Create",
					description: "Create databases.",
				},
				read: {
					label: "See",
					description: "See the server's databases.",
				},
				update: {
					label: "Rotate passwords",
					description: "Reset database passwords.",
				},
				delete: {
					label: "Delete",
					description: "Delete databases.",
				},
				view_password: {
					label: "See passwords",
					description: "See database passwords.",
				},
			},
			schedule: {
				title: "Schedules",
				description: "Tasks that run on a schedule.",
				create: {
					label: "Create",
					description: "Create schedules.",
				},
				read: {
					label: "See",
					description: "See schedules and their tasks.",
				},
				update: {
					label: "Change",
					description: "Change schedules and their tasks.",
				},
				delete: {
					label: "Delete",
					description: "Delete schedules.",
				},
			},
			settings: {
				title: "Settings",
				description: "The server's settings.",
				rename: {
					label: "Rename",
					description: "Change the server's name and description.",
				},
				reinstall: {
					label: "Reinstall",
					description: "Run the egg's install script again.",
				},
			},
			activity: {
				title: "Activity",
				description: "What's been done on this server.",
				read: {
					label: "See activity",
					description: "See the server's activity log.",
				},
			},
		},
	},
	files: {
		location: "Folder",
		root: "Server root",
		name: "Name",
		size: "Size",
		modified: "Modified",
		actions: "Actions",
		actionsFor: "Actions for {{name}}",
		select: "Select {{name}}",
		selectAll: "Select all",
		selected_one: "{{count}} selected",
		selected_other: "{{count}} selected",
		clearSelection: "Clear",
		empty: "This folder is empty.",
		missing: "This folder doesn't exist.",
		backToRoot: "Go to the server root",
		back: "Files",
		newFolder: "New folder",
		folderName: "Folder name",
		create: "Create",
		newFile: "New file",
		fileName: "File name",
		fileNameHint: "Saved in {{dir}}.",
		badFileName: "Enter a name without slashes.",
		upload: "Upload",
		uploading: "Uploading…",
		uploaded_one: "Uploaded {{count}} file.",
		uploaded_other: "Uploaded {{count}} files.",
		uploadFailed: "Upload failed: {{error}}",
		dropToUpload: "Drop to upload to {{dir}}",
		pull: "From URL",
		pullTitle: "Download from a URL",
		pullBody:
			"The server's node downloads the file into {{dir}}. Addresses on private networks aren't allowed.",
		pullUrl: "URL",
		badUrl: "Enter a full http:// or https:// address.",
		pulling:
			"Downloading in the background. It'll show up here when it's done.",
		rename: "Rename",
		renameOrMove: "Rename or move",
		renameTitle: "Rename {{name}}",
		newName: "New name",
		renameHint:
			"Include a folder to move it, like old/{{name}} or ../{{name}}.",
		renamed: "Renamed.",
		copy: "Make a copy",
		copied: "Copied.",
		download: "Download",
		permissions: "Permissions",
		chmodTitle: "Permissions for {{name}}",
		mode: "Mode",
		modeHint: "Octal, like 644 for files or 755 for folders and scripts.",
		badMode: "Use three or four digits from 0 to 7, like 644.",
		chmodSaved: "Permissions changed.",
		compress: "Compress",
		compressed: "Created {{name}}.",
		extract: "Extract here",
		extracted: "Extracted.",
		deleteOne: "Delete {{name}}?",
		deleteMany_one: "Delete {{count}} item?",
		deleteMany_other: "Delete {{count}} items?",
		deleteBody:
			"Folders are deleted with everything in them. This can't be undone.",
		deleted: "Deleted.",
		contents: "File contents",
		unsaved: "Unsaved",
		saved: "Saved {{name}}.",
		readOnly: "You can read this file but not change it.",
		tooLarge:
			"{{name}} is too big to open in the editor. Download it to see it.",
		fileMissing: "{{name}} doesn't exist anymore.",
		leaveTitle: "Leave without saving?",
		leaveBody: "Your changes to this file will be lost.",
		leave: "Leave",
	},
	eula: {
		title: "Accept the Minecraft EULA?",
		body: "This server won't start until the Minecraft End User License Agreement is accepted. Accepting saves eula=true in eula.txt and starts the server.",
		notAllowed:
			"This server won't start until the Minecraft End User License Agreement is accepted. Your account can't change files or start the server, so ask the server's owner.",
		read: "Read the EULA",
		accept: "I accept the EULA",
		accepted: "EULA accepted. Starting the server…",
	},
	stats: {
		uptime: "Uptime",
		cpu: "CPU",
		memory: "Memory",
		disk: "Disk",
		network: "Network",
		unlimited: "Unlimited",
	},
	startup: {
		command: "Startup command",
		commandBody:
			"What runs when the server starts, with its variables filled in.",
		image: "Docker image",
		imageHint:
			"The runtime the server starts in. Takes effect on the next start.",
		imageFixed:
			"An administrator chose this image, so it can't be changed here.",
		imageOnly: "This server's egg comes with only this image.",
		imageSaved: "Docker image changed. Restart the server to use it.",
		variables: "Variables",
		variablesBody:
			"Settings the server's egg reads when it starts. Each saves when you leave the field.",
		noVariables: "This server has no variables.",
		readOnly: "Read-only",
		variableSaved: "{{name}} saved.",
	},
	network: {
		title: "Ports",
		body: "The ports this server listens on. Players connect to the primary one.",
		usage: "{{used}} of {{limit}} ports in use",
		add: "Add port",
		added: "Port added.",
		primary: "Primary",
		makePrimary: "Make primary",
		madePrimary: "{{address}} is now the primary port.",
		remove: "Remove",
		removed: "Port removed.",
		removeTitle: "Remove {{address}}?",
		removeBody: "The server stops listening on it the next time it starts.",
		notesFor: "Notes for {{address}}",
		notesPlaceholder: "Add a note",
		notesSaved: "Notes saved.",
	},
	settings: {
		details: "Details",
		detailsBody: "What the server is called on your server list.",
		name: "Name",
		description: "Description",
		renamed: "Server renamed.",
		sftp: "SFTP",
		sftpBody: "Connect an SFTP client to manage the server's files.",
		sftpAddress: "Address",
		sftpUsername: "Username",
		sftpPassword: "Your password is the one you sign in to the panel with.",
		reinstall: "Reinstall server",
		reinstallBody:
			"Stops the server and runs its install script again. Files are kept, but the script may overwrite some.",
		reinstallConfirmTitle: "Reinstall this server?",
		reinstallConfirmBody:
			"The server stops, and the install script runs again. Some files may be overwritten.",
		reinstalling: "Reinstalling. The server is back once the install finishes.",
	},
};
