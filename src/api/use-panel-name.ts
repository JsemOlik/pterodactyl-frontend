import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import {
	getMetaOptions,
	getMetaQueryKey,
} from "#/api/generated/@tanstack/react-query.gen";

export const panelMetaQueryKey = getMetaQueryKey;

/** The panel's name, as admins set it. The default name shows until it loads. */
export function usePanelName(): string {
	const { t } = useTranslation();
	const { data } = useQuery({ ...getMetaOptions(), staleTime: Infinity });
	return data?.name ?? t("app.name");
}

/** Keeps the browser tab's title on the panel's name. */
export function PanelTitle() {
	const name = usePanelName();
	useEffect(() => {
		document.title = name;
	}, [name]);
	return null;
}
