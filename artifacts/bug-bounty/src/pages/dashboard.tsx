import { useGetStats } from "@workspace/api-client-react";
import { getGetStatsQueryKey } from "@workspace/api-client-react";
import { Link } from "wouter";
import { Terminal, ShieldAlert, Target, FileWarning } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { SeverityBadge } from "@/components/severity-badge";

export function Dashboard() {
  const { data: stats, isLoading } = useGetStats({
    query: { queryKey: getGetStatsQueryKey() }
  });

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold uppercase tracking-tight">System Overview</h1>
          <p className="text-muted-foreground mt-1 text-sm">// telemetry and operational stats</p>
        </div>
        <Link href="/sessions/new" className="bg-primary text-primary-foreground px-4 py-2 font-bold uppercase text-sm hover:bg-primary/90 flex items-center">
          <Terminal className="w-4 h-4 mr-2" />
          Init Session
        </Link>
      </div>

      {isLoading || !stats ? (
        <div className="space-y-8">
          <div className="grid grid-cols-3 gap-4">
            <Skeleton className="h-32 w-full bg-border" />
            <Skeleton className="h-32 w-full bg-border" />
            <Skeleton className="h-32 w-full bg-border" />
          </div>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <StatCard 
              label="Active Targets" 
              value={stats.totalSessions} 
              icon={Target}
            />
            <StatCard 
              label="Vulnerabilities" 
              value={stats.totalFindings} 
              icon={ShieldAlert}
              color="text-destructive"
            />
            <StatCard 
              label="Generated Reports" 
              value={stats.totalReports} 
              icon={FileWarning}
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="border border-border bg-card p-6">
              <h2 className="text-sm font-bold uppercase text-muted-foreground mb-4">Findings by Severity</h2>
              <div className="space-y-4">
                <SeverityBar label="Critical" count={stats.findingsBySeverity.critical} color="bg-red-500" total={stats.totalFindings} />
                <SeverityBar label="High" count={stats.findingsBySeverity.high} color="bg-orange-500" total={stats.totalFindings} />
                <SeverityBar label="Medium" count={stats.findingsBySeverity.medium} color="bg-yellow-500" total={stats.totalFindings} />
                <SeverityBar label="Low" count={stats.findingsBySeverity.low} color="bg-blue-500" total={stats.totalFindings} />
                <SeverityBar label="Info" count={stats.findingsBySeverity.informational} color="bg-gray-500" total={stats.totalFindings} />
              </div>
            </div>

            <div className="border border-border bg-card p-6 flex flex-col">
              <h2 className="text-sm font-bold uppercase text-muted-foreground mb-4 flex justify-between">
                <span>Recent Detections</span>
                <Link href="/sessions" className="text-primary hover:underline">View All</Link>
              </h2>
              <div className="flex-1 space-y-3 overflow-auto">
                {stats.recentFindings.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-muted-foreground text-sm">
                    No recent findings.
                  </div>
                ) : (
                  stats.recentFindings.map(finding => (
                    <div key={finding.id} className="p-3 border border-border bg-background flex items-start justify-between group">
                      <div>
                        <div className="font-bold text-sm mb-1 group-hover:text-primary transition-colors">
                          {finding.title}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {finding.vulnerabilityType}
                        </div>
                      </div>
                      <SeverityBadge severity={finding.severity} />
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function StatCard({ label, value, icon: Icon, color = "text-primary" }: any) {
  return (
    <div className="border border-border bg-card p-6 relative overflow-hidden group">
      <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
        <Icon className={`w-24 h-24 ${color}`} />
      </div>
      <div className="relative z-10">
        <div className="text-muted-foreground text-sm font-bold uppercase tracking-wider mb-2">{label}</div>
        <div className={`text-5xl font-bold ${color}`}>{value}</div>
      </div>
    </div>
  );
}

function SeverityBar({ label, count, color, total }: any) {
  const percent = total > 0 ? Math.round((count / total) * 100) : 0;
  return (
    <div>
      <div className="flex justify-between text-xs mb-1">
        <span className="uppercase">{label}</span>
        <span className="text-muted-foreground">{count} ({percent}%)</span>
      </div>
      <div className="h-2 w-full bg-border overflow-hidden">
        <div className={`h-full ${color}`} style={{ width: `${percent}%` }}></div>
      </div>
    </div>
  );
}
