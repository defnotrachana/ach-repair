import { Bell } from "lucide-react";
import { useLocation } from "wouter";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { AppSidebar } from "./app-sidebar";

export function MainLayout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const isAssistant = location === "/assistant";

  const style = {
    "--sidebar-width": "17rem",
    "--sidebar-width-icon": "4rem",
  } as React.CSSProperties;

  return (
    <SidebarProvider style={style}>
      <div className="flex h-screen w-full overflow-hidden bg-[radial-gradient(circle_at_top_left,hsl(var(--primary)/0.08),transparent_22%),linear-gradient(180deg,hsl(var(--background)),hsl(var(--muted)/0.35))]">
        <AppSidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between border-b border-border/50 bg-background/85 px-4 backdrop-blur md:px-6">
            <div className="flex items-center gap-3">
              <SidebarTrigger className="text-muted-foreground transition-colors hover:text-foreground" />
              <div>
                <p className="text-sm font-semibold text-foreground">{isAssistant ? "Case Helper" : "ACH Repair Workbench"}</p>
                <p className="hidden text-xs text-muted-foreground sm:block">
                  {isAssistant ? "Responsive assistant workspace" : "Frontend operations dashboard"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-4">
              <Button variant="ghost" size="icon" className="relative">
                <Bell className="h-5 w-5 text-muted-foreground" />
                <span className="absolute right-2 top-2 h-2 w-2 rounded-full border-2 border-card bg-destructive" />
              </Button>
              <div className="flex h-9 w-9 items-center justify-center rounded-full border border-primary/20 bg-primary/10 text-sm font-bold text-primary">
                OP
              </div>
            </div>
          </header>

          {isAssistant ? (
            <main className="flex flex-1 min-h-0 min-w-0 overflow-hidden p-3 sm:p-4 lg:p-5">
              <div className="flex min-h-0 min-w-0 flex-1 overflow-hidden rounded-[1.75rem] border border-border/60 bg-card/80 shadow-[0_20px_60px_rgba(15,23,42,0.08)] backdrop-blur">
                {children}
              </div>
            </main>
          ) : (
            <main className="flex-1 overflow-auto p-4 sm:p-6 lg:p-8">
              <div className="mx-auto h-full w-full max-w-7xl">{children}</div>
            </main>
          )}
        </div>
      </div>
    </SidebarProvider>
  );
}
