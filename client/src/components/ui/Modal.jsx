import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { cn } from "../../lib/utils";

export default function Modal({ open, onClose, children, label = "Dialog", placement = "center" }) {
    const ref = useRef(null);
    useEffect(() => {
        const dialog = ref.current;
        if (!open || !dialog) return;
        const trigger = document.activeElement;
        dialog.showModal();
        if (placement === "side") {
            dialog.querySelector("button")?.focus();
        } else if (dialog.contains(document.activeElement) && dialog.querySelector("[data-dialog-focus]")) {
            dialog.querySelector("[data-dialog-focus]").focus();
        }
        return () => {
            if (dialog.open) dialog.close();
            if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus();
        };
    }, [open, placement]);

    if (!open) return null;
    return createPortal(
        <dialog
            ref={ref}
            aria-label={label}
            onCancel={(event) => { event.preventDefault(); onClose(); }}
            onClick={(event) => {
                if (event.target === event.currentTarget) onClose();
            }}
            className={cn(
                "overflow-y-auto bg-card text-text shadow-xl",
                placement === "side"
                    ? "fixed inset-y-0 left-0 right-auto m-0 h-dvh max-h-none w-[min(288px,85vw)] max-w-none border-r border-border"
                    : "m-auto max-h-[calc(100dvh-2rem)] max-w-[calc(100vw-2rem)] rounded-xl border border-border"
            )}
        >
            <div className={cn("min-w-0 max-w-full", placement === "side" && "flex min-h-full flex-col")}>
                {children}
            </div>
        </dialog>,
        document.body
    );
}
