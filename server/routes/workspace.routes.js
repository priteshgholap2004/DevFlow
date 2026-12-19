import express from "express";
import protect from "../middleware/auth.middleware.js";
import {
    createWorkspace,
    getWorkspaces,
    deleteWorkspace,
    getWorkspaceWorkload,
    setWorkspaceArchive,
    transferWorkspace,
    removeMember,
    updateMemberRole,
    updateWorkspace,
} from "../controllers/workspace.controller.js";

import { createInvitation, listIncomingInvitations, listWorkspaceInvitations, respondToInvitation,
    respondToInvitationLink, revokeInvitation } from "../controllers/invitation.controller.js";

const router = express.Router();

router.route("/").get(protect, getWorkspaces).post(protect, createWorkspace);

router.get("/invitations/inbox", protect, listIncomingInvitations);
router.post("/invitations/redeem", protect, respondToInvitationLink);
router.patch("/invitations/:invitationId/respond", protect, respondToInvitation);
router.put("/:id", protect, updateWorkspace);
router.patch("/:id/archive", protect, setWorkspaceArchive);
router.post("/:id/transfer", protect, transferWorkspace);
router.post("/:id/delete", protect, deleteWorkspace);
router.get("/:id/workload", protect, getWorkspaceWorkload);
router.post("/:id/members", protect, createInvitation);
router.get("/:id/invitations", protect, listWorkspaceInvitations);
router.post("/:id/invitations", protect, createInvitation);
router.delete("/:id/invitations/:invitationId", protect, revokeInvitation);

router
    .route("/:id/members/:userId")
    .put(protect, updateMemberRole)
    .delete(protect, removeMember);

export default router;
