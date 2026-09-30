'use client';

import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { getVentasConsolidadas, VentaConsolidada } from '@/lib/supabase';
import { Header } from '@/components/Header';
import { OriginFilter, FilterOption } from '@/components/OriginFilter';
import { KpiCards } from '@/components/KpiCards';
import { TopProductsChart } from '@/components/TopProductsChart';
import { ProductSummaryTable } from '@/components/ProductSummaryTable';
import { CredentialsNotice } from '@/components/CredentialsNotice';
import { Zap } from 'lucide-react';

export default function DashboardPage() {
  const [rawData, setRawData] = useState<VentaConsolidada[]>([]);
  const [selectedFilter, setSelectedFilter] = useState<FilterOption>('ALL');
  const [isMock, setIsMock] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Consulta a Supabase (o fallback con mock data) para refrescos posteriores
  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await getVentasConsolidadas();
      setRawData(response.data);
      setIsMock(response.isMock);
      setError(response.error);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al obtener los datos consolidados');
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Carga inicial asíncrona segura sin setState síncrono en el cuerpo del efecto
  useEffect(() => {
    let isMounted = true;
    getVentasConsolidadas()
      .then((response) => {
        if (isMounted) {
          setRawData(response.data);
          setIsMock(response.isMock);
          setError(response.error);
          setIsLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (isMounted) {
          setError(err instanceof Error ? err.message : 'Error al obtener los datos consolidados');
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  // Conteos para los botones segmentados del filtro
  const counts = useMemo(() => {
    return {
      all: rawData.length,
      importado: rawData.filter((item) => item.origen === 'IMPORTADO').length,
      local: rawData.filter((item) => item.origen === 'LOCAL').length,
    };
  }, [rawData]);

  // Datos reactivos según el filtro de origen seleccionado ('ALL', 'IMPORTADO', 'LOCAL')
  const filteredData = useMemo(() => {
    if (selectedFilter === 'ALL') {
      return rawData;
    }
    return rawData.filter((item) => item.origen === selectedFilter);
  }, [rawData, selectedFilter]);

  // Etiqueta descriptiva del filtro activo para las tarjetas y gráficos
  const filterLabel = useMemo(() => {
    if (selectedFilter === 'IMPORTADO') return 'Solo Importados';
    if (selectedFilter === 'LOCAL') return 'Solo Locales';
    return undefined;
  }, [selectedFilter]);

  // Limpieza total de estados tras vaciar las tablas
  const handleResetSuccess = useCallback(async () => {
    setRawData([]);
    try {
      await fetchData();
    } catch {
      setRawData([]);
    }
  }, [fetchData]);

  return (
    <div className="min-h-screen bg-[#070d19] text-slate-100 flex flex-col antialiased selection:bg-blue-600 selection:text-white">
      {/* Cabecera */}
      <Header
        isMock={isMock}
        onRefresh={fetchData}
        isLoading={isLoading}
      />

      {/* Contenido Principal */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-7">
        {/* Banner informativo de Supabase y Modo Demostración */}
        <CredentialsNotice isMock={isMock} error={error} />

        {/* Filtro Global Interactivo, Zona de Carga Directa y Limpieza Total */}
        <OriginFilter
          currentFilter={selectedFilter}
          onFilterChange={setSelectedFilter}
          counts={counts}
          onUploadSuccess={fetchData}
          onResetSuccess={handleResetSuccess}
        />

        {/* Fila de KPIs reactivos al filtro */}
        <KpiCards
          data={filteredData}
          isLoading={isLoading}
          filterLabel={filterLabel}
        />

        {/* Gráfico Principal: Top 10 reactivo con eje Y = producto_unificado */}
        <TopProductsChart
          data={filteredData}
          isLoading={isLoading}
          filterLabel={filterLabel}
        />

        {/* Tabla de Resumen reactiva con columna de Origen */}
        <ProductSummaryTable
          data={filteredData}
          isLoading={isLoading}
        />
      </main>

      {/* Pie de Página Corporativo */}
      <footer className="border-t border-slate-800/80 bg-slate-950/80 py-6 px-6 text-center text-xs text-slate-500 mt-12">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-blue-500" />
            <span className="font-semibold text-slate-400">Grupo Megaluz</span>
            <span>— Inteligencia de Negocios y Analítica Comercial</span>
          </div>
          <p className="text-[11px] text-slate-500">
            Vista: dashboard_ventas_consolidadas • Next.js App Router • Tailwind CSS • Supabase
          </p>
        </div>
      </footer>
    </div>
  );
}
