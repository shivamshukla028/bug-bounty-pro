import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useCreateSession, getListSessionsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Terminal, ArrowLeft } from "lucide-react";
import { Link } from "wouter";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";

const schema = z.object({
  target: z.string().min(1, "Target is required"),
  scope: z.string().optional(),
  notes: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

export function NewSession() {
  const [, setLocation] = useLocation();
  const createSession = useCreateSession();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { target: "", scope: "", notes: "" },
  });

  function onSubmit(data: FormData) {
    createSession.mutate(
      { data: { target: data.target, scope: data.scope || undefined, notes: data.notes || undefined } },
      {
        onSuccess: (session) => {
          queryClient.invalidateQueries({ queryKey: getListSessionsQueryKey() });
          toast({ title: "Session initialized", description: `Targeting ${session.target}` });
          setLocation(`/sessions/${session.id}`);
        },
        onError: () => {
          toast({ title: "Failed to create session", variant: "destructive" });
        },
      }
    );
  }

  return (
    <div className="p-8 max-w-2xl mx-auto space-y-8">
      <div className="flex items-center gap-4">
        <Link href="/sessions" className="text-muted-foreground hover:text-primary transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-3xl font-bold uppercase tracking-tight">Init Session</h1>
          <p className="text-muted-foreground mt-1 text-sm">// configure new hunting target</p>
        </div>
      </div>

      <div className="border border-border bg-card p-8">
        <div className="flex items-center gap-2 mb-6 pb-4 border-b border-border">
          <Terminal className="w-5 h-5 text-primary" />
          <span className="text-xs text-muted-foreground uppercase tracking-widest">session.config</span>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <FormField
              control={form.control}
              name="target"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="uppercase text-xs tracking-widest text-muted-foreground">
                    Target <span className="text-destructive">*</span>
                  </FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      data-testid="input-target"
                      placeholder="e.g. example.com or *.example.com"
                      className="bg-background border-border font-mono"
                      autoFocus
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="scope"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="uppercase text-xs tracking-widest text-muted-foreground">
                    Scope
                  </FormLabel>
                  <FormControl>
                    <Textarea
                      {...field}
                      data-testid="input-scope"
                      placeholder="Define in-scope assets, domains, endpoints..."
                      className="bg-background border-border font-mono resize-none"
                      rows={3}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="uppercase text-xs tracking-widest text-muted-foreground">
                    Notes
                  </FormLabel>
                  <FormControl>
                    <Textarea
                      {...field}
                      data-testid="input-notes"
                      placeholder="Program info, previous findings, methodology notes..."
                      className="bg-background border-border font-mono resize-none"
                      rows={4}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex items-center gap-4 pt-2">
              <button
                type="submit"
                data-testid="button-create-session"
                disabled={createSession.isPending}
                className="bg-primary text-primary-foreground px-6 py-2 font-bold uppercase text-sm hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {createSession.isPending ? (
                  <>
                    <span className="animate-pulse">...</span>
                    Initializing
                  </>
                ) : (
                  <>
                    <Terminal className="w-4 h-4" />
                    Initialize Session
                  </>
                )}
              </button>
              <Link href="/sessions" className="text-muted-foreground hover:text-primary text-sm">
                Cancel
              </Link>
            </div>
          </form>
        </Form>
      </div>

      <div className="text-xs text-muted-foreground border border-border/40 p-4 bg-card/50">
        <span className="text-primary">// tip:</span> Sessions organize your recon and findings per target. Add commands to get AI-powered vulnerability analysis.
      </div>
    </div>
  );
}
