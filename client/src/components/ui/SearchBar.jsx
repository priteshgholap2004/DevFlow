import { Search } from "lucide-react";
import { cn } from "../../lib/utils";

export default function SearchBar({ value, onChange, placeholder = "Search…", className }) {
    return (
        <div className={cn("flex min-h-10 min-w-0 items-center gap-2 rounded-lg border border-outline bg-surface px-3 focus-within:ring-2 focus-within:ring-primary", className)}>
            <Search size={17} className="shrink-0 text-muted" aria-hidden="true" />
            <input
                type="search"
                aria-label={placeholder.replace(/[.\u2026]+$/, "")}
                {...(onChange ? { value, onChange } : { defaultValue: value })}
                placeholder={placeholder}
                className="min-w-0 flex-1 bg-transparent py-2 text-sm text-text placeholder:text-muted focus-visible:outline-none"
            />
        </div>
    );
}
