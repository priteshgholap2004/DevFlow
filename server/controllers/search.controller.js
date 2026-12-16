import Project from "../models/Project.js";
import Task from "../models/Task.js";
import { buildProjectScopeFilter } from "../utils/workspaceAccess.js";

function escapeRegex(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export const globalSearch = async (req, res) => {
    try {
        const query = req.query.q?.trim() || "";
        const { workspaceId } = req.query;

        if (!query) {
            return res.status(200).json({
                success: true,
                data: { projects: [], tasks: [] },
            });
        }

        const regex = new RegExp(escapeRegex(query), "i");
        const projectScope = await buildProjectScopeFilter(
            req.user._id,
            workspaceId
        );
        const accessibleProjects = await Project.find(projectScope).select("_id");
        const projectIds = accessibleProjects.map((p) => p._id);

        const [projects, tasks] = await Promise.all([
            Project.find({
                _id: { $in: projectIds },
                $or: [{ name: regex }, { description: regex }],
            })
                .select("name description status progress")
                .limit(6),
            Task.find({
                project: { $in: projectIds },
                $or: [{ title: regex }, { description: regex }],
            })
                .populate("project", "name")
                .select("title status priority dueDate project")
                .limit(6),
        ]);

        res.status(200).json({
            success: true,
            data: { projects, tasks },
        });
    } catch (error) {
        const statusCode = error.status || 500;
        res.status(statusCode).json({
            success: false,
            message: error.message,
        });
    }
};
