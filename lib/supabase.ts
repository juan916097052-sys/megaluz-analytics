import { createClient } from '@supabase/supabase-js';

export type OrigenTipo = 'IMPORTADO' | 'LOCAL';

export interface VentaConsolidada {
  producto_unificado: string;
  origen: OrigenTipo;
  cantidad_total: number;
  ingreso_total: number; // Con IGV
  ingreso_total_sin_igv: number;
}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() || '';

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
  supabaseAnonKey &&
  supabaseUrl.startsWith('http') &&
  !supabaseUrl.includes('placeholder')
);

// Patrón Singleton para el cliente Supabase (evita advertencias de GoTrueClient en Fast Refresh)
const globalForSupabase = globalThis as unknown as {
  supabaseClient: ReturnType<typeof createClient> | undefined;
};

export const supabase = isSupabaseConfigured
  ? (globalForSupabase.supabaseClient ??= createClient(supabaseUrl, supabaseAnonKey))
  : null;

// Catálogo de datos simulados para la vista 'dashboard_ventas_consolidadas' de Grupo Megaluz
export const MOCK_VENTAS_CONSOLIDADAS: VentaConsolidada[] = [
  {
    producto_unificado: "Reflector LED Industrial Megaluz 200W IP66 6500K",
    origen: "IMPORTADO",
    cantidad_total: 1450,
    ingreso_total: 154000.00,
    ingreso_total_sin_igv: 130508.47,
  },
  {
    producto_unificado: "Panel LED 60x60 Embutir 48W Luz Fría",
    origen: "IMPORTADO",
    cantidad_total: 2800,
    ingreso_total: 137200.00,
    ingreso_total_sin_igv: 116271.19,
  },
  {
    producto_unificado: "Campana Industrial UFO LED 150W Highbay",
    origen: "IMPORTADO",
    cantidad_total: 820,
    ingreso_total: 118900.00,
    ingreso_total_sin_igv: 100762.71,
  },
  {
    producto_unificado: "Tubo LED Vidrio T8 18W 120cm Luz Fría G13",
    origen: "IMPORTADO",
    cantidad_total: 12500,
    ingreso_total: 98750.00,
    ingreso_total_sin_igv: 83686.44,
  },
  {
    producto_unificado: "Luminaria Solar Todo en Uno 100W con Sensor",
    origen: "IMPORTADO",
    cantidad_total: 640,
    ingreso_total: 89600.00,
    ingreso_total_sin_igv: 75932.20,
  },
  {
    producto_unificado: "Cable Eléctrico Cobre THW 14 AWG Rollo 100m",
    origen: "LOCAL",
    cantidad_total: 1800,
    ingreso_total: 82800.00,
    ingreso_total_sin_igv: 70169.49,
  },
  {
    producto_unificado: "Cinta LED Neón Flex 220V Rollo 50m IP67",
    origen: "IMPORTADO",
    cantidad_total: 510,
    ingreso_total: 79050.00,
    ingreso_total_sin_igv: 66991.53,
  },
  {
    producto_unificado: "Tablero Eléctrico Metálico Adosar 12 Polos",
    origen: "LOCAL",
    cantidad_total: 950,
    ingreso_total: 71250.00,
    ingreso_total_sin_igv: 60381.36,
  },
  {
    producto_unificado: "Downlight LED Redondo Adosar 18W Blanco",
    origen: "IMPORTADO",
    cantidad_total: 3900,
    ingreso_total: 68250.00,
    ingreso_total_sin_igv: 57838.98,
  },
  {
    producto_unificado: "Luz de Emergencia 2 Faros Orientables 4W",
    origen: "IMPORTADO",
    cantidad_total: 1850,
    ingreso_total: 55500.00,
    ingreso_total_sin_igv: 47033.90,
  },
  {
    producto_unificado: "Canaleta Ranurada PVC 40x40 Tira 2m",
    origen: "LOCAL",
    cantidad_total: 4200,
    ingreso_total: 50400.00,
    ingreso_total_sin_igv: 42711.86,
  },
  {
    producto_unificado: "Reflector LED Slim 50W Negro IP65",
    origen: "IMPORTADO",
    cantidad_total: 2400,
    ingreso_total: 48000.00,
    ingreso_total_sin_igv: 40677.97,
  },
  {
    producto_unificado: "Caja de Paso Cuadrada Galvanizada 4x4",
    origen: "LOCAL",
    cantidad_total: 3600,
    ingreso_total: 43200.00,
    ingreso_total_sin_igv: 36610.17,
  },
  {
    producto_unificado: "Dicroico LED GU10 7W Cálido 3000K Pack x10",
    origen: "IMPORTADO",
    cantidad_total: 1200,
    ingreso_total: 42000.00,
    ingreso_total_sin_igv: 35593.22,
  },
  {
    producto_unificado: "Interruptor Termomagnético Bipolar 2x20A",
    origen: "LOCAL",
    cantidad_total: 1600,
    ingreso_total: 35200.00,
    ingreso_total_sin_igv: 29830.51,
  },
  {
    producto_unificado: "Sensor Fotocélula Electrónico 10A 220V",
    origen: "IMPORTADO",
    cantidad_total: 2100,
    ingreso_total: 31500.00,
    ingreso_total_sin_igv: 26694.92,
  },
  {
    producto_unificado: "Brazo Metálico Galvanizado para Poste 1.5m",
    origen: "LOCAL",
    cantidad_total: 480,
    ingreso_total: 24960.00,
    ingreso_total_sin_igv: 21152.54,
  }
];

/**
 * Extrae los registros de la vista 'dashboard_ventas_consolidadas' en Supabase.
 * Retorna los campos: producto_unificado, origen, cantidad_total, ingreso_total, ingreso_total_sin_igv.
 * Si no hay conexión o faltan variables en .env.local, utiliza los datos de demostración con indicador.
 */
export async function getVentasConsolidadas(): Promise<{
  data: VentaConsolidada[];
  isMock: boolean;
  error: string | null;
}> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      data: MOCK_VENTAS_CONSOLIDADAS,
      isMock: true,
      error: null,
    };
  }

  try {
    const { data, error } = await supabase
      .from('dashboard_ventas_consolidadas')
      .select('producto_unificado, origen, cantidad_total, ingreso_total, ingreso_total_sin_igv');

    if (error) {
      console.warn('Aviso al consultar Supabase (dashboard_ventas_consolidadas):', error.message);
      return {
        data: MOCK_VENTAS_CONSOLIDADAS,
        isMock: true,
        error: error.message,
      };
    }

    if (!data || data.length === 0) {
      return {
        data: [],
        isMock: false,
        error: null,
      };
    }

    // Normalización y conversión numérica segura
    const parsedData: VentaConsolidada[] = data.map((item: Record<string, unknown>) => ({
      producto_unificado: String(item.producto_unificado ?? ''),
      origen: (String(item.origen ?? '').trim().toUpperCase() === 'LOCAL' ? 'LOCAL' : 'IMPORTADO') as OrigenTipo,
      cantidad_total: Number(item.cantidad_total ?? 0),
      ingreso_total: Number(item.ingreso_total ?? 0),
      ingreso_total_sin_igv: Number(item.ingreso_total_sin_igv ?? 0),
    }));

    return {
      data: parsedData,
      isMock: false,
      error: null,
    };
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : 'Error de conexión';
    console.error('Error inesperado al conectar con Supabase:', err);
    return {
      data: MOCK_VENTAS_CONSOLIDADAS,
      isMock: true,
      error: errorMsg,
    };
  }
}

export interface MatchingImportacion {
  nombre_nuevo: string;
  item_venta: string;
  cantidad_de_unidades_vendidas: number;
  presentacion_unidades: number;
  paquetes_enteros: number;
  unidades_sueltas: number;
  resumen_presentacion: string;
}

// Datos de demostración para 'matching_importaciones' cuando Supabase no está configurado
export const MOCK_MATCHING_IMPORTACIONES: MatchingImportacion[] = [
  {
    nombre_nuevo: "Tubo LED Vidrio T8 18W 120cm Luz Fría G13",
    item_venta: "TUBO LED T8 18W 1.2M 6500K VIDRIO",
    cantidad_de_unidades_vendidas: 12500,
    presentacion_unidades: 25,
    paquetes_enteros: 500,
    unidades_sueltas: 0,
    resumen_presentacion: "500 cajas enteras",
  },
  {
    nombre_nuevo: "Panel LED 60x60 Embutir 48W Luz Fría",
    item_venta: "PANEL LED 60X60 48W 6500K EMBUTIR",
    cantidad_de_unidades_vendidas: 2800,
    presentacion_unidades: 10,
    paquetes_enteros: 280,
    unidades_sueltas: 0,
    resumen_presentacion: "280 cajas enteras",
  },
  {
    nombre_nuevo: "Downlight LED Redondo Adosar 18W Blanco",
    item_venta: "DOWNLIGHT LED 18W ADOSAR REDONDO",
    cantidad_de_unidades_vendidas: 3912,
    presentacion_unidades: 20,
    paquetes_enteros: 195,
    unidades_sueltas: 12,
    resumen_presentacion: "195 cajas + 12 sueltas",
  },
  {
    nombre_nuevo: "Reflector LED Industrial Megaluz 200W IP66 6500K",
    item_venta: "REFLECTOR LED 200W IP66 MEGALUZ",
    cantidad_de_unidades_vendidas: 1453,
    presentacion_unidades: 10,
    paquetes_enteros: 145,
    unidades_sueltas: 3,
    resumen_presentacion: "145 cajas + 3 sueltas",
  },
  {
    nombre_nuevo: "Reflector LED Slim 50W Negro IP65",
    item_venta: "REFLECTOR SLIM 50W IP65 NEGRO",
    cantidad_de_unidades_vendidas: 2408,
    presentacion_unidades: 20,
    paquetes_enteros: 120,
    unidades_sueltas: 8,
    resumen_presentacion: "120 cajas + 8 sueltas",
  },
  {
    nombre_nuevo: "Campana Industrial UFO LED 150W Highbay",
    item_venta: "CAMPANA UFO LED 150W HIGHBAY",
    cantidad_de_unidades_vendidas: 822,
    presentacion_unidades: 8,
    paquetes_enteros: 102,
    unidades_sueltas: 6,
    resumen_presentacion: "102 cajas + 6 sueltas",
  },
  {
    nombre_nuevo: "Luz de Emergencia 2 Faros Orientables 4W",
    item_venta: "LUZ EMERGENCIA 2 FAROS 4W RECARGABLE",
    cantidad_de_unidades_vendidas: 1854,
    presentacion_unidades: 20,
    paquetes_enteros: 92,
    unidades_sueltas: 14,
    resumen_presentacion: "92 cajas + 14 sueltas",
  },
  {
    nombre_nuevo: "Luminaria Solar Todo en Uno 100W con Sensor",
    item_venta: "LUMINARIA SOLAR 100W ALL IN ONE",
    cantidad_de_unidades_vendidas: 14,
    presentacion_unidades: 20,
    paquetes_enteros: 0,
    unidades_sueltas: 14,
    resumen_presentacion: "14 unidades sueltas",
  },
  {
    nombre_nuevo: "Sensor Fotocélula Electrónico 10A 220V",
    item_venta: "FOTOCELULA 10A 220V EXTERIOR",
    cantidad_de_unidades_vendidas: 9,
    presentacion_unidades: 50,
    paquetes_enteros: 0,
    unidades_sueltas: 9,
    resumen_presentacion: "9 unidades sueltas",
  },
];

/**
 * Extrae los registros de la tabla 'matching_importaciones' en Supabase,
 * ordenados por paquetes_enteros descendente y unidades_sueltas descendente.
 */
export async function getMatchingImportaciones(): Promise<{
  data: MatchingImportacion[];
  isMock: boolean;
  error: string | null;
}> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      data: MOCK_MATCHING_IMPORTACIONES,
      isMock: true,
      error: null,
    };
  }

  try {
    const { data, error } = await supabase
      .from('matching_importaciones')
      .select(
        'nombre_nuevo, item_venta, cantidad_de_unidades_vendidas, presentacion_unidades, paquetes_enteros, unidades_sueltas, resumen_presentacion'
      )
      .order('paquetes_enteros', { ascending: false })
      .order('unidades_sueltas', { ascending: false });

    if (error) {
      console.warn('Aviso al consultar Supabase (matching_importaciones):', error.message);
      return {
        data: [],
        isMock: false,
        error: error.message,
      };
    }

    if (!data || data.length === 0) {
      return {
        data: [],
        isMock: false,
        error: null,
      };
    }

    const parsedData: MatchingImportacion[] = data.map((item: Record<string, unknown>) => ({
      nombre_nuevo: String(item.nombre_nuevo ?? ''),
      item_venta: String(item.item_venta ?? ''),
      cantidad_de_unidades_vendidas: Number(item.cantidad_de_unidades_vendidas ?? 0),
      presentacion_unidades: Number(item.presentacion_unidades ?? 0),
      paquetes_enteros: Number(item.paquetes_enteros ?? 0),
      unidades_sueltas: Number(item.unidades_sueltas ?? 0),
      resumen_presentacion: String(item.resumen_presentacion ?? ''),
    }));

    return {
      data: parsedData,
      isMock: false,
      error: null,
    };
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : 'Error de conexión';
    console.error('Error inesperado al consultar matching_importaciones:', err);
    return {
      data: [],
      isMock: false,
      error: errorMsg,
    };
  }
}

export type PresentacionEstado = 'PREDETERMINADO' | 'INACTIVO';

export interface PresentacionInventario {
  id: number;
  ITEM: string;
  MEDIDA: string | null;
  UNIDADES_POR_CAJA_PAQUETE: number;
  ESTADO: PresentacionEstado;
}

// Datos de demostración para 'presentaciones_inventario' cuando Supabase no está configurado
export const MOCK_PRESENTACIONES_INVENTARIO: PresentacionInventario[] = [
  {
    id: 1,
    ITEM: 'CAMPANA INDUSTRIAL UFO LED',
    MEDIDA: '150W',
    UNIDADES_POR_CAJA_PAQUETE: 8,
    ESTADO: 'PREDETERMINADO',
  },
  {
    id: 2,
    ITEM: 'CAMPANA INDUSTRIAL UFO LED',
    MEDIDA: '150W',
    UNIDADES_POR_CAJA_PAQUETE: 10,
    ESTADO: 'INACTIVO',
  },
  {
    id: 3,
    ITEM: 'DOWNLIGHT LED REDONDO ADOSAR',
    MEDIDA: '18W',
    UNIDADES_POR_CAJA_PAQUETE: 20,
    ESTADO: 'PREDETERMINADO',
  },
  {
    id: 4,
    ITEM: 'DOWNLIGHT LED REDONDO ADOSAR',
    MEDIDA: '18W',
    UNIDADES_POR_CAJA_PAQUETE: 40,
    ESTADO: 'INACTIVO',
  },
  {
    id: 5,
    ITEM: 'DOWNLIGHT LED REDONDO ADOSAR',
    MEDIDA: '18W',
    UNIDADES_POR_CAJA_PAQUETE: 50,
    ESTADO: 'INACTIVO',
  },
  {
    id: 6,
    ITEM: 'PANEL LED EMBUTIR',
    MEDIDA: '60X60 48W',
    UNIDADES_POR_CAJA_PAQUETE: 10,
    ESTADO: 'PREDETERMINADO',
  },
  {
    id: 7,
    ITEM: 'REFLECTOR LED INDUSTRIAL',
    MEDIDA: '200W IP66',
    UNIDADES_POR_CAJA_PAQUETE: 10,
    ESTADO: 'PREDETERMINADO',
  },
  {
    id: 8,
    ITEM: 'REFLECTOR LED INDUSTRIAL',
    MEDIDA: '200W IP66',
    UNIDADES_POR_CAJA_PAQUETE: 20,
    ESTADO: 'INACTIVO',
  },
  {
    id: 9,
    ITEM: 'TUBO LED VIDRIO T8',
    MEDIDA: '18W 120CM',
    UNIDADES_POR_CAJA_PAQUETE: 25,
    ESTADO: 'PREDETERMINADO',
  },
  {
    id: 10,
    ITEM: 'TUBO LED VIDRIO T8',
    MEDIDA: '18W 120CM',
    UNIDADES_POR_CAJA_PAQUETE: 50,
    ESTADO: 'INACTIVO',
  },
  {
    id: 11,
    ITEM: 'TUBO LED VIDRIO T8',
    MEDIDA: '18W 120CM',
    UNIDADES_POR_CAJA_PAQUETE: 100,
    ESTADO: 'INACTIVO',
  },
];

/**
 * Extrae todos los registros de la tabla maestra 'presentaciones_inventario' en Supabase,
 * ordenados por ITEM ascendente, MEDIDA ascendente y UNIDADES_POR_CAJA_PAQUETE ascendente.
 */
export async function getPresentacionesInventario(): Promise<{
  data: PresentacionInventario[];
  isMock: boolean;
  error: string | null;
}> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      data: MOCK_PRESENTACIONES_INVENTARIO,
      isMock: true,
      error: null,
    };
  }

  try {
    const pageSize = 1000;
    const allRows: Record<string, unknown>[] = [];
    let from = 0;

    while (true) {
      const { data, error } = await supabase
        .from('presentaciones_inventario')
        .select('id, ITEM, MEDIDA, UNIDADES_POR_CAJA_PAQUETE, ESTADO')
        .order('ITEM', { ascending: true })
        .order('MEDIDA', { ascending: true })
        .order('UNIDADES_POR_CAJA_PAQUETE', { ascending: true })
        .range(from, from + pageSize - 1);

      if (error) {
        console.warn('Aviso al consultar Supabase (presentaciones_inventario):', error.message);
        return {
          data: [],
          isMock: false,
          error: error.message,
        };
      }

      if (!data || data.length === 0) {
        break;
      }

      allRows.push(...(data as Record<string, unknown>[]));

      if (data.length < pageSize) {
        break;
      }

      from += pageSize;
    }

    const parsedData: PresentacionInventario[] = allRows.map((row) => ({
      id: Number(row.id ?? 0),
      ITEM: String(row.ITEM ?? ''),
      MEDIDA: row.MEDIDA === null || row.MEDIDA === undefined ? null : String(row.MEDIDA),
      UNIDADES_POR_CAJA_PAQUETE: Number(row.UNIDADES_POR_CAJA_PAQUETE ?? 0),
      ESTADO: (String(row.ESTADO ?? '').trim().toUpperCase() === 'PREDETERMINADO'
        ? 'PREDETERMINADO'
        : 'INACTIVO') as PresentacionEstado,
    }));

    return {
      data: parsedData,
      isMock: false,
      error: null,
    };
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : 'Error de conexión';
    console.error('Error inesperado al consultar presentaciones_inventario:', err);
    return {
      data: [],
      isMock: false,
      error: errorMsg,
    };
  }
}

/**
 * Actualiza la presentación predeterminada de un producto (ITEM + MEDIDA) en 'presentaciones_inventario':
 * 1) Marca todas las filas con ese mismo ITEM y MEDIDA como 'INACTIVO'.
 * 2) Marca la fila seleccionada por id como 'PREDETERMINADO'.
 */
export async function updatePresentacionPredeterminada(
  selectedId: number,
  item: string,
  medida: string | null
): Promise<{ success: boolean; error: string | null }> {
  if (!isSupabaseConfigured || !supabase) {
    return { success: true, error: null };
  }

  try {
    // Paso a) Actualizar todas las filas del mismo ITEM y MEDIDA a INACTIVO
    let deactivateQuery = supabase
      .from('presentaciones_inventario')
      .update({ ESTADO: 'INACTIVO' } as never)
      .eq('ITEM', item);

    if (medida === null) {
      deactivateQuery = deactivateQuery.is('MEDIDA', null);
    } else {
      deactivateQuery = deactivateQuery.eq('MEDIDA', medida);
    }

    const { error: deactivateError } = await deactivateQuery;

    if (deactivateError) {
      console.error('Error al desactivar presentaciones previas:', deactivateError.message);
      return { success: false, error: deactivateError.message };
    }

    // Paso b) Actualizar la fila seleccionada por su id a PREDETERMINADO
    const { error: activateError } = await supabase
      .from('presentaciones_inventario')
      .update({ ESTADO: 'PREDETERMINADO' } as never)
      .eq('id', selectedId);

    if (activateError) {
      console.error('Error al activar la presentación seleccionada:', activateError.message);
      return { success: false, error: activateError.message };
    }

    return { success: true, error: null };
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : 'Error al actualizar presentación';
    console.error('Error inesperado al actualizar presentaciones_inventario:', err);
    return { success: false, error: errorMsg };
  }
}

/**
 * Cambia a 'INACTIVO' una presentación específica por su id en 'presentaciones_inventario'.
 */
export async function deactivatePresentacionById(
  selectedId: number
): Promise<{ success: boolean; error: string | null }> {
  if (!isSupabaseConfigured || !supabase) {
    return { success: true, error: null };
  }

  try {
    const { error } = await supabase
      .from('presentaciones_inventario')
      .update({ ESTADO: 'INACTIVO' } as never)
      .eq('id', selectedId);

    if (error) {
      console.error('Error al desactivar presentación:', error.message);
      return { success: false, error: error.message };
    }

    return { success: true, error: null };
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : 'Error al desactivar presentación';
    console.error('Error inesperado al desactivar presentación:', err);
    return { success: false, error: errorMsg };
  }
}

export interface CreatePresentacionInput {
  ITEM: string;
  MEDIDA: string | null;
  UNIDADES_POR_CAJA_PAQUETE: number;
  ESTADO: PresentacionEstado;
}

/**
 * Inserta una nueva presentación (o un nuevo producto con su presentación) en 'presentaciones_inventario'.
 * Si ESTADO === 'PREDETERMINADO', actualiza primero a 'INACTIVO' todas las filas existentes
 * con ese mismo ITEM y MEDIDA para mantener consistencia.
 */
export async function createPresentacionInventario(
  input: CreatePresentacionInput
): Promise<{
  data: PresentacionInventario | null;
  error: string | null;
}> {
  const normalizedItem = input.ITEM.trim().toUpperCase();
  const normalizedMedida = input.MEDIDA;
  const units = Math.trunc(input.UNIDADES_POR_CAJA_PAQUETE);

  if (!normalizedItem) {
    return { data: null, error: 'El nombre del producto (ITEM) es obligatorio.' };
  }

  if (!Number.isInteger(units) || units <= 0) {
    return {
      data: null,
      error: 'Las unidades por caja/paquete deben ser un número entero mayor a 0.',
    };
  }

  if (!isSupabaseConfigured || !supabase) {
    const mockRow: PresentacionInventario = {
      id: Date.now(),
      ITEM: normalizedItem,
      MEDIDA: normalizedMedida,
      UNIDADES_POR_CAJA_PAQUETE: units,
      ESTADO: input.ESTADO,
    };
    return { data: mockRow, error: null };
  }

  try {
    // Si la nueva presentación será PREDETERMINADO, desactivar las demás del mismo ITEM + MEDIDA
    if (input.ESTADO === 'PREDETERMINADO') {
      let deactivateQuery = supabase
        .from('presentaciones_inventario')
        .update({ ESTADO: 'INACTIVO' } as never)
        .eq('ITEM', normalizedItem);

      if (normalizedMedida === null) {
        deactivateQuery = deactivateQuery.is('MEDIDA', null);
      } else {
        deactivateQuery = deactivateQuery.eq('MEDIDA', normalizedMedida);
      }

      const { error: deactivateError } = await deactivateQuery;

      if (deactivateError) {
        console.error(
          'Error al desactivar presentaciones previas antes de insertar:',
          deactivateError.message
        );
        return { data: null, error: deactivateError.message };
      }
    }

    const { data, error } = await supabase
      .from('presentaciones_inventario')
      .insert({
        ITEM: normalizedItem,
        MEDIDA: normalizedMedida,
        UNIDADES_POR_CAJA_PAQUETE: units,
        ESTADO: input.ESTADO,
      } as never)
      .select('id, ITEM, MEDIDA, UNIDADES_POR_CAJA_PAQUETE, ESTADO')
      .single();

    if (error) {
      console.error('Error al insertar en presentaciones_inventario:', error.message);
      return { data: null, error: error.message };
    }

    const row = data as Record<string, unknown>;
    const created: PresentacionInventario = {
      id: Number(row.id ?? 0),
      ITEM: String(row.ITEM ?? normalizedItem),
      MEDIDA: row.MEDIDA === null || row.MEDIDA === undefined ? null : String(row.MEDIDA),
      UNIDADES_POR_CAJA_PAQUETE: Number(row.UNIDADES_POR_CAJA_PAQUETE ?? units),
      ESTADO: (String(row.ESTADO ?? input.ESTADO).trim().toUpperCase() === 'PREDETERMINADO'
        ? 'PREDETERMINADO'
        : 'INACTIVO') as PresentacionEstado,
    };

    return { data: created, error: null };
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : 'Error al guardar presentación';
    console.error('Error inesperado al insertar en presentaciones_inventario:', err);
    return { data: null, error: errorMsg };
  }
}



