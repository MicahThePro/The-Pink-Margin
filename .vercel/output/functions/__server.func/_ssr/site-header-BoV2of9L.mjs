import { i as __toESM } from "../_runtime.mjs";
import { S as require_jsx_runtime, Y as require_react, b as Link, p as useRouterState } from "../_libs/@tanstack/react-router+[...].mjs";
import { n as previewPathPrefix } from "./router-BU25OneB.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/site-header-BoV2of9L.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function imageSrc(cdnUrl) {
	const path = `/api/image?src=${encodeURIComponent(cdnUrl)}`;
	if (typeof window === "undefined") return path;
	return `${previewPathPrefix(window.location.hostname, window.location.pathname) ?? ""}${path}`;
}
var KEY = "pink-margin.reviews.v1";
var EMPTY = [];
var listeners = /* @__PURE__ */ new Set();
var memory = null;
function isReview(value) {
	if (!value || typeof value !== "object") return false;
	const v = value;
	return typeof v.id === "string" && typeof v.postId === "number" && typeof v.imageUrl === "string" && typeof v.artist === "string" && typeof v.boardUrl === "string" && typeof v.sourceName === "string" && (v.originLabel === null || typeof v.originLabel === "string") && (v.originUrl === null || typeof v.originUrl === "string") && typeof v.like === "string" && typeof v.dislike === "string" && typeof v.score === "number" && v.score >= 1 && v.score <= 10 && typeof v.savedAt === "number";
}
function read() {
	if (memory) return memory;
	memory = EMPTY;
	if (typeof window === "undefined") return memory;
	try {
		const raw = window.localStorage.getItem(KEY);
		if (!raw) return memory;
		const parsed = JSON.parse(raw);
		if (parsed.version !== 1 || !Array.isArray(parsed.reviews)) return memory;
		memory = parsed.reviews.filter(isReview);
	} catch {
		memory = EMPTY;
	}
	return memory;
}
function emit() {
	for (const listener of listeners) listener();
}
function write(next) {
	memory = next;
	window.localStorage.setItem(KEY, JSON.stringify({
		version: 1,
		reviews: next
	}));
	emit();
}
function subscribe(listener) {
	listeners.add(listener);
	return () => listeners.delete(listener);
}
function getServerReviews() {
	return EMPTY;
}
function useReviews() {
	return (0, import_react.useSyncExternalStore)(subscribe, read, getServerReviews);
}
function addReview(review) {
	write([review, ...read()]);
}
function removeReview(id) {
	write(read().filter((review) => review.id !== id));
}
function SiteHeader() {
	const reviews = useReviews();
	const onShelf = useRouterState({ select: (state) => state.location.pathname }) === "/shelf";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("header", {
		className: "border-b border-line",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
				to: "/",
				className: "min-w-0 rounded-md",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "font-display text-xl leading-none tracking-tight sm:text-2xl",
					children: [
						"The ",
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-stamp",
							children: "Pink"
						}),
						" Margin"
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-1 text-sm text-muted",
					children: "Score one Natsuki piece out of ten, then file the note."
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
				to: onShelf ? "/" : "/shelf",
				className: "inline-flex h-11 shrink-0 items-center gap-2 rounded-full border border-line bg-card px-4 text-sm font-medium text-ink",
				children: [onShelf ? "The desk" : "Shelf", !onShelf && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "tabular-nums text-muted",
					children: reviews.length
				})]
			})]
		})
	});
}
//#endregion
export { useReviews as a, removeReview as i, addReview as n, imageSrc as r, SiteHeader as t };
