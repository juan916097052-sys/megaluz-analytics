'use client';

import React from 'react';
import { Globe, Building2, Layers } from 'lucide-react';
import { OrigenTipo } from '@/lib/supabase';
import { JsonUploadButton } from '@/components/JsonUploadButton';
import { ResetDatabaseButton } from '@/components/ResetDatabaseButton';

export type FilterOption = 'ALL' | OrigenTipo;

interface OriginFilterProps {
  currentFilter: FilterOption;
  onFilterChange: (filter: FilterOption) => void;
  counts: {
    all: number;
    importado: number;
    local: number;
  };
  onUploadSuccess?: () => Promise<void> | void;
  onResetSuccess?: () => Promise<void> | void;
}

export const OriginFilter: React.FC<OriginFilterProps> = ({
  currentFilter,
  onFilterChange,
  counts,
  onUploadSuccess,
  onResetSuccess,
}) => {
  const tabs = [
    {
      id: 'ALL' as FilterOption,
      label: 'Todos',
      icon: Layers,
      count: counts.all,
    },
    {
      id: 'IMPORTADO' as FilterOption,
      label: 'Solo Importados',
      icon: Globe,
      count: counts.importado,
    },
    {
      id: 'LOCAL' as FilterOption,
      label: 'Solo Locales',
      icon: Building2,
      count: counts.local,
    },
  ];

  return (
    <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 bg-slate-900/90 border border-slate-800/90 p-3 sm:p-3.5 rounded-2xl shadow-xl backdrop-blur-md">
      {/* Selector de pestañas por origen */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="flex items-center gap-2 px-1">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
            Filtrar por Origen:
          </span>
        </div>

        <div className="grid grid-cols-3 sm:flex items-center gap-1.5 p-1 bg-slate-950/90 rounded-xl border border-slate-800">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = currentFilter === tab.id;

            return (
              <button
                key={tab.id}
                onClick={() => onFilterChange(tab.id)}
                className={`relative flex items-center justify-center sm:justify-start gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all duration-200 select-none ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30 font-bold'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                <span>{tab.label}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono transition-colors ${
                    isActive
                      ? 'bg-white/20 text-white'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Acciones: Subida de JSON y Limpieza Total */}
      <div className="flex flex-wrap items-center gap-2.5 justify-end pt-3 lg:pt-0 border-t lg:border-t-0 border-slate-800/60">
        <JsonUploadButton onUploadSuccess={onUploadSuccess} />
        <ResetDatabaseButton onResetSuccess={onResetSuccess} />
      </div>
    </div>
  );
};
