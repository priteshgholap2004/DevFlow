import express from "express";
import {
    registerUser, resendRegistration, verifyRegistration, loginUser, getCurrentUser,
    updateProfile, updatePassword, requestPasswordReset, resetPassword,
    requestEmailChange, verifyEmailChange, uploadAvatar, deleteAccount,
} from "../controllers/auth.controller.js";
import protect from "../middleware/auth.middleware.js";

const router = express.Router();

router.post("/register", registerUser);
router.post("/register/verify", verifyRegistration);
router.post("/register/resend", resendRegistration);
router.post("/login", loginUser);
router.get("/me", protect, getCurrentUser);
router.put("/profile", protect, updateProfile);
router.put("/avatar", protect, uploadAvatar);
router.put("/password", protect, updatePassword);
router.post("/password/forgot", requestPasswordReset);
router.post("/password/reset", resetPassword);
router.post("/email/change", protect, requestEmailChange);
router.post("/email/verify", protect, verifyEmailChange);
router.post("/account/delete", protect, deleteAccount);

export default router;
