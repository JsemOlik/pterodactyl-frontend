import { Check } from "lucide-react";
import { useTranslation } from "react-i18next";
import { THEMES, type ThemePreference, useTheme } from "#/lib/theme";
import { cn } from "#/lib/utils";
import { SettingsSection } from "./section";

/** The colours each preview is drawn in: page, card, text lines and accent. */
type Palette = { bg: string; surface: string; line: string; accent: string };

const palettes: Record<Exclude<ThemePreference, "system">, Palette> = {
	light: {
		bg: "oklch(0.975 0.003 255)",
		surface: "oklch(1 0 0)",
		line: "oklch(0.93 0.005 255)",
		accent: "oklch(0.53 0.2 262)",
	},
	dark: {
		bg: "oklch(0.165 0.005 255)",
		surface: "oklch(0.205 0.007 255)",
		line: "oklch(0.37 0.011 255)",
		accent: "oklch(0.6 0.2 262)",
	},
	classic: {
		bg: "oklch(0.366 0.027 246.8)",
		surface: "oklch(0.413 0.029 246.8)",
		line: "oklch(0.53 0.026 250.1)",
		accent: "oklch(0.55 0.188 259.8)",
	},
};

function Preview({ palette }: { palette: Palette }) {
	return (
		<div
			className="flex size-full flex-col gap-1.5 p-2.5"
			style={{ background: palette.bg }}
		>
			<div
				className="h-1.5 w-1/3 rounded-full"
				style={{ background: palette.line }}
			/>
			<div
				className="flex flex-1 flex-col gap-1.5 rounded-[3px] p-2"
				style={{ background: palette.surface }}
			>
				<div
					className="h-1.5 w-3/4 rounded-full"
					style={{ background: palette.line }}
				/>
				<div
					className="h-1.5 w-1/2 rounded-full"
					style={{ background: palette.line }}
				/>
				<div
					className="mt-auto h-2.5 w-8 rounded-[2px]"
					style={{ background: palette.accent }}
				/>
			</div>
		</div>
	);
}

/** System shows light and dark side by side, as it follows the device. */
function ThemePreview({ theme }: { theme: ThemePreference }) {
	if (theme !== "system") return <Preview palette={palettes[theme]} />;
	return (
		<div className="relative size-full">
			<Preview palette={palettes.light} />
			<div className="absolute inset-0 [clip-path:polygon(100%_0,100%_100%,0_100%)]">
				<Preview palette={palettes.dark} />
			</div>
		</div>
	);
}

/** The panel's colour theme in this browser: the admins' default, or one the user picks. */
export function AppearanceSection() {
	const { t } = useTranslation();
	const { choice, panelDefault, setTheme } = useTheme();
	const options: {
		key: string;
		value: ThemePreference | null;
		preview: ThemePreference;
		label: string;
		detail?: string;
	}[] = [
		{
			key: "default",
			value: null,
			preview: panelDefault,
			label: t("theme.panelDefault"),
			detail: t(`theme.${panelDefault}`),
		},
		...THEMES.map((value) => ({
			key: value,
			value,
			preview: value,
			label: t(`theme.${value}`),
		})),
	];
	return (
		<SettingsSection
			title={t("account.appearance.title")}
			description={t("account.appearance.description")}
		>
			<fieldset>
				<legend className="sr-only">{t("account.appearance.theme")}</legend>
				<div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
					{options.map(({ key, value, preview, label, detail }) => {
						const selected = choice === value;
						return (
							<label
								key={key}
								className="group flex cursor-pointer flex-col gap-2"
							>
								<input
									type="radio"
									name="theme"
									value={key}
									checked={selected}
									onChange={() => setTheme(value)}
									className="peer sr-only"
								/>
								<div
									className={cn(
										"relative aspect-[4/3] overflow-hidden rounded-lg border transition-[border-color,box-shadow] duration-150",
										"peer-focus-visible:ring-2 peer-focus-visible:ring-ring",
										selected
											? "border-accent ring-1 ring-accent"
											: "border-border-strong group-hover:border-fg-faint",
									)}
								>
									<ThemePreview theme={preview} />
									{selected ? (
										<span className="absolute top-1.5 right-1.5 flex size-4.5 items-center justify-center rounded-full bg-accent text-accent-fg">
											<Check className="size-3" strokeWidth={3} />
										</span>
									) : null}
								</div>
								<span className="flex flex-col">
									<span
										className={cn(
											"text-sm",
											selected ? "font-medium text-fg" : "text-fg-muted",
										)}
									>
										{label}
									</span>
									{detail ? (
										<span className="text-xs text-fg-subtle">{detail}</span>
									) : null}
								</span>
							</label>
						);
					})}
				</div>
			</fieldset>
		</SettingsSection>
	);
}
