import { useParams } from "wouter";
import { Link } from "wouter";
import { useGetReport, getGetReportQueryKey } from "@workspace/api-client-react";
import { ArrowLeft, Copy, Check, FileText } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { SeverityBadge } from "@/components/severity-badge";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";

export function ReportViewer() {
  const { id } = useParams<{ id: string }>();
  const reportId = parseInt(id ?? "0");
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);

  const { data: report, isLoading } = useGetReport(reportId, {
    query: { enabled: !!reportId, queryKey: getGetReportQueryKey(reportId) }
  });

  async function handleCopy() {
    if (!report) return;
    await navigator.clipboard.writeText(report.content);
    setCopied(true);
    toast({ title: "Copied to clipboard" });
    setTimeout(() => setCopied(false), 2000);
  }

  const platformLabel = (p: string) =>
    p === "hackerone" ? "HackerOne" : p === "bugcrowd" ? "BugCrowd" : p;

  const platformColor = (p: string) =>
    p === "hackerone" ? "text-green-400 border-green-500/40 bg-green-500/10"
    : "text-red-400 border-red-500/40 bg-red-500/10";

  return (
    <div className="p-8 max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/reports" className="text-muted-foreground hover:text-primary transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div className="flex-1 min-w-0">
          <h1 className="text-2xl font-bold uppercase tracking-tight truncate">
            {isLoading ? <Skeleton className="h-8 w-64 bg-card inline-block" /> : report?.title}
          </h1>
          {report && (
            <p className="text-muted-foreground mt-1 text-sm">target: {report.target}</p>
          )}
        </div>
        {report && (
          <div className="flex items-center gap-3 flex-shrink-0">
            <span className={`text-xs font-bold uppercase px-2 py-0.5 border tracking-wider ${platformColor(report.platform)}`}>
              {platformLabel(report.platform)}
            </span>
            <SeverityBadge severity={report.severity} />
            <button
              data-testid="button-copy-report"
              onClick={handleCopy}
              className="flex items-center gap-2 border border-border text-muted-foreground hover:text-primary hover:border-primary px-3 py-1.5 text-xs font-bold uppercase transition-colors"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
        )}
      </div>

      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-6 w-48 bg-card" />
          <Skeleton className="h-96 w-full bg-card" />
        </div>
      ) : !report ? (
        <div className="border border-border bg-card p-16 text-center">
          <FileText className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
          <p className="text-muted-foreground text-sm">Report not found.</p>
          <Link href="/reports" className="text-primary text-sm hover:underline mt-2 inline-block">
            Back to reports
          </Link>
        </div>
      ) : (
        <div className="border border-border bg-card">
          <div className="border-b border-border px-4 py-2 flex items-center gap-2">
            <FileText className="w-4 h-4 text-primary" />
            <span className="text-xs text-muted-foreground uppercase tracking-widest">report.md</span>
            <span className="text-xs text-muted-foreground ml-auto">
              {new Date(report.createdAt).toLocaleString()}
            </span>
          </div>
          <div className="p-6">
            <pre
              data-testid="text-report-content"
              className="font-mono text-sm whitespace-pre-wrap break-words leading-relaxed text-foreground"
            >
              {report.content}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
