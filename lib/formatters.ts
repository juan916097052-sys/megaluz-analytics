/**
 * Formateadores de moneda y cantidades para el Dashboard Megaluz
 */

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('es-PE', {
    style: 'currency',
    currency: 'PEN',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount).replace('PEN', 'S/');
}

export function formatNumber(amount: number): string {
  return new Intl.NumberFormat('es-PE').format(amount);
}

export function formatCompactCurrency(amount: number): string {
  if (amount >= 1_000_000) {
    return `S/ ${(amount / 1_000_000).toFixed(2)}M`;
  }
  if (amount >= 1_000) {
    return `S/ ${(amount / 1_000).toFixed(1)}k`;
  }
  return formatCurrency(amount);
}
