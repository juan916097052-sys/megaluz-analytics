'use client';

import React, { useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
} from 'recharts';
import { BarChart3, Trophy, Globe, Building2 } from 'lucide-react';
import { VentaConsolidada } from '@/lib/supabase';
import { formatCurrency, formatCompactCurrency, formatNumber } from '@/lib/formatters';

interface TopProductsChartProps {
  data: VentaConsolidada[];
  isLoading?: boolean;
  filterLabel?: string;
}

export const TopProductsChart: React.FC<TopProductsChartProps> = ({
  data,
  isLoading,
  filterLabel,
}) => {
  // Extraer el Top 10 ordenado por ingreso_total de forma descendente según los datos filtrados
  const chartData = useMemo(() => {
    return [...data]
      .sort((a, b) => b.ingreso_total - a.ingreso_total)
      .slice(0, 10)
      .map((item, index) => {
        // Truncar para el eje Y manteniendo alta legibilidad
        const truncatedName =
          item.producto_unificado.length > 28
            ? `${item.producto_unificado.substring(0, 26)}...`
            : item.producto_unificado;
        return {
          ...item,
          rank: index + 1,
          displayName: truncatedName,
        };
      });
  }, [data]);

  // Colores corporativos elegantes en tonos azul, cian e índigo
  const barColors = [
    '#38bdf8', // 1st - Sky 400
    '#60a5fa', // 2nd - Blue 400
    '#818cf8', // 3rd - Indigo 400
    '#3b82f6',
    '#2563eb',
    '#1d4ed8',
    '#1e40af',
    '#1e3a8a',
    '#172554',
    '#0f172a',
  ];

  if (isLoading) {
    return (
      <div className="rounded-2xl bg-slate-900 border border-slate-800 p-6 shadow-xl shadow-black/40">
        <div className="h-6 w-72 bg-slate-800 rounded animate-pulse mb-6"></div>
        <div className="h-[420px] w-full bg-slate-800/40 rounded-xl animate-pulse"></div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl bg-slate-900 border border-slate-800 p-6 shadow-xl shadow-black/40">
      {/* Cabecera del gráfico */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-6 border-b border-slate-800 gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20">
            <BarChart3 className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              Top 10 Productos con Mayor Recaudación
              <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/20">
                <Trophy className="w-3 h-3" /> Ranking
              </span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Eje Y: <span className="text-slate-300 font-medium">producto_unificado</span> • Eje X: <span className="text-slate-300 font-medium">ingreso_total</span>
              {filterLabel && <span className="text-blue-400 ml-1">({filterLabel})</span>}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-400">
          <span className="w-3 h-3 rounded-sm bg-blue-500 inline-block"></span>
          <span>Ingreso Total (Con IGV)</span>
        </div>
      </div>

      {/* Contenedor del gráfico */}
      <div className="h-[480px] w-full pt-4">
        {chartData.length === 0 ? (
          <div className="h-full flex items-center justify-center text-slate-400 text-sm">
            No hay información disponible para el filtro seleccionado.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              layout="vertical"
              margin={{ top: 10, right: 30, left: 10, bottom: 10 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                horizontal={false}
                stroke="#1e293b"
              />

              <XAxis
                type="number"
                tickFormatter={(value) => formatCompactCurrency(value)}
                stroke="#64748b"
                tick={{ fill: '#94a3b8', fontSize: 11 }}
                axisLine={{ stroke: '#334155' }}
              />

              <YAxis
                type="category"
                dataKey="displayName"
                width={185}
                stroke="#64748b"
                tick={{ fill: '#cbd5e1', fontSize: 11 }}
                axisLine={{ stroke: '#334155' }}
              />

              <Tooltip
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const item = payload[0].payload as VentaConsolidada & {
                      rank: number;
                      displayName: string;
                    };
                    const isImportado = item.origen === 'IMPORTADO';

                    return (
                      <div className="bg-slate-950/95 border border-slate-700/80 p-4 rounded-xl shadow-2xl backdrop-blur-md text-xs text-slate-200 min-w-[300px]">
                        <div className="flex items-center justify-between pb-2 border-b border-slate-800 mb-2">
                          <span className="font-semibold text-blue-400 text-xs">
                            Puesto #{item.rank}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                              isImportado
                                ? 'text-sky-300 bg-sky-950/70 border-sky-800/60'
                                : 'text-emerald-300 bg-emerald-950/70 border-emerald-800/60'
                            }`}
                          >
                            {isImportado ? (
                              <Globe className="w-2.5 h-2.5" />
                            ) : (
                              <Building2 className="w-2.5 h-2.5" />
                            )}
                            {item.origen}
                          </span>
                        </div>
                        <p className="font-bold text-white text-sm leading-snug mb-3">
                          {item.producto_unificado}
                        </p>

                        <div className="space-y-1.5 pt-1">
                          <div className="flex justify-between items-center">
                            <span className="text-slate-400">Ingreso Con IGV:</span>
                            <span className="font-mono font-bold text-blue-400 text-sm">
                              {formatCurrency(item.ingreso_total)}
                            </span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-slate-400">Base Sin IGV:</span>
                            <span className="font-mono text-slate-300">
                              {formatCurrency(item.ingreso_total_sin_igv)}
                            </span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-slate-400">Cantidad vendida:</span>
                            <span className="font-mono text-emerald-400 font-medium">
                              {formatNumber(item.cantidad_total)} unds.
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  }
                  return null;
                }}
              />

              <Bar
                dataKey="ingreso_total"
                radius={[0, 6, 6, 0]}
                barSize={24}
              >
                {chartData.map((entry, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={barColors[index % barColors.length]}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
};
