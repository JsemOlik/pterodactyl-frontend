import "./i18n";
import "./styles.css";

import { RouterProvider } from "@tanstack/react-router";
import { StrictMode } from "react";
import ReactDOM from "react-dom/client";
import { initTheme } from "./lib/theme";
import { getRouter } from "./router";

initTheme();
const router = getRouter();

const rootElement = document.getElementById("app");
if (!rootElement) throw new Error("Missing #app root element");

if (!rootElement.innerHTML) {
	ReactDOM.createRoot(rootElement).render(
		<StrictMode>
			<RouterProvider router={router} />
		</StrictMode>,
	);
}
