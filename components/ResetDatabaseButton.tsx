'use client';

import React, { useState } from 'react';
import { Trash2, AlertTriangle, Loader2, CheckCircle2, X } from 'lucide-react';
import { N8N_CONFIG } from '@/lib/config';

interface ResetDatabaseButtonProps {
  onResetSuccess?: () => Promise<void> | void;
  className?: string;
}

export const ResetDatabaseButton: React.FC<ResetDatabaseButtonProps> = ({
  onResetSuccess,
  className = '',
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [toast, setToast] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => {
      setToast((current) => (current?.message === message ? null : current));
    }, 6000);
  };

  const handleOpenModal = () => {
    if (isDeleting) return;
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    if (isDeleting) return;
    setIsModalOpen(false);
  };

  const handleConfirmReset = async () => {
    setIsDeleting(true);

    try {
      // Petición POST al endpoint definitivo de producción en n8n
      const response = await fetch(N8N_CONFIG.cleanWebhookUrl, {
        method: 'POST',
      });

      if (!response.ok) {
        const errText = await response.text().catch(() => '');
        throw new Error(
          `El servidor respondió con código ${response.status}${
            errText ? `: ${errText}` : ''
          }`
        );
      }

      // Notificación verde de éxito
      showToast('success', 'Base de datos vaciada');
      setIsModalOpen(false);

      // Limpieza y reseteo de estados en el dashboard
      if (onResetSuccess) {
        await onResetSuccess();
      }
    } catch (err: unknown) {
      console.error('Error al limpiar tablas en producción:', err);
      showToast(
        'error',
        err instanceof Error ? err.message : 'Error al comunicarse con el servidor para vaciar las tablas.'
      );
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className={`relative inline-flex items-center ${className}`}>
      {/* Botón Destructive / Danger */}
      <button
        type="button"
        onClick={handleOpenModal}
        disabled={isDeleting}
        title="Vaciar análisis de la base de datos para empezar uno nuevo"
        className="group relative inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold tracking-wide transition-all duration-200 select-none bg-rose-950/40 hover:bg-rose-900/60 active:bg-rose-950/80 text-rose-300 hover:text-rose-100 border border-rose-800/60 hover:border-rose-700 shadow-md shadow-rose-950/30 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <Trash2 className="w-4 h-4 text-rose-400 group-hover:text-rose-300 transition-transform group-hover:scale-110" />
        <span>Limpiar Datos</span>
      </button>

      {/* Modal de Seguridad AlertDialog */}
      {isModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200"
        >
          <div className="relative w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl shadow-black/80 space-y-5 animate-in zoom-in-95 duration-200">
            {/* Cabecera del Modal */}
            <div className="flex items-start gap-4">
              <div className="p-3 rounded-2xl bg-rose-500/10 text-rose-400 border border-rose-500/20 flex-shrink-0">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-white tracking-tight">
                  ¿Estás seguro?
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Esto vaciará el análisis actual de la base de datos para empezar uno nuevo desde cero.
                </p>
              </div>
            </div>

            {/* Acciones del Modal */}
            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800/80">
              <button
                type="button"
                onClick={handleCloseModal}
                disabled={isDeleting}
                className="px-4 py-2 rounded-xl text-xs font-medium text-slate-300 bg-slate-800 hover:bg-slate-700 active:bg-slate-800 border border-slate-700 transition disabled:opacity-50"
              >
                Cancelar
              </button>

              <button
                type="button"
                onClick={handleConfirmReset}
                disabled={isDeleting}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-rose-600 hover:bg-rose-500 active:bg-rose-700 border border-rose-500/50 shadow-lg shadow-rose-600/30 transition disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {isDeleting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Borrando...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Sí, limpiar</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notificación flotante */}
      {toast && (
        <div
          role="alert"
          className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 px-4 py-3 rounded-xl shadow-2xl border backdrop-blur-md transition-all duration-300 animate-in slide-in-from-bottom-3 max-w-md ${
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
            <p className="font-semibold text-white">
              {toast.type === 'success' ? 'Operación Exitosa' : 'Aviso del Servidor'}
            </p>
            <p className="text-slate-300 mt-0.5">{toast.message}</p>
          </div>

          <button
            onClick={() => setToast(null)}
            className="text-slate-400 hover:text-white transition p-1 ml-auto"
            title="Cerrar notificación"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};
