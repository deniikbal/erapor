'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
    Home,
    Package,
    School,
    UserCheck,
    GraduationCap,
    BookOpen,
    Calendar,
    Image as ImageIcon,
    Printer,
    ClipboardEdit,
    RefreshCw,
    FileText,
    Table,
    LogOut,
    ChevronRight,
    TrendingUp,
    Medal,
    Activity,
    History,
    Users,
    DatabaseBackup,
} from 'lucide-react';

import { cn } from '@/lib/utils';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarGroup,
    SidebarGroupContent,
    SidebarGroupLabel,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarMenuSub,
    SidebarMenuSubButton,
    SidebarMenuSubItem,
} from '@/components/ui/sidebar';
import {
    Collapsible,
    CollapsibleContent,
    CollapsibleTrigger,
} from '@/components/ui/collapsible';
import { Separator } from '@/components/ui/separator';
import { Button } from '@/components/ui/button';
import { getCurrentUser, removeCurrentUser } from '@/lib/auth-client';
import type { User } from '@/lib/db';

type SubMenuItem = {
    title: string;
    href: string;
    icon: React.ComponentType<{ className?: string }>;
};

type MenuItem = {
    title: string;
    href?: string;
    icon: React.ComponentType<{ className?: string }>;
    submenu?: SubMenuItem[];
    allowedLevels?: string[];
};

const menuItems: MenuItem[] = [
    {
        title: 'Dashboard',
        href: '/dashboard',
        icon: Home,
        allowedLevels: ['Admin', 'Guru'],
    },
    {
        title: 'Input Kelengkapan',
        icon: ClipboardEdit,
        allowedLevels: ['Guru'],
        submenu: [
            { title: 'Update Data Siswa', href: '/dashboard/guru-input/update-data-siswa', icon: GraduationCap },
            { title: 'Kenaikan Kelas', href: '/dashboard/referensi/kenaikan-kelas', icon: GraduationCap },
            { title: 'Cek Catatan Wali', href: '/dashboard/guru/catatan-wali', icon: FileText },
        ],
    },
    {
        title: 'Status Penilaian',
        icon: TrendingUp,
        allowedLevels: ['Guru'],
        submenu: [
            { title: 'Status Penilaian', href: '/dashboard/guru/status-penilaian', icon: Table },
            { title: 'Statistik Nilai Rapor', href: '/dashboard/guru/grafik-perkembangan', icon: TrendingUp },
        ],
    },
    {
        title: 'Perkembangan Nilai',
        icon: Activity,
        allowedLevels: ['Guru'],
        submenu: [
            { title: 'Perkembangan Nilai', href: '/dashboard/guru/analisis-penurunan', icon: Activity },
        ],
    },
    {
        title: 'Laporan Nilai',
        icon: FileText,
        allowedLevels: ['Guru'],
        submenu: [
            { title: 'Peringkat Siswa', href: '/dashboard/guru/peringkat', icon: Medal },
            { title: 'Rekap Semester Lalu', href: '/dashboard/guru/rekap-nilai-lalu', icon: History },
            { title: 'Peringkat Semester Lalu', href: '/dashboard/guru/peringkat-lalu', icon: Medal },
            { title: 'Kenaikan Kelas', href: '/dashboard/guru/kenaikan-kelas', icon: GraduationCap },
        ],
    },
    {
        title: 'Cetak Nilai',
        icon: Printer,
        allowedLevels: ['Guru'],
        submenu: [
            { title: 'Pelengkap Raport', href: '/dashboard/cetak-nilai/pelengkap-raport', icon: FileText },
            { title: 'Nilai Rapor', href: '/dashboard/cetak-nilai/nilai-rapor', icon: GraduationCap },
            { title: 'Leger Rapor', href: '/dashboard/cetak-nilai/leger-rapor', icon: Table },
        ],
    },
    {
        title: 'Data Referensi',
        icon: Package,
        allowedLevels: ['Admin'],
        submenu: [
            { title: 'Setting Semester', href: '/dashboard/referensi/semester', icon: Calendar },
            { title: 'Data Sekolah', href: '/dashboard/referensi/sekolah', icon: School },
            { title: 'Data Guru', href: '/dashboard/guru', icon: UserCheck },
            { title: 'Data Siswa', href: '/dashboard/siswa', icon: GraduationCap },
            { title: 'Data Kelas', href: '/dashboard/referensi/kelas', icon: BookOpen },
            { title: 'Kenaikan Kelas', href: '/dashboard/referensi/kenaikan-kelas', icon: GraduationCap },
            { title: 'Data Mapel', href: '/dashboard/referensi/mapel', icon: BookOpen },
            { title: 'Data Logo', href: '/dashboard/referensi/logo', icon: ImageIcon },
            { title: 'Data Tanggal Rapor', href: '/dashboard/referensi/tanggalrapor', icon: Calendar },
        ],
    },
    {
        title: 'Data Kokurikuler',
        icon: ClipboardEdit,
        allowedLevels: ['Admin'],
        submenu: [
            { title: 'Daftar Tema', href: '/dashboard/admin/kokurikuler/tema', icon: FileText },
            { title: 'Kegiatan Kokurikuler', href: '/dashboard/admin/kokurikuler/kegiatan', icon: Activity },
            { title: 'Kelompok Kokurikuler', href: '/dashboard/admin/kokurikuler/kelompok', icon: Users },
        ],
    },
    {
        title: 'Status Penilaian',
        icon: TrendingUp,
        allowedLevels: ['Admin'],
        submenu: [
            { title: 'Status Penilaian', href: '/dashboard/admin/perkembangan-nilai/status-nilai', icon: Table },
            { title: 'Statistik Nilai Rapor', href: '/dashboard/admin/perkembangan-nilai/grafik', icon: TrendingUp },
        ],
    },
    {
        title: 'Perkembangan Nilai',
        icon: Activity,
        allowedLevels: ['Admin'],
        submenu: [
            { title: 'Perkembangan Nilai', href: '/dashboard/admin/perkembangan-nilai/analisis', icon: Activity },
        ],
    },
    {
        title: 'Laporan Nilai',
        icon: FileText,
        allowedLevels: ['Admin'],
        submenu: [
            { title: 'Peringkat Kelas', href: '/dashboard/admin/perkembangan-nilai/peringkat', icon: Medal },
            { title: 'Cek Catatan Wali', href: '/dashboard/admin/catatan-wali', icon: FileText },
            { title: 'Rekap Semester Lalu', href: '/dashboard/admin/rekap-nilai-lalu', icon: History },
            { title: 'Peringkat Semester Lalu', href: '/dashboard/admin/perkembangan-nilai/peringkat-lalu', icon: Medal },
        ],
    },
    {
        title: 'Cetak Nilai',
        icon: Printer,
        allowedLevels: ['Admin'],
        submenu: [
            { title: 'Pelengkap Raport', href: '/dashboard/admin-cetak-nilai/pelengkap-raport', icon: FileText },
            { title: 'Nilai Rapor', href: '/dashboard/admin-cetak-nilai/nilai-rapor', icon: GraduationCap },
            { title: 'Leger Rapor', href: '/dashboard/admin-cetak-nilai/leger-rapor', icon: Table },
        ],
    },
    {
        title: 'Sync Data',
        href: '/dashboard/sync',
        icon: RefreshCw,
        allowedLevels: ['Admin'],
    },
    {
        title: 'Backup SQL',
        href: '/dashboard/backup',
        icon: DatabaseBackup,
        allowedLevels: ['Admin'],
    },
];

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
    const pathname = usePathname();
    const router = useRouter();
    const [user, setUser] = React.useState<User | null>(null);
    const [filteredMenuItems, setFilteredMenuItems] = React.useState<MenuItem[]>([]);
    const [openMenuTitle, setOpenMenuTitle] = React.useState<string | null>(null);

    React.useEffect(() => {
        const loadUser = async () => {
            const currentUser = await getCurrentUser();
            setUser(currentUser);

            if (currentUser) {
                const filtered = menuItems.filter((item) => {
                    if (!item.allowedLevels) return true;
                    const userLevel = (currentUser.level || '').trim().toLowerCase();
                    return item.allowedLevels.some(level => 
                        level.toLowerCase() === userLevel
                    );
                });
                setFilteredMenuItems(filtered);
            }
        };
        loadUser();
    }, []);

    React.useEffect(() => {
        const activeParent = filteredMenuItems.find((item) =>
            item.submenu?.some((sub) => pathname === sub.href)
        );
        setOpenMenuTitle(activeParent ? activeParent.title : null);
    }, [pathname, filteredMenuItems]);

    const handleLogout = () => {
        removeCurrentUser();
        router.push('/login');
    };

    return (
        <Sidebar variant="sidebar" {...props}>
            <SidebarHeader className="flex h-14 items-center border-b px-6">
                <Link href="/dashboard" className="flex items-center gap-2 font-semibold text-lg">
                    <img src="/erap-icon.png" alt="ERAP+" className="h-8 w-8" />
                    <div className="flex items-center">
                        <span className="text-xl font-bold text-primary">ERAP</span>
                        <span className="text-xl font-bold text-primary">+</span>
                    </div>
                </Link>
            </SidebarHeader>

            <SidebarContent className="scrollbar-hide">
                <SidebarGroup>
                    <SidebarGroupLabel>Menu</SidebarGroupLabel>
                    <SidebarGroupContent>
                        <SidebarMenu>
                            {filteredMenuItems.map((item) =>
                                item.submenu ? (
                                    <Collapsible
                                        key={item.title}
                                        asChild
                                        open={openMenuTitle === item.title}
                                        onOpenChange={(open) => setOpenMenuTitle(open ? item.title : null)}
                                        className="group/collapsible"
                                    >
                                        <SidebarMenuItem>
                                            <CollapsibleTrigger asChild>
                                                <SidebarMenuButton tooltip={item.title} isActive={item.submenu.some((sub) => pathname === sub.href)}>
                                                    <item.icon className="h-4 w-4" />
                                                    <span>{item.title}</span>
                                                    <ChevronRight className="ml-auto h-4 w-4 transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
                                                </SidebarMenuButton>
                                            </CollapsibleTrigger>
                                            <CollapsibleContent>
                                                <SidebarMenuSub>
                                                    {item.submenu.map((subItem) => (
                                                        <SidebarMenuSubItem key={subItem.href}>
                                                            <SidebarMenuSubButton
                                                                asChild
                                                                isActive={pathname === subItem.href}
                                                                className={cn(
"relative transition-all duration-200",
                                                                    pathname === subItem.href && "bg-muted text-primary font-semibold hover:bg-muted"
                                                                )}
                                                            >
                                                                <Link href={subItem.href}>
                                                                    {pathname === subItem.href && (
                                                                        <div className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-1 rounded-r-full bg-primary" />
                                                                    )}
                                                                    <subItem.icon className={cn("h-4 w-4", pathname === subItem.href && "text-primary")} />
                                                                    <span>{subItem.title}</span>
                                                                </Link>
                                                            </SidebarMenuSubButton>
                                                        </SidebarMenuSubItem>
                                                    ))}
                                                </SidebarMenuSub>
                                            </CollapsibleContent>
                                        </SidebarMenuItem>
                                    </Collapsible>
                                ) : (
                                    <SidebarMenuItem key={item.title}>
                                        <SidebarMenuButton
                                            asChild
                                            tooltip={item.title}
                                            isActive={pathname === item.href}
                                            className={cn(
"relative transition-all duration-200",
                                                pathname === item.href && "bg-muted text-primary font-semibold hover:bg-muted hover:text-primary"
                                            )}
                                        >
                                            <Link href={item.href!}>
                                                {pathname === item.href && (
                                                    <div className="absolute left-0 top-1/2 -translate-y-1/2 h-6 w-1 rounded-r-full bg-primary" />
                                                )}
                                                <item.icon className={cn("h-4 w-4", pathname === item.href && "text-primary")} />
                                                <span>{item.title}</span>
                                            </Link>
                                        </SidebarMenuButton>
                                    </SidebarMenuItem>
                                )
                            )}
                        </SidebarMenu>
                    </SidebarGroupContent>
                </SidebarGroup>
            </SidebarContent>

            <SidebarFooter>
                <Separator className="mb-2" />
                <div className="px-3 py-2">
                    <Button
                        variant="outline"
                        className="w-full justify-start"
                        onClick={handleLogout}
                    >
                        <LogOut className="mr-2 h-4 w-4" />
                        Logout
                    </Button>
                </div>
            </SidebarFooter>
        </Sidebar>
    );
}
