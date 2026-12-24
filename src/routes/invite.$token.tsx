import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Check, Unlink } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
	acceptInviteMutation,
	createInviteAccountMutation,
	getInviteOptions,
	getInviteQueryKey,
} from "#/api/generated/@tanstack/react-query.gen";
import type { JoinedServer, Permission } from "#/api/generated/types.gen";
import { fetchAccount, setAccount } from "#/api/session";
import {
	describedBy,
	FormField,
	useServerErrors,
} from "#/components/form/field";
import { permissionGroups } from "#/components/server/subusers/permissions";
import { GuestLayout } from "#/components/shell/guest-layout";
import { EmptyState } from "#/components/shell/page";
import { Button, buttonVariants } from "#/components/ui/button";
import { Card } from "#/components/ui/card";
import { Input } from "#/components/ui/input";
import { Skeleton } from "#/components/ui/skeleton";

export const Route = createFileRoute("/invite/$token")({
	// Works both with and without an account.
	beforeLoad: async ({ context }) => ({
		account: await fetchAccount(context.queryClient, { fresh: true }),
	}),
	component: () => (
		<GuestLayout>
			<InvitePage />
		</GuestLayout>
	),
});

function InvitePage() {
	const { t } = useTranslation();
	const { token } = Route.useParams();
	const { account } = Route.useRouteContext();
	const navigate = useNavigate();
	const queryClient = useQueryClient();
	const path = { token };
	const { data: invite, error } = useQuery({
		...getInviteOptions({ path }),
		retry: false,
	});
	const accept = useMutation({
		...acceptInviteMutation(),
		// It may have just been used up.
		onError: () =>
			queryClient.invalidateQueries({ queryKey: getInviteQueryKey({ path }) }),
	});

	const enter = async (joined: JoinedServer) => {
		setAccount(queryClient, joined.account);
		await navigate({
			to: "/server/$server",
			params: { server: joined.server },
		});
	};

	if (error) {
		return (
			<EmptyState
				icon={<Unlink />}
				title={t("auth.invite.goneTitle")}
				className="bg-bg"
				action={
					<Link to="/" className={buttonVariants({ variant: "secondary" })}>
						{t("auth.invite.toPanel")}
					</Link>
				}
			>
				{error.message}
			</EmptyState>
		);
	}
	if (!invite) return <Skeleton className="h-72" />;

	return (
		<div className="flex flex-col gap-5">
			<div className="flex flex-col gap-1">
				<h1 className="text-xl font-semibold tracking-tight break-words">
					{t("auth.invite.title", { server: invite.server_name })}
				</h1>
				<p className="text-sm text-fg-muted">
					{t("auth.invite.from", { name: invite.invited_by })}
				</p>
			</div>
			<Card className="flex flex-col gap-5 p-5">
				<Access permissions={invite.permissions} />
				{account ? (
					<div className="flex flex-col gap-2">
						<Button
							variant="primary"
							size="lg"
							className="w-full"
							disabled={accept.isPending}
							onClick={() => accept.mutate({ path }, { onSuccess: enter })}
						>
							{t("auth.invite.join")}
						</Button>
						<p className="text-center text-xs text-fg-subtle">
							{t("auth.invite.as", { name: account.username })}
						</p>
					</div>
				) : (
					<AccountForm token={token} onDone={enter} />
				)}
			</Card>
			{account ? null : (
				<p className="text-center text-sm text-fg-muted">
					{t("auth.invite.haveAccount")}{" "}
					<Link
						to="/login"
						search={{ redirect: `/invite/${token}` }}
						className="font-medium text-fg hover:underline"
					>
						{t("auth.submit")}
					</Link>
				</p>
			)}
		</div>
	);
}

/** What the invite lets them do, by area. */
function Access({ permissions }: { permissions: Permission[] }) {
	const { t } = useTranslation();
	const areas = permissionGroups.filter((group) =>
		group.permissions.some((permission) => permissions.includes(permission)),
	);
	return (
		<div className="flex flex-col gap-2">
			<h2 className="text-sm font-medium text-fg">{t("auth.invite.access")}</h2>
			<ul className="flex flex-col gap-1.5 text-sm">
				{areas.map((group) => (
					<li key={group.key} className="flex gap-2">
						<Check
							aria-hidden
							className="mt-0.5 size-4 shrink-0 text-success"
						/>
						<span>
							<span className="text-fg">
								{t(`server.users.groups.${group.key}.title`)}
							</span>
							<span className="block text-xs text-fg-muted">
								{group.permissions
									.filter((permission) => permissions.includes(permission))
									.map((permission) =>
										t(`server.users.groups.${permission}.label`),
									)
									.join(", ")}
							</span>
						</span>
					</li>
				))}
			</ul>
		</div>
	);
}

const EMPTY = {
	username: "",
	email: "",
	password: "",
	password_confirmation: "",
};
const FIELDS = [
	["username", "text", "username"],
	["email", "email", "email"],
	["password", "password", "new-password"],
	["password_confirmation", "password", "new-password"],
] as const;

function AccountForm({
	token,
	onDone,
}: {
	token: string;
	onDone: (joined: JoinedServer) => Promise<void>;
}) {
	const { t } = useTranslation();
	const errors = useServerErrors();
	const create = useMutation(createInviteAccountMutation());
	const [input, setInput] = useState(EMPTY);

	return (
		<form
			noValidate
			className="flex flex-col gap-4 border-t border-border pt-5"
			onSubmit={async (event) => {
				event.preventDefault();
				errors.clear();
				try {
					await onDone(
						await create.mutateAsync({ path: { token }, body: input }),
					);
				} catch (error) {
					if (!errors.capture(error)) throw error;
				}
			}}
		>
			<h2 className="text-sm font-medium text-fg">
				{t("auth.invite.account")}
			</h2>
			{FIELDS.map(([name, type, autoComplete]) => {
				const hint = name === "password" ? t("auth.passwordHint") : undefined;
				return (
					<FormField
						key={name}
						label={t(`auth.invite.${name}`)}
						htmlFor={name}
						error={errors.message(name)}
						hint={hint}
					>
						<Input
							{...describedBy(name, errors.message(name), hint)}
							type={type}
							autoComplete={autoComplete}
							autoCapitalize="none"
							spellCheck={false}
							value={input[name]}
							onChange={(event) => {
								setInput({ ...input, [name]: event.target.value });
								errors.clear(name);
							}}
						/>
					</FormField>
				);
			})}
			<Button
				type="submit"
				variant="primary"
				size="lg"
				className="w-full"
				disabled={
					create.isPending || Object.values(input).some((value) => !value)
				}
			>
				{t("auth.invite.create")}
			</Button>
		</form>
	);
}
