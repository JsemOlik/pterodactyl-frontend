import { type ReactNode, useState } from "react";
import { useTranslation } from "react-i18next";
import { describedBy, FormField } from "#/components/form/field";
import { Input } from "#/components/ui/input";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
} from "#/components/ui/select";
import {
	INVITE_UNITS,
	type InviteUnit,
	inMinutes,
	splitMinutes,
	wholeNumber,
} from "./invite-time";

const CUSTOM = "custom";
const USES = [1, 2, 5, 10, 25, 50, 100];
const LIFETIMES = [60, 24 * 60, 7 * 24 * 60, 30 * 24 * 60];

type LimitProps = {
	value: number;
	onChange: (value: number) => void;
	error?: string;
};

/** How many people a link works for: a usual number, or any other. */
export function InviteUses({ value, onChange, error }: LimitProps) {
	const { t } = useTranslation();
	const [custom, setCustom] = useState<string | null>(null);
	return (
		<Limit
			id="max_uses"
			label={t("server.users.invites.maxUses")}
			error={error}
			options={USES.map((count) => ({
				value: String(count),
				label: t("server.users.invites.people", { count }),
			}))}
			value={custom === null ? String(value) : CUSTOM}
			onChange={(next) => {
				setCustom(next === CUSTOM ? String(value) : null);
				if (next !== CUSTOM) onChange(Number(next));
			}}
		>
			{custom === null ? null : (
				<Input
					type="number"
					min={1}
					max={1000}
					aria-label={t("server.users.invites.customUses")}
					aria-invalid={error ? true : undefined}
					value={custom}
					onChange={(event) => {
						setCustom(event.target.value);
						onChange(wholeNumber(event.target.value));
					}}
				/>
			)}
		</Limit>
	);
}

/** How many minutes a link works for: a usual time, or any other. */
export function InviteLifetime({ value, onChange, error }: LimitProps) {
	const { t } = useTranslation();
	const [custom, setCustom] = useState<{
		amount: string;
		unit: InviteUnit;
	} | null>(null);
	const units = INVITE_UNITS.map((unit) => ({
		value: unit,
		label: t(`server.users.invites.units.${unit}`),
	}));
	const change = (next: { amount: string; unit: InviteUnit }) => {
		setCustom(next);
		onChange(inMinutes(next.amount, next.unit));
	};
	return (
		<Limit
			id="expires_in_minutes"
			label={t("server.users.invites.lifetime")}
			error={error}
			options={LIFETIMES.map((minutes) => ({
				value: String(minutes),
				label:
					minutes < 24 * 60
						? t("server.users.invites.hours", { count: minutes / 60 })
						: t("server.users.invites.days", { count: minutes / 24 / 60 }),
			}))}
			value={custom === null ? String(value) : CUSTOM}
			onChange={(next) => {
				setCustom(next === CUSTOM ? splitMinutes(value) : null);
				if (next !== CUSTOM) onChange(Number(next));
			}}
		>
			{custom === null ? null : (
				<div className="grid grid-cols-2 gap-2">
					<Input
						type="number"
						min={1}
						aria-label={t("server.users.invites.customLifetime")}
						aria-invalid={error ? true : undefined}
						value={custom.amount}
						onChange={(event) =>
							change({ ...custom, amount: event.target.value })
						}
					/>
					<Select
						items={units}
						value={custom.unit}
						onValueChange={(unit) =>
							change({ ...custom, unit: unit as InviteUnit })
						}
					>
						<SelectTrigger aria-label={t("server.users.invites.unit")} />
						<SelectContent>
							{units.map((unit) => (
								<SelectItem key={unit.value} value={unit.value}>
									{unit.label}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				</div>
			)}
		</Limit>
	);
}

function Limit({
	id,
	label,
	error,
	options,
	value,
	onChange,
	children,
}: {
	id: string;
	label: string;
	error?: string;
	options: { value: string; label: string }[];
	value: string;
	onChange: (value: string) => void;
	/** The fields for a custom value. */
	children: ReactNode;
}) {
	const { t } = useTranslation();
	const items = [
		...options,
		{ value: CUSTOM, label: t("server.users.invites.custom") },
	];
	return (
		<FormField label={label} htmlFor={id} error={error}>
			<Select
				items={items}
				value={value}
				onValueChange={(next) => onChange(String(next))}
			>
				<SelectTrigger {...describedBy(id, error)} />
				<SelectContent>
					{items.map((item) => (
						<SelectItem key={item.value} value={item.value}>
							{item.label}
						</SelectItem>
					))}
				</SelectContent>
			</Select>
			{children}
		</FormField>
	);
}
