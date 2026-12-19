export function httpError(status, message) {
    return Object.assign(new Error(message), { status });
}

export function sendError(res, error) {
    if (error.code === 11000) {
        return res.status(409).json({ success: false, message: "That record already exists." });
    }
    const status = error.status || (["ValidationError", "CastError"].includes(error.name) ? 400 : 500);
    const message = status >= 500
        ? (status === 503 ? "Service temporarily unavailable." : "Internal Server Error")
        : (error.status && !error.type ? error.message : "Invalid request data.");
    return res.status(status).json({ success: false, message });
}

export function validateFields(body, fields) {
    if (!body || typeof body !== "object" || Array.isArray(body)) {
        throw httpError(400, "A JSON object is required.");
    }
    for (const [key, max] of Object.entries(fields)) {
        if (body[key] !== undefined && (typeof body[key] !== "string" || body[key].length > max)) {
            throw httpError(400, `Invalid ${key}.`);
        }
    }
}
