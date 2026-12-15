import type * as React from "react";
import { Card } from "#/components/ui/card";

/** A settings block: what it is on the left, the controls on the right. */
export function SettingsSection({
	title,
	description,
	children,
	aside,
}: {
	title: React.ReactNode;
	description?: React.ReactNode;
	children: React.ReactNode;
	aside?: React.ReactNode;
}) {
	return (
		<section className="grid gap-4 border-t border-border pt-6 first:border-t-0 first:pt-0 md:grid-cols-[minmax(0,16rem)_minmax(0,1fr)] md:gap-8">
			<div className="flex flex-col gap-1">
				<div className="flex items-center gap-2">
					<h2 className="text-sm font-semibold text-fg">{title}</h2>
					{aside}
				</div>
				{description ? (
					<p className="text-sm text-fg-muted">{description}</p>
				) : null}
			</div>
			<Card className="p-4">{children}</Card>
		</section>
	);
}
