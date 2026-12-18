import type { EggIcon } from "#/api/generated/types.gen";
import ark from "#/assets/game-icons/ark.png";
import cs2 from "#/assets/game-icons/cs2.png";
import gmod from "#/assets/game-icons/gmod.png";
import insurgency from "#/assets/game-icons/insurgency.png";
import minecraft from "#/assets/game-icons/minecraft.png";
import mumble from "#/assets/game-icons/mumble.png";
import rust from "#/assets/game-icons/rust.png";
import teamspeak from "#/assets/game-icons/teamspeak.svg";
import tf2 from "#/assets/game-icons/tf2.png";

/**
 * The built-in game icons an admin can pick for an egg, in the order the picker shows them. The keys
 * are the backend's `EggIcon` values; the labels are game names, so they aren't translated.
 */
export const gameIcons: Record<EggIcon, { src: string; label: string }> = {
	minecraft: { src: minecraft, label: "Minecraft" },
	cs2: { src: cs2, label: "Counter-Strike 2" },
	rust: { src: rust, label: "Rust" },
	ark: { src: ark, label: "ARK: Survival Evolved" },
	gmod: { src: gmod, label: "Garry's Mod" },
	insurgency: { src: insurgency, label: "Insurgency" },
	tf2: { src: tf2, label: "Team Fortress 2" },
	teamspeak: { src: teamspeak, label: "TeamSpeak" },
	mumble: { src: mumble, label: "Mumble" },
};

/** The image for an egg's icon, if it has one the panel knows. */
export function gameIconUrl(icon: EggIcon | null | undefined): string | null {
	return icon ? (gameIcons[icon]?.src ?? null) : null;
}
