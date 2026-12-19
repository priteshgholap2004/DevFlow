import PageHeader from "../components/common/PageHeader";
import { GitHubAccountPanel } from "../features/github/GitHubAccount";
import { useState } from "react";
import { Moon, Sun } from "lucide-react";
import DashboardPanel from "../components/common/DashboardPanel";
import AccountEmailPanel from "../components/common/AccountEmailPanel";
import DeleteAccountPanel from "../components/common/DeleteAccountPanel";
import Avatar from "../components/ui/Avatar";
import Button from "../components/ui/Button";
import { updatePassword, updateProfile, uploadAvatar } from "../api/authApi";
import { useAuth } from "../hooks/useAuth";
import { encodeAvatar } from "../lib/avatarUpload";
import { useTheme } from "../hooks/useTheme";

function Settings() {
    const { user, updateUser, login } = useAuth();
    const { theme, setTheme } = useTheme();

    const [profileForm, setProfileForm] = useState({
        name: user?.name || "",
        avatar: user?.avatar?.startsWith("data:") ? "" : user?.avatar || "",
    });
    const [profileSaving, setProfileSaving] = useState(false);
    const [avatarPending, setAvatarPending] = useState(false);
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
        if (!profileForm.name.trim()) {
            setProfileFeedback({
                type: "error",
                text: "Name is required.",
            });
            return;
        }

        try {
            setProfileSaving(true);
            setProfileFeedback({ type: "", text: "" });
            const response = await updateProfile({
                name: profileForm.name.trim(),
                ...(profileForm.avatar.trim() || !user?.avatar?.startsWith("data:") ? { avatar: profileForm.avatar.trim() } : {}),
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

    async function changeAvatar(file, remove = false) {
        setAvatarPending(true);
        setProfileFeedback({ type: "", text: "" });
        try {
            const response = remove ? await updateProfile({ avatar: "" }) : await uploadAvatar(await encodeAvatar(file));
            updateUser(response.data.data);
            setProfileForm((previous) => ({ ...previous, avatar: "" }));
            setProfileFeedback({ type: "success", text: remove ? "Avatar removed." : "Avatar updated." });
        } catch (err) {
            setProfileFeedback({ type: "error", text: err.response?.data?.message || err.message || "Avatar update failed." });
        } finally {
            setAvatarPending(false);
        }
    }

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
            login(response.data.data, response.data.token);
            setPasswordForm({
                currentPassword: "",
                newPassword: "",
                confirmPassword: "",
            });
            setPasswordFeedback({
                type: "success",
                text: "Password updated. Other sessions have been signed out.",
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
        <div className="app-page">
            <PageHeader title="Settings" description="Manage your appearance, profile, and password." />

            <DashboardPanel
                title="Appearance"
                description="Your theme preference is saved on this device."
            >
                <div className="inline-flex rounded-lg border border-border bg-elevated p-1">
                    <button
                        type="button"
                        onClick={() => setTheme("light")}
                        aria-pressed={theme === "light"}
                        className={`inline-flex items-center gap-2 rounded-md px-4 py-2 text-xs font-medium transition sm:text-sm ${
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
                        aria-pressed={theme === "dark"}
                        className={`inline-flex items-center gap-2 rounded-md px-4 py-2 text-xs font-medium transition sm:text-sm ${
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
                            image={profileForm.avatar || user?.avatar}
                            size="lg"
                        />
                        <div className="min-w-0">
                            <p className="truncate font-semibold text-text">
                                {profileForm.name || user?.name}
                            </p>
                            <p className="truncate text-xs text-muted">
                                {user?.email}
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

                    <div>
                        <label htmlFor="settings-full-name" className="mb-1.5 block text-sm font-medium text-text">
                                Full Name
                            </label>
                            <input
                                id="settings-full-name"
                                type="text"
                                value={profileForm.name}
                                onChange={(e) =>
                                    setProfileForm((prev) => ({
                                        ...prev,
                                        name: e.target.value,
                                    }))
                                }
                                className="field w-full py-2.5"
                            />
                        </div>


                    <div>
                        <label htmlFor="settings-avatar-url-optional" className="mb-1.5 block text-sm font-medium text-text">
                            Avatar URL (Optional)
                        </label>
                        <input
                            id="settings-avatar-url-optional"
                            type="url"
                            value={profileForm.avatar}
                            onChange={(e) =>
                                setProfileForm((prev) => ({
                                    ...prev,
                                    avatar: e.target.value,
                                }))
                            }
                            placeholder="https://example.com/avatar.png"
                            className="field w-full py-2.5"
                        />
                    </div>

                    <div className="space-y-2">
                        <label htmlFor="settings-avatar-file" className="block text-sm font-medium">Upload an avatar</label>
                        <input id="settings-avatar-file" type="file" accept="image/png,image/jpeg,image/webp"
                            className="field w-full max-w-full" disabled={avatarPending || profileSaving}
                            onChange={(event) => {
                                const file = event.target.files[0];
                                event.target.value = "";
                                if (file) void changeAvatar(file);
                            }} />
                        {user?.avatar && <Button variant="secondary" disabled={avatarPending || profileSaving} onClick={() => changeAvatar(null, true)}>Remove avatar</Button>}
                    </div>

                    <div className="flex justify-end">
                        <Button type="submit" disabled={profileSaving || avatarPending}>
                            {profileSaving ? "Saving..." : "Save Profile"}
                        </Button>
                    </div>
                </form>
            </DashboardPanel>

            <AccountEmailPanel />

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
                        <label htmlFor="settings-current-password" className="mb-1.5 block text-sm font-medium text-text">
                            Current Password
                        </label>
                        <input
                            id="settings-current-password"
                            type="password"
                            value={passwordForm.currentPassword}
                            onChange={(e) =>
                                setPasswordForm((prev) => ({
                                    ...prev,
                                    currentPassword: e.target.value,
                                }))
                            }
                            className="field w-full py-2.5"
                        />
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                            <label htmlFor="settings-new-password" className="mb-1.5 block text-sm font-medium text-text">
                                New Password
                            </label>
                            <input
                                id="settings-new-password"
                                type="password"
                                value={passwordForm.newPassword}
                                onChange={(e) =>
                                    setPasswordForm((prev) => ({
                                        ...prev,
                                        newPassword: e.target.value,
                                    }))
                                }
                                placeholder="Minimum 6 characters"
                                className="field w-full py-2.5"
                            />
                        </div>

                        <div>
                            <label htmlFor="settings-confirm-new-password" className="mb-1.5 block text-sm font-medium text-text">
                                Confirm New Password
                            </label>
                            <input
                                id="settings-confirm-new-password"
                                type="password"
                                value={passwordForm.confirmPassword}
                                onChange={(e) =>
                                    setPasswordForm((prev) => ({
                                        ...prev,
                                        confirmPassword: e.target.value,
                                    }))
                                }
                                className="field w-full py-2.5"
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

            <GitHubAccountPanel />
            <DeleteAccountPanel />
        </div>
    );
}

export default Settings;
