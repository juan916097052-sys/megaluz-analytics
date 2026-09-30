'use client';

import React, { useRef, useState } from 'react';
import { FileJson, Upload, Loader2, CheckCircle2, AlertTriangle, X } from 'lucide-react';
import { N8N_CONFIG } from '@/lib/config';

interface JsonUploadButtonProps {
  onUploadSuccess?: () => Promise<void> | void;
  className?: string;
}

export const JsonUploadButton: React.FC<JsonUploadButtonProps> = ({
  onUploadSuccess,
  className = '',
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [statusText, setStatusText] = useState<string | null>(null);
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

  const handleButtonClick = () => {
    if (isUploading) return;
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validación estricta de archivo .json
    if (!file.name.toLowerCase().endsWith('.json')) {
      showToast('error', 'Por favor selecciona únicamente archivos con extensión .json.');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    setIsUploading(true);
    setStatusText('Procesando en el servidor...');

    const reader = new FileReader();

    reader.onload = async (event) => {
      try {
        const textContent = event.target?.result as string;

        // Parseo a objeto JavaScript
        let parsedJson: unknown;
        try {
          parsedJson = JSON.parse(textContent);
        } catch {
          throw new Error('El archivo seleccionado contiene un formato JSON inválido.');
        }

        setStatusText('Procesando en el servidor...');

        // Fetch al endpoint definitivo de producción en n8n
        const response = await fetch(N8N_CONFIG.uploadWebhookUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ data: parsedJson }),
        });

        if (!response.ok) {
          const errBody = await response.text().catch(() => '');
          throw new Error(
            `El servidor respondió con estado ${response.status}${
              errBody ? `: ${errBody}` : ''
            }`
          );
        }

        // Éxito: notificación y recarga de gráficos
        showToast('success', 'Análisis guardado correctamente');

        if (onUploadSuccess) {
          await onUploadSuccess();
        }
      } catch (err: unknown) {
        console.error('Error al enviar JSON al webhook de producción:', err);
        showToast(
          'error',
          err instanceof Error ? err.message : 'Ocurrió un error al procesar el archivo en el servidor.'
        );
      } finally {
        setIsUploading(false);
        setStatusText(null);
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
      }
    };

    reader.onerror = () => {
      showToast('error', 'No se pudo leer el archivo local.');
      setIsUploading(false);
      setStatusText(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    };

    reader.readAsText(file);
  };

  return (
    <div className={`relative inline-flex items-center ${className}`}>
      {/* Input de archivo oculto */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        onChange={handleFileChange}
        disabled={isUploading}
        className="hidden"
      />

      {/* Botón de carga estilizado */}
      <button
        type="button"
        onClick={handleButtonClick}
        disabled={isUploading}
        title="Subir archivo .json de análisis consolidado a n8n"
        className={`group relative inline-flex items-center justify-center gap-2.5 px-4 py-2.5 rounded-xl text-xs font-semibold tracking-wide transition-all duration-300 select-none shadow-lg ${
          isUploading
            ? 'bg-slate-800/90 text-slate-300 border border-slate-700 cursor-not-allowed opacity-90'
            : 'bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-600 hover:from-blue-500 hover:via-indigo-500 hover:to-cyan-500 text-white border border-blue-400/40 shadow-blue-600/25 hover:shadow-blue-500/35 active:scale-[0.98]'
        }`}
      >
        {isUploading ? (
          <>
            <Loader2 className="w-4 h-4 text-cyan-400 animate-spin" />
            <span className="font-medium">
              {statusText || 'Procesando en el servidor...'}
            </span>
          </>
        ) : (
          <>
            <div className="p-1 rounded-lg bg-white/10 group-hover:bg-white/20 transition">
              <FileJson className="w-4 h-4 text-cyan-200" />
            </div>
            <span>Subir JSON de Análisis (Resumen)</span>
            <Upload className="w-3.5 h-3.5 text-white/70 group-hover:text-white transition ml-0.5" />
          </>
        )}
      </button>

      {/* Toast flotante para estados de éxito o error */}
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
