import fs from "node:fs/promises";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { publicUser, validateMaxInitData } from "./auth.mjs";
import { handleMarketUpdate } from "./bot.mjs";
import { makeId } from "./ids.mjs";
import {
  ROLES,
  advanceDeal,
  applyReprice,
  attachReceipt,
  bulkConfirmInvoices,
  confirmDrafts,
  createDraftFromText,
  createDraftsFromTable,
  createInvoice,
  expirePriority,
  invitePack,
  markSold,
  menuFor,
  moderateUser,
  ownerBuyoutAction,
  ownerDashboard,
  publicListing,
  registerUser,
  reserveListing,
  reviewInvoice,
  searchListings,
  sessionUser,
  shopPublic,
  tariffOf,
  updateSettings,
} from "./market.mjs";
import {
  COMMUNITIES,
  addReview,
  answerKnowledge,
  attachPhoto,
  bulkStatus,
  communityFeed,
  evaluateListing,
  fileComplaint,
  listNotifications,
  matchWantsForListing,
  offerPrice,
  refreshListing,
  updateProfile,
  userAnalytics,
} from "./ops.mjs";
import { qrSvg } from "./qr.mjs";
import { loadState, saveState } from "./store.mjs";
import { parseXlsx } from "./xlsx.mjs";
import { createAssistant, createEmployee, createTask, staffBoard, staffCreateTask, staffFromSession, staffLogin, staffUpdateOwnTask, teamOverview, updateTask } from "./staff.mjs";

const webDir = path.join(path.dirname(fileURLToPath(import.meta.url)), "../web");

export function createMarketServer({ dataDir, botToken = process.env.MAX_BOT_TOKEN || "", ownerToken = process.env.MARKET_OWNER_TOKEN || "", publicBaseUrl = process.env.MARKET_PUBLIC_URL || "" } = {}) {
  let queue = Promise.resolve();
  const withState = (fn) => {
    const run = queue.then(async () => {
      const state = await loadState(dataDir);
      expirePriority(state);
      const result = await fn(state);
      expirePriority(state);
      for (const listing of Object.values(state.listings)) {
        if (listing.status === "exchange" && !listing.wantMatched) {
          matchWantsForListing(state, listing);
          listing.wantMatched = true;
        }
      }
      await saveState(dataDir, state);
      return result;
    });
    queue = run.catch(() => {});
    return run;
  };

  return http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url ?? "/", "http://market.local");
      if (req.method === "GET" && (url.pathname === "/" || url.pathname === "/owner" || url.pathname === "/staff" || url.pathname.startsWith("/assets/") || url.pathname.endsWith(".css") || url.pathname.endsWith(".js") || url.pathname.endsWith(".html"))) {
        const rel = url.pathname === "/" ? "/index.html" : url.pathname === "/owner" ? "/owner.html" : url.pathname === "/staff" ? "/staff.html" : url.pathname;
        return serveWeb(res, rel);
      }
      if (req.method === "GET" && url.pathname === "/health") {
        return send(res, 200, { ok: true, published: Boolean(publicBaseUrl), product: "СКУПКА24 MARKET PRO", queue: 2 });
      }
      if (req.method === "GET" && url.pathname === "/api/meta") {
        return send(res, 200, { ok: true, roles: ROLES, botLink: "https://max.ru/id402810962699_bot", miniAppConnected: false });
      }
      if (req.method === "POST" && url.pathname === "/api/register") {
        const body = await readBody(req);
        const result = await withState((state) => registerUser(state, body));
        return send(res, result.ok ? 200 : 400, result.ok ? { ...result, user: publicUser(result.user) } : result);
      }
      if (req.method === "POST" && url.pathname === "/api/max-auth") {
        const body = await readBody(req);
        const checked = validateMaxInitData(body.initData, botToken);
        if (!checked.ok) return send(res, 401, checked);
        const result = await withState((state) =>
          registerUser(state, {
            name: checked.user?.first_name || "Партнёр MAX",
            role: body.role || "reseller",
            maxUserId: checked.user?.id,
            referralCode: checked.startParam?.startsWith("ref_") ? checked.startParam.slice(4) : body.referralCode,
          }),
        );
        return send(res, result.ok ? 200 : 400, result.ok ? { ...result, user: publicUser(result.user) } : result);
      }
      if (req.method === "GET" && url.pathname === "/api/me") {
        const result = await withState((state) => {
          const user = sessionUser(state, bearer(req));
          if (!user) return { ok: false, code: "auth" };
          return { ok: true, user: publicUser(user), menu: menuFor(state, user), tariff: tariffOf(state, user), shop: state.shops[user.shopId] };
        });
        return send(res, result.ok ? 200 : 401, result);
      }
      if (req.method === "POST" && url.pathname === "/api/draft") {
        const body = await readBody(req);
        const result = await withState((state) => {
          const user = sessionUser(state, bearer(req));
          return createDraftFromText(state, user, body.text, { source: body.source || "text", photos: body.photos || [] });
        });
        return send(res, result.ok ? 200 : 400, result);
      }
      if (req.method === "POST" && url.pathname === "/api/bulk") {
        const body = await readBody(req);
        const result = await withState((state) => {
          const user = sessionUser(state, bearer(req));
          if (body.xlsxBase64) {
            const rows = parseXlsx(Buffer.from(body.xlsxBase64, "base64"));
            return createDraftsFromTable(state, user, "", "xlsx", rows);
          }
          return createDraftsFromTable(state, user, body.text, body.source || "csv");
        });
        return send(res, result.ok ? 200 : 400, result);
      }
      if (req.method === "POST" && url.pathname === "/api/publish") {
        const body = await readBody(req);
        const result = await withState((state) => {
          const user = sessionUser(state, bearer(req));
          if (body.reprice) return applyReprice(state, user, body.brand, body.deltaRub);
          return confirmDrafts(state, user, body.draftIds || [], { priorityBuyout: body.priorityBuyout !== false });
        });
        return send(res, result.ok ? 200 : 400, result);
      }
      if (req.method === "GET" && url.pathname === "/api/exchange") {
        const result = await withState((state) => {
          const user = sessionUser(state, bearer(req));
          const listings = searchListings(state, Object.fromEntries(url.searchParams), user).map((l) => publicListing(state, l));
          return { ok: true, listings };
        });
        return send(res, 200, result);
      }
      if (req.method === "GET" && url.pathname.startsWith("/api/shop/")) {
        const slug = url.pathname.slice("/api/shop/".length);
        const result = await withState((state) => shopPublic(state, slug, sessionUser(state, bearer(req))));
        return send(res, result.ok ? 200 : 404, result);
      }
      if (req.method === "POST" && url.pathname === "/api/reserve") {
        const body = await readBody(req);
        const result = await withState((state) => reserveListing(state, sessionUser(state, bearer(req)), body.listingId));
        return send(res, result.ok ? 200 : 400, result);
      }
      if (req.method === "POST" && url.pathname === "/api/deal") {
        const body = await readBody(req);
        const result = await withState((state) => advanceDeal(state, sessionUser(state, bearer(req)), body.dealId, body.action));
        return send(res, result.ok ? 200 : 400, result);
      }
      if (req.method === "POST" && url.pathname === "/api/invoice") {
        const body = await readBody(req);
        const result = await withState((state) => createInvoice(state, sessionUser(state, bearer(req)), body.tariff || "PRO"));
        return send(res, result.ok ? 200 : 400, result);
      }
      if (req.method === "POST" && url.pathname === "/api/receipt") {
        const body = await readBody(req);
        const result = await withState((state) => attachReceipt(state, sessionUser(state, bearer(req)), body.invoiceId, body.receiptText));
        return send(res, result.ok ? 200 : 400, result);
      }
      if (req.method === "GET" && url.pathname === "/api/invite") {
        const result = await withState((state) => {
          const user = sessionUser(state, bearer(req));
          if (!user) return { ok: false, code: "auth" };
          const pack = invitePack(state, user, publicBaseUrl);
          let qr = "";
          try {
            qr = qrSvg(pack.start);
          } catch {
            qr = qrSvg(user.referralCode);
          }
          return { ok: true, ...pack, qr };
        });
        return send(res, result.ok ? 200 : 401, result);
      }
      if (req.method === "POST" && url.pathname === "/api/sold") {
        const body = await readBody(req);
        const result = await withState((state) => markSold(state, sessionUser(state, bearer(req)), body.listingId));
        return send(res, result.ok ? 200 : 400, result);
      }
      if (req.method === "POST" && url.pathname === "/api/profile") {
        const body = await readBody(req);
        const result = await withState((state) => updateProfile(state, sessionUser(state, bearer(req)), body));
        return send(res, result.ok ? 200 : 400, result);
      }
      if (req.method === "POST" && url.pathname === "/api/offer") {
        const body = await readBody(req);
        const result = await withState((state) => offerPrice(state, sessionUser(state, bearer(req)), body.listingId, body.price));
        return send(res, result.ok ? 200 : 400, result);
      }
      if (req.method === "POST" && url.pathname === "/api/review") {
        const body = await readBody(req);
        const result = await withState((state) => addReview(state, sessionUser(state, bearer(req)), body.dealId, body.rating, body.text));
        return send(res, result.ok ? 200 : 400, result);
      }
      if (req.method === "POST" && url.pathname === "/api/complaint") {
        const body = await readBody(req);
        const result = await withState((state) => fileComplaint(state, sessionUser(state, bearer(req)), body));
        return send(res, result.ok ? 200 : 400, result);
      }
      if (req.method === "POST" && url.pathname === "/api/photo") {
        const body = await readBody(req);
        const result = await withState((state) => attachPhoto(state, sessionUser(state, bearer(req)), body.draftId, body.dataUrl));
        return send(res, result.ok ? 200 : 400, result);
      }
      if (req.method === "POST" && url.pathname === "/api/bulk-status") {
        const body = await readBody(req);
        const result = await withState((state) => bulkStatus(state, sessionUser(state, bearer(req)), body.listingIds, body.status));
        return send(res, result.ok ? 200 : 400, result);
      }
      if (req.method === "POST" && url.pathname === "/api/refresh") {
        const body = await readBody(req);
        const result = await withState((state) => refreshListing(state, sessionUser(state, bearer(req)), body.listingId));
        return send(res, result.ok ? 200 : 400, result);
      }
      if (req.method === "GET" && url.pathname === "/api/eval") {
        const result = await withState((state) => evaluateListing(state, state.listings[url.searchParams.get("listingId")]));
        return send(res, result.ok ? 200 : 400, result);
      }
      if (req.method === "GET" && url.pathname === "/api/analytics") {
        const result = await withState((state) => {
          const user = sessionUser(state, bearer(req));
          return user ? userAnalytics(state, user) : { ok: false };
        });
        return send(res, result.ok ? 200 : 401, result);
      }
      if (req.method === "GET" && url.pathname === "/api/communities") {
        return send(res, 200, { ok: true, communities: COMMUNITIES });
      }
      if (req.method === "GET" && url.pathname.startsWith("/api/community/")) {
        const id = url.pathname.slice("/api/community/".length);
        const result = await withState((state) => communityFeed(state, id, sessionUser(state, bearer(req))));
        return send(res, result.ok ? 200 : 400, result);
      }
      if (req.method === "GET" && url.pathname === "/api/notifications") {
        const result = await withState((state) => {
          const user = sessionUser(state, bearer(req));
          return user ? listNotifications(state, user) : { ok: false };
        });
        return send(res, result.ok ? 200 : 401, result);
      }
      if (req.method === "POST" && url.pathname === "/api/support") {
        const body = await readBody(req);
        const result = await withState((state) => answerKnowledge(state, body.text));
        return send(res, 200, result);
      }
      if (req.method === "GET" && url.pathname === "/api/mine") {
        const result = await withState((state) => {
          const user = sessionUser(state, bearer(req));
          if (!user) return { ok: false };
          return {
            ok: true,
            listings: Object.values(state.listings).filter((l) => l.ownerId === user.id),
            deals: Object.values(state.deals).filter((d) => d.buyerId === user.id || d.sellerId === user.id),
            invoices: Object.values(state.invoices).filter((i) => i.userId === user.id),
          };
        });
        return send(res, result.ok ? 200 : 401, result);
      }
      if (req.method === "POST" && url.pathname === "/api/staff/login") {
        const body = await readBody(req);
        const result = await withState((state) => staffLogin(state, body.code));
        return send(res, result.ok ? 200 : 401, result);
      }
      if (req.method === "GET" && url.pathname === "/api/staff/board") {
        const result = await withState((state) => {
          const auth = staffFromSession(state, bearer(req));
          if (!auth.ok) return auth;
          return staffBoard(state, auth.kind, auth.person.id);
        });
        return send(res, result.ok ? 200 : 401, result);
      }
      if (req.method === "POST" && url.pathname === "/api/staff/task") {
        const body = await readBody(req);
        const result = await withState((state) => {
          const auth = staffFromSession(state, bearer(req));
          if (!auth.ok) return auth;
          return staffUpdateOwnTask(state, auth, body.taskId, body.status);
        });
        return send(res, result.ok ? 200 : result.code === "staff_auth" ? 401 : 400, result);
      }
      if (req.method === "POST" && url.pathname === "/api/staff/task-create") {
        const body = await readBody(req);
        const result = await withState((state) => {
          const auth = staffFromSession(state, bearer(req));
          if (!auth.ok) return auth;
          return staffCreateTask(state, auth, body);
        });
        return send(res, result.ok ? 200 : result.code === "staff_auth" ? 401 : 400, result);
      }
      if (req.method === "POST" && url.pathname === "/max/webhook") {
        const body = await readBody(req);
        const result = await withState((state) => handleMarketUpdate(state, body, { token: botToken, publicBaseUrl }));
        return send(res, 200, { ok: true, ...result });
      }
      if (url.pathname.startsWith("/api/owner/")) {
        if (!ownerToken || bearer(req) !== ownerToken) return send(res, 401, { ok: false, code: "owner_auth" });
        if (req.method === "GET" && url.pathname === "/api/owner/dashboard") {
          const result = await withState((state) => ({ ok: true, ...ownerDashboard(state) }));
          return send(res, 200, result);
        }
        if (req.method === "POST" && url.pathname === "/api/owner/buyout") {
          const body = await readBody(req);
          const result = await withState((state) => ownerBuyoutAction(state, body.listingId, body.action, body));
          return send(res, result.ok ? 200 : 400, result);
        }
        if (req.method === "POST" && url.pathname === "/api/owner/invoice") {
          const body = await readBody(req);
          const result = await withState((state) => (body.ids ? bulkConfirmInvoices(state, body.ids) : reviewInvoice(state, body.invoiceId, body.action)));
          return send(res, result.ok ? 200 : 400, result);
        }
        if (req.method === "POST" && url.pathname === "/api/owner/settings") {
          const body = await readBody(req);
          const result = await withState((state) => updateSettings(state, body));
          return send(res, 200, result);
        }
        if (req.method === "GET" && url.pathname === "/api/owner/team") {
          const result = await withState((state) => ({ ok: true, ...teamOverview(state) }));
          return send(res, 200, result);
        }
        if (req.method === "POST" && url.pathname === "/api/owner/employee") {
          const body = await readBody(req);
          const result = await withState((state) => createEmployee(state, body));
          return send(res, result.ok ? 200 : 400, result);
        }
        if (req.method === "POST" && url.pathname === "/api/owner/assistant") {
          const body = await readBody(req);
          const result = await withState((state) => createAssistant(state, body));
          return send(res, result.ok ? 200 : 400, result);
        }
        if (req.method === "POST" && url.pathname === "/api/owner/task") {
          const body = await readBody(req);
          const result = await withState((state) => (body.taskId ? updateTask(state, body.taskId, body) : createTask(state, body)));
          return send(res, result.ok ? 200 : 400, result);
        }
        if (req.method === "POST" && url.pathname === "/api/owner/moderate") {
          const body = await readBody(req);
          const result = await withState((state) => moderateUser(state, body.userId, body.action, body.reason));
          return send(res, result.ok ? 200 : 400, result);
        }
      }
      return send(res, 404, { ok: false, code: "not_found" });
    } catch (error) {
      return send(res, 400, { ok: false, code: "bad_request", message: String(error.message || error) });
    }
  });
}

async function serveWeb(res, relative) {
  const safe = relative.replaceAll("\\", "/");
  if (safe.includes("..")) return send(res, 400, { ok: false, code: "bad_path" });
  const file = path.join(webDir, safe);
  try {
    const body = await fs.readFile(file);
    const type = safe.endsWith(".css")
      ? "text/css"
      : safe.endsWith(".js")
        ? "text/javascript"
        : safe.endsWith(".svg")
          ? "image/svg+xml"
          : safe.endsWith(".jpg") || safe.endsWith(".jpeg")
            ? "image/jpeg"
            : safe.endsWith(".png")
              ? "image/png"
              : "text/html";
    res.writeHead(200, { "content-type": `${type}; charset=utf-8` });
    res.end(body);
  } catch {
    send(res, 404, { ok: false, code: "ui_missing" });
  }
}

function bearer(req) {
  const header = req.headers.authorization ?? "";
  return header.startsWith("Bearer ") ? header.slice(7) : "";
}

function send(res, status, body) {
  res.writeHead(status, { "content-type": "application/json; charset=utf-8", "access-control-allow-origin": "*" });
  res.end(JSON.stringify(body));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", (chunk) => chunks.push(chunk));
    req.on("end", () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}"));
      } catch (error) {
        reject(error);
      }
    });
    req.on("error", reject);
  });
}

export function ensureOwnerTokenFile() {
  return makeId("own");
}
