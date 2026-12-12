'use client';

import React, { useEffect, useState, useCallback, useMemo } from 'react';
import type { Session } from '@supabase/supabase-js';
import {
  supabase,
  getVentasConsolidadas,
  getMatchingImportaciones,
  getPresentacionesInventario,
  VentaConsolidada,
  MatchingImportacion,
  PresentacionInventario,
} from '@/lib/supabase';
import { Header } from '@/components/Header';
import { OriginFilter, FilterOption } from '@/components/OriginFilter';
import { KpiCards } from '@/components/KpiCards';
import { TopProductsChart } from '@/components/TopProductsChart';
import { ProductSummaryTable } from '@/components/ProductSummaryTable';
import { ReplenishmentTable } from '@/components/ReplenishmentTable';
import { PresentationsConfig } from '@/components/PresentationsConfig';
import { CredentialsNotice } from '@/components/CredentialsNotice';
import { LoginScreen } from '@/components/LoginScreen';
import { ErpScriptModal } from '@/components/ErpScriptModal';
import {
  Zap,
  LayoutDashboard,
  Boxes,
  SlidersHorizontal,
  Loader2,
  Lightbulb,
} from 'lucide-react';

type DashboardTab = 'OVERVIEW' | 'REPLENISHMENT' | 'PRESENTATIONS';

interface AuthenticatedDashboardProps {
  userEmail?: string | null;
  onSignOut: () => Promise<void>;
}

function AuthenticatedDashboard({ userEmail, onSignOut }: AuthenticatedDashboardProps) {
  const [activeTab, setActiveTab] = useState<DashboardTab>('OVERVIEW');
  const [isErpModalOpen, setIsErpModalOpen] = useState(false);
  const [rawData, setRawData] = useState<VentaConsolidada[]>([]);
  const [matchingData, setMatchingData] = useState<MatchingImportacion[]>([]);
  const [presentacionesData, setPresentacionesData] = useState<PresentacionInventario[]>([]);
  const [selectedFilter, setSelectedFilter] = useState<FilterOption>('ALL');
  const [isMock, setIsMock] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [matchingError, setMatchingError] = useState<string | null>(null);
  const [presentacionesError, setPresentacionesError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingPresentaciones, setIsLoadingPresentaciones] = useState(true);

  // Consulta a Supabase (dashboard_ventas_consolidadas y matching_importaciones) para refrescos
  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [ventasResponse, matchingResponse] = await Promise.all([
        getVentasConsolidadas(),
        getMatchingImportaciones(),
      ]);
      setRawData(ventasResponse.data);
      setIsMock(ventasResponse.isMock);
      setError(ventasResponse.error);
      setMatchingData(matchingResponse.data);
      setMatchingError(matchingResponse.error);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al obtener los datos consolidados');
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Consulta independiente de la tabla maestra permanente presentaciones_inventario
  const fetchPresentaciones = useCallback(async () => {
    setIsLoadingPresentaciones(true);
    try {
      const response = await getPresentacionesInventario();
      setPresentacionesData(response.data);
      setPresentacionesError(response.error);
    } catch (err: unknown) {
      setPresentacionesError(
        err instanceof Error ? err.message : 'Error al obtener presentaciones de inventario'
      );
    } finally {
      setIsLoadingPresentaciones(false);
    }
  }, []);

  // Refresco general desde el botón Actualizar de la cabecera
  const handleRefreshAll = useCallback(async () => {
    await Promise.all([fetchData(), fetchPresentaciones()]);
  }, [fetchData, fetchPresentaciones]);

  // Carga inicial asíncrona segura sin setState síncrono en el cuerpo del efecto
  useEffect(() => {
    let isMounted = true;
    Promise.all([getVentasConsolidadas(), getMatchingImportaciones()])
      .then(([ventasResponse, matchingResponse]) => {
        if (isMounted) {
          setRawData(ventasResponse.data);
          setIsMock(ventasResponse.isMock);
          setError(ventasResponse.error);
          setMatchingData(matchingResponse.data);
          setMatchingError(matchingResponse.error);
          setIsLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (isMounted) {
          setError(err instanceof Error ? err.message : 'Error al obtener los datos consolidados');
          setIsLoading(false);
        }
      });

    getPresentacionesInventario()
      .then((response) => {
        if (isMounted) {
          setPresentacionesData(response.data);
          setPresentacionesError(response.error);
          setIsLoadingPresentaciones(false);
        }
      })
      .catch((err: unknown) => {
        if (isMounted) {
          setPresentacionesError(
            err instanceof Error ? err.message : 'Error al obtener presentaciones de inventario'
          );
          setIsLoadingPresentaciones(false);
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

  // Cantidad de productos agrupados (ITEM + MEDIDA) en presentaciones_inventario
  const presentacionesGroupCount = useMemo(() => {
    const keys = new Set<string>();
    for (const row of presentacionesData) {
      keys.add(`${row.ITEM}|||${row.MEDIDA ?? '__NULL__'}`);
    }
    return keys.size;
  }, [presentacionesData]);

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

  // Limpieza total de estados tras vaciar las tablas (NO toca presentaciones_inventario)
  const handleResetSuccess = useCallback(async () => {
    setRawData([]);
    setMatchingData([]);
    try {
      await fetchData();
    } catch {
      setRawData([]);
      setMatchingData([]);
    }
  }, [fetchData]);

  return (
    <div className="min-h-screen bg-[#070d19] text-slate-100 flex flex-col antialiased selection:bg-blue-600 selection:text-white">
      {/* Cabecera */}
      <Header
        isMock={isMock}
        onRefresh={handleRefreshAll}
        isLoading={isLoading || isLoadingPresentaciones}
        onOpenErpScript={() => setIsErpModalOpen(true)}
        onSignOut={onSignOut}
        userEmail={userEmail}
      />

      {/* Contenido Principal */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-7">
        {/* Banner informativo de Supabase y Modo Demostración */}
        <CredentialsNotice isMock={isMock} error={error} />

        {/* Navegación principal por pestañas */}
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-800/90 pb-3">
          <button
            type="button"
            onClick={() => setActiveTab('OVERVIEW')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all duration-200 border ${
              activeTab === 'OVERVIEW'
                ? 'bg-blue-600/20 text-white border-blue-500/50 shadow-lg shadow-blue-950/50'
                : 'bg-slate-900/60 text-slate-400 border-slate-800 hover:text-slate-200 hover:bg-slate-800/70'
            }`}
          >
            <LayoutDashboard
              className={`w-4 h-4 ${
                activeTab === 'OVERVIEW' ? 'text-blue-400' : 'text-slate-400'
              }`}
            />
            <span>Panorama General</span>
            <span
              className={`text-[11px] px-2 py-0.5 rounded-full font-mono ${
                activeTab === 'OVERVIEW'
                  ? 'bg-blue-500/25 text-blue-200'
                  : 'bg-slate-800 text-slate-400'
              }`}
            >
              {rawData.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('REPLENISHMENT')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all duration-200 border ${
              activeTab === 'REPLENISHMENT'
                ? 'bg-cyan-600/20 text-white border-cyan-500/50 shadow-lg shadow-cyan-950/50'
                : 'bg-slate-900/60 text-slate-400 border-slate-800 hover:text-slate-200 hover:bg-slate-800/70'
            }`}
          >
            <Boxes
              className={`w-4 h-4 ${
                activeTab === 'REPLENISHMENT' ? 'text-cyan-400' : 'text-slate-400'
              }`}
            />
            <span>Reposición de Cajas / Paquetes</span>
            <span
              className={`text-[11px] px-2 py-0.5 rounded-full font-mono ${
                activeTab === 'REPLENISHMENT'
                  ? 'bg-cyan-500/25 text-cyan-200'
                  : 'bg-slate-800 text-slate-400'
              }`}
            >
              {matchingData.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('PRESENTATIONS')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all duration-200 border ${
              activeTab === 'PRESENTATIONS'
                ? 'bg-emerald-600/20 text-white border-emerald-500/50 shadow-lg shadow-emerald-950/50'
                : 'bg-slate-900/60 text-slate-400 border-slate-800 hover:text-slate-200 hover:bg-slate-800/70'
            }`}
          >
            <SlidersHorizontal
              className={`w-4 h-4 ${
                activeTab === 'PRESENTATIONS' ? 'text-emerald-400' : 'text-slate-400'
              }`}
            />
            <span>Configurar Presentaciones</span>
            <span
              className={`text-[11px] px-2 py-0.5 rounded-full font-mono ${
                activeTab === 'PRESENTATIONS'
                  ? 'bg-emerald-500/25 text-emerald-200'
                  : 'bg-slate-800 text-slate-400'
              }`}
            >
              {presentacionesGroupCount}
            </span>
          </button>
        </div>

        {activeTab === 'OVERVIEW' ? (
          <>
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
          </>
        ) : activeTab === 'REPLENISHMENT' ? (
          /* Pestaña Reposición de Cajas / Paquetes conectada a matching_importaciones */
          <ReplenishmentTable
            data={matchingData}
            isLoading={isLoading}
            error={matchingError}
          />
        ) : (
          /* Pestaña Configurar Presentaciones conectada a presentaciones_inventario */
          <PresentationsConfig
            data={presentacionesData}
            onDataChange={setPresentacionesData}
            isLoading={isLoadingPresentaciones}
            error={presentacionesError}
          />
        )}
      </main>

      {/* Modal Guía "Script de Extracción ERP" (visible solo autenticado) */}
      <ErpScriptModal
        isOpen={isErpModalOpen}
        onClose={() => setIsErpModalOpen(false)}
      />

      {/* Pie de Página Corporativo */}
      <footer className="border-t border-slate-800/80 bg-slate-950/80 py-6 px-6 text-center text-xs text-slate-500 mt-12">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-blue-500" />
            <span className="font-semibold text-slate-400">Grupo Megaluz</span>
            <span>— Inteligencia de Negocios y Analítica Comercial</span>
          </div>
          <p className="text-[11px] text-slate-500">
            Vistas: dashboard_ventas_consolidadas, matching_importaciones &amp; presentaciones_inventario • Next.js App Router • Supabase
          </p>
        </div>
      </footer>
    </div>
  );
}

export default function DashboardPage() {
  const [session, setSession] = useState<Session | null>(null);
  const [isAuthChecking, setIsAuthChecking] = useState(() => Boolean(supabase));

  useEffect(() => {
    if (!supabase) return;

    let isMounted = true;

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (isMounted) {
          setSession(data.session ?? null);
          setIsAuthChecking(false);
        }
      })
      .catch(() => {
        if (isMounted) {
          setSession(null);
          setIsAuthChecking(false);
        }
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (isMounted) {
        setSession(nextSession);
        setIsAuthChecking(false);
      }
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const handleSignOut = useCallback(async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
  }, []);

  if (isAuthChecking) {
    return (
      <div className="min-h-screen bg-[#070d19] text-slate-100 flex flex-col items-center justify-center gap-4 p-4">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-600 via-indigo-600 to-cyan-500 flex items-center justify-center shadow-lg shadow-blue-600/25 ring-1 ring-white/20">
          <Lightbulb className="w-6 h-6 text-amber-300" />
        </div>
        <div className="flex items-center gap-2.5 text-sm text-slate-300">
          <Loader2 className="w-4 h-4 text-cyan-400 animate-spin" />
          <span>Verificando sesión...</span>
        </div>
      </div>
    );
  }

  if (!session) {
    return <LoginScreen />;
  }

  return (
    <AuthenticatedDashboard
      userEmail={session.user?.email}
      onSignOut={handleSignOut}
    />
  );
}
