import { account } from "#/i18n/locales/en/account";

export type EventKey = keyof (typeof account)["activity"]["events"];

/**
 * The translation key for an activity event: `user:account.email-changed`
 * becomes `userAccountEmailChanged`. Null for events this build has no
 * sentence for yet, so the feed can show the raw name instead.
 */
export function eventKey(event: string): EventKey | null {
	const key = event.replace(/[:.-]+([a-z])/g, (_, letter: string) =>
		letter.toUpperCase(),
	);
	return key in account.activity.events ? (key as EventKey) : null;
}
