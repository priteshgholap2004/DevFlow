import { Moon, Sun } from "lucide-react";
import { useTheme } from "../hooks/useTheme";

function AuthLayout({ title, subtitle, children, footer }) {
    const { isDark, toggleTheme } = useTheme();

    return (
        <div className="relative flex min-h-screen items-center justify-center bg-background px-4 py-10">
            <button
                type="button"
                onClick={toggleTheme}
                className="fixed right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full border border-border bg-surface/80 text-muted shadow-card backdrop-blur-xl transition hover:text-text"
                aria-label={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
            >
                {isDark ? <Sun size={18} /> : <Moon size={18} />}
            </button>

            <div className="w-full max-w-md space-y-6 rounded-3xl border border-border bg-card/95 p-6 shadow-card backdrop-blur-2xl sm:p-8">
                <div className="space-y-2 text-center sm:text-left">
                    <div className="inline-flex items-center gap-2.5">
                        <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-blue-600 text-sm font-bold text-white shadow-glow">
                            ◈
                        </div>
                        <span className="text-sm font-semibold tracking-tight text-primary">
                            DevFlow
                        </span>
                    </div>

                    <h1 className="pt-1 text-2xl font-bold tracking-tight text-text sm:text-3xl">
                        {title}
                    </h1>

                    {subtitle && (
                        <p className="text-sm text-muted">
                            {subtitle}
                        </p>
                    )}
                </div>

                {children}

                {footer && (
                    <div className="border-t border-border pt-4 text-center text-sm text-muted">
                        {footer}
                    </div>
                )}
            </div>
        </div>
    );
}

export default AuthLayout;
