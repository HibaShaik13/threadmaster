import { ReactNode, useState } from "react";
import { Link, useLocation } from "wouter";
import { 
  BookOpen, 
  Activity, 
  Terminal, 
  Search, 
  MessageSquare, 
  ActivitySquare,
  Moon,
  Sun,
  CheckCircle2,
  XCircle,
  Menu
} from "lucide-react";
import { useTheme } from "./theme-provider";
import { Button } from "@/components/ui/button";
import { useHealthCheck } from "@workspace/api-client-react";
import { TelemetryPanel } from "./telemetry-panel";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";

const navItems = [
  { href: "/dashboard/hub", label: "Learning Hub", icon: BookOpen },
  { href: "/dashboard/visual", label: "Simulation", icon: Activity },
  { href: "/dashboard/compiler", label: "Compiler", icon: Terminal },
  { href: "/dashboard/analyzer", label: "Analyzer", icon: Search },
  { href: "/dashboard/chat", label: "Study Buddy", icon: MessageSquare },
];

export function Layout({ children }: { children: ReactNode }) {
  const [location, setLocation] = useLocation();
  const { theme, setTheme } = useTheme();
  const { data: health, isError } = useHealthCheck({
    query: { refetchInterval: 30000 }
  });
  const [mobileOpen, setMobileOpen] = useState(false);

  const SidebarContent = () => (
    <>
      <div className="p-4 border-b border-border flex items-center justify-between">
        <Link href="/" onClick={() => setMobileOpen(false)}>
          <div className="flex items-center gap-2 cursor-pointer">
            <ActivitySquare className="h-6 w-6 text-primary" />
            <span className="font-bold text-lg font-mono tracking-tight text-foreground hover:text-primary transition-colors">ThreadMaster</span>
          </div>
        </Link>
      </div>
      
      <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
        {navItems.map((item) => (
          <div
            key={item.href}
            onClick={() => {
              setLocation(item.href);
              setMobileOpen(false);
            }}
            className={`flex items-center gap-3 px-3 py-2 rounded-md transition-colors cursor-pointer ${
              location === item.href
                ? "bg-primary/10 text-primary font-medium"
                : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
            }`}
          >
            <item.icon className="h-4 w-4" />
            <span className="text-sm">{item.label}</span>
          </div>
        ))}
      </nav>

      <TelemetryPanel />

      <div className="p-4 border-t border-border flex items-center justify-between bg-muted/30">
        <div className="flex flex-col gap-1">
          <span className="text-xs font-mono text-muted-foreground uppercase tracking-wider">API Status</span>
          <div className="flex items-center gap-1">
            {isError ? (
              <><XCircle className="w-3 h-3 text-destructive" /> <span className="text-xs font-semibold text-destructive">OFFLINE</span></>
            ) : health?.status === 'ok' ? (
              <><CheckCircle2 className="w-3 h-3 text-emerald-500" /> <span className="text-xs font-semibold text-emerald-500">ONLINE</span></>
            ) : (
              <><span className="w-3 h-3 rounded-full border-2 border-primary border-t-transparent animate-spin" /> <span className="text-xs font-semibold text-muted-foreground">CONNECTING</span></>
            )}
          </div>
        </div>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          className="text-muted-foreground hover:text-foreground"
        >
          {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </Button>
      </div>
    </>
  );

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Mobile Header */}
      <div className="md:hidden fixed top-0 left-0 right-0 h-14 border-b border-border bg-card flex items-center justify-between px-4 z-50">
        <div className="flex items-center gap-2">
          <ActivitySquare className="h-5 w-5 text-primary" />
          <span className="font-bold font-mono tracking-tight text-foreground">ThreadMaster</span>
        </div>
        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="text-muted-foreground">
              <Menu className="h-5 w-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-64 p-0 flex flex-col">
            <SidebarContent />
          </SheetContent>
        </Sheet>
      </div>

      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-64 border-r border-border bg-card flex-col">
        <SidebarContent />
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden relative pt-14 md:pt-0">
        <div className="flex-1 overflow-auto p-4 md:p-6">
          {children}
        </div>
      </main>
    </div>
  );
}