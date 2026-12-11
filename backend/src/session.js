import { createHmac, timingSafeEqual } from "node:crypto";

function sign(value, secret) {
  return createHmac("sha256", secret).update(value).digest("base64url");
}

export function createSessionCookie(sessionId, secret) {
  const signature = sign(sessionId, secret);
  return `unblur_session=${sessionId}.${signature}; HttpOnly; Path=/; SameSite=None; Secure; Max-Age=86400`;
}

export function parseSessionCookie(cookieHeader) {
  if (!cookieHeader) {
    return null;
  }

  const cookie = cookieHeader
    .split(";")
    .map((item) => item.trim())
    .find((item) => item.startsWith("unblur_session="));

  return cookie ? cookie.slice("unblur_session=".length) : null;
}

export function getVerifiedSessionId(cookieValue, secret) {
  if (!cookieValue) {
    return null;
  }

  const separatorIndex = cookieValue.lastIndexOf(".");
  if (separatorIndex < 1) {
    return null;
  }

  const sessionId = cookieValue.slice(0, separatorIndex);
  const signature = cookieValue.slice(separatorIndex + 1);
  const expected = sign(sessionId, secret);
  const actualBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);

  const isValid = actualBuffer.length === expectedBuffer.length
    && timingSafeEqual(actualBuffer, expectedBuffer);

  return isValid ? sessionId : null;
}
