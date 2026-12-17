import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
	listAllocationsOptions,
	listNodesOptions,
} from "#/api/generated/@tanstack/react-query.gen";
import type { ServerResource, StartTransfer } from "#/api/generated/types.gen";
import { FormField, useServerErrors } from "#/components/form/field";
import { Button } from "#/components/ui/button";
import { Checkbox } from "#/components/ui/checkbox";
import {
	Dialog,
	DialogBody,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "#/components/ui/dialog";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
} from "#/components/ui/select";

const address = (allocation: {
	ip: string;
	ip_alias?: string | null;
	port: number;
}) => `${allocation.ip_alias ?? allocation.ip}:${allocation.port}`;

/** Picks a node for the server and the free allocations it gets there. */
export function TransferDialog({
	server,
	onSubmit,
	onClose,
}: {
	server: ServerResource;
	onSubmit: (body: StartTransfer) => Promise<unknown>;
	onClose: () => void;
}) {
	const { t } = useTranslation();
	const [nodeId, setNodeId] = useState<number | null>(null);
	const [primary, setPrimary] = useState<number | null>(null);
	const [additional, setAdditional] = useState<Set<number>>(new Set());
	const [pending, setPending] = useState(false);
	const errors = useServerErrors();
	const { data: nodes = [] } = useQuery({
		...listNodesOptions({ query: { per_page: 100 } }),
		select: (page) => page.data.filter((node) => node.id !== server.node.id),
	});
	const { data: free = [], isFetching } = useQuery({
		...listAllocationsOptions({
			path: { node: nodeId ?? 0 },
			query: { assigned: false, per_page: 100 },
		}),
		enabled: nodeId !== null,
		select: (page) => page.data,
	});

	const nodeItems = nodes.map((node) => ({
		value: String(node.id),
		label: node.maintenance_mode
			? t("admin.transfer.inMaintenance", { name: node.name })
			: node.name,
		disabled: node.maintenance_mode,
	}));
	const allocationItems = free.map((allocation) => ({
		value: String(allocation.id),
		label: address(allocation),
	}));
	const extras = free.filter((allocation) => allocation.id !== primary);
	const additionalError = Object.entries(errors.errors).find(([field]) =>
		field.startsWith("additional_allocation_ids"),
	)?.[1][0];
	const otherAllocations = server.allocations.length - 1;

	return (
		<Dialog open onOpenChange={(open) => !open && onClose()}>
			<DialogContent className="sm:max-w-lg">
				<form
					noValidate
					onSubmit={async (event) => {
						event.preventDefault();
						if (nodeId === null || primary === null) return;
						setPending(true);
						try {
							await onSubmit({
								node_id: nodeId,
								allocation_id: primary,
								additional_allocation_ids: [...additional],
							});
							onClose();
						} catch (error) {
							// Anything but a validation error is already a toast.
							errors.capture(error);
						} finally {
							setPending(false);
						}
					}}
				>
					<DialogHeader>
						<DialogTitle>
							{t("admin.transfer.title", { name: server.name })}
						</DialogTitle>
						<DialogDescription>
							{t("admin.transfer.body", { node: server.node.name })}
						</DialogDescription>
					</DialogHeader>
					<DialogBody className="flex flex-col gap-4">
						<FormField
							label={t("admin.transfer.node")}
							htmlFor="node_id"
							error={errors.message("node_id")}
						>
							<Select
								items={nodeItems}
								value={nodeId === null ? null : String(nodeId)}
								onValueChange={(value) => {
									setNodeId(Number(value));
									setPrimary(null);
									setAdditional(new Set());
									errors.clear();
								}}
							>
								<SelectTrigger
									id="node_id"
									className="h-8"
									aria-invalid={errors.message("node_id") ? true : undefined}
								/>
								<SelectContent>
									{nodeItems.map((item) => (
										<SelectItem
											key={item.value}
											value={item.value}
											disabled={item.disabled}
										>
											{item.label}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</FormField>
						{nodes.length === 0 ? (
							<p className="text-sm text-fg-muted">
								{t("admin.transfer.noNodes")}
							</p>
						) : null}

						{nodeId !== null ? (
							free.length === 0 && !isFetching ? (
								<p className="text-sm text-fg-muted">
									{t("admin.transfer.noAllocations")}
								</p>
							) : (
								<>
									<FormField
										label={t("admin.transfer.allocation")}
										htmlFor="allocation_id"
										error={errors.message("allocation_id")}
									>
										<Select
											items={allocationItems}
											value={primary === null ? null : String(primary)}
											onValueChange={(value) => {
												const id = Number(value);
												setPrimary(id);
												setAdditional((current) => {
													const next = new Set(current);
													next.delete(id);
													return next;
												});
												errors.clear("allocation_id");
											}}
										>
											<SelectTrigger
												id="allocation_id"
												className="h-8 font-mono"
												aria-invalid={
													errors.message("allocation_id") ? true : undefined
												}
											/>
											<SelectContent>
												{allocationItems.map((item) => (
													<SelectItem
														key={item.value}
														value={item.value}
														className="font-mono"
													>
														{item.label}
													</SelectItem>
												))}
											</SelectContent>
										</Select>
									</FormField>
									{extras.length > 0 ? (
										<fieldset className="flex flex-col gap-2">
											<legend className="mb-1 text-sm font-medium text-fg">
												{t("admin.transfer.additional")}
											</legend>
											{otherAllocations > 0 ? (
												<p className="-mt-1 text-xs text-fg-muted">
													{t("admin.transfer.additionalHint", {
														count: otherAllocations,
													})}
												</p>
											) : null}
											<div className="flex flex-wrap gap-x-4 gap-y-2">
												{extras.map((allocation) => (
													// biome-ignore lint/a11y/noLabelWithoutControl: the Checkbox inside is the control.
													<label
														key={allocation.id}
														className="flex items-center gap-2 font-mono text-xs"
													>
														<Checkbox
															checked={additional.has(allocation.id)}
															onCheckedChange={(on) => {
																setAdditional((current) => {
																	const next = new Set(current);
																	if (on) next.add(allocation.id);
																	else next.delete(allocation.id);
																	return next;
																});
																errors.clear();
															}}
														/>
														{address(allocation)}
													</label>
												))}
											</div>
											{additionalError ? (
												<p role="alert" className="text-xs text-danger">
													{additionalError}
												</p>
											) : null}
										</fieldset>
									) : null}
								</>
							)
						) : null}
						<p className="text-xs text-fg-muted">{t("admin.transfer.stops")}</p>
					</DialogBody>
					<DialogFooter>
						<Button type="button" variant="ghost" onClick={onClose}>
							{t("common.cancel")}
						</Button>
						<Button
							type="submit"
							variant="primary"
							disabled={pending || nodeId === null || primary === null}
						>
							{t("admin.transfer.start")}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
