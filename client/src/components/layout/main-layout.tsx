import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "./app-sidebar";
import { Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLocation } from "wouter";

export function MainLayout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const isFullHeight = location === '/assistant';

  const style = {
    "--sidebar-width": "18rem",
    "--sidebar-width-icon": "4rem",
  } as React.CSSProperties;

  return (
    <SidebarProvider style={style}>
      <div className="flex h-screen w-full bg-background overflow-hidden">
        <AppSidebar />
        <div className="flex flex-col flex-1 min-w-0">
          <header className="h-16 flex items-center justify-between px-6 border-b border-border/40 bg-card/50 backdrop-blur-sm z-10 shrink-0">
            <div className="flex items-center gap-4">
              <SidebarTrigger className="text-muted-foreground hover:text-foreground transition-colors" />
            </div>
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="icon" className="relative">
                <Bell className="w-5 h-5 text-muted-foreground" />
                <span className="absolute top-2 right-2 w-2 h-2 bg-destructive rounded-full border-2 border-card"></span>
              </Button>
              <div className="h-8 w-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-sm border border-primary/20">
                OP
              </div>
            </div>
          </header>
          {isFullHeight ? (
            <div className="flex-1 min-h-0 overflow-hidden">
              {children}
            </div>
          ) : (
            <main className="flex-1 overflow-auto p-6 md:p-8">
              <div className="max-w-7xl mx-auto h-full">
                {children}
              </div>
            </main>
          )}
        </div>
      </div>
    </SidebarProvider>
  );
}
