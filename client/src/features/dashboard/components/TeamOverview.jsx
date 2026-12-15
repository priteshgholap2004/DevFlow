import { Link } from "react-router-dom";
import DashboardPanel from "../../../components/common/DashboardPanel";
import Avatar from "../../../components/ui/Avatar";

const roleColors = {
  Owner: "bg-primary/15 text-primary",
  Admin: "bg-yellow-500/15 text-yellow-400",
  Member: "bg-slate-500/15 text-slate-300",
};

function TeamOverview({ team, loading = false }) {
  const members = team?.members || [];

  return (
    <DashboardPanel
      title="Team Overview"
      description={team?.workspaceName || "Active workspace collaborators."}
    >
      {loading ? (
        <p className="py-6 text-sm text-muted">Loading team...</p>
      ) : members.length === 0 ? (
        <div className="py-6 text-center">
          <p className="text-sm text-muted">No workspace members yet.</p>
          <Link
            to="/dashboard/team"
            className="mt-3 inline-block text-sm font-medium text-primary hover:underline"
          >
            Manage team →
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {members.slice(0, 5).map((member) => (
            <div
              key={member._id}
              className="flex items-center justify-between gap-3"
            >
              <div className="flex min-w-0 items-center gap-3">
                <Avatar
                  name={member.name}
                  image={member.avatar}
                  size="sm"
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-text">
                    {member.name}
                  </p>
                  <p className="truncate text-xs text-muted">{member.email}</p>
                </div>
              </div>

              <span
                className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                  roleColors[member.role] || roleColors.Member
                }`}
              >
                {member.role}
              </span>
            </div>
          ))}

          <div className="pt-2 text-right">
            <Link
              to="/dashboard/team"
              className="text-sm font-medium text-primary hover:underline"
            >
              Manage team →
            </Link>
          </div>
        </div>
      )}
    </DashboardPanel>
  );
}

export default TeamOverview;
