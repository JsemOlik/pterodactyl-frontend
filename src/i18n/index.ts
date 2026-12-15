import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import { common } from "./locales/en/common";

export const defaultNS = "common";
export const resources = {
	en: { common },
} as const;

declare module "i18next" {
	interface CustomTypeOptions {
		defaultNS: typeof defaultNS;
		resources: (typeof resources)["en"];
	}
}

void i18n.use(initReactI18next).init({
	lng: "en",
	fallbackLng: "en",
	defaultNS,
	ns: [defaultNS],
	resources,
	interpolation: { escapeValue: false },
	returnNull: false,
});

export default i18n;
