export type Rol = 'superadmin' | 'admin' | 'personal' | 'cliente'

export type Especialidad = 'manicurista' | 'estilista' | 'lashista'

export const ESPECIALIDADES: { valor: Especialidad; etiqueta: string }[] = [
  { valor: 'manicurista', etiqueta: 'Manicurista' },
  { valor: 'estilista', etiqueta: 'Estilista' },
  { valor: 'lashista', etiqueta: 'Lashista' }
]

export type MetodoPago = 'efectivo' | 'nequi' | 'daviplata' | 'datafono' | 'bre_b'

export const METODOS_PAGO: { valor: MetodoPago; etiqueta: string }[] = [
  { valor: 'efectivo', etiqueta: 'Efectivo' },
  { valor: 'nequi', etiqueta: 'Nequi' },
  { valor: 'daviplata', etiqueta: 'Daviplata' },
  { valor: 'bre_b', etiqueta: 'Bre-B' },
  { valor: 'datafono', etiqueta: 'Datáfono' }
]

export interface Profile {
  id: string
  nombre: string
  rol: Rol
  especialidades: Especialidad[]
  telefono: string | null
  apellidos: string | null
  direccion: string | null
  cedula: string | null
  correo: string | null
  fecha_nacimiento: string | null
  fecha_ingreso: string | null
  // Donde se le consigna el sueldo. Dos campos porque muchas veces no es un
  // banco sino Nequi/Daviplata, donde la "cuenta" es un celular.
  banco: string | null
  cuenta_bancaria: string | null
  activo: boolean
  created_at: string
}

export type TipoPermiso = 'permiso' | 'descanso'
export type EstadoPermiso = 'pendiente' | 'aprobado' | 'rechazado'

export interface Permiso {
  id: string
  persona_id: string
  tipo: TipoPermiso
  fecha_desde: string
  fecha_hasta: string
  hora_desde: string | null
  hora_hasta: string | null
  motivo: string | null
  estado: EstadoPermiso
  creado_por: string
  created_at: string
  persona?: Profile
}

// 'insumo' = insumo fiado (vitrina, con monto y medio de pago, genera deuda).
// 'insumo_interno' = insumo asignado del inventario interno, sin costo (no
// genera deuda; solo queda registrado a quién y qué se le dio).
export type TipoPrestamo = 'dinero' | 'insumo' | 'insumo_interno'

export interface Prestamo {
  id: string
  persona_id: string
  tipo: TipoPrestamo
  descripcion: string | null
  monto: number
  metodo_pago: MetodoPago | null
  pagado: boolean
  producto_id: string | null
  cantidad: number | null
  creado_por: string
  created_at: string
  persona?: Profile
  producto?: { nombre: string }
}

// Pago (abono) registrado contra un préstamo: permite pagos parciales,
// cada uno con su medio de pago, para que el cierre de caja los refleje.
export interface PrestamoPago {
  id: string
  prestamo_id: string
  monto: number
  metodo_pago: MetodoPago
  nota: string | null
  pagado_por: string
  created_at: string
}

// 'pago' = salió plata de verdad. 'ajuste' = baja el saldo pendiente SIN
// mover plata (ej. comisión que ya se había pagado por fuera antes de que el
// sistema entrara en producción). Los ajustes nunca cuentan como salida de
// caja: se excluyen del efectivo por consignar y del balance general.
export type TipoComisionPago = 'pago' | 'ajuste'

export interface ComisionPago {
  id: string
  persona_id: string
  tipo: TipoComisionPago
  monto: number
  metodo_pago: MetodoPago | null
  motivo: string | null
  nota: string | null
  pagado_por: string
  created_at: string
}

// Compra suelta del día a día (una copia, unos vasos) que no es pago a un
// proveedor. La factura es obligatoria: foto_url es not null en la base.
export interface Gasto {
  id: string
  monto: number
  concepto: string
  metodo_pago: MetodoPago
  foto_url: string
  registrado_por: string
  created_at: string
}

// Efectivo llevado al banco. El comprobante es obligatorio.
export interface Consignacion {
  id: string
  monto: number
  banco: string | null
  nota: string | null
  foto_url: string
  registrado_por: string
  created_at: string
}

export type TipoMarcacion = 'entrada' | 'inicio_almuerzo' | 'fin_almuerzo' | 'salida'

export interface Marcacion {
  id: string
  personal_id: string
  tipo: TipoMarcacion
  momento: string
  nota: string | null
  created_at: string
  personal?: Profile
}

export interface Servicio {
  id: string
  categoria: string
  nombre: string
  precio_base: number
  duracion_minutos: number
  activo: boolean
}

export interface RegistroTrabajo {
  id: string
  empleada_id: string
  servicio_id: string
  precio_cobrado: number
  descuento_porcentaje: number
  metodo_pago: MetodoPago | null
  cliente_nombre: string | null
  cliente_telefono: string | null
  foto_url: string | null
  nota: string | null
  visita_id: string | null
  cita_id: string | null
  anulado: boolean
  motivo_anulacion: string | null
  anulado_por: string | null
  anulado_at: string | null
  // Garantías (ver supabase/migracion_garantia.sql).
  valor_comision: number | null
  es_garantia: boolean
  garantia_de: string | null
  comision_anulada: boolean
  comision_anulada_motivo: string | null
  comision_anulada_por: string | null
  comision_anulada_at: string | null
  created_at: string
  servicio?: Servicio
  empleada?: Profile
}

// Cobro registrado por la administradora sobre una visita (cuenta por cobrar).
export interface Cobro {
  id: string
  visita_id: string
  monto: number
  metodo_pago: MetodoPago
  foto_url: string | null
  nota: string | null
  cobrado_por: string
  anulado: boolean
  motivo_anulacion: string | null
  anulado_por: string | null
  anulado_at: string | null
  created_at: string
}

export type TipoCierreCaja = 'servicios' | 'abonos'

export interface CierreCaja {
  id: string
  fecha: string
  administradora_id: string
  tipo: TipoCierreCaja
  base: number
  efectivo_entregado: number
  nequi_reportado: number
  daviplata_reportado: number
  datafono_reportado: number
  bre_b_reportado: number
  proveedor_monto: number
  proveedor_metodo_pago: MetodoPago | null
  proveedor_nota: string | null
  observaciones: string | null
  created_at: string
}

export type EstadoCita = 'pendiente' | 'confirmada' | 'completada' | 'cancelada'

export interface Cita {
  id: string
  empleada_id: string | null
  servicio_id: string
  servicios_ids: string[]
  cliente_id: string | null
  cliente_nombre: string
  cliente_telefono: string | null
  fecha: string
  hora: string
  hora_fin: string | null
  abono: number
  abono_metodo_pago: MetodoPago | null
  abono_foto_url: string | null
  saldo_pagado: number
  saldo_metodo_pago: MetodoPago | null
  obsequios: string[]
  nota: string | null
  nota_interna: string | null
  adicional_concepto: string | null
  adicional_valor: number | null
  estado: EstadoCita
  motivo_cancelacion: string | null
  reprogramada: boolean
  creado_por: string
  created_at: string
  servicio?: Servicio
  empleada?: Profile
}

// Abono pagado DESPUÉS de agendar la cita (la clienta vuelve y deja otra
// parte antes del servicio). Tiene su propia fecha y medio de pago, porque se
// cuadra en la caja del día en que entró, no del día en que se agendó.
export interface CitaAbono {
  id: string
  cita_id: string
  monto: number
  metodo_pago: MetodoPago
  foto_url: string | null
  nota: string | null
  registrado_por: string
  created_at: string
}

// Cortesía/obsequio que se puede ofrecer al agendar o confirmar una cita.
// La superadmin puede agregar más aparte de los predeterminados.
export interface Obsequio {
  id: string
  nombre: string
  activo: boolean
  creado_por: string
  created_at: string
}

// "vitrina" se vende/presta (genera un pago); "interno" son insumos de uso
// profesional (bases, esmaltes...) que solo se descuentan por consumo.
export type TipoProducto = 'vitrina' | 'interno'

// Producto de inventario. Se crea "poco a poco" desde la app.
export interface Producto {
  id: string
  tipo: TipoProducto
  nombre: string
  descripcion: string | null
  marca: string | null
  proveedor: string | null
  precio_venta: number
  costo: number | null
  stock: number
  activo: boolean
  creado_por: string
  created_at: string
}

// Consumo de un insumo del inventario interno: no es una venta ni un
// préstamo, solo descuenta stock para llevar el control (sin valor ni pago).
export interface ConsumoInterno {
  id: string
  producto_id: string
  cantidad: number
  nota: string | null
  registrado_por: string
  created_at: string
  producto?: Producto
}

// Venta de un producto de la vitrina (distinta del préstamo/fiado a empleadas).
// El pago (uno o varios medios) se registra aparte, en VentaPago.
export interface Venta {
  id: string
  producto_id: string
  cantidad: number
  precio_unitario: number
  total: number
  cliente_nombre: string | null
  metodo_pago: MetodoPago | null
  foto_url: string | null
  nota: string | null
  // Agrupa los productos vendidos juntos en una misma compra.
  venta_grupo_id: string | null
  vendido_por: string
  anulado: boolean
  motivo_anulacion: string | null
  anulado_por: string | null
  anulado_at: string | null
  created_at: string
  producto?: Producto
  vendedor?: Profile
}

// Pago (uno de posiblemente varios) registrado contra una venta.
export interface VentaPago {
  id: string
  venta_id: string
  monto: number
  metodo_pago: MetodoPago
  foto_url: string | null
  pagado_por: string
  created_at: string
}

// Saldo a favor o reembolso de una clienta, cuando el abono ya pagado
// termina siendo mayor que el total finalmente cobrado (ej. cambió a un
// servicio más barato). "credito" queda disponible para una próxima cita;
// "reembolso" es dinero devuelto (sale de caja) y requiere metodo_pago.
export type ResolucionCredito = 'credito' | 'reembolso'

export interface CreditoCliente {
  id: string
  // Vacío cuando la cita era de una clienta sin cuenta en la app.
  cliente_id: string | null
  cliente_nombre: string | null
  cita_id: string | null
  visita_id: string | null
  monto: number
  resolucion: ResolucionCredito
  metodo_pago: MetodoPago | null
  nota: string | null
  usado: boolean
  usado_en_cita_id: string | null
  creado_por: string
  created_at: string
}

// Cuando la dueña decide no cobrar un saldo pendiente (ej. la clienta no
// volvió, se le hizo una cortesía). No es un cobro real — no entra dinero
// a caja — solo superadmin puede registrarlo.
export interface Condonacion {
  id: string
  visita_id: string
  monto: number
  motivo: string
  condonado_por: string
  created_at: string
}

export interface ComparacionDiaria {
  fecha: string
  total_registrado: number
  total_reportado: number
  diferencia: number
}

// Recordatorio de un pago pendiente del software (el del desarrollo o la
// licencia). Solo lo ve la persona a la que se dirige y no se puede crear ni
// apagar desde la app: se maneja en el SQL Editor de Supabase.
export interface AvisoPago {
  id: string
  activo: boolean
  destinatario_id: string | null
  destinatario_rol: string | null
  titulo: string
  mensaje: string
  monto: number | null
  fecha_limite: string | null
  como_pagar: string | null
  bloqueante: boolean
  created_at: string
}
