import { describe, expect, it } from "vitest";
import type { AddonUpdate, MyServer } from "#/api/generated/types.gen";
import {
	canUpdateModpack,
	countUpdates,
	eachLimited,
	updatable,
} from "./updates";

const addon = (name: string, needs: string[] = []) =>
	({ name, needs }) as AddonUpdate;
const server = (...permissions: string[]) => ({ permissions }) as MyServer;

describe("updates", () => {
	it("leaves out what needs something else first", () => {
		const addons = [addon("a"), addon("b", ["Library"])];
		expect(updatable({ server: server("*"), addons })).toEqual([addons[0]]);
	});

	it("leaves out servers that can't be changed", () => {
		const addons = [addon("a")];
		expect(
			updatable({ server: server("file.create", "file.update"), addons }),
		).toEqual([]);
		expect(
			updatable({ server: server("*"), unavailable: "Suspended", addons }),
		).toEqual([]);
		expect(
			canUpdateModpack({
				server: server("file.create", "file.update", "file.delete"),
			}),
		).toBe(false);
	});

	it("counts modpacks too", () => {
		const modpack = { name: "Pack" } as never;
		expect(
			countUpdates([{ addons: [addon("a")], modpack }, { addons: [] }]),
		).toBe(2);
	});

	it("runs a few at a time", async () => {
		let running = 0;
		let most = 0;
		const done: number[] = [];
		await eachLimited([1, 2, 3, 4, 5], 2, async (item) => {
			most = Math.max(most, ++running);
			await Promise.resolve();
			running--;
			done.push(item);
		});
		expect(most).toBe(2);
		expect(done.sort()).toEqual([1, 2, 3, 4, 5]);
	});
});
