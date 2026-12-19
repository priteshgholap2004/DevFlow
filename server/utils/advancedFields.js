import mongoose from "mongoose";
import { httpError } from "./httpError.js";

export function cleanText(value, limit, label, { empty = false } = {}) {
    if (typeof value !== "string" || value.length > limit || (!empty && !value.trim())) {
        throw httpError(400, `Invalid ${label}.`);
    }
    return value.trim();
}

export function textLabels(values) {
    if (!Array.isArray(values) || values.length > 12) throw httpError(400, "Use up to 12 labels.");
    return [...new Set(values.map((value) => cleanText(value, 32, "label")))];
}

export function objectIds(values, limit, label) {
    if (!Array.isArray(values) || values.length > limit || values.some((id) => !mongoose.isObjectIdOrHexString(id))) {
        throw httpError(400, `Invalid ${label}.`);
    }
    return [...new Set(values.map((id) => String(id).toLowerCase()))];
}
