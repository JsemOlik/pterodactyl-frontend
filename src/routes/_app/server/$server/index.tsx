import { createFileRoute } from "@tanstack/react-router";
import { useMyServer } from "#/components/server/use-server";
import { kinds } from "#/kinds";

export const Route = createFileRoute("/_app/server/$server/")({
	component: Overview,
});

function Overview() {
	const server = useMyServer();
	const Page = kinds[server.kind].overview;
	return <Page key={server.uuid} />;
}
