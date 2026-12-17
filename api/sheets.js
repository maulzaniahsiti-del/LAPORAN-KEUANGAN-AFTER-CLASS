const {
    hasAdminSession,
    isSameOrigin
} = require("../lib/server-auth");

function respond(res, status, body) {
    res.setHeader("Cache-Control", "no-store");
    return res.status(status).json(body);
}

module.exports = async function handler(req, res) {
    if (req.method !== "POST") {
        res.setHeader("Allow", "POST");
        return respond(res, 405, { error: "Metode tidak diizinkan." });
    }
    if (!isSameOrigin(req)) {
        return respond(res, 403, { error: "Permintaan tidak diizinkan." });
    }
    if (!hasAdminSession(req)) {
        return respond(res, 401, { error: "Silakan masuk kembali untuk menyimpan perubahan." });
    }

    const gasUrl = process.env.GAS_WEB_APP_URL || "";
    const writeSecret = process.env.GAS_WRITE_SECRET || "";
    if (!gasUrl || writeSecret.length < 32) {
        return respond(res, 503, { error: "Penyimpanan server belum dikonfigurasi." });
    }

    let targetUrl;
    try {
        targetUrl = new URL(gasUrl);
    } catch {
        return respond(res, 503, { error: "URL Apps Script server tidak valid." });
    }
    if (targetUrl.protocol !== "https:" || targetUrl.hostname !== "script.google.com" ||
        !targetUrl.pathname.startsWith("/macros/s/") || !targetUrl.pathname.endsWith("/exec")) {
        return respond(res, 503, { error: "URL Apps Script server tidak valid." });
    }

    const payload = req.body?.payload;
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
        return respond(res, 400, { error: "Data transaksi tidak valid." });
    }
    if (!["syncAll", "upsertTransaction", "deleteTransaction"].includes(payload.action || "syncAll")) {
        return respond(res, 400, { error: "Aksi penyimpanan tidak diizinkan." });
    }

    try {
        const upstream = await fetch(targetUrl, {
            method: "POST",
            headers: { "Content-Type": "text/plain;charset=utf-8" },
            body: JSON.stringify({ ...payload, serverSecret: writeSecret }),
            redirect: "follow"
        });
        const responseText = await upstream.text();
        let result;
        try {
            result = JSON.parse(responseText);
        } catch {
            throw new Error("Respons Apps Script bukan JSON yang valid.");
        }

        if (!upstream.ok || result.status !== "ok") {
            return respond(res, 502, { error: result.message || "Apps Script menolak perubahan." });
        }
        return respond(res, 200, { status: "ok", action: result.action });
    } catch (error) {
        console.error("Google Sheets write failed:", error);
        return respond(res, 502, { error: "Gagal menyimpan ke Google Sheets." });
    }
};
