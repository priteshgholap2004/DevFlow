import express from "express";
import protect from "../middleware/auth.middleware.js";
import { createSprint, deleteSprint, getSprint, listSprints, transitionSprint, updateSprint } from "../controllers/sprint.controller.js";
import { listWork, planWork } from "../controllers/workPlanning.controller.js";
import { createResource, deleteResource, getResource, listResources, updateResource } from "../controllers/developerResource.controller.js";

const router = express.Router();
router.use("/:id/developer", protect, (req, res, next) => {
    res.set("Cache-Control", "private, no-store");
    next();
});
router.get("/:id/developer/work", listWork);
router.patch("/:id/developer/work/:taskId", planWork);
router.get("/:id/developer/sprints", listSprints);
router.post("/:id/developer/sprints", createSprint);
router.get("/:id/developer/sprints/:sprintId", getSprint);
router.put("/:id/developer/sprints/:sprintId", updateSprint);
router.patch("/:id/developer/sprints/:sprintId/state", transitionSprint);
router.delete("/:id/developer/sprints/:sprintId", deleteSprint);
router.get("/:id/developer/resources/:kind", listResources);
router.post("/:id/developer/resources/:kind", createResource);
router.get("/:id/developer/resources/:kind/:resourceId", getResource);
router.put("/:id/developer/resources/:kind/:resourceId", updateResource);
router.delete("/:id/developer/resources/:kind/:resourceId", deleteResource);

export default router;
