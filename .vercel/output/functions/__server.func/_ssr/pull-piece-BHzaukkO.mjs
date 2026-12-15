import { n as TSS_SERVER_FUNCTION, t as createServerFn } from "./ssr.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/pull-piece-BHzaukkO.js
var createServerRpc = (serverFnMeta, splitImportFn) => {
	const url = "/_serverFn/" + serverFnMeta.id;
	return Object.assign(splitImportFn, {
		url,
		serverFnMeta,
		[TSS_SERVER_FUNCTION]: true
	});
};
var pullPiece_createServerFn_handler = createServerRpc({
	id: "9d2a30cecc4dac66ef079221bd3e13c4a48894a2674dac4f6f8b2be3299d70ef",
	name: "pullPiece",
	filename: "src/lib/pull-piece.ts"
}, (opts) => pullPiece.__executeServer(opts));
var pullPiece = createServerFn({ method: "GET" }).handler(pullPiece_createServerFn_handler, async () => {
	const { drawPiece } = await import("./fanart.server-CBB2UJy8.mjs");
	return drawPiece();
});
//#endregion
export { pullPiece_createServerFn_handler };
