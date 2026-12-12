'use client';

import React from 'react';
import { Lightbulb, Database, Sparkles, RefreshCw, Code2, LogOut } from 'lucide-react';

interface HeaderProps {
  isMock: boolean;
  onRefresh?: () => void;
  isLoading?: boolean;
  onOpenErpScript?: () => void;
  onSignOut?: () => void;
  userEmail?: string | null;
}

export const Header: React.FC<HeaderProps> = ({
  isMock,
  onRefresh,
  isLoading,
  onOpenErpScript,
  onSignOut,
  userEmail,
}) => {
  const currentDate = new Intl.DateTimeFormat('es-PE', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(new Date());

  return (
    <header className="border-b border-slate-800 bg-slate-900/90 backdrop-blur-md sticky top-0 z-50 px-6 py-4 transition-all">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        {/* Marca & Título */}
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-blue-600 via-indigo-600 to-cyan-500 flex items-center justify-center shadow-lg shadow-blue-500/20 text-white font-bold ring-1 ring-white/20">
            <Lightbulb className="w-6 h-6 text-amber-300 drop-shadow" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-blue-400 bg-blue-950/80 px-2 py-0.5 rounded border border-blue-800/60">
                Grupo Megaluz
              </span>
              {isMock ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-300 bg-amber-950/60 px-2 py-0.5 rounded-full border border-amber-800/50">
                  <Sparkles className="w-3 h-3 text-amber-400" />
                  Datos de Muestra (Demo)
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded-full border border-emerald-800/50">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  Supabase En Vivo
                </span>
              )}
            </div>
            <h1 className="text-xl md:text-2xl font-bold text-white tracking-tight mt-0.5">
              Megaluz Analytics - Panorama General
            </h1>
          </div>
        </div>

        {/* Acciones & Fecha */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="text-right hidden lg:block mr-1">
            <p className="text-xs text-slate-400 capitalize">{currentDate}</p>
            <p className="text-xs font-medium text-slate-300 flex items-center gap-1.5 justify-end">
              <Database className="w-3.5 h-3.5 text-blue-400" />
              dashboard_ventas_consolidadas
            </p>
          </div>

          {onOpenErpScript && (
            <button
              type="button"
              onClick={onOpenErpScript}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-cyan-200 bg-cyan-950/50 hover:bg-cyan-900/60 active:bg-cyan-950/80 rounded-lg border border-cyan-800/60 hover:border-cyan-600/70 transition shadow-sm"
              title="Ver guía y copiar script de extracción ERP"
            >
              <Code2 className="w-3.5 h-3.5 text-cyan-400" />
              <span>Script ERP</span>
            </button>
          )}

          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={isLoading}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700/80 active:bg-slate-800 rounded-lg border border-slate-700 transition disabled:opacity-50 shadow-sm"
              title="Actualizar datos"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-blue-400' : ''}`} />
              <span>Actualizar</span>
            </button>
          )}

          {onSignOut && (
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-400 hover:text-rose-200 bg-slate-900/80 hover:bg-rose-950/40 rounded-lg border border-slate-800 hover:border-rose-800/60 transition"
              title={userEmail ? `Cerrar sesión (${userEmail})` : 'Cerrar sesión'}
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Cerrar sesión</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
