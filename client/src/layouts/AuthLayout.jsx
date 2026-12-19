import Brand from "../components/layout/Brand";
import ThemeToggle from "../components/ui/ThemeToggle";

export default function AuthLayout({ title, subtitle, children, footer }) {
    return (
        <div className="min-h-dvh bg-background">
            <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4 sm:px-8">
                <Brand />
                <ThemeToggle />
            </header>
            <main className="mx-auto flex w-full max-w-[29rem] flex-col px-4 py-8 sm:px-6 sm:py-14">
                <div className="rounded-xl border border-border bg-card p-5 shadow-card sm:p-8">
                    <h1 className="text-[1.75rem] font-semibold tracking-tight text-text">{title}</h1>
                    {subtitle && <p className="mt-1.5 text-sm leading-6 text-muted">{subtitle}</p>}
                    <div className="mt-6">{children}</div>
                    {footer && <div className="mt-6 border-t border-border pt-4 text-sm text-muted">{footer}</div>}
                </div>
            </main>
        </div>
    );
}
