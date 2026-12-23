let symbol = '€';

export function useCurrency(code, label) {
    symbol = label ?? code;
}

/** 1450 => "14.50 €", the same format the templates print. */
export const money = (cents) => `${(cents / 100).toFixed(2)} ${symbol}`;
