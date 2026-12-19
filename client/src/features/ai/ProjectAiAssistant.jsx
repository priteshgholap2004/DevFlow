import { useEffect, useState } from "react";
import { Check, Copy, Plus, Sparkles, X } from "lucide-react";
import Button from "../../components/ui/Button";
import DashboardPanel from "../../components/common/DashboardPanel";
import {
    draftProjectDoc,
    draftProjectTasks,
    getAiStatus,
    summarizeProject,
} from "../../api/aiApi";

const TABS = [
    { key: "tasks", label: "Draft Tasks" },
    { key: "summary", label: "Summary & Delays" },
    { key: "doc", label: "Doc Draft" },
];

function ProjectAiAssistant({ projectId, projectDueDate, onAcceptDraftTask }) {
    const [status, setStatus] = useState({ enabled: false, loading: true });
    const [tab, setTab] = useState("tasks");
    const [consent, setConsent] = useState(false);
    const [prompt, setPrompt] = useState("");
    const [generating, setGenerating] = useState(false);
    const [error, setError] = useState("");

    const [drafts, setDrafts] = useState([]);
    const [savingIndex, setSavingIndex] = useState(null);
    const [summaryResult, setSummaryResult] = useState(null);
    const [docMarkdown, setDocMarkdown] = useState("");
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        let ignore = false;
        const loadStatus = async () => {
            try {
                const response = await getAiStatus();
                if (!ignore) {
                    setStatus({ ...response.data.data, loading: false });
                }
            } catch {
                if (!ignore) {
                    setStatus({ enabled: false, loading: false });
                }
            }
        };
        loadStatus();
        return () => {
            ignore = true;
        };
    }, []);

    const handleGenerate = async () => {
        if (!consent || !status.enabled || generating) return;
        setError("");
        setGenerating(true);

        try {
            if (tab === "tasks") {
                const res = await draftProjectTasks(projectId, {
                    consent: true,
                    prompt,
                });
                setDrafts(res.data.data.drafts || []);
            } else if (tab === "summary") {
                const res = await summarizeProject(projectId, {
                    consent: true,
                });
                setSummaryResult(res.data.data);
            } else {
                const res = await draftProjectDoc(projectId, {
                    consent: true,
                    prompt,
                });
                setDocMarkdown(res.data.data.markdown || "");
            }
        } catch (err) {
            setError(
                err.response?.data?.message || "Failed to generate AI output."
            );
        } finally {
            setGenerating(false);
        }
    };

    const handleSaveDraft = async (draft, index) => {
        if (!onAcceptDraftTask) return;
        try {
            setSavingIndex(index);
            setError("");
            await onAcceptDraftTask({
                title: draft.title,
                description: [
                    draft.description,
                    draft.subtasks?.length
                        ? `Suggested steps:\n- ${draft.subtasks.join("\n- ")}`
                        : "",
                ]
                    .filter(Boolean)
                    .join("\n\n"),
                priority: draft.priority,
                status: "Todo",
                dueDate: projectDueDate
                    ? String(projectDueDate).slice(0, 10)
                    : new Date().toISOString().slice(0, 10),
            });
            setDrafts((prev) => prev.filter((_, i) => i !== index));
        } catch (err) {
            setError(
                err.response?.data?.message || "Failed to save draft task."
            );
        } finally {
            setSavingIndex(null);
        }
    };

    const handleCopy = async (text) => {
        try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
        } catch {
            // Ignore clipboard permission errors
        }
    };

    return (
        <DashboardPanel
            title="AI Assistant (Optional)"
            description="Draft tasks, summarize progress, or outline documentation. Nothing is saved automatically."
        >
            {status.loading ? (
                <p className="py-4 text-sm text-muted">
                    Checking AI availability...
                </p>
            ) : !status.enabled ? (
                <div className="flex items-start gap-3 rounded-xl border border-border bg-background p-4 text-sm text-muted">
                    <Sparkles size={18} className="mt-0.5 shrink-0 text-primary" />
                    <p>
                        Optional AI features are currently disabled because no
                        external AI provider is configured on this server. All
                        core DevFlow features work normally without it.
                    </p>
                </div>
            ) : (
                <div className="space-y-4">
                    <div className="flex flex-wrap gap-2">
                        {TABS.map((item) => (
                            <button
                                key={item.key}
                                type="button"
                                onClick={() => {
                                    setTab(item.key);
                                    setError("");
                                }}
                                className={`rounded-xl px-3.5 py-1.5 text-xs font-medium transition sm:text-sm ${
                                    tab === item.key
                                        ? "bg-primary text-white"
                                        : "border border-border bg-background text-muted hover:text-text"
                                }`}
                            >
                                {item.label}
                            </button>
                        ))}
                    </div>

                    {tab !== "summary" && (
                        <div>
                            <label className="mb-1.5 block text-xs font-medium text-muted">
                                Prompt (max 1000 characters)
                            </label>
                            <textarea
                                rows="3"
                                maxLength={1000}
                                value={prompt}
                                onChange={(e) => setPrompt(e.target.value)}
                                placeholder={
                                    tab === "tasks"
                                        ? "Describe the feature or milestone you want to break into tasks..."
                                        : "Describe the documentation outline you need..."
                                }
                                className="w-full resize-none rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-text placeholder:text-muted outline-none focus:border-primary"
                            />
                        </div>
                    )}

                    <label className="flex items-start gap-2.5 text-xs text-muted">
                        <input
                            type="checkbox"
                            checked={consent}
                            onChange={(e) => setConsent(e.target.checked)}
                            className="mt-0.5 rounded border-border"
                        />
                        <span>
                            I consent to sending this project&apos;s title,
                            description, and summary counts to the configured AI
                            provider ({status.provider}). I will review results
                            before saving.
                        </span>
                    </label>

                    {error && (
                        <div className="rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
                            {error}
                        </div>
                    )}

                    <div>
                        <Button
                            onClick={handleGenerate}
                            disabled={
                                !consent ||
                                generating ||
                                (tab !== "summary" && !prompt.trim())
                            }
                        >
                            <Sparkles size={16} />
                            {generating ? "Generating..." : "Generate"}
                        </Button>
                    </div>

                    {tab === "tasks" && drafts.length > 0 && (
                        <div className="space-y-3 border-t border-border pt-4">
                            <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                                Review Drafts Before Saving
                            </p>
                            {drafts.map((draft, index) => (
                                <div
                                    key={`${draft.title}-${index}`}
                                    className="rounded-xl border border-border bg-background p-4 space-y-2"
                                >
                                    <div className="flex flex-wrap items-start justify-between gap-2">
                                        <div>
                                            <h3 className="text-sm font-semibold text-text">
                                                {draft.title}
                                            </h3>
                                            <p className="text-xs capitalize text-muted">
                                                Priority: {draft.priority}
                                            </p>
                                        </div>

                                        <div className="flex items-center gap-2">
                                            <Button
                                                variant="secondary"
                                                onClick={() =>
                                                    handleSaveDraft(
                                                        draft,
                                                        index
                                                    )
                                                }
                                                disabled={savingIndex === index}
                                                className="px-3 py-1.5 text-xs"
                                            >
                                                <Plus size={14} />
                                                {savingIndex === index
                                                    ? "Saving..."
                                                    : "Save as Task"}
                                            </Button>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setDrafts((prev) =>
                                                        prev.filter(
                                                            (_, i) =>
                                                                i !== index
                                                        )
                                                    )
                                                }
                                                className="rounded-lg p-1.5 text-muted hover:bg-hover hover:text-text"
                                                aria-label="Discard draft"
                                            >
                                                <X size={15} />
                                            </button>
                                        </div>
                                    </div>
                                    {draft.description && (
                                        <p className="text-xs text-muted">
                                            {draft.description}
                                        </p>
                                    )}
                                    {draft.subtasks?.length > 0 && (
                                        <ul className="list-disc space-y-0.5 pl-4 text-xs text-muted">
                                            {draft.subtasks.map((sub) => (
                                                <li key={sub}>{sub}</li>
                                            ))}
                                        </ul>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}

                    {tab === "summary" && summaryResult && (
                        <div className="space-y-3 rounded-xl border border-border bg-background p-4">
                            <div className="flex items-center justify-between gap-2">
                                <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                                    Project Summary
                                </p>
                                <button
                                    type="button"
                                    onClick={() =>
                                        handleCopy(
                                            [
                                                summaryResult.summary,
                                                ...(summaryResult.insights ||
                                                    []),
                                            ].join("\n")
                                        )
                                    }
                                    className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                                >
                                    {copied ? (
                                        <Check size={13} />
                                    ) : (
                                        <Copy size={13} />
                                    )}
                                    {copied ? "Copied" : "Copy"}
                                </button>
                            </div>
                            <p className="text-sm text-text">
                                {summaryResult.summary}
                            </p>
                            {summaryResult.insights?.length > 0 && (
                                <ul className="list-disc space-y-1 pl-4 text-xs text-muted">
                                    {summaryResult.insights.map((item) => (
                                        <li key={item}>{item}</li>
                                    ))}
                                </ul>
                            )}
                        </div>
                    )}

                    {tab === "doc" && docMarkdown && (
                        <div className="space-y-2 rounded-xl border border-border bg-background p-4">
                            <div className="flex items-center justify-between gap-2">
                                <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                                    Markdown Draft
                                </p>
                                <button
                                    type="button"
                                    onClick={() => handleCopy(docMarkdown)}
                                    className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                                >
                                    {copied ? (
                                        <Check size={13} />
                                    ) : (
                                        <Copy size={13} />
                                    )}
                                    {copied ? "Copied" : "Copy"}
                                </button>
                            </div>
                            <pre className="max-h-64 overflow-auto whitespace-pre-wrap text-xs text-text">
                                {docMarkdown}
                            </pre>
                        </div>
                    )}
                </div>
            )}
        </DashboardPanel>
    );
}

export default ProjectAiAssistant;
