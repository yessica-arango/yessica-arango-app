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
-- CÓMO PUBLICAR EL AVISO
-- Descomenta UNA de las dos opciones, cámbiale los datos y ejecútala.
-- La fecha límite de los ejemplos es dentro de 10 días: el banner muestra
-- solo "Faltan 10 días" e irá bajando solo cada día.
-- =========================================================

-- OPCIÓN A — Cortesía vencida (recomendada: es verdad y se puede sostener)
-- insert into public.avisos_pago (destinatario_rol, titulo, mensaje, monto, fecha_limite, como_pagar)
-- values (
--   'superadmin',
--   'Pago pendiente del software',
--   'Hola Yessica. La aplicación sigue activa como cortesía mientras se define el pago del desarrollo, que quedó pendiente. Te agradecemos coordinarlo antes de esta fecha para no interrumpir el servicio. Cualquier cosa nos escribes y lo arreglamos.',
--   400000,
--   (current_date + 10)::date,
--   'Nequi 300 000 0000 · Vulpex Software SAS · WhatsApp 300 000 0000'
-- );

-- OPCIÓN B — Plan gratuito por vencer
-- OJO: úsala SOLO si de verdad se acordó un plan o prueba gratis. Si no,
-- ella puede responder con razón que nunca aceptó esas condiciones y la
-- conversación deja de ser sobre lo que te debe.
-- insert into public.avisos_pago (destinatario_rol, titulo, mensaje, monto, fecha_limite, como_pagar)
-- values (
--   'superadmin',
--   'Tu versión gratuita está por vencer',
--   'Hola Yessica. El período sin costo de la aplicación termina pronto. Para seguir usándola con normalidad solo hay que activar la licencia. Cualquier cosa nos escribes y lo coordinamos.',
--   400000,
--   (current_date + 10)::date,
--   'Nequi 300 000 0000 · Vulpex Software SAS · WhatsApp 300 000 0000'
-- );

-- Para que lo vea SOLO ella (ni siquiera el usuario Superadmin tuyo):
--   update public.avisos_pago
--   set destinatario_id = (select id from public.profiles where nombre ilike '%Yessica%' limit 1),
--       destinatario_rol = null
--   where activo;

-- Ver cómo quedó / a quién le llega:
--   select titulo, monto, fecha_limite, fecha_limite - current_date as dias_faltan,
--          destinatario_rol, destinatario_id, bloqueante
--   from public.avisos_pago where activo;

-- APAGARLO cuando pague (esto es todo, no hay que volver a publicar la app):
--   update public.avisos_pago set activo = false where activo;

-- Si llegado el día no pasa nada, volverlo fijo (ya no se puede cerrar).
-- Sigue SIN bloquear ninguna pantalla:
--   update public.avisos_pago set bloqueante = true where activo;

-- Cambiarle la fecha o el texto sin crear otro aviso:
--   update public.avisos_pago
--   set fecha_limite = (current_date + 5)::date,
--       mensaje = 'nuevo texto'
--   where activo;
-- =========================================================
