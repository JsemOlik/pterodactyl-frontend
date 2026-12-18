import { useNavigate } from "@tanstack/react-router";
import { Bird, Building2, Monitor, Moon, Sun } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
	CommandDialog,
	CommandEmpty,
	CommandGroup,
	CommandInput,
	CommandItem,
	CommandList,
	CommandShortcut,
} from "#/components/ui/command-menu";
import { setTheme, type ThemePreference, useTheme } from "#/lib/theme";
import { useNavSections } from "./nav";
import { useShell } from "./shell-state";

const themeOptions: { value: ThemePreference; icon: typeof Sun }[] = [
	{ value: "light", icon: Sun },
	{ value: "dark", icon: Moon },
	{ value: "classic", icon: Bird },
	{ value: "system", icon: Monitor },
];

export function CommandPalette() {
	const { t } = useTranslation();
	const sections = useNavSections();
	const navigate = useNavigate();
	const { commandOpen, setCommandOpen } = useShell();
	const { choice } = useTheme();
	const themeLabels: Record<ThemePreference, string> = {
		light: t("theme.light"),
		dark: t("theme.dark"),
		classic: t("theme.classic"),
		system: t("theme.system"),
	};

	const run = (action: () => void) => {
		setCommandOpen(false);
		action();
	};

	return (
		<CommandDialog
			open={commandOpen}
			onOpenChange={setCommandOpen}
			title={t("command.title")}
		>
			<CommandInput placeholder={t("command.placeholder")} autoFocus />
			<CommandList>
				<CommandEmpty>{t("command.empty")}</CommandEmpty>
				<CommandGroup heading={t("command.navigation")}>
					{sections.flatMap((section) =>
						section.items.map((item) => {
							const label = `${section.label(t)} / ${item.label(t)}`;
							return (
								<CommandItem
									key={item.id}
									value={label}
									onSelect={() => run(() => navigate({ to: item.to }))}
								>
									<item.icon />
									<span className="text-fg-muted">{section.label(t)}</span>
									<span className="text-fg-faint" aria-hidden>
										/
									</span>
									<span>{item.label(t)}</span>
								</CommandItem>
							);
						}),
					)}
				</CommandGroup>
				<CommandGroup heading={t("command.preferences")}>
					{themeOptions.map(({ value, icon: Icon }) => (
						<CommandItem
							key={value}
							value={t("command.switchTheme", { theme: themeLabels[value] })}
							onSelect={() => run(() => setTheme(value))}
						>
							<Icon />
							{t("command.switchTheme", {
								theme: themeLabels[value].toLowerCase(),
							})}
							{choice === value ? <CommandShortcut>✓</CommandShortcut> : null}
						</CommandItem>
					))}
					<CommandItem
						value={t("command.usePanelTheme")}
						onSelect={() => run(() => setTheme(null))}
					>
						<Building2 />
						{t("command.usePanelTheme")}
						{choice === null ? <CommandShortcut>✓</CommandShortcut> : null}
					</CommandItem>
				</CommandGroup>
			</CommandList>
		</CommandDialog>
	);
}
