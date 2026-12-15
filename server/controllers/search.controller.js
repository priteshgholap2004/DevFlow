import Project from "../models/Project.js";
import Task from "../models/Task.js";

function escapeRegex(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export const globalSearch = async (req, res) => {
    try {
        const query = req.query.q?.trim() || "";

        if (!query) {
            return res.status(200).json({
                success: true,
                data: { projects: [], tasks: [] },
            });
        }

        const regex = new RegExp(escapeRegex(query), "i");

        const [projects, tasks] = await Promise.all([
            Project.find({
                owner: req.user._id,
                $or: [{ name: regex }, { description: regex }],
            })
                .select("name description status progress")
                .limit(6),
            Task.find({
                owner: req.user._id,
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
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};
