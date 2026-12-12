'use client';

import React, { useState, useMemo, useEffect } from 'react';
import {
  SlidersHorizontal,
  Search,
  Layers,
  Copy,
  Square,
  Check,
  Loader2,
  AlertCircle,
  CheckCircle2,
  AlertTriangle,
  X,
  Database,
} from 'lucide-react';
import {
  PresentacionInventario,
  updatePresentacionPredeterminada,
} from '@/lib/supabase';
import { formatNumber } from '@/lib/formatters';

interface PresentationsConfigProps {
  data: PresentacionInventario[];
  onDataChange: React.Dispatch<React.SetStateAction<PresentacionInventario[]>>;
  isLoading?: boolean;
  error?: string | null;
}

type PresentationFilter = 'ALL' | 'MULTI' | 'SINGLE';

interface ProductPresentationGroup {
  key: string;
  item: string;
  medida: string | null;
  options: PresentacionInventario[];
}

export const PresentationsConfig: React.FC<PresentationsConfigProps> = ({
  data,
  onDataChange,
  isLoading,
  error,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [activeFilter, setActiveFilter] = useState<PresentationFilter>('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const [updatingGroups, setUpdatingGroups] = useState<Record<string, number>>({});
  const [toast, setToast] = useState<{
    type: 'success' | 'error';
    title: string;
    detail?: string;
  } | null>(null);

  const itemsPerPage = 15;

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => {
      setToast(null);
    }, 3800);
    return () => clearTimeout(timer);
  }, [toast]);

  const showToast = (type: 'success' | 'error', title: string, detail?: string) => {
    setToast({ type, title, detail });
  };

  // Agrupación visual por producto (ITEM + MEDIDA)
  const groupedProducts = useMemo<ProductPresentationGroup[]>(() => {
    const map = new Map<string, ProductPresentationGroup>();

    for (const row of data) {
      const key = `${row.ITEM}|||${row.MEDIDA ?? '__NULL__'}`;
      const existing = map.get(key);
      if (existing) {
        existing.options.push(row);
      } else {
        map.set(key, {
          key,
          item: row.ITEM,
          medida: row.MEDIDA,
          options: [row],
        });
      }
    }

    const groups = Array.from(map.values());
    groups.sort((a, b) => {
      const itemComp = a.item.localeCompare(b.item);
      if (itemComp !== 0) return itemComp;
      return (a.medida ?? '').localeCompare(b.medida ?? '');
    });

    for (const group of groups) {
      group.options.sort(
        (a, b) => a.UNIDADES_POR_CAJA_PAQUETE - b.UNIDADES_POR_CAJA_PAQUETE
      );
    }

    return groups;
  }, [data]);

  // Conteos para filtros rápidos
  const filterCounts = useMemo(() => {
    let multi = 0;
    let single = 0;
    for (const group of groupedProducts) {
      if (group.options.length > 1) {
        multi += 1;
      } else {
        single += 1;
      }
    }
    return {
      all: groupedProducts.length,
      multi,
      single,
    };
  }, [groupedProducts]);

  // Aplicación de filtro rápido y buscador en tiempo real
  const filteredGroups = useMemo(() => {
    let result = groupedProducts;

    if (activeFilter === 'MULTI') {
      result = result.filter((group) => group.options.length > 1);
    } else if (activeFilter === 'SINGLE') {
      result = result.filter((group) => group.options.length === 1);
    }

    if (searchTerm.trim() !== '') {
      const term = searchTerm.toLowerCase();
      result = result.filter((group) => {
        const matchItem = group.item.toLowerCase().includes(term);
        const matchMedida = (group.medida ?? '').toLowerCase().includes(term);
        const matchCombined = `${group.item} ${group.medida ?? ''}`
          .toLowerCase()
          .includes(term);
        return matchItem || matchMedida || matchCombined;
      });
    }

    return result;
  }, [groupedProducts, activeFilter, searchTerm]);

  // Paginación segura
  const totalPages = Math.ceil(filteredGroups.length / itemsPerPage) || 1;
  const safeCurrentPage = Math.min(currentPage, totalPages);

  const paginatedGroups = useMemo(() => {
    const startIndex = (safeCurrentPage - 1) * itemsPerPage;
    return filteredGroups.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredGroups, safeCurrentPage, itemsPerPage]);

  // Manejo del cambio de presentación predeterminada en Supabase y estado local
  const handleSelectPresentation = async (
    group: ProductPresentationGroup,
    selected: PresentacionInventario
  ) => {
    if (selected.ESTADO === 'PREDETERMINADO') return;
    if (updatingGroups[group.key] !== undefined) return;

    // Guardar estados previos del grupo para rollback seguro en caso de error
    const previousStates = new Map<number, PresentacionInventario['ESTADO']>();
    for (const opt of group.options) {
      previousStates.set(opt.id, opt.ESTADO);
    }

    setUpdatingGroups((prev) => ({ ...prev, [group.key]: selected.id }));

    // Actualización optimista inmediata del estado local
    onDataChange((prev) =>
      prev.map((row) => {
        if (row.ITEM === group.item && row.MEDIDA === group.medida) {
          return {
            ...row,
            ESTADO: row.id === selected.id ? 'PREDETERMINADO' : 'INACTIVO',
          };
        }
        return row;
      })
    );

    const result = await updatePresentacionPredeterminada(
      selected.id,
      group.item,
      group.medida
    );

    setUpdatingGroups((prev) => {
      const next = { ...prev };
      delete next[group.key];
      return next;
    });

    if (!result.success) {
      // Revertir únicamente el grupo afectado si falla Supabase
      onDataChange((prev) =>
        prev.map((row) => {
          if (row.ITEM === group.item && row.MEDIDA === group.medida) {
            const oldEstado = previousStates.get(row.id);
            return oldEstado ? { ...row, ESTADO: oldEstado } : row;
          }
          return row;
        })
      );
      showToast(
        'error',
        'No se pudo actualizar la presentación',
        result.error || 'Verifica los permisos de actualización en Supabase.'
      );
      return;
    }

    showToast(
      'success',
      'Presentación actualizada',
      `${group.item}${group.medida ? ` (${group.medida})` : ''} → ${formatNumber(
        selected.UNIDADES_POR_CAJA_PAQUETE
      )} uds`
    );
  };

  const filterButtons: {
    id: PresentationFilter;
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
      id: 'MULTI',
      label: 'Multipresentación',
      count: filterCounts.multi,
      icon: Copy,
    },
    {
      id: 'SINGLE',
      label: 'Presentación única',
      count: filterCounts.single,
      icon: Square,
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
              <div className="h-7 w-24 bg-slate-800 rounded"></div>
            </div>
          ))}
        </div>
        <div className="rounded-2xl bg-slate-900 border border-slate-800 p-6 shadow-xl shadow-black/40">
          <div className="h-6 w-64 bg-slate-800 rounded animate-pulse mb-6"></div>
          <div className="space-y-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-14 bg-slate-800/40 rounded-xl animate-pulse"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <section className="space-y-6">
      {/* Aviso de error si la consulta a Supabase falla */}
      {error && (
        <div className="rounded-2xl border border-rose-500/30 bg-rose-950/20 p-4 text-rose-200 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-rose-400 flex-shrink-0 mt-0.5" />
          <div className="text-xs">
            <p className="font-semibold text-rose-100">
              No se pudo cargar la tabla presentaciones_inventario
            </p>
            <p className="text-rose-300/80 mt-0.5">{error}</p>
          </div>
        </div>
      )}

      {/* Tarjetas de resumen del catálogo maestro */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="rounded-2xl bg-gradient-to-b from-slate-900 to-slate-900/90 border border-slate-800 p-5 shadow-xl shadow-black/40">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wide">
              Productos en Catálogo
            </span>
            <div className="p-2 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20">
              <Database className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl lg:text-3xl font-bold font-mono text-white">
              {formatNumber(filterCounts.all)}
            </span>
            <span className="text-xs font-medium text-slate-400">
              ({formatNumber(data.length)} filas totales)
            </span>
          </div>
        </div>

        <div className="rounded-2xl bg-gradient-to-b from-slate-900 to-slate-900/90 border border-slate-800 p-5 shadow-xl shadow-black/40">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wide">
              Multipresentación
            </span>
            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <Copy className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl lg:text-3xl font-bold font-mono text-emerald-400">
              {formatNumber(filterCounts.multi)}
            </span>
            <span className="text-xs font-medium text-slate-400">
              productos con múltiples empaques
            </span>
          </div>
        </div>

        <div className="rounded-2xl bg-gradient-to-b from-slate-900 to-slate-900/90 border border-slate-800 p-5 shadow-xl shadow-black/40">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wide">
              Presentación Única
            </span>
            <div className="p-2 rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
              <Square className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl lg:text-3xl font-bold font-mono text-cyan-400">
              {formatNumber(filterCounts.single)}
            </span>
            <span className="text-xs font-medium text-slate-400">
              productos con 1 presentación
            </span>
          </div>
        </div>
      </div>

      {/* Contenedor principal de configuración */}
      <div className="rounded-2xl bg-slate-900 border border-slate-800 shadow-xl shadow-black/40 overflow-hidden">
        {/* Cabecera, buscador y filtros rápidos */}
        <div className="p-6 border-b border-slate-800 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                <SlidersHorizontal className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  Configurar Presentaciones
                  <span className="text-xs font-normal text-slate-400">
                    ({filteredGroups.length} productos)
                  </span>
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Tabla maestra permanente{' '}
                  <span className="text-slate-300 font-mono">presentaciones_inventario</span>{' '}
                  • Haz clic en una presentación para definirla como predeterminada
                </p>
              </div>
            </div>

            {/* Buscador en tiempo real */}
            <div className="relative w-full lg:w-80">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Buscar por nombre o medida..."
                className="w-full bg-slate-950/80 border border-slate-700/80 focus:border-emerald-500 rounded-xl pl-9 pr-4 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none transition shadow-inner"
              />
            </div>
          </div>

          {/* Filtros rápidos */}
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

        {/* Tabla agrupada por ITEM + MEDIDA */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-950/70 border-b border-slate-800 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                <th className="py-3.5 px-6">Producto (ITEM)</th>
                <th className="py-3.5 px-6 w-48">Medida</th>
                <th className="py-3.5 px-6">Presentaciones Disponibles (uds/caja)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-xs">
              {paginatedGroups.length === 0 ? (
                <tr>
                  <td colSpan={3} className="py-10 text-center text-slate-400">
                    No se encontraron productos coincidentes con el filtro o búsqueda.
                  </td>
                </tr>
              ) : (
                paginatedGroups.map((group) => {
                  const updatingOptionId = updatingGroups[group.key];
                  const isGroupUpdating = updatingOptionId !== undefined;

                  return (
                    <tr
                      key={group.key}
                      className="hover:bg-slate-800/35 transition-colors group"
                    >
                      <td className="py-4 px-6 align-middle">
                        <div className="flex items-center gap-2.5">
                          <span className="text-slate-100 font-semibold group-hover:text-white">
                            {group.item}
                          </span>
                          {group.options.length > 1 && (
                            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-indigo-950/70 text-indigo-300 border border-indigo-800/60 whitespace-nowrap">
                              {group.options.length} opc.
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-4 px-6 align-middle">
                        {group.medida ? (
                          <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-slate-950/90 border border-slate-800 text-slate-300 font-mono text-[11px]">
                            {group.medida}
                          </span>
                        ) : (
                          <span className="text-slate-500 italic text-[11px]">Sin medida</span>
                        )}
                      </td>

                      <td className="py-4 px-6 align-middle">
                        <div className="flex flex-wrap items-center gap-2">
                          {group.options.map((option) => {
                            const isDefault = option.ESTADO === 'PREDETERMINADO';
                            const isThisUpdating = updatingOptionId === option.id;

                            return (
                              <button
                                key={option.id}
                                type="button"
                                disabled={isGroupUpdating}
                                onClick={() => handleSelectPresentation(group, option)}
                                title={
                                  isDefault
                                    ? 'Presentación predeterminada actual'
                                    : `Cambiar presentación predeterminada a ${option.UNIDADES_POR_CAJA_PAQUETE} uds`
                                }
                                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-mono font-semibold border transition-all duration-200 select-none ${
                                  isDefault
                                    ? 'bg-gradient-to-r from-emerald-600/25 to-cyan-600/25 text-emerald-200 border-emerald-400/60 shadow-md shadow-emerald-950/60 ring-1 ring-emerald-400/30 cursor-default'
                                    : 'bg-slate-950/90 text-slate-300 border-slate-700/80 hover:border-cyan-500/70 hover:bg-slate-800 hover:text-white active:scale-95 cursor-pointer'
                                } ${
                                  isGroupUpdating && !isThisUpdating
                                    ? 'opacity-50 cursor-not-allowed'
                                    : ''
                                }`}
                              >
                                {isThisUpdating ? (
                                  <Loader2 className="w-3.5 h-3.5 text-cyan-400 animate-spin" />
                                ) : isDefault ? (
                                  <Check className="w-3.5 h-3.5 text-emerald-400 stroke-[2.75]" />
                                ) : null}
                                <span>{formatNumber(option.UNIDADES_POR_CAJA_PAQUETE)} uds</span>
                              </button>
                            );
                          })}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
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

      {/* Notificación sutil de confirmación o error */}
      {toast && (
        <div
          role="alert"
          className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 px-4 py-3 rounded-xl shadow-2xl border backdrop-blur-md transition-all duration-300 max-w-md ${
            toast.type === 'success'
              ? 'bg-slate-950/95 border-emerald-500/50 text-emerald-200 shadow-emerald-950/50'
              : 'bg-slate-950/95 border-rose-500/50 text-rose-200 shadow-rose-950/50'
          }`}
        >
          {toast.type === 'success' ? (
            <div className="p-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          ) : (
            <div className="p-1.5 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-400">
              <AlertTriangle className="w-4 h-4" />
            </div>
          )}

          <div className="text-xs">
            <p className="font-semibold text-white">{toast.title}</p>
            {toast.detail && <p className="text-slate-300 mt-0.5">{toast.detail}</p>}
          </div>

          <button
            type="button"
            onClick={() => setToast(null)}
            className="text-slate-400 hover:text-white transition p-1 ml-auto"
            title="Cerrar notificación"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </section>
  );
};
