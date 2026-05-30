import React from "react";
import { Link, useLocation } from "wouter";
import { Shield, Terminal, FileText, Activity } from "lucide-react";

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();

  const navItems = [
    { href: "/", label: "Dashboard", icon: Activity },
    { href: "/sessions", label: "Sessions", icon: Terminal },
    { href: "/reports", label: "Reports", icon: FileText },
  ];

  return (
    <div className="flex h-screen w-full bg-background text-foreground font-mono overflow-hidden selection:bg-primary selection:text-primary-foreground dark">
      {/* Sidebar */}
      <div className="w-64 border-r border-border bg-sidebar flex flex-col">
        <div className="h-16 flex items-center px-4 border-b border-border">
          <Shield className="w-6 h-6 mr-2 text-primary" />
          <span className="font-bold tracking-tighter text-lg uppercase">BountyAI</span>
        </div>
        
        <nav className="flex-1 py-4 flex flex-col gap-1 px-2">
          {navItems.map((item) => {
            const isActive = location === item.href || 
                             (item.href !== "/" && location.startsWith(item.href));
            return (
              <Link 
                key={item.href} 
                href={item.href}
                className={`flex items-center px-3 py-2 text-sm transition-colors ${
                  isActive 
                    ? "bg-primary text-primary-foreground font-bold" 
                    : "text-muted-foreground hover:text-primary hover:bg-sidebar-accent"
                }`}
              >
                <item.icon className="w-4 h-4 mr-3" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-border text-xs text-muted-foreground flex justify-between items-center">
          <span>v1.0.0-rc</span>
          <span className="text-primary animate-pulse">● SYS_ONLINE</span>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col h-full overflow-hidden relative">
        <div className="pointer-events-none fixed inset-0 opacity-[0.03] z-50 bg-[url('data:image/svg+xml;base64,PHN2ZyB2aWV3Qm94PSIwIDAgMjAwIDIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZmlsdGVyIGlkPSJhIj48ZmVUdXJidWxlbmNlIHR5cGU9ImZyYWN0YWxOb2lzZSIgYmFzZUZyZXF1ZW5jeT0iMC42NSIgbnVtT2N0YXZlcz0iMyIgc3RpdGNoVGlsZXM9InN0aXRjaCIvPjwvZmlsdGVyPjxyZWN0IHdpZHRoPSIxMDAlIiBoZWlnaHQ9IjEwMCUiIGZpbHRlcj0idXJsKCNhKSIvPjwvc3ZnPg==')]"></div>
        <main className="flex-1 overflow-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
