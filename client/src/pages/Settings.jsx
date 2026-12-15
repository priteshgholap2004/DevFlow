import DashboardPanel from "../components/common/DashboardPanel";
import Avatar from "../components/ui/Avatar";
import { useAuth } from "../hooks/useAuth";

function Settings() {
    const { user } = useAuth();

    return (
        <div className="mx-auto max-w-4xl space-y-6">
            <div>
                <h1 className="text-3xl font-bold text-text">Settings</h1>
                <p className="mt-2 text-muted">
                    View your account details and workspace preferences.
                </p>
            </div>

            <DashboardPanel
                title="Profile Information"
                description="Your current DevFlow account details."
            >
                <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
                    <Avatar
                        name={user?.name || "User"}
                        image={user?.avatar}
                        size="lg"
                    />
                    <div className="space-y-1">
                        <p className="text-lg font-semibold text-text">
                            {user?.name || "Unknown User"}
                        </p>
                        <p className="text-sm text-muted">
                            {user?.email || "No email available"}
                        </p>
                    </div>
                </div>
            </DashboardPanel>

            <DashboardPanel
                title="Account & Security"
                description="Profile editing and password management are scheduled for Phase 4."
            >
                <p className="text-sm text-muted">
                    API endpoints for updating display name, avatar URL, and password will be wired here in Phase 4.
                </p>
            </DashboardPanel>
        </div>
    );
}

export default Settings;
