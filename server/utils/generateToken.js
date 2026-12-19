import jwt from "jsonwebtoken";

export default function generateToken(user) {
    return jwt.sign(
        { id: user._id, version: user.sessionVersion ?? 0 },
        process.env.JWT_SECRET,
        { algorithm: "HS256", expiresIn: "7d" }
    );
}
