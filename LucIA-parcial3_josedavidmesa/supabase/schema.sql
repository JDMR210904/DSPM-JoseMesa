-- ════════════════════════════════════════════════════════════════
--  LUC-IA Campus Management · Esquema de Supabase
--  Pega TODO este archivo en Supabase → SQL Editor → Run
-- ════════════════════════════════════════════════════════════════

-- ── 1. Perfiles (nombre y rol de cada usuario) ──
create table if not exists public.perfiles (
  id uuid primary key references auth.users on delete cascade,
  nombre text not null,
  rol text not null default 'estudiante' check (rol in ('estudiante', 'trabajador')),
  created_at timestamptz not null default now()
);

alter table public.perfiles enable row level security;

drop policy if exists "perfiles visibles" on public.perfiles;
create policy "perfiles visibles" on public.perfiles
  for select to authenticated using (true);

-- Al registrarse se crea el perfil automáticamente.
-- El rol "trabajador" SOLO se asigna si el código de personal es correcto
-- (la validación ocurre aquí, en el servidor, no en la app).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.perfiles (id, nombre, rol)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data->>'nombre'), ''), split_part(new.email, '@', 1)),
    case when new.raw_user_meta_data->>'codigo_personal' = 'LUCIA-STAFF-2026'
         then 'trabajador' else 'estudiante' end
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ¿El usuario actual es personal de mantenimiento?
create or replace function public.es_trabajador()
returns boolean
language sql stable
security definer set search_path = public
as $$
  select exists (select 1 from public.perfiles where id = auth.uid() and rol = 'trabajador');
$$;

-- ── 2. Reportes ──
create table if not exists public.reportes (
  -- Identificación
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  -- Reporte
  categoria text not null check (categoria in ('Obstáculo', 'Infraestructura', 'Otro')),
  descripcion text not null check (char_length(descripcion) between 5 and 500),
  -- Ubicación
  latitud double precision not null check (latitud between -90 and 90),
  longitud double precision not null check (longitud between -180 and 180),
  -- Acelerómetro
  accel_x double precision not null,
  accel_y double precision not null,
  accel_z double precision not null,
  -- Clima
  temperatura_c double precision not null,
  humedad_pct double precision not null check (humedad_pct between 0 and 100),
  -- Extras de LUC-IA
  elevacion_m double precision,
  tipo text not null,
  severidad text not null check (severidad in ('baja', 'media', 'alta')),
  horas_estimadas double precision not null check (horas_estimadas > 0),
  fecha_limite timestamptz not null,
  estado text not null default 'pendiente' check (estado in ('pendiente', 'en_proceso', 'resuelto')),
  resuelto_at timestamptz,
  autor_nombre text
);

create index if not exists reportes_created_at_idx on public.reportes (created_at desc);

alter table public.reportes enable row level security;

drop policy if exists "ver reportes" on public.reportes;
drop policy if exists "crear mis reportes" on public.reportes;
drop policy if exists "personal actualiza" on public.reportes;
drop policy if exists "borrar reportes" on public.reportes;

-- Todo usuario autenticado ve todos los reportes del campus (mapa compartido)
create policy "ver reportes" on public.reportes
  for select to authenticated using (true);

-- Cada usuario solo crea reportes a su nombre
create policy "crear mis reportes" on public.reportes
  for insert to authenticated with check ((select auth.uid()) = user_id);

-- Solo el personal de mantenimiento cambia el estado
create policy "personal actualiza" on public.reportes
  for update to authenticated using (public.es_trabajador()) with check (public.es_trabajador());

-- El autor o el personal pueden eliminar
create policy "borrar reportes" on public.reportes
  for delete to authenticated using ((select auth.uid()) = user_id or public.es_trabajador());

-- ── 3. Permisos de la API (los proyectos nuevos de Supabase no los dan por defecto) ──
-- RLS sigue decidiendo QUÉ filas puede ver o cambiar cada usuario.
grant usage on schema public to anon, authenticated;
grant select on public.perfiles to authenticated;
grant select, insert, update, delete on public.reportes to authenticated;
grant usage, select on all sequences in schema public to authenticated;
grant execute on function public.es_trabajador() to authenticated;

-- ── 4. Tiempo real (el mapa se actualiza solo) ──
do $$
begin
  alter publication supabase_realtime add table public.reportes;
exception when duplicate_object then null;
end $$;
