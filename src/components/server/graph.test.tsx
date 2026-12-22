import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { Graph } from "./graph";

it("marks only the hovered point, also where two lines meet", () => {
	const errors = vi.spyOn(console, "error").mockImplementation(() => {});
	const points = [0, 25, 50, 75, 100].map((x) => ({
		x,
		// The average and the peak are the same.
		values: [x, x],
		label: `at ${x}`,
	}));
	const { container } = render(
		<Graph
			title="CPU"
			points={points}
			series={[
				{ name: "Average", color: "blue" },
				{ name: "Peak", color: "blue", faint: true },
			]}
			max={100}
			format={String}
			empty="Nothing"
			reach={15}
		/>,
	);
	const plot = screen.getByRole("img");
	plot.getBoundingClientRect = () => new DOMRect(0, 0, 100, 100);

	for (const x of [0, 25, 50, 75, 100, 50]) {
		fireEvent.pointerMove(plot, { clientX: x });
		expect(container.querySelectorAll(".size-2\\.5")).toHaveLength(2);
	}
	expect(screen.getByText("at 50")).toBeTruthy();
	expect(errors).not.toHaveBeenCalled();
	errors.mockRestore();
});
