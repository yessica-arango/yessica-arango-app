-- =========================================================
-- MIGRACIÓN — Aviso de pago pendiente del software.
--
-- Crea una tabla para mostrar DENTRO de la app un recordatorio amable de un
-- pago pendiente (el del desarrollo/licencia). El aviso:
--   * lo ve solo la persona a la que se dirige (no el personal ni las
--     clientas: nadie más tiene por qué enterarse),
--   * no bloquea nada mientras 'bloqueante' sea false: se puede cerrar y
--     vuelve a aparecer al día siguiente,
--   * NO se puede crear, editar ni borrar desde la aplicación. Solo desde el
--     SQL Editor de Supabase (no hay políticas de insert/update/delete).
--
-- Ejecutar en: Supabase Dashboard > SQL Editor (una sola vez)
-- =========================================================

create table if not exists public.avisos_pago (
  id uuid primary key default gen_random_uuid(),
  activo boolean not null default true,
  -- A quién se le muestra. Si destinatario_id tiene el id del perfil, solo esa
  -- persona lo ve. Si está en null, se usa el rol (por defecto, superadmin).
  destinatario_id uuid references public.profiles(id) on delete cascade,
  destinatario_rol text check (destinatario_rol in ('superadmin', 'admin', 'personal')),
  titulo text not null,
  mensaje text not null,
  monto numeric(12,2),
  fecha_limite date,
  como_pagar text,
  -- false = aviso amable que se puede cerrar por el día (lo normal).
  -- true  = el aviso queda fijo y no se puede cerrar. Sigue SIN bloquear el uso.
  bloqueante boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.avisos_pago enable row level security;

-- Solo lectura, y solo del aviso que le corresponde a quien consulta.
drop policy if exists "ve su aviso de pago" on public.avisos_pago;
create policy "ve su aviso de pago"
  on public.avisos_pago for select
  using (
    activo
    and (destinatario_id is null or destinatario_id = auth.uid())
    and (destinatario_rol is null or destinatario_rol = public.mi_rol())
  );

-- A propósito NO se crean políticas de insert/update/delete: desde la app
-- nadie puede poner, cambiar ni quitar el aviso.

-- =========================================================
-- CÓMO PUBLICAR EL AVISO (edita los valores y ejecútalo)
-- =========================================================
-- insert into public.avisos_pago (destinatario_rol, titulo, mensaje, monto, fecha_limite, como_pagar)
-- values (
--   'superadmin',
--   'Pago pendiente del software',
--   'Hola Yessica, te recordamos que quedó pendiente el pago del desarrollo de la aplicación. Cualquier cosa nos escribes y lo coordinamos.',
--   400000,
--   '2026-12-20',
--   'Nequi 300 000 0000 a nombre de Vulpex Software SAS · WhatsApp 300 000 0000'
-- );
--
-- Para dirigirlo solo a ella (y que ni siquiera el Superadmin lo vea):
--   update public.avisos_pago
--   set destinatario_id = (select id from public.profiles where nombre ilike '%Yessica%' limit 1),
--       destinatario_rol = null
--   where activo;
--
-- APAGARLO cuando pague (esto es todo, no hay que volver a publicar la app):
--   update public.avisos_pago set activo = false where activo;
--
-- Volverlo fijo (no se puede cerrar), si hiciera falta más adelante:
--   update public.avisos_pago set bloqueante = true where activo;
-- =========================================================
