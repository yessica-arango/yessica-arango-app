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

function textoCuentaRegresiva(dias: number) {
  if (dias > 1) return `Faltan ${dias} días`
  if (dias === 1) return 'Falta 1 día'
  if (dias === 0) return 'Vence hoy'
  if (dias === -1) return 'Venció ayer'
  return `Venció hace ${Math.abs(dias)} días`
}

// El aviso se va poniendo más serio a medida que se acerca la fecha, pero
// nunca bloquea: lo más fuerte que hace es dejar de poder cerrarse.
function tonos(dias: number | null) {
  if (dias == null || dias > 3) {
    return { caja: 'bg-amber-50 border-amber-200', titulo: 'text-amber-900', texto: 'text-amber-800', suave: 'text-amber-700', chip: 'bg-amber-200 text-amber-900', boton: 'text-amber-700 hover:text-amber-900' }
  }
  if (dias >= 0) {
    return { caja: 'bg-orange-50 border-orange-300', titulo: 'text-orange-900', texto: 'text-orange-800', suave: 'text-orange-700', chip: 'bg-orange-200 text-orange-900', boton: 'text-orange-700 hover:text-orange-900' }
  }
  return { caja: 'bg-red-50 border-red-300', titulo: 'text-red-900', texto: 'text-red-800', suave: 'text-red-700', chip: 'bg-red-200 text-red-900', boton: 'text-red-700 hover:text-red-900' }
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
  const t = tonos(dias)

  return (
    <div className="px-4 pt-4">
      <div className={`max-w-3xl mx-auto border rounded-2xl p-4 shadow-sm ${t.caja}`}>
        <div className="flex items-start gap-3">
          <span className="text-lg leading-none mt-0.5" aria-hidden="true">⏳</span>
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <p className={`text-sm font-semibold ${t.titulo}`}>{aviso.titulo}</p>
              {dias != null && (
                <span className={`shrink-0 text-[11px] font-semibold px-2 py-0.5 rounded-full ${t.chip}`}>
                  {textoCuentaRegresiva(dias)}
                </span>
              )}
            </div>

            <p className={`text-sm whitespace-pre-line ${t.texto}`}>{aviso.mensaje}</p>

            {(aviso.monto != null || aviso.fecha_limite) && (
              <p className={`text-sm ${t.titulo}`}>
                {aviso.monto != null && <span className="font-semibold">{pesos(Number(aviso.monto))}</span>}
                {aviso.monto != null && aviso.fecha_limite && ' · '}
                {aviso.fecha_limite && <span>{fechaLarga(aviso.fecha_limite)}</span>}
              </p>
            )}

            {aviso.como_pagar && (
              <p className={`text-xs whitespace-pre-line ${t.suave}`}>{aviso.como_pagar}</p>
            )}

            {!aviso.bloqueante && (
              <button
                type="button"
                onClick={cerrar}
                className={`text-xs underline pt-0.5 ${t.boton}`}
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
