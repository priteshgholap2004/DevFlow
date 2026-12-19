import Button from "../../components/ui/Button";

export function DeveloperLoad({ state, retry, label }) {
    if (!state) return <p role="status" className="text-sm text-muted">Loading {label}…</p>;
    if (state.error) return <p role="alert" className="flex flex-wrap items-center gap-2 text-sm text-danger">
        {state.error}<Button variant="secondary" onClick={retry}>Retry</Button>
    </p>;
    return null;
}

export function DeveloperPagination({ page, setPage, hasMore }) {
    if (page === 1 && !hasMore) return null;
    return <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button variant="secondary" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous page</Button>
        <span className="text-sm text-muted">Page {page}</span>
        <Button variant="secondary" disabled={!hasMore} onClick={() => setPage(page + 1)}>Next page</Button>
    </div>;
}
