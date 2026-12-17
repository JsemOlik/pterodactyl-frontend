import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import {
	getMetaOptions,
	getMetaQueryKey,
} from "#/api/generated/@tanstack/react-query.gen";

export const panelMetaQueryKey = getMetaQueryKey;

function usePanelMeta() {
	return useQuery({ ...getMetaOptions(), staleTime: Infinity }).data;
}

/** The panel's name, as admins set it. The default name shows until it loads. */
export function usePanelName(): string {
	const { t } = useTranslation();
	return usePanelMeta()?.name ?? t("app.name");
}

/** The logo admins uploaded, or none for the default mark. */
export function usePanelLogo(): string | null {
	return usePanelMeta()?.logo_url ?? null;
}

/** Keeps the browser tab's title and icon on the panel's name and logo. */
export function PanelTitle() {
	const name = usePanelName();
	const logo = usePanelLogo();
	useEffect(() => {
		document.title = name;
	}, [name]);
	useEffect(() => {
		let link = document.querySelector<HTMLLinkElement>("link[rel='icon']");
		if (!logo) {
			link?.remove();
			return;
		}
		if (!link) {
			link = document.createElement("link");
			link.rel = "icon";
			document.head.append(link);
		}
		link.href = logo;
	}, [logo]);
	return null;
}
