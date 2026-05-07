'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTheme } from 'next-themes';
import { User, Building2, Palette, Shield, Save, Sun, Moon, Monitor } from 'lucide-react';
import { api } from '@/lib/api';
import type { ApiResponse, Business } from '@/types';
import { useAuthStore } from '@/store/auth.store';
import { Topbar } from '@/components/layout/topbar';
import { cn } from '@/lib/utils';

type Section = 'profile' | 'business' | 'appearance' | 'security';

const SECTIONS: { id: Section; label: string; icon: React.ElementType }[] = [
  { id: 'profile', label: 'Perfil', icon: User },
  { id: 'business', label: 'Negocio', icon: Building2 },
  { id: 'appearance', label: 'Apariencia', icon: Palette },
  { id: 'security', label: 'Seguridad', icon: Shield },
];

function SectionCard({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-border bg-card p-6 space-y-5">
      <div>
        <h3 className="text-sm font-semibold">{title}</h3>
        {description && <p className="text-xs text-muted-foreground mt-0.5">{description}</p>}
      </div>
      {children}
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label className="text-xs font-medium text-muted-foreground">{label}</label>
      {children}
    </div>
  );
}

const inputClass = "flex h-9 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-50";

export default function SettingsPage() {
  const [section, setSection] = useState<Section>('profile');
  const { user, updateUser } = useAuthStore();
  const { theme, setTheme } = useTheme();
  const queryClient = useQueryClient();

  const [saved, setSaved] = useState(false);
  const [profileForm, setProfileForm] = useState({
    firstName: user?.firstName ?? '',
    lastName: user?.lastName ?? '',
  });
  const [bizForm, setBizForm] = useState({
    name: '', description: '', industry: '', phone: '', address: '', city: '',
  });

  const { data: business } = useQuery({
    queryKey: ['business'],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<Business>>('/business');
      return data.data;
    },
    onSuccess: (data: Business) => {
      setBizForm({
        name: data.name ?? '',
        description: data.description ?? '',
        industry: data.industry ?? '',
        phone: data.phone ?? '',
        address: data.address ?? '',
        city: data.city ?? '',
      });
    },
  } as Parameters<typeof useQuery>[0]);

  const profileMutation = useMutation({
    mutationFn: async (dto: typeof profileForm) => {
      const { data } = await api.patch<ApiResponse<typeof user>>('/users/profile', dto);
      return data.data;
    },
    onSuccess: (data) => {
      if (data) updateUser(data);
      flashSaved();
    },
  });

  const bizMutation = useMutation({
    mutationFn: async (dto: typeof bizForm) => {
      const { data } = await api.patch<ApiResponse<Business>>('/business', dto);
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['business'] });
      flashSaved();
    },
  });

  function flashSaved() {
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  }

  return (
    <div className="flex flex-col h-full">
      <Topbar title="Configuración" />

      <div className="flex-1 overflow-y-auto p-6">
        <div className="max-w-3xl mx-auto space-y-6">
          <div>
            <h2 className="text-xl font-semibold">Configuración</h2>
            <p className="text-sm text-muted-foreground mt-0.5">Gestiona tu perfil, negocio y preferencias</p>
          </div>

          {/* Saved toast */}
          {saved && (
            <div className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-500">
              <Save className="h-4 w-4" />
              Cambios guardados correctamente
            </div>
          )}

          <div className="flex gap-6">
            {/* Side nav */}
            <nav className="w-44 shrink-0 space-y-0.5">
              {SECTIONS.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  onClick={() => setSection(id)}
                  className={cn(
                    'flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors',
                    section === id
                      ? 'bg-accent text-accent-foreground font-medium'
                      : 'text-muted-foreground hover:bg-accent/50 hover:text-foreground',
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {label}
                </button>
              ))}
            </nav>

            {/* Content */}
            <div className="flex-1 space-y-4">
              {section === 'profile' && (
                <SectionCard title="Información personal" description="Tu nombre y datos de acceso">
                  <div className="grid grid-cols-2 gap-4">
                    <Field label="Nombre">
                      <input
                        className={inputClass}
                        value={profileForm.firstName}
                        onChange={(e) => setProfileForm({ ...profileForm, firstName: e.target.value })}
                      />
                    </Field>
                    <Field label="Apellidos">
                      <input
                        className={inputClass}
                        value={profileForm.lastName}
                        onChange={(e) => setProfileForm({ ...profileForm, lastName: e.target.value })}
                      />
                    </Field>
                  </div>
                  <Field label="Email">
                    <input className={inputClass} value={user?.email ?? ''} disabled />
                  </Field>
                  <Field label="Rol">
                    <input className={inputClass} value={user?.role ?? ''} disabled />
                  </Field>
                  <button
                    onClick={() => profileMutation.mutate(profileForm)}
                    disabled={profileMutation.isPending}
                    className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-50"
                  >
                    <Save className="h-4 w-4" />
                    {profileMutation.isPending ? 'Guardando...' : 'Guardar cambios'}
                  </button>
                </SectionCard>
              )}

              {section === 'business' && (
                <SectionCard title="Datos del negocio" description="Información sobre tu empresa o local">
                  <Field label="Nombre del negocio">
                    <input
                      className={inputClass}
                      value={bizForm.name}
                      onChange={(e) => setBizForm({ ...bizForm, name: e.target.value })}
                    />
                  </Field>
                  <Field label="Descripción">
                    <textarea
                      className="flex min-h-20 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-none"
                      value={bizForm.description}
                      onChange={(e) => setBizForm({ ...bizForm, description: e.target.value })}
                      placeholder="Describe tu negocio..."
                    />
                  </Field>
                  <div className="grid grid-cols-2 gap-4">
                    <Field label="Sector">
                      <input
                        className={inputClass}
                        value={bizForm.industry}
                        onChange={(e) => setBizForm({ ...bizForm, industry: e.target.value })}
                        placeholder="Hostelería, Retail..."
                      />
                    </Field>
                    <Field label="Teléfono">
                      <input
                        className={inputClass}
                        value={bizForm.phone}
                        onChange={(e) => setBizForm({ ...bizForm, phone: e.target.value })}
                      />
                    </Field>
                    <Field label="Dirección">
                      <input
                        className={inputClass}
                        value={bizForm.address}
                        onChange={(e) => setBizForm({ ...bizForm, address: e.target.value })}
                      />
                    </Field>
                    <Field label="Ciudad">
                      <input
                        className={inputClass}
                        value={bizForm.city}
                        onChange={(e) => setBizForm({ ...bizForm, city: e.target.value })}
                      />
                    </Field>
                  </div>
                  <button
                    onClick={() => bizMutation.mutate(bizForm)}
                    disabled={bizMutation.isPending}
                    className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-50"
                  >
                    <Save className="h-4 w-4" />
                    {bizMutation.isPending ? 'Guardando...' : 'Guardar cambios'}
                  </button>
                </SectionCard>
              )}

              {section === 'appearance' && (
                <SectionCard title="Apariencia" description="Personaliza el aspecto de la interfaz">
                  <div className="space-y-2">
                    <label className="text-xs font-medium text-muted-foreground">Tema</label>
                    <div className="grid grid-cols-3 gap-3">
                      {[
                        { value: 'light', label: 'Claro', icon: Sun },
                        { value: 'dark', label: 'Oscuro', icon: Moon },
                        { value: 'system', label: 'Sistema', icon: Monitor },
                      ].map(({ value, label, icon: Icon }) => (
                        <button
                          key={value}
                          onClick={() => setTheme(value)}
                          className={cn(
                            'flex flex-col items-center gap-2 rounded-xl border p-4 text-sm transition-colors',
                            theme === value
                              ? 'border-primary bg-primary/5 text-foreground'
                              : 'border-border text-muted-foreground hover:border-foreground/30 hover:text-foreground',
                          )}
                        >
                          <Icon className="h-5 w-5" />
                          {label}
                          {theme === value && (
                            <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                </SectionCard>
              )}

              {section === 'security' && (
                <SectionCard title="Seguridad" description="Gestiona el acceso y la seguridad de tu cuenta">
                  <div className="rounded-lg border border-border p-4 space-y-3">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="text-sm font-medium">Contraseña</p>
                        <p className="text-xs text-muted-foreground mt-0.5">Última actualización desconocida</p>
                      </div>
                      <span className="rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-500">Activa</span>
                    </div>
                  </div>
                  <div className="rounded-lg border border-border p-4 space-y-3">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="text-sm font-medium">Sesiones activas</p>
                        <p className="text-xs text-muted-foreground mt-0.5">Refresh token con expiración de 7 días</p>
                      </div>
                      <span className="rounded-full bg-blue-500/10 px-2.5 py-0.5 text-xs font-medium text-blue-500">JWT</span>
                    </div>
                  </div>
                  <div className="rounded-lg border border-orange-500/20 bg-orange-500/5 p-4">
                    <p className="text-xs text-muted-foreground">
                      El cambio de contraseña estará disponible en próximas versiones. Para soporte contacta con tu administrador.
                    </p>
                  </div>
                </SectionCard>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
