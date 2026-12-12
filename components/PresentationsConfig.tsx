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
  Plus,
  PackagePlus,
} from 'lucide-react';
import {
  PresentacionInventario,
  PresentacionEstado,
  updatePresentacionPredeterminada,
  deactivatePresentacionById,
  createPresentacionInventario,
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

  // Estado para agregar presentación inline a una fila existente
  const [inlineAddGroupKey, setInlineAddGroupKey] = useState<string | null>(null);
  const [inlineUnits, setInlineUnits] = useState('');
  const [inlineError, setInlineError] = useState<string | null>(null);
  const [isSavingInline, setIsSavingInline] = useState(false);

  // Estado para formulario/modal "+ Nuevo Producto"
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);
  const [modalItem, setModalItem] = useState('');
  const [modalMedida, setModalMedida] = useState('');
  const [modalUnits, setModalUnits] = useState('');
  const [modalError, setModalError] = useState<string | null>(null);
  const [isSavingModal, setIsSavingModal] = useState(false);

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

  // Detección si el producto del formulario ya existe para evitar duplicados de cantidad
  const modalNormalizedItem = modalItem.trim().toUpperCase();
  const modalTrimmedMedida = modalMedida.trim();

  const matchingExistingGroup = useMemo(() => {
    if (!modalNormalizedItem) return null;
    const isBlankMedida =
      modalTrimmedMedida === '' || modalTrimmedMedida.toUpperCase() === 'SIN MEDIDA';

    return (
      groupedProducts.find((g) => {
        if (g.item.trim().toUpperCase() !== modalNormalizedItem) return false;
        if (isBlankMedida) {
          return (
            g.medida === null ||
            g.medida.trim() === '' ||
            g.medida.trim().toUpperCase() === 'SIN MEDIDA'
          );
        }
        return (g.medida ?? '').trim().toUpperCase() === modalTrimmedMedida.toUpperCase();
      }) ?? null
    );
  }, [groupedProducts, modalNormalizedItem, modalTrimmedMedida]);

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

  // Helper para insertar la nueva fila en el estado local respetando PREDETERMINADO
  const applyCreatedRowToState = (created: PresentacionInventario) => {
    onDataChange((prev) => {
      const updated =
        created.ESTADO === 'PREDETERMINADO'
          ? prev.map((row) =>
              row.ITEM === created.ITEM && row.MEDIDA === created.MEDIDA
                ? { ...row, ESTADO: 'INACTIVO' as PresentacionEstado }
                : row
            )
          : prev;
      return [...updated, created];
    });
  };

  // Toggle directo (activar / desactivar) al hacer clic en un pill
  const handleTogglePresentation = async (
    group: ProductPresentationGroup,
    selected: PresentacionInventario
  ) => {
    if (updatingGroups[group.key] !== undefined) return;

    const previousStates = new Map<number, PresentacionEstado>();
    for (const opt of group.options) {
      previousStates.set(opt.id, opt.ESTADO);
    }

    const wasDefault = selected.ESTADO === 'PREDETERMINADO';
    setUpdatingGroups((prev) => ({ ...prev, [group.key]: selected.id }));

    if (wasDefault) {
      // Actualización optimista inmediata: pasar a INACTIVO
      onDataChange((prev) =>
        prev.map((row) =>
          row.id === selected.id ? { ...row, ESTADO: 'INACTIVO' } : row
        )
      );

      const result = await deactivatePresentacionById(selected.id);

      setUpdatingGroups((prev) => {
        const next = { ...prev };
        delete next[group.key];
        return next;
      });

      if (!result.success) {
        // Revertir si falla Supabase
        onDataChange((prev) =>
          prev.map((row) => {
            if (row.id === selected.id) {
              return { ...row, ESTADO: 'PREDETERMINADO' };
            }
            return row;
          })
        );
        showToast(
          'error',
          'No se pudo desactivar la presentación',
          result.error || 'Verifica los permisos de actualización en Supabase.'
        );
        return;
      }

      showToast(
        'success',
        'Presentación desactivada',
        `${group.item}${group.medida ? ` (${group.medida})` : ''} • ${formatNumber(
          selected.UNIDADES_POR_CAJA_PAQUETE
        )} uds marcada como inactiva`
      );
      return;
    }

    // Si estaba INACTIVO: poner las demás de ese ITEM + MEDIDA en INACTIVO y esta en PREDETERMINADO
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

  // Abrir/cerrar editor inline para agregar presentación en una fila
  const openInlineAdd = (groupKey: string) => {
    setInlineAddGroupKey(groupKey);
    setInlineUnits('');
    setInlineError(null);
  };

  const closeInlineAdd = () => {
    if (isSavingInline) return;
    setInlineAddGroupKey(null);
    setInlineUnits('');
    setInlineError(null);
  };

  // Guardar nueva presentación inline con ESTADO = 'INACTIVO'
  const handleSaveInlineAdd = async (group: ProductPresentationGroup) => {
    const trimmed = inlineUnits.trim();
    const parsed = Number(trimmed);

    if (!trimmed || !Number.isInteger(parsed) || parsed <= 0) {
      setInlineError('Ingresa un número entero mayor a 0.');
      return;
    }

    const alreadyExists = group.options.some(
      (opt) => opt.UNIDADES_POR_CAJA_PAQUETE === parsed
    );
    if (alreadyExists) {
      setInlineError(`Ya existe una presentación de ${formatNumber(parsed)} uds.`);
      return;
    }

    setInlineError(null);
    setIsSavingInline(true);

    const result = await createPresentacionInventario({
      ITEM: group.item,
      MEDIDA: group.medida,
      UNIDADES_POR_CAJA_PAQUETE: parsed,
      ESTADO: 'INACTIVO',
    });

    setIsSavingInline(false);

    if (result.error || !result.data) {
      setInlineError(result.error || 'No se pudo guardar la nueva presentación.');
      return;
    }

    applyCreatedRowToState(result.data);
    setInlineAddGroupKey(null);
    setInlineUnits('');
    setInlineError(null);

    showToast(
      'success',
      'Presentación agregada',
      `${group.item}${group.medida ? ` (${group.medida})` : ''} + ${formatNumber(
        parsed
      )} uds (lista para activar)`
    );
  };

  // Abrir/cerrar modal "+ Nuevo Producto"
  const openNewProductModal = () => {
    setModalItem('');
    setModalMedida('');
    setModalUnits('');
    setModalError(null);
    setIsNewModalOpen(true);
  };

  const closeNewProductModal = () => {
    if (isSavingModal) return;
    setIsNewModalOpen(false);
    setModalError(null);
  };

  // Guardar nuevo producto con ESTADO = 'PREDETERMINADO'
  const handleSaveNewProduct = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!modalNormalizedItem) {
      setModalError('El nombre del producto (ITEM) es obligatorio.');
      return;
    }

    const trimmedUnits = modalUnits.trim();
    const parsedUnits = Number(trimmedUnits);
    if (!trimmedUnits || !Number.isInteger(parsedUnits) || parsedUnits <= 0) {
      setModalError('Las unidades por caja/paquete deben ser un número entero mayor a 0.');
      return;
    }

    const targetMedida: string | null = matchingExistingGroup
      ? matchingExistingGroup.medida
      : modalTrimmedMedida === ''
        ? 'SIN MEDIDA'
        : modalTrimmedMedida;

    if (matchingExistingGroup) {
      const duplicate = matchingExistingGroup.options.some(
        (opt) => opt.UNIDADES_POR_CAJA_PAQUETE === parsedUnits
      );
      if (duplicate) {
        setModalError(
          `El producto "${modalNormalizedItem}"${
            targetMedida ? ` (${targetMedida})` : ''
          } ya tiene registrada una presentación de ${formatNumber(parsedUnits)} uds.`
        );
        return;
      }
    }

    setModalError(null);
    setIsSavingModal(true);

    const result = await createPresentacionInventario({
      ITEM: modalNormalizedItem,
      MEDIDA: targetMedida,
      UNIDADES_POR_CAJA_PAQUETE: parsedUnits,
      ESTADO: 'PREDETERMINADO',
    });

    setIsSavingModal(false);

    if (result.error || !result.data) {
      setModalError(result.error || 'No se pudo insertar el registro en Supabase.');
      return;
    }

    applyCreatedRowToState(result.data);
    setIsNewModalOpen(false);
    setModalItem('');
    setModalMedida('');
    setModalUnits('');
    setModalError(null);

    showToast(
      'success',
      'Producto registrado correctamente',
      `${result.data.ITEM}${result.data.MEDIDA ? ` (${result.data.MEDIDA})` : ''} → ${formatNumber(
        result.data.UNIDADES_POR_CAJA_PAQUETE
      )} uds (Predeterminada)`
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
        {/* Cabecera, buscador, botón Nuevo Producto y filtros rápidos */}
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
                  • Haz clic en un pill para activar o desactivar su presentación
                </p>
              </div>
            </div>

            {/* Buscador + Botón "+ Nuevo Producto" */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full lg:w-auto">
              <div className="relative flex-1 sm:w-72">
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

              <button
                type="button"
                onClick={openNewProductModal}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold tracking-wide text-white bg-gradient-to-r from-emerald-600 to-cyan-600 hover:from-emerald-500 hover:to-cyan-500 active:scale-[0.98] border border-emerald-400/40 shadow-lg shadow-emerald-950/40 transition whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>Nuevo Producto</span>
              </button>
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
                  const isAddingInline = inlineAddGroupKey === group.key;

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
                        <div className="space-y-2">
                          <div className="flex flex-wrap items-center gap-2">
                            {group.options.map((option) => {
                              const isDefault = option.ESTADO === 'PREDETERMINADO';
                              const isThisUpdating = updatingOptionId === option.id;

                              return (
                                <button
                                  key={option.id}
                                  type="button"
                                  disabled={isGroupUpdating}
                                  onClick={() => handleTogglePresentation(group, option)}
                                  title={
                                    isDefault
                                      ? 'Clic para desactivar esta presentación (pasar a INACTIVO)'
                                      : `Clic para definir ${option.UNIDADES_POR_CAJA_PAQUETE} uds como predeterminada`
                                  }
                                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-mono font-semibold border transition-all duration-200 select-none cursor-pointer active:scale-95 ${
                                    isDefault
                                      ? 'bg-gradient-to-r from-emerald-600/25 to-cyan-600/25 text-emerald-200 border-emerald-400/60 hover:border-emerald-300 hover:from-emerald-600/35 hover:to-cyan-600/35 shadow-md shadow-emerald-950/60 ring-1 ring-emerald-400/30'
                                      : 'bg-slate-950/90 text-slate-300 border-slate-700/80 hover:border-cyan-500/70 hover:bg-slate-800 hover:text-white'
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

                            {/* Botón discreto "+ Agregar" al final de los pills */}
                            {!isAddingInline && (
                              <button
                                type="button"
                                disabled={isGroupUpdating}
                                onClick={() => openInlineAdd(group.key)}
                                title={`Agregar nueva presentación a ${group.item}`}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] font-medium border border-dashed border-slate-700 bg-slate-950/40 text-slate-400 hover:text-cyan-300 hover:border-cyan-500/70 hover:bg-cyan-950/30 transition disabled:opacity-40"
                              >
                                <Plus className="w-3 h-3" />
                                <span>Agregar</span>
                              </button>
                            )}
                          </div>

                          {/* Input numérico inline compacto con botones ✓ y ✕ */}
                          {isAddingInline && (
                            <div className="space-y-1.5">
                              <div className="inline-flex items-center gap-1.5 p-1.5 rounded-xl bg-slate-950/90 border border-cyan-500/40 shadow-lg">
                                <input
                                  type="number"
                                  min={1}
                                  step={1}
                                  autoFocus
                                  value={inlineUnits}
                                  disabled={isSavingInline}
                                  onChange={(e) => {
                                    setInlineUnits(e.target.value);
                                    if (inlineError) setInlineError(null);
                                  }}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault();
                                      handleSaveInlineAdd(group);
                                    } else if (e.key === 'Escape') {
                                      closeInlineAdd();
                                    }
                                  }}
                                  placeholder="Uds (ej. 50)"
                                  className="w-28 bg-slate-900 border border-slate-700 focus:border-cyan-500 rounded-lg px-2.5 py-1 text-xs font-mono text-white placeholder-slate-500 focus:outline-none"
                                />

                                <button
                                  type="button"
                                  disabled={isSavingInline}
                                  onClick={() => handleSaveInlineAdd(group)}
                                  title="Confirmar"
                                  className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white border border-emerald-400/50 transition disabled:opacity-50"
                                >
                                  {isSavingInline ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  ) : (
                                    <Check className="w-3.5 h-3.5" />
                                  )}
                                </button>

                                <button
                                  type="button"
                                  disabled={isSavingInline}
                                  onClick={closeInlineAdd}
                                  title="Cancelar"
                                  className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition disabled:opacity-50"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>

                              {inlineError && (
                                <p className="text-[11px] text-rose-400 flex items-center gap-1.5">
                                  <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                                  <span>{inlineError}</span>
                                </p>
                              )}
                            </div>
                          )}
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

      {/* Modal breve "+ Nuevo Producto" */}
      {isNewModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
        >
          <div className="relative w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl shadow-black/80 space-y-5">
            {/* Cabecera del Modal */}
            <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-4">
              <div className="flex items-start gap-3">
                <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  <PackagePlus className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white tracking-tight">
                    Nuevo Producto
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Registrar producto con presentación inicial{' '}
                    <span className="text-emerald-300 font-semibold">PREDETERMINADO</span>
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={closeNewProductModal}
                disabled={isSavingModal}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition disabled:opacity-50"
                title="Cerrar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Formulario breve */}
            <form onSubmit={handleSaveNewProduct} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-300">
                  ITEM <span className="text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={modalItem}
                  disabled={isSavingModal}
                  onChange={(e) => {
                    setModalItem(e.target.value.toUpperCase());
                    if (modalError) setModalError(null);
                  }}
                  placeholder="Ej. REFLECTOR LED INDUSTRIAL"
                  className="w-full bg-slate-950/90 border border-slate-700/80 focus:border-emerald-500 rounded-xl px-3.5 py-2.5 text-xs font-mono text-white placeholder-slate-500 focus:outline-none transition uppercase"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-300">
                  MEDIDA <span className="text-slate-500 font-normal">(opcional)</span>
                </label>
                <input
                  type="text"
                  value={modalMedida}
                  disabled={isSavingModal}
                  onChange={(e) => {
                    setModalMedida(e.target.value);
                    if (modalError) setModalError(null);
                  }}
                  placeholder='Ej. 1/2", 2", 200W (vacío = SIN MEDIDA)'
                  className="w-full bg-slate-950/90 border border-slate-700/80 focus:border-emerald-500 rounded-xl px-3.5 py-2.5 text-xs font-mono text-white placeholder-slate-500 focus:outline-none transition"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-300">
                  UNIDADES POR CAJA / PAQUETE <span className="text-rose-400">*</span>
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  step={1}
                  value={modalUnits}
                  disabled={isSavingModal}
                  onChange={(e) => {
                    setModalUnits(e.target.value);
                    if (modalError) setModalError(null);
                  }}
                  placeholder="Ej. 20"
                  className="w-full bg-slate-950/90 border border-slate-700/80 focus:border-emerald-500 rounded-xl px-3.5 py-2.5 text-xs font-mono text-white placeholder-slate-500 focus:outline-none transition"
                />
              </div>

              {modalError && (
                <div className="rounded-xl border border-rose-500/40 bg-rose-950/30 p-3 text-xs text-rose-200 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0 mt-0.5" />
                  <span>{modalError}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800/80">
                <button
                  type="button"
                  onClick={closeNewProductModal}
                  disabled={isSavingModal}
                  className="px-4 py-2 rounded-xl text-xs font-medium text-slate-300 bg-slate-800 hover:bg-slate-700 border border-slate-700 transition disabled:opacity-50"
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  disabled={isSavingModal}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-emerald-600 to-cyan-600 hover:from-emerald-500 hover:to-cyan-500 border border-emerald-400/50 shadow-lg shadow-emerald-950/40 transition disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {isSavingModal ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Guardando...</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Guardar</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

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
