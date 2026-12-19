import express from "express";
import protect from "../middleware/auth.middleware.js";
import { beginGitHubConnection, disconnectGitHub, finishGitHubConnection, githubStatus } from "../controllers/githubConnection.controller.js";
import { githubInstallations, githubRepositories, importGitHubIssue, linkGitHubRepository,
    projectGitHubItems, projectGitHubStatus, unlinkGitHubRepository } from "../controllers/githubRepository.controller.js";
import { getTaskGitHub, setTaskGitHub } from "../controllers/githubTask.controller.js";

const router = express.Router();
router.use(protect, (req, res, next) => {
    res.set("Cache-Control", "private, no-store");
    next();
});
router.get("/connection", githubStatus);
router.post("/connection/start", beginGitHubConnection);
router.post("/connection/finish", finishGitHubConnection);
router.delete("/connection", disconnectGitHub);
router.get("/installations", githubInstallations);
router.get("/installations/:installation/repositories", githubRepositories);
router.get("/projects/:id", projectGitHubStatus);
router.post("/projects/:id", linkGitHubRepository);
router.delete("/projects/:id", unlinkGitHubRepository);
router.get("/projects/:id/items", projectGitHubItems);
router.post("/projects/:id/import", importGitHubIssue);
router.get("/tasks/:id", getTaskGitHub);
router.put("/tasks/:id", setTaskGitHub);
export default router;
