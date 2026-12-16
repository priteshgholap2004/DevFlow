import { useState } from "react";
import { Moon, Sun } from "lucide-react";
import DashboardPanel from "../components/common/DashboardPanel";
import Avatar from "../components/ui/Avatar";
import Button from "../components/ui/Button";
import { updatePassword, updateProfile } from "../api/authApi";
import { useAuth } from "../hooks/useAuth";
import { useTheme } from "../hooks/useTheme";

function Settings() {
    const { user, updateUser } = useAuth();
    const { theme, setTheme } = useTheme();

    const [profileForm, setProfileForm] = useState({
        name: user?.name || "",
        email: user?.email || "",
        avatar: user?.avatar || "",
    });
    const [profileSaving, setProfileSaving] = useState(false);
    const [profileFeedback, setProfileFeedback] = useState({
        type: "",
        text: "",
    });

    const [passwordForm, setPasswordForm] = useState({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
    });
    const [passwordSaving, setPasswordSaving] = useState(false);
    const [passwordFeedback, setPasswordFeedback] = useState({
        type: "",
        text: "",
    });

    const handleProfileSubmit = async (e) => {
        e.preventDefault();
        if (!profileForm.name.trim() || !profileForm.email.trim()) {
            setProfileFeedback({
                type: "error",
                text: "Name and email are required.",
            });
            return;
        }

        try {
            setProfileSaving(true);
            setProfileFeedback({ type: "", text: "" });
            const response = await updateProfile({
                name: profileForm.name.trim(),
                email: profileForm.email.trim(),
                avatar: profileForm.avatar.trim(),
            });
            updateUser(response.data.data);
            setProfileFeedback({
                type: "success",
                text: response.data.message || "Profile updated.",
            });
        } catch (err) {
            setProfileFeedback({
                type: "error",
                text:
                    err.response?.data?.message ||
                    "Failed to update profile.",
            });
        } finally {
            setProfileSaving(false);
        }
    };

    const handlePasswordSubmit = async (e) => {
        e.preventDefault();
        if (!passwordForm.currentPassword || !passwordForm.newPassword) {
            setPasswordFeedback({
                type: "error",
                text: "Please enter your current and new password.",
            });
            return;
        }
        if (passwordForm.newPassword.length < 6) {
            setPasswordFeedback({
                type: "error",
                text: "New password must be at least 6 characters.",
            });
            return;
        }
        if (passwordForm.newPassword !== passwordForm.confirmPassword) {
            setPasswordFeedback({
                type: "error",
                text: "New passwords do not match.",
            });
            return;
        }

        try {
            setPasswordSaving(true);
            setPasswordFeedback({ type: "", text: "" });
            const response = await updatePassword({
                currentPassword: passwordForm.currentPassword,
                newPassword: passwordForm.newPassword,
            });
            setPasswordForm({
                currentPassword: "",
                newPassword: "",
                confirmPassword: "",
            });
            setPasswordFeedback({
                type: "success",
                text: response.data.message || "Password updated.",
            });
        } catch (err) {
            setPasswordFeedback({
                type: "error",
                text:
                    err.response?.data?.message ||
                    "Failed to update password.",
            });
        } finally {
            setPasswordSaving(false);
        }
    };

    return (
        <div className="mx-auto max-w-4xl space-y-6 sm:space-y-8">
            <div>
                <h1 className="text-2xl font-bold tracking-tight text-text sm:text-3xl">
                    Settings
                </h1>
                <p className="mt-1.5 text-sm text-muted">
                    Customize appearance, profile details, and account security.
                </p>
            </div>

            <DashboardPanel
                title="Appearance"
                description="Choose between crisp Apple Light and Dark themes."
            >
                <div className="inline-flex rounded-full border border-border bg-elevated/80 p-1">
                    <button
                        type="button"
                        onClick={() => setTheme("light")}
                        className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium transition sm:text-sm ${
                            theme === "light"
                                ? "bg-surface text-text shadow-sm"
                                : "text-muted hover:text-text"
                        }`}
                    >
                        <Sun size={15} />
                        Light
                    </button>
                    <button
                        type="button"
                        onClick={() => setTheme("dark")}
                        className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium transition sm:text-sm ${
                            theme === "dark"
                                ? "bg-surface text-text shadow-sm"
                                : "text-muted hover:text-text"
                        }`}
                    >
                        <Moon size={15} />
                        Dark
                    </button>
                </div>
            </DashboardPanel>

            <DashboardPanel
                title="Profile Information"
                description="Manage how your account appears across DevFlow."
            >
                <form onSubmit={handleProfileSubmit} className="space-y-5">
                    <div className="flex items-center gap-4">
                        <Avatar
                            name={profileForm.name || user?.name || "User"}
                            image={profileForm.avatar}
                            size="lg"
                        />
                        <div className="min-w-0">
                            <p className="truncate font-semibold text-text">
                                {profileForm.name || user?.name}
                            </p>
                            <p className="truncate text-xs text-muted">
                                {profileForm.email || user?.email}
                            </p>
                        </div>
                    </div>

                    {profileFeedback.text && (
                        <div
                            className={`rounded-2xl border px-4 py-3 text-sm ${
                                profileFeedback.type === "error"
                                    ? "border-danger/25 bg-danger/10 text-danger"
                                    : "border-success/25 bg-success/10 text-success"
                            }`}
                        >
                            {profileFeedback.text}
                        </div>
                    )}

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                            <label className="mb-1.5 block text-xs font-medium text-muted">
                                Full Name
                            </label>
                            <input
                                type="text"
                                value={profileForm.name}
                                onChange={(e) =>
                                    setProfileForm((prev) => ({
                                        ...prev,
                                        name: e.target.value,
                                    }))
                                }
                                className="w-full rounded-xl border border-border bg-elevated/80 px-4 py-2.5 text-sm text-text outline-none transition focus:border-primary focus:bg-surface"
                            />
                        </div>

                        <div>
                            <label className="mb-1.5 block text-xs font-medium text-muted">
                                Email
                            </label>
                            <input
                                type="email"
                                value={profileForm.email}
                                onChange={(e) =>
                                    setProfileForm((prev) => ({
                                        ...prev,
                                        email: e.target.value,
                                    }))
                                }
                                className="w-full rounded-xl border border-border bg-elevated/80 px-4 py-2.5 text-sm text-text outline-none transition focus:border-primary focus:bg-surface"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="mb-1.5 block text-xs font-medium text-muted">
                            Avatar URL (Optional)
                        </label>
                        <input
                            type="url"
                            value={profileForm.avatar}
                            onChange={(e) =>
                                setProfileForm((prev) => ({
                                    ...prev,
                                    avatar: e.target.value,
                                }))
                            }
                            placeholder="https://example.com/avatar.png"
                            className="w-full rounded-xl border border-border bg-elevated/80 px-4 py-2.5 text-sm text-text placeholder:text-muted outline-none transition focus:border-primary focus:bg-surface"
                        />
                    </div>

                    <div className="flex justify-end">
                        <Button type="submit" disabled={profileSaving}>
                            {profileSaving ? "Saving..." : "Save Profile"}
                        </Button>
                    </div>
                </form>
            </DashboardPanel>

            <DashboardPanel
                title="Security & Password"
                description="Update your password to keep your account secure."
            >
                <form onSubmit={handlePasswordSubmit} className="space-y-4">
                    {passwordFeedback.text && (
                        <div
                            className={`rounded-2xl border px-4 py-3 text-sm ${
                                passwordFeedback.type === "error"
                                    ? "border-danger/25 bg-danger/10 text-danger"
                                    : "border-success/25 bg-success/10 text-success"
                            }`}
                        >
                            {passwordFeedback.text}
                        </div>
                    )}

                    <div>
                        <label className="mb-1.5 block text-xs font-medium text-muted">
                            Current Password
                        </label>
                        <input
                            type="password"
                            value={passwordForm.currentPassword}
                            onChange={(e) =>
                                setPasswordForm((prev) => ({
                                    ...prev,
                                    currentPassword: e.target.value,
                                }))
                            }
                            className="w-full rounded-xl border border-border bg-elevated/80 px-4 py-2.5 text-sm text-text outline-none transition focus:border-primary focus:bg-surface"
                        />
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                            <label className="mb-1.5 block text-xs font-medium text-muted">
                                New Password
                            </label>
                            <input
                                type="password"
                                value={passwordForm.newPassword}
                                onChange={(e) =>
                                    setPasswordForm((prev) => ({
                                        ...prev,
                                        newPassword: e.target.value,
                                    }))
                                }
                                placeholder="Minimum 6 characters"
                                className="w-full rounded-xl border border-border bg-elevated/80 px-4 py-2.5 text-sm text-text placeholder:text-muted outline-none transition focus:border-primary focus:bg-surface"
                            />
                        </div>

                        <div>
                            <label className="mb-1.5 block text-xs font-medium text-muted">
                                Confirm New Password
                            </label>
                            <input
                                type="password"
                                value={passwordForm.confirmPassword}
                                onChange={(e) =>
                                    setPasswordForm((prev) => ({
                                        ...prev,
                                        confirmPassword: e.target.value,
                                    }))
                                }
                                className="w-full rounded-xl border border-border bg-elevated/80 px-4 py-2.5 text-sm text-text outline-none transition focus:border-primary focus:bg-surface"
                            />
                        </div>
                    </div>

                    <div className="flex justify-end">
                        <Button type="submit" disabled={passwordSaving}>
                            {passwordSaving ? "Updating..." : "Update Password"}
                        </Button>
                    </div>
                </form>
            </DashboardPanel>
        </div>
    );
}

export default Settings;
