import { i as __toESM } from "../_runtime.mjs";
import { S as require_jsx_runtime, Y as require_react } from "../_libs/@tanstack/react-router+[...].mjs";
import { n as TSS_SERVER_FUNCTION, r as getServerFnById, t as createServerFn } from "./ssr.mjs";
import { n as Star, r as ExternalLink } from "../_libs/lucide-react.mjs";
import { n as addReview, r as imageSrc, t as SiteHeader } from "./site-header-BoV2of9L.mjs";
import { t as clsx } from "../_libs/clsx.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/routes-BhU6nqQ_.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function ScorePicker({ score, onChange }) {
	const [hover, setHover] = (0, import_react.useState)(null);
	const shown = hover ?? score ?? 0;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "mb-3 flex items-baseline justify-between gap-3",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "text-sm font-medium",
			children: "Score"
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
			className: "font-display text-3xl leading-none tabular-nums",
			children: [score ?? "–", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "ml-1 text-base text-muted",
				children: "/10"
			})]
		})]
	}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		role: "radiogroup",
		"aria-label": "Score out of 10",
		className: "grid grid-cols-5 gap-2",
		children: Array.from({ length: 10 }, (_, index) => {
			const n = index + 1;
			const on = shown > 0 && n <= shown;
			return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
				type: "button",
				role: "radio",
				"aria-checked": score === n,
				"aria-label": `${n} out of 10`,
				onPointerEnter: (event) => {
					if (event.pointerType === "mouse") setHover(n);
				},
				onPointerLeave: (event) => {
					if (event.pointerType === "mouse") setHover(null);
				},
				onClick: () => {
					onChange(n);
					setHover(null);
				},
				className: clsx("flex h-14 flex-col items-center justify-center gap-0.5 rounded-lg border text-xs tabular-nums transition-colors duration-150", on ? "border-stamp bg-stamp text-on-stamp" : "border-line bg-card text-muted"),
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Star, {
					className: "size-4",
					fill: on ? "currentColor" : "none",
					strokeWidth: 1.75
				}), n]
			}, n);
		})
	})] });
}
var fieldClass = "mt-2 w-full resize-y rounded-lg border border-line bg-card px-3 py-3 text-base text-ink placeholder:text-muted";
function CritiqueForm({ piece, busy, notice, onFile, onSkip }) {
	const [score, setScore] = (0, import_react.useState)(null);
	const [like, setLike] = (0, import_react.useState)("");
	const [dislike, setDislike] = (0, import_react.useState)("");
	const [error, setError] = (0, import_react.useState)(null);
	const [armed, setArmed] = (0, import_react.useState)(false);
	const dirty = score !== null || like.trim().length > 0 || dislike.trim().length > 0;
	function file() {
		const liked = like.trim();
		const disliked = dislike.trim();
		if (score === null || liked.length === 0 || disliked.length === 0) {
			setError("Give it a score, then write what you like and what you dislike.");
			return;
		}
		if (liked.length > 400 || disliked.length > 400) {
			setError("Keep each note to 400 characters.");
			return;
		}
		setError(null);
		onFile({
			id: crypto.randomUUID(),
			postId: piece.postId,
			imageUrl: piece.imageUrl,
			artist: piece.artist,
			boardUrl: piece.boardUrl,
			sourceName: piece.sourceName,
			originLabel: piece.originLabel,
			originUrl: piece.originUrl,
			score,
			like: liked,
			dislike: disliked,
			savedAt: Date.now()
		});
	}
	function skip() {
		if (dirty && !armed) {
			setArmed(true);
			return;
		}
		onSkip();
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
		className: "flex flex-col gap-5",
		onSubmit: (event) => {
			event.preventDefault();
			if (!busy) file();
		},
		children: [
			notice && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				role: "status",
				className: "text-sm font-medium text-stamp",
				children: notice
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ScorePicker, {
				score,
				onChange: setScore
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
				className: "block",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "flex items-baseline justify-between gap-3 text-sm font-medium",
					children: ["What I like", /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "tabular-nums text-muted",
						children: [like.trim().length, "/400"]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
					value: like,
					maxLength: 400,
					rows: 4,
					autoComplete: "off",
					placeholder: "The ribbon, the light, the way the cupcake is drawn",
					className: fieldClass,
					onChange: (event) => setLike(event.target.value)
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
				className: "block",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "flex items-baseline justify-between gap-3 text-sm font-medium",
					children: ["What I dislike", /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "tabular-nums text-muted",
						children: [dislike.trim().length, "/400"]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
					value: dislike,
					maxLength: 400,
					rows: 4,
					autoComplete: "off",
					placeholder: "The hands, the background, the expression",
					className: fieldClass,
					onChange: (event) => setDislike(event.target.value)
				})]
			}),
			error && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm text-stamp",
				children: error
			}),
			armed && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm text-muted",
				children: "These notes won't be filed if you pull another piece."
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid gap-2 sm:grid-cols-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					onClick: skip,
					disabled: busy,
					className: "h-12 rounded-lg border border-line bg-card px-4 text-sm font-medium text-ink disabled:opacity-50",
					children: armed ? "Discard and pull another" : "Another piece"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "submit",
					disabled: busy,
					className: clsx("h-12 rounded-lg bg-stamp px-4 text-sm font-medium text-on-stamp disabled:opacity-50"),
					children: busy ? "Pulling…" : "File on the shelf"
				})]
			})
		]
	});
}
function OutLink({ href, children }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
		href,
		target: "_blank",
		rel: "noreferrer noopener",
		className: "inline-flex items-center gap-1 text-ink underline decoration-line underline-offset-4",
		children: [children, /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExternalLink, {
			className: "size-3.5",
			"aria-hidden": "true"
		})]
	});
}
function PieceFrame({ piece, onBroken }) {
	const [ready, setReady] = (0, import_react.useState)(false);
	const alt = piece.artist === "Unknown artist" ? "Fanart of Natsuki" : `Fanart of Natsuki by ${piece.artist}`;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("figure", {
		className: "border border-line bg-card p-2 sm:p-3",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "stage relative bg-paper-deep",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
				src: imageSrc(piece.imageUrl),
				alt,
				referrerPolicy: "no-referrer",
				decoding: "async",
				onLoad: () => setReady(true),
				onError: onBroken,
				className: clsx("h-full w-full object-contain transition-opacity duration-200", ready ? "opacity-100" : "opacity-0")
			}, piece.imageUrl), !ready && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "absolute inset-0 flex items-center justify-center px-6 text-center text-sm text-muted",
				children: "Loading the file…"
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("figcaption", {
			className: "flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-1 pt-3",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "font-medium",
				children: piece.artist
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted",
				children: [piece.originLabel && (piece.originUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(OutLink, {
					href: piece.originUrl,
					children: piece.originLabel
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: piece.originLabel })), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(OutLink, {
					href: piece.boardUrl,
					children: piece.sourceName
				})]
			})]
		})]
	});
}
var createSsrRpc = (functionId) => {
	const url = "/_serverFn/" + functionId;
	const serverFnMeta = { id: functionId };
	const fn = async (...args) => {
		return (await getServerFnById(functionId, { origin: "server" }))(...args);
	};
	return Object.assign(fn, {
		url,
		serverFnMeta,
		[TSS_SERVER_FUNCTION]: true
	});
};
var pullPiece = createServerFn({ method: "GET" }).handler(createSsrRpc("9d2a30cecc4dac66ef079221bd3e13c4a48894a2674dac4f6f8b2be3299d70ef"));
function Desk() {
	const [piece, setPiece] = (0, import_react.useState)(null);
	const [loading, setLoading] = (0, import_react.useState)(true);
	const [error, setError] = (0, import_react.useState)(null);
	const [notice, setNotice] = (0, import_react.useState)(null);
	const [broken, setBroken] = (0, import_react.useState)(false);
	async function loadNext(clearsNotice) {
		setLoading(true);
		setError(null);
		if (clearsNotice) setNotice(null);
		try {
			const next = await pullPiece();
			setPiece(next);
			setBroken(false);
		} catch (err) {
			setError(err instanceof Error ? err.message : "The art index didn't answer. Try again.");
		} finally {
			setLoading(false);
		}
	}
	(0, import_react.useEffect)(() => {
		let cancel = false;
		pullPiece().then((next) => {
			if (!cancel) setPiece(next);
		}).catch((err) => {
			if (!cancel) setError(err instanceof Error ? err.message : "The art index didn't answer. Try again.");
		}).finally(() => {
			if (!cancel) setLoading(false);
		});
		return () => {
			cancel = true;
		};
	}, []);
	function onFile(review) {
		addReview(review);
		setNotice("Filed on the shelf.");
		loadNext(false);
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "min-h-dvh bg-paper text-ink",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SiteHeader, {}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
			className: "mx-auto grid max-w-6xl gap-6 px-4 py-6 pb-24 sm:px-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(20rem,0.85fr)] lg:items-start",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "min-w-0",
				children: [
					!piece && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "border border-line bg-card p-2 sm:p-3",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "stage flex items-center justify-center bg-paper-deep px-6 text-center",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm text-muted",
								children: error ? error : "Pulling one piece…"
							})
						})
					}),
					piece && !broken && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PieceFrame, {
						piece,
						onBroken: () => setBroken(true)
					}, piece.postId),
					piece && broken && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "border border-line bg-card p-2 sm:p-3",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "stage flex flex-col items-center justify-center gap-4 bg-paper-deep px-6 text-center",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "max-w-sm text-sm text-muted",
								children: "This file wouldn't load. Pull another piece."
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => void loadNext(true),
								disabled: loading,
								className: "h-12 rounded-lg bg-stamp px-5 text-sm font-medium text-on-stamp disabled:opacity-50",
								children: "Another piece"
							})]
						})
					}),
					error && piece && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-3 text-sm text-stamp",
						role: "alert",
						children: error
					}),
					!piece && error && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => void loadNext(true),
						className: "mt-4 h-12 rounded-lg bg-stamp px-5 text-sm font-medium text-on-stamp",
						children: "Try again"
					})
				]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "min-w-0 lg:pt-3",
				children: [piece && !broken ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CritiqueForm, {
					piece,
					busy: loading,
					notice,
					onFile,
					onSkip: () => void loadNext(true)
				}, piece.postId) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm leading-6 text-muted",
					children: "Score it out of ten, then say what you like and what you don't. The note is filed on the shelf, separate from the piece."
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-6 text-sm leading-6 text-muted",
					children: "Notes stay on this device. Explicit pieces are skipped. When the artist posted the original on Pixiv, DeviantArt, X, or somewhere else, that link sits under the image."
				})]
			})]
		})]
	});
}
//#endregion
export { Desk as component };
