import { Moon, Sun } from "lucide-react";
import { useTheme } from "../../hooks/useTheme";

export default function ThemeToggle() {
    const { isDark, toggleTheme } = useTheme();
    const label = isDark ? "Switch to Light Mode" : "Switch to Dark Mode";
    return (
        <button type="button" className="icon-button" onClick={toggleTheme} aria-label={label} title={label}>
            {isDark ? <Sun size={19} aria-hidden="true" /> : <Moon size={19} aria-hidden="true" />}
        </button>
    );
}
