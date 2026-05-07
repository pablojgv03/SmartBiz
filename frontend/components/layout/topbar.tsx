'use client';

import { useState, useRef, useEffect } from 'react';
import { useTheme } from 'next-themes';
import { useRouter } from 'next/navigation';
import { Sun, Moon, Bell, User, Settings, LogOut, Check, ChevronDown } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { useAuthStore } from '@/store/auth.store';
import { api } from '@/lib/api';
import type { ApiResponse, Insight } from '@/types';
import { cn } from '@/lib/utils';

const SEVERITY_DOT: Record<Insight['severity'], string> = {
  INFO: 'bg-blue-500',
  WARNING: 'bg-orange-500',
  SUCCESS: 'bg-emerald-500',
  CRITICAL: 'bg-red-500',
};

function useClickOutside(ref: React.RefObject<HTMLElement | null>, handler: () => void) {
  useEffect(() => {
    function listener(e: MouseEvent) {
      if (!ref.current || ref.current.contains(e.target as Node)) return;
      handler();
    }
    document.addEventListener('mousedown', listener);
    return () => document.removeEventListener('mousedown', listener);
  }, [ref, handler]);
}

export function Topbar({ title }: { title: string }) {
  const { theme, setTheme } = useTheme();
  const router = useRouter();
  const { user, clearAuth } = useAuthStore();
  const queryClient = useQueryClient();

  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useClickOutside(notifRef, () => setNotifOpen(false));
  useClickOutside(profileRef, () => setProfileOpen(false));

  const { data: insights } = useQuery({
    queryKey: ['insights', 'unread'],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<Insight[]>>('/insights?unread=true');
      return data.data;
    },
    refetchInterval: 60000,
  });

  const { data: allInsights } = useQuery({
    queryKey: ['insights', 'panel'],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<Insight[]>>('/insights');
      return data.data.slice(0, 8);
    },
    enabled: notifOpen,
  });

  const markReadMutation = useMutation({
    mutationFn: async (id: string) => api.patch(`/insights/${id}/read`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['insights'] });
    },
  });

  const markAllMutation = useMutation({
    mutationFn: async () => api.patch('/insights/read-all'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['insights'] });
    },
  });

  async function handleLogout() {
    try { await api.post('/auth/logout'); } finally {
      clearAuth();
      router.push('/login');
    }
  }

  const unreadCount = insights?.length ?? 0;

  return (
    <header className="flex h-14 items-center justify-between border-b border-border bg-card px-6 relative z-20">
      <h1 className="text-sm font-semibold">{title}</h1>

      <div className="flex items-center gap-1">
        {/* Theme toggle */}
        <button
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
          aria-label="Cambiar tema"
        >
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>

        {/* Notifications */}
        <div ref={notifRef} className="relative">
          <button
            onClick={() => { setNotifOpen((o) => !o); setProfileOpen(false); }}
            className="relative flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
            aria-label="Notificaciones"
          >
            <Bell className="h-4 w-4" />
            {unreadCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 top-10 w-80 rounded-xl border border-border bg-card shadow-xl overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 border-b border-border">
                <span className="text-sm font-semibold">Notificaciones</span>
                {unreadCount > 0 && (
                  <button
                    onClick={() => markAllMutation.mutate()}
                    className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
                  >
                    <Check className="h-3 w-3" />
                    Marcar todas leídas
                  </button>
                )}
              </div>

              <div className="max-h-96 overflow-y-auto">
                {!allInsights?.length ? (
                  <div className="flex flex-col items-center justify-center py-8 text-center">
                    <Bell className="h-7 w-7 text-muted-foreground/40 mb-2" />
                    <p className="text-sm text-muted-foreground">Sin notificaciones</p>
                  </div>
                ) : (
                  allInsights.map((insight) => (
                    <div
                      key={insight.id}
                      className={cn(
                        'flex items-start gap-3 px-4 py-3 border-b border-border/50 hover:bg-muted/40 transition-colors',
                        !insight.isRead && 'bg-muted/20',
                      )}
                    >
                      <span className={cn('mt-1.5 h-2 w-2 shrink-0 rounded-full', SEVERITY_DOT[insight.severity])} />
                      <div className="flex-1 min-w-0">
                        <p className={cn('text-xs font-medium leading-snug', insight.isRead && 'text-muted-foreground')}>
                          {insight.title}
                        </p>
                        <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{insight.message}</p>
                        <p className="text-[10px] text-muted-foreground/60 mt-1">
                          {format(new Date(insight.createdAt), "d MMM, HH:mm", { locale: es })}
                        </p>
                      </div>
                      {!insight.isRead && (
                        <button
                          onClick={() => markReadMutation.mutate(insight.id)}
                          className="shrink-0 text-muted-foreground hover:text-foreground transition-colors mt-1"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>

              <div className="px-4 py-2.5 border-t border-border">
                <button
                  onClick={() => { router.push('/insights'); setNotifOpen(false); }}
                  className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                >
                  Ver todos los insights →
                </button>
              </div>
            </div>
          )}
        </div>

        {/* User profile */}
        <div ref={profileRef} className="relative ml-1">
          <button
            onClick={() => { setProfileOpen((o) => !o); setNotifOpen(false); }}
            className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-accent transition-colors"
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
              {user?.firstName?.[0]}{user?.lastName?.[0]}
            </div>
            <div className="hidden sm:block text-left">
              <p className="text-xs font-medium leading-none">{user?.firstName} {user?.lastName}</p>
            </div>
            <ChevronDown className={cn('h-3.5 w-3.5 text-muted-foreground transition-transform', profileOpen && 'rotate-180')} />
          </button>

          {profileOpen && (
            <div className="absolute right-0 top-10 w-56 rounded-xl border border-border bg-card shadow-xl overflow-hidden">
              {/* User info header */}
              <div className="px-4 py-3 border-b border-border">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
                    {user?.firstName?.[0]}{user?.lastName?.[0]}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{user?.firstName} {user?.lastName}</p>
                    <p className="text-xs text-muted-foreground truncate">{user?.email}</p>
                  </div>
                </div>
              </div>

              {/* Menu items */}
              <div className="p-1">
                <button
                  onClick={() => { router.push('/settings'); setProfileOpen(false); }}
                  className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-sm hover:bg-accent transition-colors"
                >
                  <Settings className="h-4 w-4 text-muted-foreground" />
                  Configuración
                </button>
                <button
                  onClick={() => { router.push('/settings'); setProfileOpen(false); }}
                  className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-sm hover:bg-accent transition-colors"
                >
                  <User className="h-4 w-4 text-muted-foreground" />
                  Mi perfil
                </button>
              </div>

              <div className="p-1 border-t border-border">
                <button
                  onClick={handleLogout}
                  className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-sm text-red-500 hover:bg-red-500/10 transition-colors"
                >
                  <LogOut className="h-4 w-4" />
                  Cerrar sesión
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
