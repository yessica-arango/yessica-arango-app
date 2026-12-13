import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../contexts/AuthContext'
import { fechaHoy } from '../lib/fechas'
import type { AvisoPago as Aviso } from '../types'

function pesos(n: number) {
  return '$' + Math.round(n).toLocaleString('es-CO')
}

function fechaLarga(fecha: string) {
  const [a, m, d] = fecha.split('-').map(Number)
  return new Date(a, m - 1, d).toLocaleDateString('es-CO', { day: 'numeric', month: 'long' })
}

// Días que faltan (positivo) o que ya pasaron (negativo) hasta la fecha límite.
function diasHasta(fecha: string) {
  const [a, m, d] = fecha.split('-').map(Number)
  const limite = new Date(a, m - 1, d)
  const [ha, hm, hd] = fechaHoy().split('-').map(Number)
  const hoy = new Date(ha, hm - 1, hd)
  return Math.round((limite.getTime() - hoy.getTime()) / 86400000)
}

// Aviso de un pago pendiente del software. Las reglas de la base de datos ya
// deciden quién lo ve (ver supabase/migracion_aviso_pago.sql), así que aquí
// basta con pedirlo: a quien no le corresponde le llega vacío.
//
// Mientras no sea 'bloqueante' se puede cerrar y vuelve a aparecer al día
// siguiente. No bloquea ninguna pantalla ni ninguna función.
export default function AvisoPago() {
  const { profile } = useAuth()
  const [aviso, setAviso] = useState<Aviso | null>(null)
  const [cerrado, setCerrado] = useState(false)

  useEffect(() => {
    if (!profile) return
    let cancelado = false
    supabase
      .from('avisos_pago')
      .select('*')
      .eq('activo', true)
      .order('created_at', { ascending: false })
      .limit(1)
      .then(({ data }) => {
        if (cancelado) return
        const a = (data as Aviso[] | null)?.[0] ?? null
        setAviso(a)
        // El "ya lo vi" dura solo el día: la clave lleva la fecha de hoy.
        setCerrado(!!a && localStorage.getItem(`aviso-pago:${a.id}`) === fechaHoy())
      })
    return () => { cancelado = true }
  }, [profile])

  if (!aviso || cerrado) return null

  function cerrar() {
    if (!aviso) return
    localStorage.setItem(`aviso-pago:${aviso.id}`, fechaHoy())
    setCerrado(true)
  }

  const dias = aviso.fecha_limite ? diasHasta(aviso.fecha_limite) : null

  return (
    <div className="px-4 pt-4">
      <div className="max-w-3xl mx-auto bg-amber-50 border border-amber-200 rounded-2xl p-4 shadow-sm">
        <div className="flex items-start gap-3">
          <span className="text-lg leading-none mt-0.5" aria-hidden="true">💛</span>
          <div className="min-w-0 flex-1 space-y-1.5">
            <p className="text-sm font-semibold text-amber-900">{aviso.titulo}</p>
            <p className="text-sm text-amber-800 whitespace-pre-line">{aviso.mensaje}</p>

            {(aviso.monto != null || aviso.fecha_limite) && (
              <p className="text-sm text-amber-900">
                {aviso.monto != null && <span className="font-semibold">{pesos(Number(aviso.monto))}</span>}
                {aviso.monto != null && aviso.fecha_limite && ' · '}
                {aviso.fecha_limite && (
                  <span>
                    {dias != null && dias > 0 && `para el ${fechaLarga(aviso.fecha_limite)}`}
                    {dias === 0 && `vence hoy (${fechaLarga(aviso.fecha_limite)})`}
                    {dias != null && dias < 0 && `pendiente desde el ${fechaLarga(aviso.fecha_limite)}`}
                  </span>
                )}
              </p>
            )}

            {aviso.como_pagar && (
              <p className="text-xs text-amber-700 whitespace-pre-line">{aviso.como_pagar}</p>
            )}

            {!aviso.bloqueante && (
              <button
                type="button"
                onClick={cerrar}
                className="text-xs text-amber-700 underline hover:text-amber-900 pt-0.5"
              >
                Ya lo vi, recordármelo mañana
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
