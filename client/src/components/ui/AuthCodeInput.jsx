export default function AuthCodeInput({ id, value, onChange }) {
    return (
        <div>
            <label htmlFor={id} className="mb-1.5 block text-sm font-medium">8-digit email code</label>
            <input id={id} className="field w-full" value={value} autoComplete="one-time-code"
                inputMode="numeric" pattern="[0-9]{8}" required maxLength={8}
                onChange={(event) => onChange(event.target.value.replace(/\D/g, ""))} />
        </div>
    );
}
