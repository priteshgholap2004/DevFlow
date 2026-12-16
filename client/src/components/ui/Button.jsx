import { cn } from "../../lib/utils";

function Button({
  children,
  variant = "primary",
  onClick,
  type = "button",
  disabled = false,
  className = "",
}) {
  const baseStyle =
    "inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium tracking-tight transition-all duration-200 ease-out active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-primary/35 disabled:pointer-events-none disabled:opacity-45";

  const variants = {
    primary:
      "bg-primary text-white hover:bg-primaryHover shadow-glow",

    secondary:
      "bg-surface/90 border border-border text-text hover:bg-hover shadow-sm",

    danger:
      "bg-danger text-white hover:opacity-90 shadow-sm",
  };

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={cn(baseStyle, variants[variant], className)}
    >
      {children}
    </button>
  );
}

export default Button;
