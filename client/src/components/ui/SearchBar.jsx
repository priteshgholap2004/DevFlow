import { Search } from "lucide-react";

function SearchBar({
  value,
  onChange,
  placeholder = "Search...",
  className = "",
}) {
  return (
    <div
      className={`
        flex
        items-center
        w-full
        h-11
        rounded-full
        border
        border-border
        bg-elevated/80
        px-4
        transition-all
        focus-within:border-primary/50
        focus-within:bg-surface
        focus-within:ring-2
        focus-within:ring-primary/15
        ${className}
      `}
    >
      <Search size={17} className="shrink-0 text-muted" />

      <input
        type="text"
        {...(onChange
          ? {
              value,
              onChange,
            }
          : {
              defaultValue: value,
            })}
        placeholder={placeholder}
        className="min-w-0 flex-1 bg-transparent px-3 text-sm text-text placeholder:text-muted outline-none"
      />
    </div>
  );
}

export default SearchBar;
