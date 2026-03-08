import { Badge } from "@/components/ui/badge";

type StatusBadgeProps = {
  status: string;
};

export function StatusBadge({ status }: StatusBadgeProps) {
  const statusConfig: Record<string, { label: string; className: string }> = {
    returned: { label: "Returned", className: "bg-destructive/10 text-destructive border-destructive/20" },
    suspended: { label: "Suspended", className: "bg-amber-500/10 text-amber-600 border-amber-500/20" },
    repaired: { label: "Repaired", className: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20" },
    pending_approval: { label: "Pending Approval", className: "bg-blue-500/10 text-blue-600 border-blue-500/20" },
    approved: { label: "Approved", className: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20" },
    rejected: { label: "Rejected", className: "bg-destructive/10 text-destructive border-destructive/20" },
  };

  const config = statusConfig[status.toLowerCase()] || { label: status, className: "bg-muted text-muted-foreground" };

  return (
    <Badge variant="outline" className={`font-medium px-2.5 py-0.5 ${config.className}`}>
      {config.label}
    </Badge>
  );
}
