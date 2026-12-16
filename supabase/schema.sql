-- =====================================================================
--  PFS Chapi 30 KTPA – Esquema de base de datos para Supabase (Postgres)
--  Ejecutar completo en: Supabase > SQL Editor > New query > Run
--  Luego: agregar el correo del editor al final de este archivo.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------- Editores autorizados (solo ellos pueden escribir) ----------
create table if not exists public.editores (
  email text primary key
);
alter table public.editores enable row level security;
-- (sin políticas: nadie puede leerla ni modificarla desde la API; se gestiona desde el SQL Editor)

create or replace function public.es_editor() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.editores e
    where lower(e.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

-- ---------- updated_at automático ----------
create or replace function public.tocar_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------- Entregables ----------
create table if not exists public.entregables (
  id uuid primary key default gen_random_uuid(),
  codigo text not null unique,
  nombre text not null,
  especialidad text not null check (especialidad in
    ('Geología','Hidrogeología','Geomecánica','Metalurgia','Procesos','Infraestructura','Ambiental','Costos')),
  responsable text not null default '',
  fecha_inicio date,
  fecha_fin_plan date,
  fecha_fin_real date,
  avance_pct numeric(5,2) not null default 0 check (avance_pct between 0 and 100),
  peso numeric(10,3) not null default 1 check (peso >= 0),
  estado text not null default 'No iniciado' check (estado in
    ('No iniciado','En curso','En revisión','Aprobado','Atrasado')),
  etapa text not null default 'PFS' check (etapa in ('Conceptual','PFS','FS')),
  disciplina text not null default '',
  tipo_doc text not null default 'Documento' check (tipo_doc in ('Documento','Plano')),
  revision text not null default '',
  area text not null default '',
  es_ejemplo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- Perforaciones y muestras ----------
create table if not exists public.perforaciones (
  id uuid primary key default gen_random_uuid(),
  zona text not null check (zona in ('Pampa Negra','Candelaria','Cuprita-Atahualpa','Cuprita UG')),
  sondaje text not null,
  tipo text not null check (tipo in ('DDH','RC')),
  metros_plan numeric(10,2) not null default 0 check (metros_plan >= 0),
  metros_ejec numeric(10,2) not null default 0 check (metros_ejec >= 0),
  estado text not null default 'Programado' check (estado in
    ('Programado','En ejecución','Completado','Suspendido')),
  muestras_enviadas integer not null default 0 check (muestras_enviadas >= 0),
  muestras_resultados integer not null default 0 check (muestras_resultados >= 0),
  laboratorio text not null default '',
  es_ejemplo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- Costos y presupuesto (USD) ----------
create table if not exists public.costos (
  id uuid primary key default gen_random_uuid(),
  partida text not null,
  especialidad text not null check (especialidad in
    ('Geología','Hidrogeología','Geomecánica','Metalurgia','Procesos','Infraestructura','Ambiental','Costos')),
  proveedor text not null default '',
  presupuesto_usd numeric(14,2) not null default 0,
  comprometido_usd numeric(14,2) not null default 0,
  ejecutado_usd numeric(14,2) not null default 0,
  etapa text not null default 'PFS' check (etapa in ('PEA','CONCEPTUAL','PFS','FS','DETALLE')),
  centro_costo text not null default '',
  centro_costo_nombre text not null default '',
  plan_mensual jsonb not null default '{}'::jsonb,  -- {"2026-01": 1000, …, "2028": 5000}
  real_mensual jsonb not null default '{}'::jsonb,
  es_ejemplo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- Riesgos, RFIs y acuerdos de minutas ----------
create table if not exists public.riesgos (
  id uuid primary key default gen_random_uuid(),
  tipo text not null check (tipo in ('Riesgo','RFI','Acuerdo')),
  descripcion text not null,
  especialidad text check (especialidad is null or especialidad in
    ('Geología','Hidrogeología','Geomecánica','Metalurgia','Procesos','Infraestructura','Ambiental','Costos')),
  responsable text not null default '',
  fecha date,
  fecha_limite date,
  nivel text not null default 'Medio' check (nivel in ('Alto','Medio','Bajo')),
  estado text not null default 'Abierto' check (estado in ('Abierto','En proceso','Cerrado')),
  ref_minuta text not null default '',
  es_ejemplo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- Configuración del proyecto (fechas de la PFS para la curva S) ----------
create table if not exists public.config_proyecto (
  id integer primary key default 1 check (id = 1),
  fecha_inicio_pfs date not null default '2026-03-01',
  fecha_fin_pfs date not null default '2027-06-30'
);
insert into public.config_proyecto (id) values (1) on conflict (id) do nothing;

-- ---------- Triggers y seguridad (RLS) ----------
do $$
declare t text;
begin
  foreach t in array array['entregables','perforaciones','costos','riesgos'] loop
    execute format('drop trigger if exists trg_updated_at on public.%I', t);
    execute format('create trigger trg_updated_at before update on public.%I
                    for each row execute function public.tocar_updated_at()', t);
  end loop;

  foreach t in array array['entregables','perforaciones','costos','riesgos','config_proyecto'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "lectura publica" on public.%I', t);
    execute format('drop policy if exists "escritura editor" on public.%I', t);
    -- Todos (gerencia y áreas, con o sin sesión) pueden leer
    execute format('create policy "lectura publica" on public.%I for select to anon, authenticated using (true)', t);
    -- Solo los correos en public.editores pueden insertar, modificar o eliminar
    execute format('create policy "escritura editor" on public.%I for all to authenticated
                    using (public.es_editor()) with check (public.es_editor())', t);
  end loop;
end $$;

-- ---------- Permisos de tabla (los proyectos nuevos de Supabase no los otorgan por defecto) ----------
-- RLS (arriba) decide qué filas; estos GRANT habilitan el acceso a la tabla.
grant usage on schema public to anon, authenticated;
grant select on public.entregables, public.perforaciones, public.costos, public.riesgos, public.config_proyecto
  to anon, authenticated;
grant insert, update, delete on public.entregables, public.perforaciones, public.costos, public.riesgos, public.config_proyecto
  to authenticated;
grant execute on function public.es_editor() to anon, authenticated;
-- public.editores queda sin permisos para la API a propósito.

-- =====================================================================
--  IMPORTANTE: reemplazar por el correo con el que el editor inicia sesión
--  (y crear ese usuario en Authentication > Users > Add user).
-- =====================================================================
-- insert into public.editores (email) values ('editor@ejemplo.com') on conflict do nothing;

-- ---------------------------------------------------------------------
-- Módulo Cronograma: ejecutar también supabase/migracion_cronograma.sql
-- (crea las tablas cronograma y estado_areas con sus permisos y datos iniciales).
-- ---------------------------------------------------------------------
