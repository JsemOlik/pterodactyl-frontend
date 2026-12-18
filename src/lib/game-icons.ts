import ark from "#/assets/game-icons/ark.png";
import cs2 from "#/assets/game-icons/cs2.png";
import gmod from "#/assets/game-icons/gmod.png";
import insurgency from "#/assets/game-icons/insurgency.png";
import minecraft from "#/assets/game-icons/minecraft.png";
import mumble from "#/assets/game-icons/mumble.png";
import rust from "#/assets/game-icons/rust.png";
import teamspeak from "#/assets/game-icons/teamspeak.svg";
import tf2 from "#/assets/game-icons/tf2.png";

/** Egg names, as eggs from the panel and the community name them, mapped to their game's icon. First match wins. */
const games: [RegExp, string][] = [
	[/counter[\s-]*strike|\bcs\s*:?\s*(2|go)\b|\bcs2\b|\bcsgo\b/i, cs2],
	[/garry'?s\s*mod|\bgmod\b/i, gmod],
	[/team\s*fortress|\btf2\b/i, tf2],
	[/\binsurgency\b/i, insurgency],
	[/\bark\b/i, ark],
	[/\brust\b/i, rust],
	[/team\s*speak|\bts3\b/i, teamspeak],
	[/\bmumble\b/i, mumble],
	[
		/minecraft|\b(paper|purpur|pufferfish|folia|spigot|bukkit|bungee\s*cord|waterfall|velocity|forge|neoforge|fabric|quilt|sponge|nukkit|pocketmine|bedrock|geyser)\b/i,
		minecraft,
	],
];

/**
 * A bundled icon for the server's game, from its egg's name. Minecraft eggs are also recognised by their
 * `eula` feature, whatever they're called.
 */
export function gameIcon(
	egg: string,
	features: readonly string[] = [],
): string | null {
	for (const [pattern, icon] of games) {
		if (pattern.test(egg)) return icon;
	}
	return features.includes("eula") ? minecraft : null;
}
