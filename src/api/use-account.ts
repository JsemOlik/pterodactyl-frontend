import { useSuspenseQuery } from "@tanstack/react-query";
import { accountQuery } from "./session";

/** The signed-in account. Only for pages under `_app`, which loads it first. */
export function useAccount() {
	return useSuspenseQuery(accountQuery()).data;
}
