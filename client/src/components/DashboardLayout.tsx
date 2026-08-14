import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader, SidebarInset, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarTrigger, useSidebar } from "@/components/ui/sidebar";
import { startLogin } from "@/const";
import { useAuth } from "@/_core/hooks/useAuth";
import { DashboardLayoutSkeleton } from "./DashboardLayoutSkeleton";
import { Button } from "./ui/button";
import { LayoutDashboard, LogOut, PanelLeft, PenLine, CalendarDays, Library, BookOpen } from "lucide-react";
import { useEffect, useState } from "react";
import { useLocation } from "wouter";

const menuItems = [
  { icon: LayoutDashboard, label: "نظرة عامة", path: "/#overview" },
  { icon: PenLine, label: "الفيديوهات", path: "/#videos" },
  { icon: CalendarDays, label: "جدول النشر", path: "/#schedule" },
  { icon: Library, label: "مكتبة الـ Hooks", path: "/#hooks" },
  { icon: BookOpen, label: "إرشادات الحملة", path: "/#campaign" },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { loading, user } = useAuth();
  if (loading) return <DashboardLayoutSkeleton />;
  if (!user) {
    return <div className="min-h-screen grid place-items-center bg-[#f5f7fb] p-6"><div className="w-full max-w-md rounded-[28px] border border-white/80 bg-white p-10 text-center shadow-xl shadow-slate-200/50"><div className="mx-auto mb-5 grid h-14 w-14 place-items-center rounded-2xl bg-slate-950 text-white"><span className="text-xl font-black">RS</span></div><h1 className="text-2xl font-semibold tracking-tight text-slate-950">Sim Racing Shorts Studio</h1><p className="mt-3 text-sm leading-6 text-slate-500">سجّل الدخول لإدارة الإنتاج ومتابعة أرباح حملة MODO.US في مساحة عملك الخاصة.</p><Button onClick={() => startLogin()} className="mt-7 h-11 w-full rounded-xl bg-slate-950 hover:bg-slate-800">الدخول إلى مساحة العمل</Button></div></div>;
  }
  return <SidebarProvider><DashboardLayoutContent>{children}</DashboardLayoutContent></SidebarProvider>;
}

function DashboardLayoutContent({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const [location, setLocation] = useLocation();
  const { state, toggleSidebar } = useSidebar();
  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => { const update = () => setIsMobile(window.innerWidth < 768); update(); window.addEventListener("resize", update); return () => window.removeEventListener("resize", update); }, []);
  const currentPath = location.includes("#") ? location : "/#overview";
  return <>
    <Sidebar collapsible="icon" className="border-r border-slate-200/80 bg-white" dir="rtl">
      <SidebarHeader className="h-20 border-b border-slate-100 px-4">
        <div className="flex items-center gap-3"><button onClick={toggleSidebar} className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-slate-950 text-white" aria-label="تبديل القائمة"><PanelLeft className="h-4 w-4" /></button>{state !== "collapsed" && <div className="min-w-0"><p className="truncate text-sm font-bold text-slate-950">Shorts Studio</p><p className="truncate text-[11px] text-slate-400">MODO.US workspace</p></div>}</div>
      </SidebarHeader>
      <SidebarContent className="px-3 py-5"><p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">مساحة العمل</p><SidebarMenu>{menuItems.map(item => <SidebarMenuItem key={item.path}><SidebarMenuButton isActive={currentPath === item.path} onClick={() => setLocation(item.path)} tooltip={item.label} className="h-11 rounded-xl text-slate-600 data-[active=true]:bg-slate-950 data-[active=true]:text-white"><item.icon className="h-4 w-4" /><span>{item.label}</span></SidebarMenuButton></SidebarMenuItem>)}</SidebarMenu></SidebarContent>
      <SidebarFooter className="border-t border-slate-100 p-3"><DropdownMenu><DropdownMenuTrigger asChild><button className="flex w-full items-center gap-3 rounded-xl p-2 text-right hover:bg-slate-50"><Avatar className="h-9 w-9"><AvatarFallback className="bg-amber-100 text-amber-800">{user?.name?.slice(0, 1) || "A"}</AvatarFallback></Avatar>{state !== "collapsed" && <div className="min-w-0 flex-1"><p className="truncate text-xs font-semibold text-slate-800">{user?.name || "Creator"}</p><p className="truncate text-[11px] text-slate-400">{user?.email || ""}</p></div>}</button></DropdownMenuTrigger><DropdownMenuContent align="end" className="w-48"><DropdownMenuItem onClick={logout} className="text-red-600"><LogOut className="mr-2 h-4 w-4" />تسجيل الخروج</DropdownMenuItem></DropdownMenuContent></DropdownMenu></SidebarFooter>
    </Sidebar>
    <SidebarInset className="bg-[#f5f7fb]" dir="rtl">{isMobile && <div className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur"><SidebarTrigger className="h-9 w-9" /><span className="font-semibold text-slate-800">مساحة العمل</span></div>}<main className="min-h-screen p-4 sm:p-6 lg:p-10">{children}</main></SidebarInset>
  </>;
}
