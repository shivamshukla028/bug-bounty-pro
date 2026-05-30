import { useState } from "react";
import { useParams, useLocation } from "wouter";
import {
  useGetSession,
  getGetSessionQueryKey,
  useAnalyzeCommand,
  getListCommandsQueryKey,
  getListFindingsQueryKey,
  useDeleteFinding,
  useGenerateReport,
  getListReportsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  Terminal, Bug, FileText, Plus, ChevronDown, ChevronRight,
  Loader2, CheckCircle2, XCircle, Trash2, ArrowLeft, Download
} from "lucide-react";
import { Link } from "wouter";
import { SeverityBadge } from "@/components/severity-badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";

export function SessionWorkspace() {
  const { id } = useParams<{ id: string }>();
  const sessionId = parseInt(id ?? "0");
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: session, isLoading } = useGetSession(sessionId, {
    query: { enabled: !!sessionId, queryKey: getGetSessionQueryKey(sessionId) }
  });

  const analyzeCommand = useAnalyzeCommand();
  const deleteFinding = useDeleteFinding();
  const generateReport = useGenerateReport();

  const [command, setCommand] = useState("");
  const [output, setOutput] = useState("");
  const [expandedCommands, setExpandedCommands] = useState<Set<number>>(new Set());
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportPlatform, setReportPlatform] = useState<"hackerone" | "bugcrowd">("hackerone");

  function toggleCommand(id: number) {
    setExpandedCommands(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  function handleAnalyze() {
    if (!command.trim() || !output.trim()) return;
    analyzeCommand.mutate(
      { sessionId, data: { command: command.trim(), output: output.trim() } },
      {
        onSuccess: (result) => {
          queryClient.invalidateQueries({ queryKey: getGetSessionQueryKey(sessionId) });
          queryClient.invalidateQueries({ queryKey: getListCommandsQueryKey(sessionId) });
          queryClient.invalidateQueries({ queryKey: getListFindingsQueryKey(sessionId) });
          setCommand("");
          setOutput("");
          if (result.bugFound) {
            toast({
              title: `Bug detected: ${result.severity?.toUpperCase()}`,
              description: result.vulnerabilityType ?? undefined,
              variant: "destructive",
            });
          } else {
            toast({ title: "Analysis complete", description: "No vulnerabilities detected" });
          }
          setExpandedCommands(prev => new Set([...prev, result.id]));
        },
        onError: () => toast({ title: "Analysis failed", variant: "destructive" }),
      }
    );
  }

  function handleDeleteFinding(findingId: number) {
    deleteFinding.mutate(
      { sessionId, findingId },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetSessionQueryKey(sessionId) });
          queryClient.invalidateQueries({ queryKey: getListFindingsQueryKey(sessionId) });
          toast({ title: "Finding removed" });
        },
      }
    );
  }

  function handleGenerateReport() {
    generateReport.mutate(
      { sessionId, data: { platform: reportPlatform } },
      {
        onSuccess: (report) => {
          queryClient.invalidateQueries({ queryKey: getListReportsQueryKey() });
          toast({ title: `${reportPlatform === "hackerone" ? "HackerOne" : "BugCrowd"} report generated` });
          setShowReportModal(false);
          setLocation(`/reports/${report.id}`);
        },
        onError: () => toast({ title: "Report generation failed", variant: "destructive" }),
      }
    );
  }

  if (isLoading) {
    return (
      <div className="p-8 space-y-4">
        <Skeleton className="h-8 w-64 bg-card" />
        <Skeleton className="h-64 w-full bg-card" />
      </div>
    );
  }

  if (!session) {
    return (
      <div className="p-8 text-center">
        <p className="text-muted-foreground">Session not found.</p>
        <Link href="/sessions" className="text-primary text-sm hover:underline mt-2 inline-block">Back to sessions</Link>
      </div>
    );
  }

  const hasBugs = session.findings.length > 0;

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Header */}
      <div className="border-b border-border bg-card px-6 py-3 flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-3">
          <Link href="/sessions" className="text-muted-foreground hover:text-primary">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="font-bold text-sm">{session.target}</div>
            {session.scope && (
              <div className="text-xs text-muted-foreground truncate max-w-xs">scope: {session.scope}</div>
            )}
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-muted-foreground">
            {session.findings.length} findings · {session.commands.length} commands
          </span>
          <button
            data-testid="button-generate-report"
            onClick={() => setShowReportModal(true)}
            disabled={!hasBugs}
            className="bg-primary text-primary-foreground px-3 py-1.5 text-xs font-bold uppercase hover:bg-primary/90 disabled:opacity-30 disabled:cursor-not-allowed flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            Generate Report
          </button>
        </div>
      </div>

      {/* Main split layout */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left: Command Input + History */}
        <div className="flex-1 flex flex-col border-r border-border overflow-hidden">
          {/* Command Input */}
          <div className="border-b border-border bg-card p-4 flex-shrink-0">
            <div className="flex items-center gap-2 mb-3">
              <Terminal className="w-4 h-4 text-primary" />
              <span className="text-xs uppercase tracking-widest text-muted-foreground">Command Analysis</span>
            </div>
            <div className="space-y-3">
              <div>
                <label className="text-xs text-muted-foreground uppercase tracking-wider block mb-1">
                  Command
                </label>
                <input
                  data-testid="input-command"
                  value={command}
                  onChange={e => setCommand(e.target.value)}
                  placeholder="e.g. nmap -sV -p- target.com"
                  className="w-full bg-background border border-border px-3 py-1.5 text-sm font-mono focus:outline-none focus:border-primary"
                />
              </div>
              <div>
                <label className="text-xs text-muted-foreground uppercase tracking-wider block mb-1">
                  Output
                </label>
                <textarea
                  data-testid="input-output"
                  value={output}
                  onChange={e => setOutput(e.target.value)}
                  placeholder="Paste the raw tool output here..."
                  rows={6}
                  className="w-full bg-background border border-border px-3 py-1.5 text-sm font-mono resize-none focus:outline-none focus:border-primary"
                />
              </div>
              <button
                data-testid="button-analyze"
                onClick={handleAnalyze}
                disabled={analyzeCommand.isPending || !command.trim() || !output.trim()}
                className="w-full bg-primary text-primary-foreground py-2 text-sm font-bold uppercase hover:bg-primary/90 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {analyzeCommand.isPending ? (
                  <><Loader2 className="w-4 h-4 animate-spin" /> Analyzing...</>
                ) : (
                  <><Bug className="w-4 h-4" /> Analyze</>
                )}
              </button>
            </div>
          </div>

          {/* Command History */}
          <div className="flex-1 overflow-y-auto">
            <div className="p-2">
              {session.commands.length === 0 ? (
                <div className="p-8 text-center text-muted-foreground text-xs uppercase tracking-widest">
                  No commands yet — paste output above
                </div>
              ) : (
                [...session.commands].reverse().map(cmd => (
                  <div key={cmd.id} data-testid={`card-command-${cmd.id}`}
                    className={`border mb-2 ${cmd.bugFound ? "border-destructive/40 bg-destructive/5" : "border-border bg-card/50"}`}>
                    <button
                      onClick={() => toggleCommand(cmd.id)}
                      className="w-full text-left p-3 flex items-start justify-between gap-2 hover:bg-sidebar-accent/30"
                    >
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        {cmd.bugFound
                          ? <XCircle className="w-3.5 h-3.5 text-destructive flex-shrink-0" />
                          : <CheckCircle2 className="w-3.5 h-3.5 text-primary flex-shrink-0" />}
                        <span className="text-xs font-mono truncate">{cmd.command}</span>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        {cmd.severity && <SeverityBadge severity={cmd.severity} />}
                        {expandedCommands.has(cmd.id)
                          ? <ChevronDown className="w-3.5 h-3.5 text-muted-foreground" />
                          : <ChevronRight className="w-3.5 h-3.5 text-muted-foreground" />}
                      </div>
                    </button>
                    {expandedCommands.has(cmd.id) && (
                      <div className="px-3 pb-3 space-y-3 border-t border-border/50 pt-3">
                        {cmd.vulnerabilityType && (
                          <div className="text-xs">
                            <span className="text-muted-foreground uppercase tracking-wider">Type: </span>
                            <span className="text-primary">{cmd.vulnerabilityType}</span>
                          </div>
                        )}
                        <div>
                          <div className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Analysis</div>
                          <p className="text-xs leading-relaxed">{cmd.analysis}</p>
                        </div>
                        {cmd.recommendation && (
                          <div>
                            <div className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Recommendation</div>
                            <p className="text-xs leading-relaxed text-accent-foreground">{cmd.recommendation}</p>
                          </div>
                        )}
                        <details>
                          <summary className="text-xs text-muted-foreground cursor-pointer hover:text-primary">
                            Show raw output
                          </summary>
                          <pre className="mt-2 text-xs bg-background border border-border p-2 overflow-x-auto max-h-40 overflow-y-auto whitespace-pre-wrap break-all">
                            {cmd.output}
                          </pre>
                        </details>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Right: Findings */}
        <div className="w-80 flex flex-col overflow-hidden flex-shrink-0">
          <div className="border-b border-border p-3 flex items-center justify-between flex-shrink-0">
            <div className="flex items-center gap-2">
              <Bug className={`w-4 h-4 ${hasBugs ? "text-destructive" : "text-muted-foreground"}`} />
              <span className="text-xs uppercase tracking-widest text-muted-foreground">
                Findings ({session.findings.length})
              </span>
            </div>
            <Link
              href={`/sessions/${sessionId}/findings/new`}
              data-testid="link-add-finding"
              className="text-muted-foreground hover:text-primary transition-colors"
              title="Add finding manually"
            >
              <Plus className="w-4 h-4" />
            </Link>
          </div>

          <div className="flex-1 overflow-y-auto p-2 space-y-2">
            {session.findings.length === 0 ? (
              <div className="p-8 text-center text-muted-foreground text-xs uppercase tracking-widest">
                No findings yet
              </div>
            ) : (
              session.findings.map(finding => (
                <div
                  key={finding.id}
                  data-testid={`card-finding-${finding.id}`}
                  className="border border-border bg-card p-3 group"
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="text-xs font-bold leading-tight">{finding.title}</div>
                    <button
                      data-testid={`button-delete-finding-${finding.id}`}
                      onClick={() => handleDeleteFinding(finding.id)}
                      className="text-muted-foreground hover:text-destructive transition-colors flex-shrink-0"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                  <div className="flex items-center gap-2 mb-2">
                    <SeverityBadge severity={finding.severity} />
                    <span className="text-xs text-muted-foreground truncate">{finding.vulnerabilityType}</span>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">
                    {finding.description}
                  </p>
                  {finding.recommendation && (
                    <div className="mt-2 text-xs text-accent-foreground border-t border-border/50 pt-2 line-clamp-2">
                      Fix: {finding.recommendation}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Report Modal */}
      {showReportModal && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="border border-border bg-card w-full max-w-md p-6">
            <div className="flex items-center gap-2 mb-6">
              <FileText className="w-5 h-5 text-primary" />
              <h2 className="font-bold uppercase tracking-tight">Generate Report</h2>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-xs text-muted-foreground uppercase tracking-wider block mb-3">
                  Platform
                </label>
                <div className="grid grid-cols-2 gap-3">
                  {(["hackerone", "bugcrowd"] as const).map(p => (
                    <button
                      key={p}
                      data-testid={`button-platform-${p}`}
                      onClick={() => setReportPlatform(p)}
                      className={`border py-3 text-sm font-bold uppercase transition-colors ${
                        reportPlatform === p
                          ? "border-primary bg-primary/10 text-primary"
                          : "border-border text-muted-foreground hover:border-primary/50"
                      }`}
                    >
                      {p === "hackerone" ? "HackerOne" : "BugCrowd"}
                    </button>
                  ))}
                </div>
              </div>

              <div className="text-xs text-muted-foreground border border-border/40 p-3 bg-background/50">
                Will generate a report from {session.findings.length} finding{session.findings.length !== 1 ? "s" : ""} using AI.
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  data-testid="button-confirm-generate-report"
                  onClick={handleGenerateReport}
                  disabled={generateReport.isPending}
                  className="flex-1 bg-primary text-primary-foreground py-2 text-sm font-bold uppercase hover:bg-primary/90 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {generateReport.isPending
                    ? <><Loader2 className="w-4 h-4 animate-spin" /> Generating...</>
                    : "Generate"
                  }
                </button>
                <button
                  onClick={() => setShowReportModal(false)}
                  className="px-4 border border-border text-muted-foreground text-sm hover:text-primary hover:border-primary"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
