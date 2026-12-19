import SearchBar from "../../../components/ui/SearchBar";

function ProjectToolbar({
    search,
    onSearchChange,
    status,
    onStatusChange,
    sort,
    onSortChange,
    archive,
    onArchiveChange,
}) {
    return (
        <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-3.5 shadow-card sm:p-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex-1">
                <SearchBar
                    placeholder="Search projects..."
                    value={search}
                    onChange={(e) => onSearchChange(e.target.value)}
                />
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
                <select className="field w-full sm:w-auto" aria-label="Project archive" value={archive} onChange={(event) => onArchiveChange(event.target.value)}>
                    <option value="active">Active projects</option>
                    <option value="archived">Archived projects</option>
                    <option value="all">All projects</option>
                </select>
                <select
                    aria-label="Project status"
                    value={status}
                    onChange={(e) => onStatusChange(e.target.value)}
                    className="field w-full sm:w-auto"
                >
                    <option value="all">All Status</option>
                    <option value="active">Active</option>
                    <option value="review">Review</option>
                    <option value="completed">Completed</option>
                </select>

                <select
                    className="field w-full sm:w-auto"
                    aria-label="Sort projects"
                    value={sort}
                    onChange={(e) => onSortChange(e.target.value)}
                >
                    <option value="newest">Newest</option>
                    <option value="progress">Progress</option>
                    <option value="due">Due Date</option>
                </select>
            </div>
        </div>
    );
}

export default ProjectToolbar;
