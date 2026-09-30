'use client';

import React from 'react';
import { DollarSign, ReceiptText, Package } from 'lucide-react';
import { VentaConsolidada } from '@/lib/supabase';
import { formatCurrency, formatNumber } from '@/lib/formatters';

interface KpiCardsProps {
  data: VentaConsolidada[];
  isLoading?: boolean;
  filterLabel?: string;
}

export const KpiCards: React.FC<KpiCardsProps> = ({ data, isLoading, filterLabel }) => {
  // Cálculos de sumatorias requeridas basados estrictamente en los datos filtrados
  const totalFacturadoConIgv = data.reduce((acc, item) => acc + (item.ingreso_total || 0), 0);
  const baseImponibleSinIgv = data.reduce((acc, item) => acc + (item.ingreso_total_sin_igv || 0), 0);
  const volumenProductos = data.reduce((acc, item) => acc + (item.cantidad_total || 0), 0);
  const montoIgv = totalFacturadoConIgv - baseImponibleSinIgv;

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-36 rounded-2xl bg-slate-900/60 border border-slate-800 p-6 animate-pulse flex flex-col justify-between"
          >
            <div className="flex justify-between items-center">
              <div className="h-4 w-32 bg-slate-800 rounded"></div>
              <div className="h-10 w-10 bg-slate-800 rounded-xl"></div>
            </div>
            <div className="h-8 w-44 bg-slate-800 rounded mt-4"></div>
            <div className="h-3 w-24 bg-slate-800 rounded mt-2"></div>
          </div>
        ))}
      </div>
    );
  }

  const cards = [
    {
      title: 'Total Facturado (Con IGV)',
      value: formatCurrency(totalFacturadoConIgv),
      subtitle: `Incluye S/ ${formatNumber(Number(montoIgv.toFixed(2)))} de IGV (18%)`,
      icon: DollarSign,
      iconBg: 'bg-blue-500/10 text-blue-400 border border-blue-500/20',
      badge: filterLabel || 'Venta Total Bruta',
      badgeColor: 'text-blue-400 bg-blue-950/60 border-blue-800/40',
      glow: 'from-blue-600/10 via-transparent to-transparent',
    },
    {
      title: 'Base Imponible (Sin IGV)',
      value: formatCurrency(baseImponibleSinIgv),
      subtitle: 'Ingreso neto libre de impuestos para la empresa',
      icon: ReceiptText,
      iconBg: 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20',
      badge: 'Monto Gravado',
      badgeColor: 'text-indigo-400 bg-indigo-950/60 border-indigo-800/40',
      glow: 'from-indigo-600/10 via-transparent to-transparent',
    },
    {
      title: 'Volumen de Productos',
      value: `${formatNumber(volumenProductos)}`,
      unit: 'unidades',
      subtitle: `Agrupado en ${data.length} ítems consolidados`,
      icon: Package,
      iconBg: 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20',
      badge: 'Unidades Vendidas',
      badgeColor: 'text-cyan-400 bg-cyan-950/60 border-cyan-800/40',
      glow: 'from-cyan-600/10 via-transparent to-transparent',
    },
  ];

  return (
    <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
      {cards.map((card, index) => {
        const Icon = card.icon;
        return (
          <div
            key={index}
            className="group relative overflow-hidden rounded-2xl bg-gradient-to-b from-slate-900 to-slate-900/90 border border-slate-800 hover:border-slate-700/80 p-6 shadow-xl shadow-black/40 transition-all duration-300 hover:translate-y-[-2px]"
          >
            {/* Gradiente sutil superior */}
            <div
              className={`absolute inset-0 bg-gradient-to-br ${card.glow} opacity-50 pointer-events-none group-hover:opacity-100 transition-opacity`}
            />

            <div className="relative z-10">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-400 tracking-wide uppercase">
                  {card.title}
                </span>
                <div className={`p-2.5 rounded-xl ${card.iconBg}`}>
                  <Icon className="w-5 h-5" />
                </div>
              </div>

              <div className="mt-4 flex items-baseline gap-2">
                <span className="text-2xl lg:text-3xl font-bold tracking-tight text-white font-mono">
                  {card.value}
                </span>
                {card.unit && (
                  <span className="text-sm font-medium text-slate-400">{card.unit}</span>
                )}
              </div>

              <div className="mt-3 flex items-center justify-between pt-3 border-t border-slate-800/70 text-xs">
                <span className="text-slate-400 truncate max-w-[200px]">
                  {card.subtitle}
                </span>
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium border ${card.badgeColor}`}
                >
                  {card.badge}
                </span>
              </div>
            </div>
          </div>
        );
      })}
    </section>
  );
};
