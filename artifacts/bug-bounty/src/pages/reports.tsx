import { Link } from "wouter";
import { useListReports, useDeleteReport, getListReportsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { FileText, Trash2, ExternalLink } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { SeverityBadge } from "@/components/severity-badge";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";

export function Reports() {
  const { data: reports, isLoading } = useListReports();
  const deleteReport = useDeleteReport();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null);

  function handleDelete(id: number) {
    if (confirmDelete === id) {
      deleteReport.mutate({ reportId: id }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListReportsQueryKey() });
          toast({ title: "Report deleted" });
          setConfirmDelete(null);
        },
      });
    } else {
      setConfirmDelete(id);
      setTimeout(() => setConfirmDelete(null), 3000);
    }
  }

  const platformLabel = (p: string) =>
    p === "hackerone" ? "HackerOne" : p === "bugcrowd" ? "BugCrowd" : p;

  const platformColor = (p: string) =>
    p === "hackerone" ? "text-green-400 border-green-500/40 bg-green-500/10"
    : "text-red-400 border-red-500/40 bg-red-500/10";

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold uppercase tracking-tight">Reports</h1>
        <p className="text-muted-foreground mt-1 text-sm">// generated bug bounty reports</p>
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-20 w-full bg-card" />)}
        </div>
      ) : !reports || reports.length === 0 ? (
        <div className="border border-border bg-card p-16 text-center">
          <FileText className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
          <p className="text-muted-foreground text-sm uppercase tracking-wider">No reports generated yet</p>
          <Link href="/sessions" className="mt-4 inline-block text-primary text-sm hover:underline">
            -- go to a session to generate one
          </Link>
        </div>
      ) : (
        <div className="space-y-2">
          {reports.map(report => (
            <div
              key={report.id}
              data-testid={`card-report-${report.id}`}
              className="border border-border bg-card hover:border-primary/50 transition-colors group"
            >
              <div className="p-4 flex items-center justify-between">
                <Link href={`/reports/${report.id}`} className="flex-1 min-w-0">
                  <div className="flex items-start gap-3">
                    <FileText className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <div className="font-bold text-sm group-hover:text-primary transition-colors truncate">
                        {report.title}
                      </div>
                      <div className="text-xs text-muted-foreground mt-0.5 truncate">
                        target: {report.target}
                      </div>
                    </div>
                  </div>
                </Link>
                <div className="flex items-center gap-3 ml-4 flex-shrink-0">
                  <span className={`text-xs font-bold uppercase px-2 py-0.5 border tracking-wider ${platformColor(report.platform)}`}>
                    {platformLabel(report.platform)}
                  </span>
                  <SeverityBadge severity={report.severity} />
                  <span className="text-xs text-muted-foreground hidden md:block w-28 text-right">
                    {new Date(report.createdAt).toLocaleDateString()}
                  </span>
                  <Link
                    href={`/reports/${report.id}`}
                    data-testid={`link-view-report-${report.id}`}
                    className="text-muted-foreground hover:text-primary transition-colors p-1"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </Link>
                  <button
                    data-testid={`button-delete-report-${report.id}`}
                    onClick={() => handleDelete(report.id)}
                    className={`p-1 transition-colors ${
                      confirmDelete === report.id
                        ? "text-destructive bg-destructive/20"
                        : "text-muted-foreground hover:text-destructive"
                    }`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
