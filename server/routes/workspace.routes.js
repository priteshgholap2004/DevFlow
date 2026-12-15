import express from "express";
import protect from "../middleware/auth.middleware.js";
import {
    createWorkspace,
    getWorkspaces,
    inviteMember,
    removeMember,
    updateMemberRole,
    updateWorkspace,
} from "../controllers/workspace.controller.js";

const router = express.Router();

router.route("/").get(protect, getWorkspaces).post(protect, createWorkspace);

router.put("/:id", protect, updateWorkspace);

router.post("/:id/members", protect, inviteMember);

router
    .route("/:id/members/:userId")
    .put(protect, updateMemberRole)
    .delete(protect, removeMember);

export default router;
