import React from 'react';

type ConversionState = {
    targetCurrency: string;
    rates: Record<string, Record<string, number>>;
};

const STORAGE_KEY = 'nexttrade:display-currency';
const listeners = new Set<() => void>();
let state: ConversionState = {
    targetCurrency: typeof window !== 'undefined' ? localStorage.getItem(STORAGE_KEY) || '' : '',
    rates: {},
};

const notify = () => listeners.forEach(listener => listener());

export const subscribeCurrencyDisplay = (listener: () => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
};

export const getCurrencyDisplayState = () => state;

export const setDisplayCurrency = (targetCurrency: string) => {
    state = { ...state, targetCurrency };
    if (typeof window !== 'undefined') localStorage.setItem(STORAGE_KEY, targetCurrency);
    notify();
};

export const setConversionRates = (sourceCurrency: string, rates: Record<string, number>) => {
    state = {
        ...state,
        rates: { ...state.rates, [sourceCurrency]: { ...rates, [sourceCurrency]: 1 } },
    };
    notify();
};

export const useCurrencyDisplay = (sourceCurrency: string) => {
    const [, forceUpdate] = React.useState(0);

    React.useEffect(() => {
        const unsubscribe = subscribeCurrencyDisplay(() => forceUpdate(value => value + 1));
        return () => {
            unsubscribe();
        };
    }, []);

    const current = state;
    const targetCurrency = current.targetCurrency || sourceCurrency;
    const rate = targetCurrency === sourceCurrency ? 1 : current.rates[sourceCurrency]?.[targetCurrency];

    return {
        currency: typeof rate === 'number' ? targetCurrency : sourceCurrency,
        rate: typeof rate === 'number' ? rate : 1,
        isConverted: typeof rate === 'number' && targetCurrency !== sourceCurrency,
        targetCurrency,
    };
};
