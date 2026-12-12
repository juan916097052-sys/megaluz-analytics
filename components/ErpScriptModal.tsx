'use client';

import React, { useState, useEffect } from 'react';
import { Code2, Copy, Check, X, Terminal, AlertTriangle } from 'lucide-react';
import { ERP_EXTRACTION_SCRIPT } from '@/lib/erpScript';

interface ErpScriptModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ErpScriptModal: React.FC<ErpScriptModalProps> = ({ isOpen, onClose }) => {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => {
      setCopied(false);
    }, 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleCopyScript = async () => {
    try {
      await navigator.clipboard.writeText(ERP_EXTRACTION_SCRIPT);
      setCopied(true);
    } catch {
      // Fallback para contextos donde Clipboard API esté restringido
      const textarea = document.createElement('textarea');
      textarea.value = ERP_EXTRACTION_SCRIPT;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      textarea.remove();
      setCopied(true);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="erp-script-modal-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-3xl max-h-[90vh] flex flex-col bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl shadow-black/80 overflow-hidden"
      >
        {/* Cabecera del Modal */}
        <div className="flex items-start justify-between gap-4 p-5 sm:p-6 border-b border-slate-800 bg-slate-900/95">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
              <Code2 className="w-5 h-5" />
            </div>
            <div>
              <h2
                id="erp-script-modal-title"
                className="text-lg font-bold text-white tracking-tight"
              >
                Script de Extracción ERP
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Guía paso a paso para extraer el reporte de ventas desde el sistema ERP y generar el JSON de análisis
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-slate-800 transition"
            title="Cerrar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Cuerpo con scroll */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          {/* Instrucciones paso a paso */}
          <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-4 sm:p-5 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-blue-400">
              Instrucciones de uso
            </h3>

            <ol className="space-y-2.5 text-xs sm:text-[13px] text-slate-300 leading-relaxed">
              <li className="flex items-start gap-3">
                <span className="flex-shrink-0 w-5 h-5 rounded-full bg-blue-600/20 border border-blue-500/40 text-blue-300 font-mono text-[11px] font-bold flex items-center justify-center mt-0.5">
                  1
                </span>
                <span>Ingresa al sistema de ventas con tu usuario y contraseña.</span>
              </li>

              <li className="flex items-start gap-3">
                <span className="flex-shrink-0 w-5 h-5 rounded-full bg-blue-600/20 border border-blue-500/40 text-blue-300 font-mono text-[11px] font-bold flex items-center justify-center mt-0.5">
                  2
                </span>
                <span>
                  En el menú lateral izquierdo, haz clic en{' '}
                  <strong className="text-white">Reportes → Lista Ventas</strong>.
                </span>
              </li>

              <li className="flex items-start gap-3">
                <span className="flex-shrink-0 w-5 h-5 rounded-full bg-blue-600/20 border border-blue-500/40 text-blue-300 font-mono text-[11px] font-bold flex items-center justify-center mt-0.5">
                  3
                </span>
                <span>
                  Filtra el rango de fechas deseado (<strong className="text-white">Desde</strong> /{' '}
                  <strong className="text-white">Hasta</strong>) y haz clic en{' '}
                  <strong className="text-white">Buscar</strong>.
                </span>
              </li>

              <li className="flex items-start gap-3">
                <span className="flex-shrink-0 w-5 h-5 rounded-full bg-blue-600/20 border border-blue-500/40 text-blue-300 font-mono text-[11px] font-bold flex items-center justify-center mt-0.5">
                  4
                </span>
                <span>
                  Abre las herramientas de desarrollador presionando{' '}
                  <kbd className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 font-mono text-[11px] text-slate-100">
                    Ctrl + Shift + C
                  </kbd>{' '}
                  (o clic derecho en cualquier parte →{' '}
                  <strong className="text-white">Inspeccionar elemento</strong>) y ve a la pestaña{' '}
                  <strong className="text-white">Console</strong> (Consola).
                </span>
              </li>

              <li className="flex items-start gap-3 rounded-lg bg-amber-950/30 border border-amber-500/30 p-2.5 text-amber-100">
                <span className="flex-shrink-0 w-5 h-5 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-300 font-mono text-[11px] font-bold flex items-center justify-center mt-0.5">
                  5
                </span>
                <span className="space-y-1">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-amber-300">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    Nota importante (primera vez en Chrome/Brave):
                  </span>{' '}
                  Si el navegador bloquea el pegado por seguridad, escribe exactamente{' '}
                  <code className="px-1.5 py-0.5 rounded bg-slate-950 border border-amber-700/60 font-mono text-amber-200">
                    allow pasting
                  </code>{' '}
                  (o{' '}
                  <code className="px-1.5 py-0.5 rounded bg-slate-950 border border-amber-700/60 font-mono text-amber-200">
                    permitir pegar
                  </code>{' '}
                  si está en español) en la consola y presiona{' '}
                  <strong className="text-white">Enter</strong>.
                </span>
              </li>

              <li className="flex items-start gap-3">
                <span className="flex-shrink-0 w-5 h-5 rounded-full bg-blue-600/20 border border-blue-500/40 text-blue-300 font-mono text-[11px] font-bold flex items-center justify-center mt-0.5">
                  6
                </span>
                <span>
                  Pega el código copiado con{' '}
                  <kbd className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 font-mono text-[11px] text-slate-100">
                    Ctrl + V
                  </kbd>
                  , presiona <strong className="text-white">Enter</strong> y haz clic en el botón azul{' '}
                  <strong className="text-cyan-300">&quot;Procesar facturas visibles&quot;</strong> que
                  aparecerá abajo a la derecha.
                </span>
              </li>

              <li className="flex items-start gap-3">
                <span className="flex-shrink-0 w-5 h-5 rounded-full bg-blue-600/20 border border-blue-500/40 text-blue-300 font-mono text-[11px] font-bold flex items-center justify-center mt-0.5">
                  7
                </span>
                <span>
                  Al terminar, sube el archivo{' '}
                  <code className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 font-mono text-[11px] text-cyan-300">
                    ventas_resumen_[fechas].json
                  </code>{' '}
                  generado mediante el botón{' '}
                  <strong className="text-white">&quot;Subir JSON de Análisis (Resumen)&quot;</strong> de
                  este dashboard.
                </span>
              </li>
            </ol>
          </div>

          {/* Botón grande Copiar Script */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <Terminal className="w-4 h-4 text-cyan-400" />
              <span>Código listo para ejecutar en la Consola del navegador</span>
            </div>

            <button
              type="button"
              onClick={handleCopyScript}
              className={`inline-flex items-center justify-center gap-2.5 px-6 py-3 rounded-xl text-sm font-semibold tracking-wide transition-all duration-200 shadow-lg active:scale-[0.98] ${
                copied
                  ? 'bg-emerald-600 text-white border border-emerald-400/60 shadow-emerald-600/30'
                  : 'bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-600 hover:from-blue-500 hover:via-indigo-500 hover:to-cyan-500 text-white border border-blue-400/40 shadow-blue-600/25'
              }`}
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 stroke-[2.75]" />
                  <span>¡Copiado!</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span>Copiar Script</span>
                </>
              )}
            </button>
          </div>

          {/* Bloque de código oscuro con scroll */}
          <div className="rounded-xl border border-slate-800 bg-slate-950 overflow-hidden shadow-inner">
            <div className="flex items-center justify-between px-4 py-2 bg-slate-900/80 border-b border-slate-800 text-[11px] text-slate-400 font-mono">
              <span>extraccion_ventas_erp.js</span>
              <span>JavaScript (DevTools Console)</span>
            </div>
            <pre className="p-4 max-h-72 overflow-auto text-[11px] leading-relaxed font-mono text-slate-300 select-all">
              <code>{ERP_EXTRACTION_SCRIPT}</code>
            </pre>
          </div>
        </div>

        {/* Pie del Modal */}
        <div className="flex items-center justify-end px-5 sm:px-6 py-3.5 border-t border-slate-800 bg-slate-900/95">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-medium text-slate-300 bg-slate-800 hover:bg-slate-700 border border-slate-700 transition"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};
