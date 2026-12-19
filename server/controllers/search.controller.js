import Project from "../models/Project.js";
import Task from "../models/Task.js";
import { buildProjectScopeFilter } from "../utils/workspaceAccess.js";

import { withProjectStats } from "../utils/syncProjectStats.js";
import { httpError, sendError } from "../utils/httpError.js";

function escapeRegex(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export const globalSearch = async (req, res) => {
    try {
        const { workspaceId, q = "" } = req.query;
        if (typeof q !== "string" || q.length > 120) throw httpError(400, "Invalid search query.");
        const query = q.trim();
        const projectScope = await buildProjectScopeFilter(req.user._id, workspaceId);

        if (!query) {
            return res.status(200).json({
                success: true,
                data: { projects: [], tasks: [] },
            });
        }

        const regex = new RegExp(escapeRegex(query), "i");
        const accessibleProjects = await Project.find(projectScope).select("_id");
        const projectIds = accessibleProjects.map((p) => p._id);

        const [projects, tasks] = await Promise.all([
            Project.find({
                _id: { $in: projectIds },
                $or: [{ name: regex }, { description: regex }, { category: regex }, { tags: regex }],
            })
                .select("name description status workspace")
                .limit(6),
            Task.find({
                project: { $in: projectIds },
                $or: [{ title: regex }, { description: regex }, { labels: regex }],
            })
                .populate("project", "name")
                .select("title status priority dueDate project")
                .limit(6),
        ]);

        res.status(200).json({
            success: true,
            data: { projects: (await withProjectStats(projects)).map(({ _id, name, description, status, progress }) => ({
                _id, name, description, status, progress,
            })), tasks },
        });
    } catch (error) {
        sendError(res, error);
    }
};
