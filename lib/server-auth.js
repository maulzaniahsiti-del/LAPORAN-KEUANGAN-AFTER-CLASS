const crypto = require("node:crypto");

const SESSION_COOKIE = "__Host-after-class-session";
const SESSION_MAX_AGE_SECONDS = 8 * 60 * 60;

function getAuthConfig() {
    return {
        email: (process.env.ADMIN_EMAIL || "").trim().toLowerCase(),
        password: process.env.ADMIN_PASSWORD || "",
        sessionSecret: process.env.ADMIN_SESSION_SECRET || ""
    };
}

function isAuthConfigured() {
    const config = getAuthConfig();
    return Boolean(config.email && config.password.length >= 16 && config.sessionSecret.length >= 32);
}

function safeEqual(left, right) {
    const leftBuffer = Buffer.from(String(left));
    const rightBuffer = Buffer.from(String(right));
    return leftBuffer.length === rightBuffer.length && crypto.timingSafeEqual(leftBuffer, rightBuffer);
}

function sessionSignature(email, expiresAt, secret) {
    return crypto
        .createHmac("sha256", secret)
        .update(`${email}\n${expiresAt}`)
        .digest("base64url");
}

function createSessionCookie(email, secret) {
    const expiresAt = Date.now() + SESSION_MAX_AGE_SECONDS * 1000;
    const signature = sessionSignature(email, expiresAt, secret);
    const value = `${expiresAt}.${signature}`;
    return `${SESSION_COOKIE}=${value}; Path=/; Max-Age=${SESSION_MAX_AGE_SECONDS}; Secure; HttpOnly; SameSite=Strict`;
}

function clearSessionCookie() {
    return `${SESSION_COOKIE}=; Path=/; Max-Age=0; Secure; HttpOnly; SameSite=Strict`;
}

function getSessionValue(request) {
    const cookies = String(request.headers.cookie || "").split(";");
    const prefix = `${SESSION_COOKIE}=`;
    const cookie = cookies.map(value => value.trim()).find(value => value.startsWith(prefix));
    return cookie ? cookie.slice(prefix.length) : "";
}

function hasAdminSession(request) {
    const { email, sessionSecret } = getAuthConfig();
    if (!email || !sessionSecret) return false;

    const value = getSessionValue(request);
    const separator = value.indexOf(".");
    if (separator < 1) return false;

    const expiresAt = Number(value.slice(0, separator));
    if (!Number.isSafeInteger(expiresAt) || expiresAt <= Date.now()) return false;

    const actualSignature = value.slice(separator + 1);
    const expectedSignature = sessionSignature(email, expiresAt, sessionSecret);
    return safeEqual(actualSignature, expectedSignature);
}

function isSameOrigin(request) {
    const origin = request.headers.origin;
    const host = request.headers.host;
    if (!origin || !host) return false;

    try {
        return new URL(origin).host.toLowerCase() === host.toLowerCase();
    } catch {
        return false;
    }
}

module.exports = {
    SESSION_MAX_AGE_SECONDS,
    createSessionCookie,
    clearSessionCookie,
    getAuthConfig,
    hasAdminSession,
    isAuthConfigured,
    isSameOrigin,
    safeEqual
};
