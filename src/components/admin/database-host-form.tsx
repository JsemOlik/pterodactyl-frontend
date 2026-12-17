import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { listNodesOptions } from "#/api/generated/@tanstack/react-query.gen";
import type {
	DatabaseHostInput,
	DatabaseHostResource,
} from "#/api/generated/types.gen";
import {
	describedBy,
	FormField,
	useServerErrors,
} from "#/components/form/field";
import { Button } from "#/components/ui/button";
import { Input } from "#/components/ui/input";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
} from "#/components/ui/select";

/** The Select's value for a host any node may use. */
const ANY_NODE = "any";

export const blankDatabaseHost: DatabaseHostInput = {
	name: "",
	host: "",
	port: 3306,
	username: "",
	password: "",
	node_id: null,
};

/** The form's starting values for a host; its password stays blank, which keeps it. */
export const databaseHostInput = (
	host: DatabaseHostResource,
): DatabaseHostInput => ({
	name: host.name,
	host: host.host,
	port: host.port,
	username: host.username,
	password: "",
	node_id: host.node?.id ?? null,
});

/** What to send: a blank password is left out, so a changed host keeps its own. */
export const databaseHostBody = (
	input: DatabaseHostInput,
): DatabaseHostInput => ({
	...input,
	name: input.name.trim(),
	host: input.host.trim(),
	username: input.username.trim(),
	password: input.password ? input.password : null,
});

export function DatabaseHostForm({
	initial,
	editing = false,
	submitLabel,
	onSubmit,
}: {
	initial: DatabaseHostInput;
	/** A saved host, whose password may be left blank. */
	editing?: boolean;
	submitLabel: string;
	/** Rejects with the API error so 422s land next to their fields. */
	onSubmit: (input: DatabaseHostInput) => Promise<unknown>;
}) {
	const { t } = useTranslation();
	const [input, setInput] = useState(initial);
	const [pending, setPending] = useState(false);
	const errors = useServerErrors();
	const { data: nodes = [] } = useQuery({
		...listNodesOptions({ query: { per_page: 100 } }),
		select: (page) => page.data,
	});
	const set = <K extends keyof DatabaseHostInput>(
		key: K,
		value: DatabaseHostInput[K],
	) => {
		setInput((current) => ({ ...current, [key]: value }));
		errors.clear(key);
	};
	const nodeItems = [
		{ value: ANY_NODE, label: t("admin.databaseHosts.anyNode") },
		...nodes.map((node) => ({ value: String(node.id), label: node.name })),
	];
	const passwordHint = editing
		? t("admin.databaseHosts.passwordKeep")
		: undefined;
	const portValid = Number.isInteger(input.port) && input.port > 0;

	return (
		<form
			noValidate
			onSubmit={async (event) => {
				event.preventDefault();
				errors.clear();
				setPending(true);
				try {
					await onSubmit(databaseHostBody(input));
				} catch (error) {
					if (!errors.capture(error)) throw error;
				} finally {
					setPending(false);
				}
			}}
		>
			<div className="grid gap-4 sm:grid-cols-2">
				<FormField
					label={t("admin.databaseHosts.name")}
					htmlFor="name"
					error={errors.message("name")}
				>
					<Input
						{...describedBy("name", errors.message("name"))}
						autoFocus={initial.name === ""}
						maxLength={191}
						value={input.name}
						onChange={(e) => set("name", e.target.value)}
					/>
				</FormField>
				<FormField
					label={t("admin.databaseHosts.node")}
					htmlFor="node_id"
					error={errors.message("node_id")}
					hint={t("admin.databaseHosts.nodeHint")}
				>
					<Select
						items={nodeItems}
						value={input.node_id ? String(input.node_id) : ANY_NODE}
						onValueChange={(value) =>
							set("node_id", value === ANY_NODE ? null : Number(value))
						}
					>
						<SelectTrigger
							id="node_id"
							className="h-8"
							aria-describedby="node_id-hint"
						/>
						<SelectContent>
							{nodeItems.map((item) => (
								<SelectItem key={item.value} value={item.value}>
									{item.label}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				</FormField>
				<div className="grid grid-cols-[1fr_6rem] gap-3 sm:col-span-2">
					<FormField
						label={t("admin.databaseHosts.host")}
						htmlFor="host"
						error={errors.message("host")}
						hint={t("admin.databaseHosts.hostHint")}
					>
						<Input
							{...describedBy("host", errors.message("host"), true)}
							spellCheck={false}
							autoComplete="off"
							className="font-mono"
							placeholder="127.0.0.1"
							maxLength={191}
							value={input.host}
							onChange={(e) => set("host", e.target.value)}
						/>
					</FormField>
					<FormField
						label={t("admin.databaseHosts.port")}
						htmlFor="port"
						error={errors.message("port")}
					>
						<Input
							{...describedBy("port", errors.message("port"))}
							type="number"
							inputMode="numeric"
							min={1}
							max={65535}
							className="font-mono"
							value={Number.isNaN(input.port) ? "" : input.port}
							onChange={(e) => set("port", e.target.valueAsNumber)}
						/>
					</FormField>
				</div>
				<FormField
					label={t("admin.databaseHosts.username")}
					htmlFor="username"
					error={errors.message("username")}
					hint={t("admin.databaseHosts.usernameHint")}
				>
					<Input
						{...describedBy("username", errors.message("username"), true)}
						spellCheck={false}
						autoComplete="off"
						maxLength={32}
						value={input.username}
						onChange={(e) => set("username", e.target.value)}
					/>
				</FormField>
				<FormField
					label={t("admin.databaseHosts.password")}
					htmlFor="password"
					error={errors.message("password")}
					hint={passwordHint}
				>
					<Input
						{...describedBy(
							"password",
							errors.message("password"),
							passwordHint,
						)}
						type="password"
						autoComplete="new-password"
						value={input.password ?? ""}
						onChange={(e) => set("password", e.target.value)}
					/>
				</FormField>
				<p className="text-xs text-fg-muted sm:col-span-2">
					{t("admin.databaseHosts.checked")}
				</p>
				<div className="flex justify-end sm:col-span-2">
					<Button
						type="submit"
						variant="primary"
						disabled={
							pending ||
							!input.name.trim() ||
							!input.host.trim() ||
							!input.username.trim() ||
							!portValid ||
							(!editing && !input.password)
						}
					>
						{pending ? t("admin.databaseHosts.checking") : submitLabel}
					</Button>
				</div>
			</div>
		</form>
	);
}
