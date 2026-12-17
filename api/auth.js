const {
    createSessionCookie,
    clearSessionCookie,
    getAuthConfig,
    hasAdminSession,
    isAuthConfigured,
    isSameOrigin,
    safeEqual
} = require("../lib/server-auth");

function respond(res, status, body) {
    res.setHeader("Cache-Control", "no-store");
    return res.status(status).json(body);
}

module.exports = function handler(req, res) {
    if (req.method === "GET") {
        if (!isAuthConfigured()) {
            return respond(res, 503, { authenticated: false, error: "Login server belum dikonfigurasi." });
        }
        return respond(res, 200, { authenticated: hasAdminSession(req) });
    }

    if (req.method === "DELETE") {
        if (!isSameOrigin(req)) {
            return respond(res, 403, { error: "Permintaan tidak diizinkan." });
        }
        res.setHeader("Set-Cookie", clearSessionCookie());
        return respond(res, 200, { authenticated: false });
    }

    if (req.method !== "POST") {
        res.setHeader("Allow", "GET, POST, DELETE");
        return respond(res, 405, { error: "Metode tidak diizinkan." });
    }

    if (!isSameOrigin(req)) {
        return respond(res, 403, { error: "Permintaan tidak diizinkan." });
    }
    if (!isAuthConfigured()) {
        return respond(res, 503, { error: "Login server belum dikonfigurasi." });
    }

    const { email, password, sessionSecret } = getAuthConfig();
    const suppliedEmail = String(req.body?.email || "").trim().toLowerCase();
    const suppliedPassword = String(req.body?.password || "");
    const emailMatches = safeEqual(suppliedEmail, email);
    const passwordMatches = safeEqual(suppliedPassword, password);
    if (!emailMatches || !passwordMatches) {
        return respond(res, 401, { error: "Email atau password tidak sesuai." });
    }

    res.setHeader("Set-Cookie", createSessionCookie(email, sessionSecret));
    return respond(res, 200, { authenticated: true });
};
