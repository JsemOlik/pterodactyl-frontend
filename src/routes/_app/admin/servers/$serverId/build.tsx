import { useMutation, useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
	listAllocationsOptions,
	updateServerBuildMutation,
} from "#/api/generated/@tanstack/react-query.gen";
import type { ServerResource } from "#/api/generated/types.gen";
import { SettingsSection } from "#/components/account/section";
import { LimitFields, type Limits } from "#/components/admin/server-fields";
import { useSavedServer } from "#/components/admin/server-hooks";
import { useServerErrors } from "#/components/form/field";
import { Badge } from "#/components/ui/badge";
import { Button } from "#/components/ui/button";
import { Checkbox } from "#/components/ui/checkbox";
import { cn } from "#/lib/utils";
import { useServer } from "./route";

export const Route = createFileRoute("/_app/admin/servers/$serverId/build")({
	component: () => {
		const server = useServer();
		return <BuildForm key={server.updated_at} server={server} />;
	},
});

const limitsOf = (server: ServerResource): Limits => ({
	memory: server.memory,
	swap: server.swap,
	disk: server.disk,
	io: server.io,
	cpu: server.cpu,
	threads: server.threads ?? "",
	oom_disabled: server.oom_disabled,
	allocation_limit: server.allocation_limit,
	database_limit: server.database_limit,
	backup_limit: server.backup_limit,
});

function BuildForm({ server }: { server: ServerResource }) {
	const { t } = useTranslation();
	const update = useMutation(updateServerBuildMutation());
	const saved = useSavedServer();
	const errors = useServerErrors();
	const [limits, setLimits] = useState(() => limitsOf(server));
	const initialPrimary =
		server.allocations.find((allocation) => allocation.primary)?.id ?? 0;
	const [primary, setPrimary] = useState(initialPrimary);
	const [removed, setRemoved] = useState<Set<number>>(new Set());
	const [added, setAdded] = useState<Set<number>>(new Set());
	const { data: free = [] } = useQuery({
		...listAllocationsOptions({
			path: { node: server.node.id },
			query: { assigned: false, per_page: 100 },
		}),
		select: (result) => result.data,
	});

	const toggle =
		(
			set: (update: (current: Set<number>) => Set<number>) => void,
			id: number,
		) =>
		(on: boolean) =>
			set((current) => {
				const next = new Set(current);
				if (on) next.add(id);
				else next.delete(id);
				return next;
			});
	const allocationErrors = Object.entries(errors.errors)
		.filter(
			([key]) =>
				key === "allocation_id" ||
				key.startsWith("add_allocation_ids") ||
				key.startsWith("remove_allocation_ids"),
		)
		.flatMap(([, messages]) => messages);

	return (
		<form
			noValidate
			className="flex flex-col gap-6"
			onSubmit={async (event) => {
				event.preventDefault();
				errors.clear();
				try {
					await saved(
						await update.mutateAsync({
							path: { server: server.id },
							body: {
								...limits,
								threads: limits.threads || null,
								allocation_id: primary,
								add_allocation_ids: [...added],
								remove_allocation_ids: [...removed],
							},
						}),
					);
				} catch (error) {
					if (!errors.capture(error)) throw error;
				}
			}}
		>
			<SettingsSection
				title={t("admin.serverForm.limits")}
				description={t("admin.server.limitsBody")}
			>
				<LimitFields
					limits={limits}
					error={errors.message}
					onChange={(key, value) => {
						setLimits((current) => ({ ...current, [key]: value }));
						errors.clear(key);
					}}
				/>
			</SettingsSection>

			<SettingsSection
				title={t("admin.server.allocations")}
				description={t("admin.server.allocationsBody")}
			>
				<div className="flex flex-col gap-4">
					<ul className="flex flex-col divide-y divide-border rounded-lg border border-border">
						{server.allocations.map((allocation) => {
							const address = `${allocation.ip_alias ?? allocation.ip}:${allocation.port}`;
							const isPrimary = allocation.id === primary;
							const isRemoved = removed.has(allocation.id);
							return (
								<li
									key={allocation.id}
									className="flex items-center justify-between gap-3 px-3 py-2"
								>
									<span
										className={cn(
											"font-mono text-sm",
											isRemoved && "text-fg-subtle line-through",
										)}
									>
										{address}
									</span>
									<span className="flex items-center gap-2">
										{isPrimary ? (
											<Badge variant="accent">
												{t("admin.server.primary")}
											</Badge>
										) : (
											<>
												<Button
													type="button"
													variant="ghost"
													size="sm"
													disabled={isRemoved}
													onClick={() => setPrimary(allocation.id)}
												>
													{t("admin.server.makePrimary")}
												</Button>
												<Button
													type="button"
													variant="ghost"
													size="sm"
													aria-pressed={isRemoved}
													onClick={() =>
														toggle(setRemoved, allocation.id)(!isRemoved)
													}
												>
													{isRemoved
														? t("admin.server.keep")
														: t("admin.server.remove")}
												</Button>
											</>
										)}
									</span>
								</li>
							);
						})}
					</ul>
					{free.length > 0 ? (
						<fieldset className="flex flex-col gap-2">
							<legend className="mb-1.5 text-sm font-medium text-fg">
								{t("admin.server.addAllocations")}
							</legend>
							<div className="flex flex-wrap gap-x-4 gap-y-2">
								{free.map((allocation) => {
									const address = `${allocation.ip_alias ?? allocation.ip}:${allocation.port}`;
									return (
										// biome-ignore lint/a11y/noLabelWithoutControl: the Checkbox inside is the control.
										<label
											key={allocation.id}
											className="flex items-center gap-2 font-mono text-xs"
										>
											<Checkbox
												aria-label={address}
												checked={added.has(allocation.id)}
												onCheckedChange={(on) => {
													toggle(setAdded, allocation.id)(on);
													if (!on && primary === allocation.id)
														setPrimary(initialPrimary);
												}}
											/>
											{address}
											{added.has(allocation.id) && primary !== allocation.id ? (
												<button
													type="button"
													className="font-sans text-accent hover:underline"
													onClick={() => setPrimary(allocation.id)}
												>
													{t("admin.server.makePrimary")}
												</button>
											) : primary === allocation.id ? (
												<Badge variant="accent">
													{t("admin.server.primary")}
												</Badge>
											) : null}
										</label>
									);
								})}
							</div>
						</fieldset>
					) : (
						<p className="text-xs text-fg-subtle">
							{t("admin.server.noFreeAllocations")}
						</p>
					)}
					{allocationErrors.length > 0 ? (
						<p role="alert" className="text-xs text-danger">
							{allocationErrors[0]}
						</p>
					) : null}
				</div>
			</SettingsSection>

			<div className="flex justify-end">
				<Button type="submit" variant="primary" disabled={update.isPending}>
					{t("common.save")}
				</Button>
			</div>
		</form>
	);
}
