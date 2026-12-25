import { expect, it, vi } from "vitest";
import { onUserSwitch } from "./user-switch";

it("hears about switches in other tabs, until it stops listening", () => {
	const heard = vi.fn();
	const stop = onUserSwitch(heard);
	const send = (key: string) =>
		window.dispatchEvent(new StorageEvent("storage", { key, newValue: "1" }));

	send("theme");
	expect(heard).not.toHaveBeenCalled();
	send("panel.user-switch");
	expect(heard).toHaveBeenCalledOnce();
	stop();
	send("panel.user-switch");
	expect(heard).toHaveBeenCalledOnce();
});
