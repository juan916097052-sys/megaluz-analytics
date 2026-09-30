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
