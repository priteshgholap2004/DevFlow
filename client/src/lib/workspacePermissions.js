export function canManageProjects(workspace, userId) {
    if (!userId || workspace?.archivedAt) return false;
    if (!workspace) return true;
    return workspace.owner?._id === userId || workspace.members?.some(({ user, role }) =>
        user?._id === userId && ["Owner", "Admin"].includes(role)) === true;
}
