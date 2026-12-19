import { cn } from "../../lib/utils";

const variants = {
    primary: "bg-action text-white hover:bg-primaryHover shadow-glow",
    secondary: "border border-outline bg-card text-text hover:bg-elevated",
    danger: "bg-dangerAction text-white hover:brightness-90",
};

export default function Button({ children, variant = "primary", className, type = "button", ...props }) {
    return (
        <button
            type={type}
            className={cn("inline-flex min-h-9 items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors disabled:opacity-50", variants[variant], className)}
            {...props}
        >
            {children}
        </button>
    );
}
