import { useState } from "react";
import { Link } from "wouter";
import { useListSessions, useDeleteSession, getListSessionsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Terminal, Plus, Trash2, Target, Bug, FileText } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";

export function Sessions() {
  const { data: sessions, isLoading } = useListSessions();
  const deleteSession = useDeleteSession();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null);

  function handleDelete(id: number) {
    if (confirmDelete === id) {
      deleteSession.mutate({ sessionId: id }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListSessionsQueryKey() });
          toast({ title: "Session terminated" });
          setConfirmDelete(null);
        },
      });
    } else {
      setConfirmDelete(id);
      setTimeout(() => setConfirmDelete(null), 3000);
    }
  }

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold uppercase tracking-tight">Sessions</h1>
          <p className="text-muted-foreground mt-1 text-sm">// active and archived hunting sessions</p>
        </div>
        <Link
          href="/sessions/new"
          data-testid="button-new-session"
          className="bg-primary text-primary-foreground px-4 py-2 font-bold uppercase text-sm hover:bg-primary/90 flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          New Session
        </Link>
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-20 w-full bg-card" />
          ))}
        </div>
      ) : !sessions || sessions.length === 0 ? (
        <div className="border border-border bg-card p-16 text-center">
          <Terminal className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
          <p className="text-muted-foreground text-sm uppercase tracking-wider">No sessions initialized</p>
          <Link href="/sessions/new" className="mt-4 inline-block text-primary text-sm hover:underline">
            -- init first session
          </Link>
        </div>
      ) : (
        <div className="space-y-2">
          {sessions.map((session) => (
            <div
              key={session.id}
              data-testid={`card-session-${session.id}`}
              className="border border-border bg-card hover:border-primary/50 transition-colors group"
            >
              <div className="p-4 flex items-center justify-between">
                <Link href={`/sessions/${session.id}`} className="flex-1 min-w-0">
                  <div className="flex items-center gap-3">
                    <Target className="w-5 h-5 text-primary flex-shrink-0" />
                    <div className="min-w-0">
                      <div className="font-bold text-sm group-hover:text-primary transition-colors truncate">
                        {session.target}
                      </div>
                      {session.scope && (
                        <div className="text-xs text-muted-foreground truncate">
                          scope: {session.scope}
                        </div>
                      )}
                    </div>
                  </div>
                </Link>

                <div className="flex items-center gap-6 ml-4 flex-shrink-0">
                  <Stat icon={<Bug className="w-3.5 h-3.5" />} value={session.findingsCount} label="findings"
                    color={session.findingsCount > 0 ? "text-destructive" : "text-muted-foreground"} />
                  <Stat icon={<Terminal className="w-3.5 h-3.5" />} value={session.commandsCount} label="commands" />
                  <Stat icon={<FileText className="w-3.5 h-3.5" />} value={session.reportsCount} label="reports" />
                  <span className="text-xs text-muted-foreground hidden md:block w-28 text-right">
                    {new Date(session.createdAt).toLocaleDateString()}
                  </span>
                  <button
                    data-testid={`button-delete-session-${session.id}`}
                    onClick={() => handleDelete(session.id)}
                    className={`p-1.5 transition-colors ${
                      confirmDelete === session.id
                        ? "text-destructive bg-destructive/20"
                        : "text-muted-foreground hover:text-destructive"
                    }`}
                    title={confirmDelete === session.id ? "Click again to confirm" : "Delete session"}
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

function Stat({ icon, value, label, color = "text-muted-foreground" }: {
  icon: React.ReactNode;
  value: number;
  label: string;
  color?: string;
}) {
  return (
    <div className={`flex items-center gap-1.5 text-xs ${color}`}>
      {icon}
      <span className="font-bold">{value}</span>
      <span className="hidden sm:inline">{label}</span>
    </div>
  );
}
