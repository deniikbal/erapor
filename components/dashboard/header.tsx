'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Bell } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { getCurrentUser, removeCurrentUser } from '@/lib/auth-client';
import type { User } from '@/lib/db';
import { SemesterSwitcher } from '@/components/dashboard/semester-switcher';

export function Header() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    const loadUser = async () => {
      const currentUser = await getCurrentUser();
      setUser(currentUser);
    };
    loadUser();
  }, []);

  const getInitials = (nama: string) => {
    const parts = nama.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return 'U';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[1][0]).toUpperCase();
  };

  // 6 hue; rasio kontras teks putih >= 4.5:1
  const AVATAR_COLORS = [
    'hsl(190 72% 21%)',
    'hsl(32 95% 32%)',
    'hsl(145 75% 28%)',
    'hsl(215 90% 42%)',
    'hsl(275 70% 45%)',
    'hsl(187 85% 30%)',
  ];

  const getAvatarColor = (nama: string) => {
    let hash = 0;
    for (let i = 0; i < nama.length; i++) hash = (hash * 31 + nama.charCodeAt(i)) >>> 0;
    return AVATAR_COLORS[hash % AVATAR_COLORS.length];
  };

  const handleLogout = () => {
    removeCurrentUser();
    router.push('/login');
  };

  return (
    <>
      {/* Mobile Sidebar Toggle - Import will be added in layout */}
      <div id="mobile-sidebar-toggle" className="md:hidden" />

      <div className="flex-1" />

      <div className="mr-3">
        <SemesterSwitcher />
      </div>

      {/* Hide bell icon on mobile */}
      <Button variant="ghost" size="icon" className="relative hidden sm:flex">
        <Bell className="h-5 w-5" />
        <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-destructive/100" />
      </Button>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="relative h-8 w-8 rounded-full p-0" aria-label="Menu akun">
            <Avatar className="h-8 w-8 ring-2 ring-primary/20 transition-shadow hover:ring-primary/60">
              <AvatarFallback
                className="text-xs font-semibold text-primary-foreground"
                style={{ backgroundColor: user ? getAvatarColor(user.nama) : undefined }}
              >
                {user ? getInitials(user.nama) : 'U'}
              </AvatarFallback>
            </Avatar>
            <span
              className="absolute bottom-0 right-0 h-2 w-2 rounded-full border border-card bg-primary"
              aria-hidden="true"
            />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="w-56" align="end" forceMount>
          <DropdownMenuLabel className="font-normal">
            <div className="flex flex-col space-y-1">
              <p className="text-sm font-medium leading-none">{user?.nama || 'User'}</p>
              <p className="text-xs leading-none text-muted-foreground">
                {user?.userid || ''} • {user?.level || ''}
              </p>
            </div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem>Profile</DropdownMenuItem>
          <DropdownMenuItem>Settings</DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={handleLogout}>Logout</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}
