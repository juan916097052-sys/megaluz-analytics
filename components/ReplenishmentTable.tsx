'use client';

import React, { useState, useMemo } from 'react';
import {
  Boxes,
  Package,
  Layers,
  Search,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  AlertCircle,
  PackageCheck,
  Box,
} from 'lucide-react';
import { MatchingImportacion } from '@/lib/supabase';
import { formatNumber } from '@/lib/formatters';

interface ReplenishmentTableProps {
  data: MatchingImportacion[];
  isLoading?: boolean;
  error?: string | null;
}

type ReplenishmentFilter = 'ALL' | 'WITH_PACKAGES' | 'LOOSE_ONLY';

type SortField =
  | 'default'
  | 'nombre_nuevo'
  | 'item_venta'
  | 'cantidad_de_unidades_vendidas'
  | 'presentacion_unidades'
  | 'paquetes_enteros'
  | 'unidades_sueltas'
  | 'resumen_presentacion';

type SortOrder = 'asc' | 'desc';

export const ReplenishmentTable: React.FC<ReplenishmentTableProps> = ({
  data,
  isLoading,
  error,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [activeFilter, setActiveFilter] = useState<ReplenishmentFilter>('ALL');
  const [sortField, setSortField] = useState<SortField>('default');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Conteos para las pestañas de filtro
  const filterCounts = useMemo(() => {
    return {
      all: data.length,
      withPackages: data.filter((item) => item.paquetes_enteros > 0).length,
      looseOnly: data.filter(
        (item) => item.paquetes_enteros === 0 && item.unidades_sueltas > 0
      ).length,
    };
  }, [data]);

  const handleSort = (field: Exclude<SortField, 'default'>) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('desc');
    }
  };

  // Filtrado por categoría, búsqueda y ordenamiento
  const filteredAndSortedData = useMemo(() => {
    let result = [...data];

    if (activeFilter === 'WITH_PACKAGES') {
      result = result.filter((item) => item.paquetes_enteros > 0);
    } else if (activeFilter === 'LOOSE_ONLY') {
      result = result.filter(
        (item) => item.paquetes_enteros === 0 && item.unidades_sueltas > 0
      );
    }

    if (searchTerm.trim() !== '') {
      const term = searchTerm.toLowerCase();
      result = result.filter(
        (item) =>
          item.nombre_nuevo.toLowerCase().includes(term) ||
          item.item_venta.toLowerCase().includes(term) ||
          item.resumen_presentacion.toLowerCase().includes(term)
      );
    }

    result.sort((a, b) => {
      if (sortField === 'default') {
        if (b.paquetes_enteros !== a.paquetes_enteros) {
          return b.paquetes_enteros - a.paquetes_enteros;
        }
        return b.unidades_sueltas - a.unidades_sueltas;
      }

      const valA = a[sortField];
      const valB = b[sortField];

      if (typeof valA === 'string') {
        const comp = valA.localeCompare(valB as string);
        return sortOrder === 'asc' ? comp : -comp;
      }

      if (typeof valA === 'number') {
        const numA = valA as number;
        const numB = valB as number;
        if (numA !== numB) {
          return sortOrder === 'asc' ? numA - numB : numB - numA;
        }
        if (sortField === 'paquetes_enteros') {
          return b.unidades_sueltas - a.unidades_sueltas;
        }
      }

      return 0;
    });

    return result;
  }, [data, activeFilter, searchTerm, sortField, sortOrder]);

  // Paginación segura
  const totalPages = Math.ceil(filteredAndSortedData.length / itemsPerPage) || 1;
  const safeCurrentPage = Math.min(currentPage, totalPages);

  const paginatedData = useMemo(() => {
    const startIndex = (safeCurrentPage - 1) * itemsPerPage;
    return filteredAndSortedData.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredAndSortedData, safeCurrentPage, itemsPerPage]);

  // Totales reactivos al filtro y búsqueda
  const totals = useMemo(() => {
    return filteredAndSortedData.reduce(
      (acc, curr) => ({
        vendidos: acc.vendidos + (curr.cantidad_de_unidades_vendidas || 0),
        cajas: acc.cajas + (curr.paquetes_enteros || 0),
        sueltas: acc.sueltas + (curr.unidades_sueltas || 0),
      }),
      { vendidos: 0, cajas: 0, sueltas: 0 }
    );
  }, [filteredAndSortedData]);

  const renderSortIndicator = (field: Exclude<SortField, 'default'>) => {
    if (sortField !== field) {
      return <ArrowUpDown className="w-3.5 h-3.5 opacity-40 ml-1 inline" />;
    }
    return sortOrder === 'asc' ? (
      <ArrowUp className="w-3.5 h-3.5 text-blue-400 ml-1 inline" />
    ) : (
      <ArrowDown className="w-3.5 h-3.5 text-blue-400 ml-1 inline" />
    );
  };

  const filterButtons: {
    id: ReplenishmentFilter;
    label: string;
    count: number;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    {
      id: 'ALL',
      label: 'Todos',
      count: filterCounts.all,
      icon: Layers,
    },
    {
      id: 'WITH_PACKAGES',
      label: 'Con paquetes enteros',
      count: filterCounts.withPackages,
      icon: Boxes,
    },
    {
      id: 'LOOSE_ONLY',
      label: 'Solo sueltas',
      count: filterCounts.looseOnly,
      icon: Box,
    },
  ];

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-28 rounded-2xl bg-slate-900/60 border border-slate-800 p-5 animate-pulse flex flex-col justify-between"
            >
              <div className="h-3.5 w-36 bg-slate-800 rounded"></div>
              <div className="h-7 w-28 bg-slate-800 rounded"></div>
            </div>
          ))}
        </div>
        <div className="rounded-2xl bg-slate-900 border border-slate-800 p-6 shadow-xl shadow-black/40">
          <div className="h-6 w-64 bg-slate-800 rounded animate-pulse mb-6"></div>
          <div className="space-y-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-12 bg-slate-800/40 rounded-xl animate-pulse"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <section className="space-y-6">
      {/* Aviso de error de consulta si existiera */}
      {error && (
        <div className="rounded-2xl border border-rose-500/30 bg-rose-950/20 p-4 text-rose-200 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-rose-400 flex-shrink-0 mt-0.5" />
          <div className="text-xs">
            <p className="font-semibold text-rose-100">
              No se pudo cargar la tabla matching_importaciones
            </p>
            <p className="text-rose-300/80 mt-0.5">{error}</p>
          </div>
        </div>
      )}

      {/* Tarjetas de resumen de reposición */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="rounded-2xl bg-gradient-to-b from-slate-900 to-slate-900/90 border border-slate-800 p-5 shadow-xl shadow-black/40">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wide">
              Total Cajas Enteras
            </span>
            <div className="p-2 rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
              <Boxes className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl lg:text-3xl font-bold font-mono text-cyan-400">
              {formatNumber(totals.cajas)}
            </span>
            <span className="text-xs font-medium text-slate-400">cajas / paquetes</span>
          </div>
        </div>

        <div className="rounded-2xl bg-gradient-to-b from-slate-900 to-slate-900/90 border border-slate-800 p-5 shadow-xl shadow-black/40">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wide">
              Total Unidades Sueltas
            </span>
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
              <Box className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl lg:text-3xl font-bold font-mono text-amber-300">
              {formatNumber(totals.sueltas)}
            </span>
            <span className="text-xs font-medium text-slate-400">unidades sueltas</span>
          </div>
        </div>

        <div className="rounded-2xl bg-gradient-to-b from-slate-900 to-slate-900/90 border border-slate-800 p-5 shadow-xl shadow-black/40">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wide">
              Unidades Vendidas (Matching)
            </span>
            <div className="p-2 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20">
              <Package className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl lg:text-3xl font-bold font-mono text-white">
              {formatNumber(totals.vendidos)}
            </span>
            <span className="text-xs font-medium text-slate-400">
              uds. en {filteredAndSortedData.length} ítems
            </span>
          </div>
        </div>
      </div>

      {/* Tabla principal de Reposición de Cajas / Paquetes */}
      <div className="rounded-2xl bg-slate-900 border border-slate-800 shadow-xl shadow-black/40 overflow-hidden">
        {/* Cabecera, filtros y buscador */}
        <div className="p-6 border-b border-slate-800 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                <PackageCheck className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  Reposición de Cajas / Paquetes
                  <span className="text-xs font-normal text-slate-400">
                    ({filteredAndSortedData.length} registros)
                  </span>
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Cálculo logístico de empaques y unidades sueltas desde{' '}
                  <span className="text-slate-300 font-mono">matching_importaciones</span>
                </p>
              </div>
            </div>

            {/* Buscador */}
            <div className="relative w-full lg:w-80">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Buscar producto, ítem o resumen..."
                className="w-full bg-slate-950/80 border border-slate-700/80 focus:border-blue-500 rounded-xl pl-9 pr-4 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none transition shadow-inner"
              />
            </div>
          </div>

          {/* Barra de filtros segmentados */}
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-950/90 rounded-xl border border-slate-800 w-fit">
            {filterButtons.map((btn) => {
              const Icon = btn.icon;
              const isActive = activeFilter === btn.id;
              return (
                <button
                  key={btn.id}
                  type="button"
                  onClick={() => {
                    setActiveFilter(btn.id);
                    setCurrentPage(1);
                  }}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all duration-200 select-none ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30 font-bold'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                  }`}
                >
                  <Icon
                    className={`w-3.5 h-3.5 ${isActive ? 'text-white' : 'text-slate-400'}`}
                  />
                  <span>{btn.label}</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded-full font-mono transition-colors ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {btn.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Tabla responsiva */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-950/70 border-b border-slate-800 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                <th
                  onClick={() => handleSort('nombre_nuevo')}
                  className="py-3.5 px-5 cursor-pointer hover:text-white transition select-none"
                >
                  Producto Unificado {renderSortIndicator('nombre_nuevo')}
                </th>
                <th
                  onClick={() => handleSort('item_venta')}
                  className="py-3.5 px-5 cursor-pointer hover:text-white transition select-none"
                >
                  Item en Venta {renderSortIndicator('item_venta')}
                </th>
                <th
                  onClick={() => handleSort('cantidad_de_unidades_vendidas')}
                  className="py-3.5 px-5 cursor-pointer hover:text-white transition select-none text-right whitespace-nowrap"
                >
                  Vendidos {renderSortIndicator('cantidad_de_unidades_vendidas')}
                </th>
                <th
                  onClick={() => handleSort('presentacion_unidades')}
                  className="py-3.5 px-5 cursor-pointer hover:text-white transition select-none text-right whitespace-nowrap"
                >
                  Presentación {renderSortIndicator('presentacion_unidades')}
                </th>
                <th
                  onClick={() => handleSort('paquetes_enteros')}
                  className="py-3.5 px-5 cursor-pointer hover:text-white transition select-none text-right whitespace-nowrap"
                >
                  Cajas Enteras {renderSortIndicator('paquetes_enteros')}
                </th>
                <th
                  onClick={() => handleSort('unidades_sueltas')}
                  className="py-3.5 px-5 cursor-pointer hover:text-white transition select-none text-right whitespace-nowrap"
                >
                  Sueltas {renderSortIndicator('unidades_sueltas')}
                </th>
                <th
                  onClick={() => handleSort('resumen_presentacion')}
                  className="py-3.5 px-5 cursor-pointer hover:text-white transition select-none whitespace-nowrap"
                >
                  Resumen {renderSortIndicator('resumen_presentacion')}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-xs">
              {paginatedData.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-400">
                    No se encontraron registros de reposición coincidentes con el filtro o búsqueda.
                  </td>
                </tr>
              ) : (
                paginatedData.map((item, idx) => {
                  const hasWholePackages = item.paquetes_enteros > 0;
                  return (
                    <tr
                      key={`${item.nombre_nuevo}-${item.item_venta}-${idx}`}
                      className="hover:bg-slate-800/40 transition-colors group"
                    >
                      <td className="py-3.5 px-5 text-slate-200 font-medium group-hover:text-white">
                        {item.nombre_nuevo}
                      </td>
                      <td className="py-3.5 px-5 text-slate-400 font-mono text-[11px]">
                        {item.item_venta}
                      </td>
                      <td className="py-3.5 px-5 text-right font-mono text-slate-300 whitespace-nowrap">
                        <span className="font-semibold">
                          {formatNumber(item.cantidad_de_unidades_vendidas)}
                        </span>
                        <span className="text-[10px] text-slate-500 ml-1">uds.</span>
                      </td>
                      <td className="py-3.5 px-5 text-right font-mono text-slate-300 whitespace-nowrap">
                        <span>{formatNumber(item.presentacion_unidades)} uds/caja</span>
                      </td>
                      <td className="py-3.5 px-5 text-right font-mono font-bold whitespace-nowrap">
                        <span
                          className={
                            hasWholePackages ? 'text-cyan-400' : 'text-slate-500 font-normal'
                          }
                        >
                          {formatNumber(item.paquetes_enteros)}
                        </span>
                      </td>
                      <td className="py-3.5 px-5 text-right font-mono font-semibold whitespace-nowrap">
                        <span
                          className={
                            item.unidades_sueltas > 0
                              ? 'text-amber-300'
                              : 'text-slate-500 font-normal'
                          }
                        >
                          {formatNumber(item.unidades_sueltas)}
                        </span>
                      </td>
                      <td className="py-3.5 px-5 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold border shadow-sm ${
                            hasWholePackages
                              ? 'text-cyan-200 bg-cyan-950/70 border-cyan-500/40 shadow-cyan-950/50'
                              : 'text-amber-200 bg-amber-950/60 border-amber-500/40 shadow-amber-950/40'
                          }`}
                        >
                          {hasWholePackages ? (
                            <Boxes className="w-3 h-3 text-cyan-400" />
                          ) : (
                            <Box className="w-3 h-3 text-amber-400" />
                          )}
                          {item.resumen_presentacion || 'Sin resumen'}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>

            {/* Fila de Totales */}
            {filteredAndSortedData.length > 0 && (
              <tfoot>
                <tr className="bg-slate-950/90 border-t-2 border-slate-800 font-semibold text-xs text-slate-200">
                  <td colSpan={2} className="py-4 px-5 uppercase tracking-wider text-slate-400">
                    Total Filtrado ({filteredAndSortedData.length} productos)
                  </td>
                  <td className="py-4 px-5 text-right font-mono text-slate-100 font-bold whitespace-nowrap">
                    {formatNumber(totals.vendidos)} uds.
                  </td>
                  <td className="py-4 px-5 text-right font-mono text-slate-500">—</td>
                  <td className="py-4 px-5 text-right font-mono text-cyan-400 font-extrabold text-sm whitespace-nowrap">
                    {formatNumber(totals.cajas)}
                  </td>
                  <td className="py-4 px-5 text-right font-mono text-amber-300 font-bold whitespace-nowrap">
                    {formatNumber(totals.sueltas)}
                  </td>
                  <td className="py-4 px-5 text-slate-400 text-[11px] font-medium whitespace-nowrap">
                    {formatNumber(totals.cajas)} cajas / {formatNumber(totals.sueltas)} sueltas
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>

        {/* Paginación */}
        {totalPages > 1 && (
          <div className="p-4 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
            <span>
              Página {safeCurrentPage} de {totalPages}
            </span>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
                disabled={safeCurrentPage === 1}
                className="px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-800/80 hover:bg-slate-700 text-slate-200 disabled:opacity-40 transition"
              >
                Anterior
              </button>
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
                disabled={safeCurrentPage === totalPages}
                className="px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-800/80 hover:bg-slate-700 text-slate-200 disabled:opacity-40 transition"
              >
                Siguiente
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
