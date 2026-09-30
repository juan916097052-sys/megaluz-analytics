'use client';

import React, { useState } from 'react';
import { AlertCircle, ChevronDown, ChevronUp, Copy, Check, Terminal } from 'lucide-react';

interface CredentialsNoticeProps {
  isMock: boolean;
  error?: string | null;
}

export const CredentialsNotice: React.FC<CredentialsNoticeProps> = ({ isMock, error }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!isMock && !error) return null;

  const sqlSample = `-- Vista en Supabase (dashboard_ventas_consolidadas):
-- Ejemplo de estructura o vista con origen cruzado:
CREATE OR REPLACE VIEW dashboard_ventas_consolidadas AS
SELECT 
  producto_unificado,
  origen, -- 'IMPORTADO' o 'LOCAL'
  SUM(cantidad) AS cantidad_total,
  SUM(ingreso_con_igv) AS ingreso_total,
  SUM(ingreso_sin_igv) AS ingreso_total_sin_igv
FROM ventas
GROUP BY producto_unificado, origen;`;

  const copySql = () => {
    navigator.clipboard.writeText(sqlSample);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="rounded-2xl border border-amber-500/30 bg-amber-950/20 p-4 sm:p-5 text-amber-200 shadow-lg backdrop-blur-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20 mt-0.5">
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
          </div>
          <div>
            <h3 className="font-semibold text-sm text-amber-100 flex items-center gap-2">
              {error ? 'Aviso de conexión a Supabase' : 'Modo Demostración Activo'}
            </h3>
            <p className="text-xs text-amber-300/80 mt-1 leading-relaxed">
              {error ? (
                <>No se pudo consultar la vista <code>dashboard_ventas_consolidadas</code> ({error}). Mostrando datos de muestra.</>
              ) : (
                <>
                  Las credenciales en <code>.env.local</code> aún no han sido configuradas. Actualmente se muestran <strong>datos consolidados de muestra de Grupo Megaluz</strong> (Importados y Locales con filtrado interactivo activo).
                </>
              )}
            </p>
          </div>
        </div>

        <button
          onClick={() => setIsOpen(!isOpen)}
          className="text-xs font-medium text-amber-400 hover:text-amber-200 inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-950/40 border border-amber-800/60 transition"
        >
          <span>{isOpen ? 'Ocultar guía' : 'Cómo conectar'}</span>
          {isOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
      </div>

      {isOpen && (
        <div className="mt-4 pt-4 border-t border-amber-800/40 text-xs text-amber-200/90 space-y-3">
          <p className="font-medium text-white">Pasos para conectar tu vista consolidada en Supabase:</p>
          <ol className="list-decimal list-inside space-y-1.5 text-slate-300">
            <li>
              Abre el archivo <code className="text-amber-300 bg-slate-900 px-1.5 py-0.5 rounded">.env.local</code> en la raíz del proyecto.
            </li>
            <li>
              Ingresa tu <code className="text-amber-300 bg-slate-900 px-1.5 py-0.5 rounded">NEXT_PUBLIC_SUPABASE_URL</code> y tu <code className="text-amber-300 bg-slate-900 px-1.5 py-0.5 rounded">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>.
            </li>
            <li>
              Asegúrate de que la vista <code className="text-amber-300 bg-slate-900 px-1.5 py-0.5 rounded">dashboard_ventas_consolidadas</code> devuelva las columnas:
              <span className="text-blue-300 font-mono ml-1">producto_unificado, origen (&apos;IMPORTADO&apos; | &apos;LOCAL&apos;), cantidad_total, ingreso_total, ingreso_total_sin_igv</span>.
            </li>
          </ol>

          <div className="relative mt-2">
            <div className="flex items-center justify-between text-[11px] text-slate-400 bg-slate-950 px-3 py-1.5 rounded-t-lg border-x border-t border-slate-800">
              <span className="flex items-center gap-1.5">
                <Terminal className="w-3.5 h-3.5 text-blue-400" />
                Script SQL de ejemplo para la vista en Supabase
              </span>
              <button
                onClick={copySql}
                className="flex items-center gap-1 text-slate-300 hover:text-white transition"
              >
                {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                {copied ? '¡Copiado!' : 'Copiar'}
              </button>
            </div>
            <pre className="p-3 bg-slate-950/90 border border-slate-800 rounded-b-lg text-[11px] font-mono text-slate-300 overflow-x-auto">
              {sqlSample}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
};
