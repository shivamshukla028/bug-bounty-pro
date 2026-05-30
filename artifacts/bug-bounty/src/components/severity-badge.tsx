interface SeverityBadgeProps {
  severity: string;
  className?: string;
}

export function SeverityBadge({ severity, className = "" }: SeverityBadgeProps) {
  const s = severity?.toLowerCase() ?? "informational";
  const styles: Record<string, string> = {
    critical: "bg-red-500/20 text-red-400 border border-red-500/40",
    high: "bg-orange-500/20 text-orange-400 border border-orange-500/40",
    medium: "bg-yellow-500/20 text-yellow-400 border border-yellow-500/40",
    low: "bg-blue-500/20 text-blue-400 border border-blue-500/40",
    informational: "bg-gray-500/20 text-gray-400 border border-gray-500/40",
  };
  const style = styles[s] ?? styles.informational;
  return (
    <span className={`text-xs font-bold uppercase px-2 py-0.5 tracking-wider ${style} ${className}`}>
      {s}
    </span>
  );
}
