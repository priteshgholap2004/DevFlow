import { Workflow } from "lucide-react";
import { Link } from "react-router-dom";

export default function Brand({ to = "/", compact = false, onClick }) {
    return (
        <Link to={to} onClick={onClick} aria-label="DevFlow home" className="inline-flex w-fit items-center gap-2.5 rounded-lg font-bold tracking-tight text-text">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-action text-white">
                <Workflow size={20} aria-hidden="true" />
            </span>
            {!compact && <span>DevFlow</span>}
        </Link>
    );
}
