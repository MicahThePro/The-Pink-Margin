import { i as __toESM } from "../_runtime.mjs";
import { S as require_jsx_runtime, Y as require_react } from "../_libs/@tanstack/react-router+[...].mjs";
import { r as ExternalLink } from "../_libs/lucide-react.mjs";
import { a as useReviews, i as removeReview, r as imageSrc, t as SiteHeader } from "./site-header-BoV2of9L.mjs";
import { t as clsx } from "../_libs/clsx.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/shelf-1UOYPP_B.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var sorts = [
	{
		id: "new",
		label: "Newest"
	},
	{
		id: "high",
		label: "Highest"
	},
	{
		id: "low",
		label: "Lowest"
	}
];
function ShelfPage() {
	const reviews = useReviews();
	const [sort, setSort] = (0, import_react.useState)("new");
	const ordered = (0, import_react.useMemo)(() => {
		const next = [...reviews];
		if (sort === "high") next.sort((a, b) => b.score - a.score || b.savedAt - a.savedAt);
		else if (sort === "low") next.sort((a, b) => a.score - b.score || b.savedAt - a.savedAt);
		else next.sort((a, b) => b.savedAt - a.savedAt);
		return next;
	}, [reviews, sort]);
	const average = reviews.length === 0 ? null : Math.round(reviews.reduce((sum, review) => sum + review.score, 0) / reviews.length * 10) / 10;
	function download() {
		const blob = new Blob([JSON.stringify({
			version: 1,
			reviews
		}, null, 2)], { type: "application/json" });
		const url = URL.createObjectURL(blob);
		const link = document.createElement("a");
		link.href = url;
		link.download = "pink-margin-notes.json";
		link.click();
		URL.revokeObjectURL(url);
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "min-h-dvh bg-paper text-ink",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SiteHeader, {}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
			className: "mx-auto max-w-6xl px-4 py-6 pb-24 sm:px-6",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-end justify-between gap-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "font-display text-3xl tracking-tight",
						children: "Shelf"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-1 text-sm text-muted",
						children: reviews.length === 0 ? "Nothing filed yet." : `${reviews.length} filed · ${average} average`
					})] }), reviews.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex gap-2",
							role: "group",
							"aria-label": "Sort notes",
							children: sorts.map((option) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								"aria-pressed": sort === option.id,
								onClick: () => setSort(option.id),
								className: clsx("h-11 rounded-full border px-4 text-sm", sort === option.id ? "border-stamp bg-card text-ink" : "border-line bg-card text-muted"),
								children: option.label
							}, option.id))
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: download,
							className: "h-11 rounded-full border border-line bg-card px-4 text-sm text-ink",
							children: "Download notes"
						})]
					})]
				}),
				reviews.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-8 border border-line bg-card px-6 py-16 text-center",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "font-display text-2xl tracking-tight",
						children: "The shelf is empty."
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mx-auto mt-2 max-w-sm text-sm text-muted",
						children: "Score a piece on the desk. The note lands here, not on the picture."
					})]
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
					className: "mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3",
					children: ordered.map((review) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", {
						className: "min-w-0",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NoteCard, { review })
					}, review.id))
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-8 text-sm text-muted",
					children: "Saved in this browser, not an account."
				})
			]
		})]
	});
}
function NoteCard({ review }) {
	const [confirm, setConfirm] = (0, import_react.useState)(false);
	const when = new Intl.DateTimeFormat("en", {
		month: "short",
		day: "numeric",
		year: "numeric"
	}).format(review.savedAt);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
		className: "flex h-full flex-col border border-line bg-card p-2",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "flex aspect-square items-center justify-center bg-paper-deep",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
				src: imageSrc(review.imageUrl),
				alt: "",
				referrerPolicy: "no-referrer",
				className: "max-h-full max-w-full object-contain"
			})
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-1 flex-col gap-3 px-2 py-3",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-baseline justify-between gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "font-display text-3xl leading-none tabular-nums",
						children: [review.score, /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "ml-1 text-base text-muted",
							children: "/10"
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm text-muted",
						children: when
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-muted",
					children: review.artist
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "text-sm leading-6",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "font-medium",
						children: "Like. "
					}), review.like]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "text-sm leading-6",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "font-medium",
						children: "Dislike. "
					}), review.dislike]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-auto flex items-center justify-between gap-3 pt-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
						href: review.originUrl ?? review.boardUrl,
						target: "_blank",
						rel: "noreferrer noopener",
						className: "inline-flex items-center gap-1 text-sm text-ink underline decoration-line underline-offset-4",
						children: [review.originLabel ?? review.sourceName, /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExternalLink, {
							className: "size-3.5",
							"aria-hidden": "true"
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => {
							if (confirm) removeReview(review.id);
							else setConfirm(true);
						},
						className: "h-11 px-2 text-sm text-muted",
						children: confirm ? "Confirm remove" : "Remove"
					})]
				})
			]
		})]
	});
}
//#endregion
export { ShelfPage as component };
