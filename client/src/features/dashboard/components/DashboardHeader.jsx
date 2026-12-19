import { Plus } from "lucide-react";
import PageHeader from "../../../components/common/PageHeader";
import Button from "../../../components/ui/Button";

export default function DashboardHeader({ name, workspaceName, onCreateProject }) {
    const description = workspaceName ? `Overview for ${workspaceName}` : "Personal workspace overview";
    return (
        <PageHeader title={name ? `Dashboard · ${name.split(/\s/)[0]}` : "Dashboard"} description={description}>
            {onCreateProject && (
                <Button onClick={onCreateProject}>
                    <Plus size={17} aria-hidden="true" />
                    New project
                </Button>
            )}
        </PageHeader>
    );
}
