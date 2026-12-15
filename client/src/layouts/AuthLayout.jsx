function AuthLayout({ title, subtitle, children, footer }) {
    return (
        <div className="flex min-h-screen items-center justify-center bg-background px-4 py-8">
            <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-8 shadow-xl space-y-6">
                <div className="space-y-2">
                    <div className="flex items-center gap-2.5">
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-sm font-bold text-white shadow-glow">
                            ◈
                        </div>
                        <span className="text-sm font-semibold text-primary">
                            DevFlow
                        </span>
                    </div>

                    <h1 className="text-3xl font-bold text-text">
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
