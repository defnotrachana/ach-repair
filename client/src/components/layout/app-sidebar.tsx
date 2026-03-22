import { Link, useLocation } from "wouter";
import { 
  Briefcase, 
  CheckSquare, 
  UploadCloud, 
  LayoutDashboard, 
  ShieldCheck,
  Zap,
  MessageSquareMore
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
} from "@/components/ui/sidebar";

const items = [
  { title: "Workbench", url: "/", icon: Briefcase },
  { title: "Manager Approvals", url: "/approvals", icon: CheckSquare },
  { title: "Upload ACH", url: "/upload", icon: UploadCloud },
  { title: "Performance", url: "/dashboard", icon: LayoutDashboard },
];

const aiItems = [
  { title: "AI Co-pilot", url: "/assistant", icon: MessageSquareMore },
];

export function AppSidebar() {
  const [location] = useLocation();

  return (
    <Sidebar>
      <SidebarHeader className="px-6 py-6 flex flex-row items-center gap-3">
        <div className="bg-primary/10 p-2 rounded-xl text-primary">
          <ShieldCheck className="w-6 h-6" />
        </div>
        <div className="flex flex-col">
          <span className="font-display font-bold text-lg leading-none">AutoRepair</span>
          <span className="text-xs text-muted-foreground font-medium flex items-center gap-1">
            <Zap className="w-3 h-3 text-purple-500" /> AI-Powered
          </span>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel className="text-xs uppercase tracking-wider text-muted-foreground mb-2">Operations</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {items.map((item) => {
                const isActive = location === item.url;
                return (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton
                      asChild
                      isActive={isActive}
                      className={`transition-all duration-200 py-6 ${isActive ? 'bg-primary/10 text-primary font-semibold border-r-4 border-primary rounded-none' : 'text-sidebar-foreground hover:bg-sidebar-accent/50'}`}
                    >
                      <Link href={item.url} className="flex items-center gap-3">
                        <item.icon className={`w-5 h-5 ${isActive ? 'text-primary' : 'text-muted-foreground'}`} />
                        <span>{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup className="mt-2">
          <SidebarGroupLabel className="text-xs uppercase tracking-wider text-muted-foreground mb-2">AI Tools</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {aiItems.map((item) => {
                const isActive = location === item.url;
                return (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton
                      asChild
                      isActive={isActive}
                      className={`transition-all duration-200 py-6 ${isActive ? 'bg-purple-500/10 text-purple-400 font-semibold border-r-4 border-purple-500 rounded-none' : 'text-sidebar-foreground hover:bg-sidebar-accent/50'}`}
                    >
                      <Link href={item.url} className="flex items-center gap-3">
                        <item.icon className={`w-5 h-5 ${isActive ? 'text-purple-400' : 'text-muted-foreground'}`} />
                        <span>{item.title}</span>
                        {!isActive && (
                          <span className="ml-auto text-[9px] bg-purple-500/20 text-purple-300 px-1.5 py-0.5 rounded font-bold uppercase tracking-wide">AI</span>
                        )}
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}
