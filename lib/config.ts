/**
 * Configuración centralizada de endpoints y servicios de backend (n8n y Supabase)
 * Prioriza las variables de entorno de producción con fallbacks seguros.
 */

export const N8N_CONFIG = {
  uploadWebhookUrl:
    process.env.NEXT_PUBLIC_WEBHOOK_UPLOAD?.trim() ||
    'https://n8njuan.spartancarlos.lol/webhook/subir-analisis',
  cleanWebhookUrl:
    process.env.NEXT_PUBLIC_WEBHOOK_CLEAN?.trim() ||
    'https://n8njuan.spartancarlos.lol/webhook/limpiar-tablas',
};
