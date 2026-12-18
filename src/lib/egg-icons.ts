// Bundled from https://github.com/devicons/devicon/tree/master/icons

import type { EggIcon } from "#/api/generated/types.gen";
import mariadb from "#/assets/database-icons/mariadb.svg";
import postgresql from "#/assets/database-icons/postgresql.svg";
import redis from "#/assets/database-icons/redis.svg";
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
 * The built-in icons an admin can pick for an egg, in the order the picker shows them. The keys
 * are the backend's `EggIcon` values; the labels are product names, so they aren't translated.
 */
export const eggIcons: Record<EggIcon, { src: string; label: string }> = {
	minecraft: { src: minecraft, label: "Minecraft" },
	cs2: { src: cs2, label: "Counter-Strike 2" },
	rust: { src: rust, label: "Rust" },
	ark: { src: ark, label: "ARK: Survival Evolved" },
	gmod: { src: gmod, label: "Garry's Mod" },
	insurgency: { src: insurgency, label: "Insurgency" },
	tf2: { src: tf2, label: "Team Fortress 2" },
	teamspeak: { src: teamspeak, label: "TeamSpeak" },
	mumble: { src: mumble, label: "Mumble" },
	postgresql: { src: postgresql, label: "PostgreSQL" },
	mariadb: { src: mariadb, label: "MariaDB" },
	redis: { src: redis, label: "Redis" },
};

/** The image for an egg's icon, if it has one the panel knows. */
export function eggIconUrl(icon: EggIcon | null | undefined): string | null {
	return icon ? (eggIcons[icon]?.src ?? null) : null;
}

/** The monochrome seal needs a light silhouette on dark surfaces. */
export function eggIconClass(icon: EggIcon | null | undefined) {
	return icon === "mariadb" ? "dark:brightness-0 dark:invert" : undefined;
}
