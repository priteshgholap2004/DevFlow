export default function SessionRetry({ retrySession }) {
    return (
        <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-background text-text">
            <p role="alert">Could not restore your session. Check your connection and try again.</p>
            <button className="rounded-lg bg-action px-4 py-2 text-white" onClick={retrySession}>
                Try again
            </button>
            </div>
    );
}
