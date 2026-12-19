import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import User from "../models/User.js";

const unauthorized = (res) => res.status(401).json({
    success: false,
    message: "Authentication required.",
});

export default async function protect(req, res, next) {
    const token = /^Bearer ([^\s]+)$/i.exec(req.get("Authorization") ?? "")?.[1];
    if (!token) return unauthorized(res);

    let decoded;
    try {
        decoded = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] });
    } catch {
        return unauthorized(res);
    }
    if (!mongoose.isObjectIdOrHexString(decoded?.id)) return unauthorized(res);

    const user = await User.findById(decoded.id).select("-password");
    if (!user || user.deletedAt || (decoded.version ?? 0) !== (user.sessionVersion ?? 0)) {
        return unauthorized(res);
    }
    req.user = user;
    req.authExpiresAt = (decoded.exp ?? 0) * 1000;
    next();
}
