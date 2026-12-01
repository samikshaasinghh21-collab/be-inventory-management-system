const INTERNAL_MESSAGE = "Internal server error";
const SAFE_SERVER_ERRORS = Object.freeze({
  BANK_GUARANTEE_SCHEMA_REQUIRED: "Bank guarantee database migration 013 is required. Contact your administrator to apply pending migrations.",
});

export const sanitizeErrorPayload = (statusCode, payload, isProduction) => {
  if (!isProduction || Number(statusCode) < 500 || !payload || typeof payload !== "object") {
    return payload;
  }
  const safeMessage = SAFE_SERVER_ERRORS[payload.code];
  if (safeMessage) return { ...payload, error: safeMessage };
  return {
    ...payload,
    code: payload.code || "INTERNAL_ERROR",
    error: INTERNAL_MESSAGE,
    ...(Object.hasOwn(payload, "message") ? { message: INTERNAL_MESSAGE } : {}),
  };
};

export const sanitizeErrorResponses = (isProduction) => (_req, res, next) => {
  const sendJson = res.json.bind(res);
  res.json = (payload) => sendJson(sanitizeErrorPayload(res.statusCode, payload, isProduction));
  next();
};

