'use client';

import React, { useState, useMemo } from 'react';
import {
  Table as TableIcon,
  Search,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Globe,
  Building2,
} from 'lucide-react';
import { VentaConsolidada } from '@/lib/supabase';
import { formatCurrency, formatNumber } from '@/lib/formatters';

interface ProductSummaryTableProps {
  data: VentaConsolidada[];
  isLoading?: boolean;
}

type SortField =
  | 'producto_unificado'
  | 'origen'
  | 'cantidad_total'
  | 'ingreso_total_sin_igv'
  | 'ingreso_total';

type SortOrder = 'asc' | 'desc';

export const ProductSummaryTable: React.FC<ProductSummaryTableProps> = ({ data, isLoading }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [sortField, setSortField] = useState<SortField>('ingreso_total');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  // Manejo de ordenamiento por columna
  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('desc');
    }
  };

  // Filtrado y ordenamiento de los datos consolidados
  const filteredAndSortedData = useMemo(() => {
    let result = [...data];

    if (searchTerm.trim() !== '') {
      const term = searchTerm.toLowerCase();
      result = result.filter(
        (item) =>
          item.producto_unificado.toLowerCase().includes(term) ||
          item.origen.toLowerCase().includes(term)
      );
    }

    result.sort((a, b) => {
      const valA = a[sortField];
      const valB = b[sortField];

      if (typeof valA === 'string') {
        const comp = valA.localeCompare(valB as string);
        return sortOrder === 'asc' ? comp : -comp;
      }

      if (typeof valA === 'number') {
        const numA = valA as number;
        const numB = valB as number;
        return sortOrder === 'asc' ? numA - numB : numB - numA;
      }

      return 0;
    });

    return result;
  }, [data, searchTerm, sortField, sortOrder]);

  // Paginación
  const totalPages = Math.ceil(filteredAndSortedData.length / itemsPerPage) || 1;
  const paginatedData = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredAndSortedData.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredAndSortedData, currentPage, itemsPerPage]);

  // Totales calculados de la lista visible/filtrada
  const totalCantidad = useMemo(
    () => filteredAndSortedData.reduce((acc, curr) => acc + curr.cantidad_total, 0),
    [filteredAndSortedData]
  );
  const totalSinIgv = useMemo(
    () => filteredAndSortedData.reduce((acc, curr) => acc + curr.ingreso_total_sin_igv, 0),
    [filteredAndSortedData]
  );
  const totalConIgv = useMemo(
    () => filteredAndSortedData.reduce((acc, curr) => acc + curr.ingreso_total, 0),
    [filteredAndSortedData]
  );

  const renderSortIndicator = (field: SortField) => {
    if (sortField !== field) {
      return <ArrowUpDown className="w-3.5 h-3.5 opacity-40 ml-1 inline" />;
    }
    return sortOrder === 'asc' ? (
      <ArrowUp className="w-3.5 h-3.5 text-blue-400 ml-1 inline" />
    ) : (
      <ArrowDown className="w-3.5 h-3.5 text-blue-400 ml-1 inline" />
    );
  };

  if (isLoading) {
    return (
      <div className="rounded-2xl bg-slate-900 border border-slate-800 p-6 shadow-xl shadow-black/40">
        <div className="h-6 w-60 bg-slate-800 rounded animate-pulse mb-6"></div>
        <div className="space-y-3">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-12 bg-slate-800/40 rounded-xl animate-pulse"></div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl bg-slate-900 border border-slate-800 shadow-xl shadow-black/40 overflow-hidden">
      {/* Barra superior de la tabla */}
      <div className="p-6 border-b border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
            <TableIcon className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              Resumen Detallado de Productos
              <span className="text-xs font-normal text-slate-400">
                ({filteredAndSortedData.length} registros consolidados)
              </span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Auditoría y control de recaudación por producto unificado y origen logístico
            </p>
          </div>
        </div>

        {/* Buscador */}
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Buscar por producto u origen..."
            className="w-full bg-slate-950/80 border border-slate-700/80 focus:border-blue-500 rounded-xl pl-9 pr-4 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none transition shadow-inner"
          />
        </div>
      </div>

      {/* Contenedor de la tabla con scroll horizontal si es necesario */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-950/70 border-b border-slate-800 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              <th
                onClick={() => handleSort('producto_unificado')}
                className="py-3.5 px-6 cursor-pointer hover:text-white transition select-none"
              >
                Producto {renderSortIndicator('producto_unificado')}
              </th>
              <th
                onClick={() => handleSort('origen')}
                className="py-3.5 px-6 cursor-pointer hover:text-white transition select-none w-36"
              >
                Origen {renderSortIndicator('origen')}
              </th>
              <th
                onClick={() => handleSort('cantidad_total')}
                className="py-3.5 px-6 cursor-pointer hover:text-white transition select-none text-right w-36"
              >
                Cantidad {renderSortIndicator('cantidad_total')}
              </th>
              <th
                onClick={() => handleSort('ingreso_total_sin_igv')}
                className="py-3.5 px-6 cursor-pointer hover:text-white transition select-none text-right w-44"
              >
                Ingreso Sin IGV {renderSortIndicator('ingreso_total_sin_igv')}
              </th>
              <th
                onClick={() => handleSort('ingreso_total')}
                className="py-3.5 px-6 cursor-pointer hover:text-white transition select-none text-right w-44"
              >
                Ingreso Con IGV {renderSortIndicator('ingreso_total')}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60 text-xs">
            {paginatedData.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-8 text-center text-slate-400">
                  No se encontraron productos coincidentes con el filtro o búsqueda.
                </td>
              </tr>
            ) : (
              paginatedData.map((item, idx) => {
                const isImportado = item.origen === 'IMPORTADO';

                return (
                  <tr
                    key={item.producto_unificado + idx}
                    className="hover:bg-slate-800/40 transition-colors group"
                  >
                    <td className="py-3.5 px-6 text-slate-200 font-medium group-hover:text-white">
                      {item.producto_unificado}
                    </td>
                    <td className="py-3.5 px-6">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                          isImportado
                            ? 'text-sky-300 bg-sky-950/60 border-sky-800/60'
                            : 'text-emerald-300 bg-emerald-950/60 border-emerald-800/60'
                        }`}
                      >
                        {isImportado ? (
                          <Globe className="w-3 h-3 text-sky-400" />
                        ) : (
                          <Building2 className="w-3 h-3 text-emerald-400" />
                        )}
                        {item.origen}
                      </span>
                    </td>
                    <td className="py-3.5 px-6 text-right font-mono text-slate-300">
                      <span className="font-semibold">{formatNumber(item.cantidad_total)}</span>
                      <span className="text-[10px] text-slate-400 ml-1">unds.</span>
                    </td>
                    <td className="py-3.5 px-6 text-right font-mono text-slate-300">
                      {formatCurrency(item.ingreso_total_sin_igv)}
                    </td>
                    <td className="py-3.5 px-6 text-right font-mono font-bold text-white">
                      <span className="text-cyan-400">{formatCurrency(item.ingreso_total)}</span>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>

          {/* Fila de Totales Generales */}
          {filteredAndSortedData.length > 0 && (
            <tfoot>
              <tr className="bg-slate-950/90 border-t-2 border-slate-800 font-semibold text-xs text-slate-200">
                <td colSpan={2} className="py-4 px-6 uppercase tracking-wider text-slate-400">
                  Total Filtrado ({filteredAndSortedData.length} productos)
                </td>
                <td className="py-4 px-6 text-right font-mono text-slate-100 font-bold">
                  {formatNumber(totalCantidad)} unds.
                </td>
                <td className="py-4 px-6 text-right font-mono text-slate-100 font-bold">
                  {formatCurrency(totalSinIgv)}
                </td>
                <td className="py-4 px-6 text-right font-mono text-cyan-400 font-extrabold text-sm">
                  {formatCurrency(totalConIgv)}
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
            Página {currentPage} de {totalPages}
          </span>
          <div className="flex gap-1.5">
            <button
              onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
              disabled={currentPage === 1}
              className="px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-800/80 hover:bg-slate-700 text-slate-200 disabled:opacity-40 transition"
            >
              Anterior
            </button>
            <button
              onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
              disabled={currentPage === totalPages}
              className="px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-800/80 hover:bg-slate-700 text-slate-200 disabled:opacity-40 transition"
            >
              Siguiente
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
