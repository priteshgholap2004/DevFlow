import mongoose from "mongoose";
const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true,
        },

        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
        },

        password: {
            type: String,
            required: true,
            minlength: 6,
        },

        emailVerifiedAt: { type: Date, default: null },
        sessionVersion: { type: Number, min: 0, default: 0 },
        deletedAt: { type: Date, default: null },

        calendar: {
            timeZone: { type: String, default: "UTC" },
            reminderDays: { type: Number, enum: [-1, 0, 1, 3], default: -1 },
        },

        avatar: {
            type: String,
            default: "",
        },
    },
    {
        timestamps: true,
    }
);

const User = mongoose.model("User", userSchema);

export default User;
