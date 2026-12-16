import SearchBar from "../../../components/ui/SearchBar";

function ProjectToolbar({
    search,
    onSearchChange,
    status,
    onStatusChange,
    sort,
    onSortChange,
}) {
    return (
        <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-3.5 shadow-card sm:p-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex-1">
                <SearchBar
                    placeholder="Search projects..."
                    value={search}
                    onChange={(e) => onSearchChange(e.target.value)}
                />
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:flex sm:items-center">
                <select
                    value={status}
                    onChange={(e) => onStatusChange(e.target.value)}
                    className="rounded-full border border-border bg-elevated/80 px-4 py-2 text-xs font-medium text-text outline-none transition focus:border-primary sm:text-sm"
                >
                    <option value="all">All Status</option>
                    <option value="active">Active</option>
                    <option value="review">Review</option>
                    <option value="completed">Completed</option>
                </select>

                <select
                    className="rounded-full border border-border bg-elevated/80 px-4 py-2 text-xs font-medium text-text outline-none transition focus:border-primary sm:text-sm"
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
