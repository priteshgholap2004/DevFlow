export default function PageHeader({ title, description, children }) {
    return (
        <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0">
                <h1 className="text-[1.75rem] font-semibold leading-tight tracking-tight text-text sm:text-[2rem]">{title}</h1>
                {description && <p className="mt-1.5 max-w-2xl text-sm leading-6 text-muted">{description}</p>}
            </div>
            {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
        </header>
    );
}
