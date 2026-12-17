import React from 'react';
import { observer } from 'mobx-react-lite';
import { useStore } from '@/hooks/useStore';
import './currency-converter.scss';

type RateMap = Record<string, number>;

type CurrencyOption = [code: string, label: string];

const CURRENCIES: CurrencyOption[] = [
    ['USD', 'United States Dollar'],
    ['EUR', 'Euro'],
    ['GBP', 'British Pound'],
    ['KES', 'Kenyan Shilling'],
    ['UGX', 'Ugandan Shilling'],
    ['TZS', 'Tanzanian Shilling'],
    ['NGN', 'Nigerian Naira'],
    ['GHS', 'Ghanaian Cedi'],
    ['ZAR', 'South African Rand'],
    ['RWF', 'Rwandan Franc'],
    ['ETB', 'Ethiopian Birr'],
    ['BWP', 'Botswanan Pula'],
    ['NAD', 'Namibian Dollar'],
    ['ZMW', 'Zambian Kwacha'],
    ['MZN', 'Mozambican Metical'],
    ['EGP', 'Egyptian Pound'],
    ['MAD', 'Moroccan Dirham'],
    ['DZD', 'Algerian Dinar'],
    ['TND', 'Tunisian Dinar'],
    ['AED', 'UAE Dirham'],
    ['SAR', 'Saudi Riyal'],
    ['INR', 'Indian Rupee'],
    ['PKR', 'Pakistani Rupee'],
    ['BDT', 'Bangladeshi Taka'],
    ['LKR', 'Sri Lankan Rupee'],
    ['CNY', 'Chinese Yuan'],
    ['JPY', 'Japanese Yen'],
    ['KRW', 'South Korean Won'],
    ['AUD', 'Australian Dollar'],
    ['CAD', 'Canadian Dollar'],
    ['CHF', 'Swiss Franc'],
    ['NZD', 'New Zealand Dollar'],
    ['SGD', 'Singapore Dollar'],
    ['HKD', 'Hong Kong Dollar'],
    ['MYR', 'Malaysian Ringgit'],
    ['THB', 'Thai Baht'],
    ['IDR', 'Indonesian Rupiah'],
    ['PHP', 'Philippine Peso'],
    ['VND', 'Vietnamese Dong'],
    ['TRY', 'Turkish Lira'],
    ['BRL', 'Brazilian Real'],
    ['MXN', 'Mexican Peso'],
];

const formatValue = (value: number, currency: string) => {
    try {
        return new Intl.NumberFormat(undefined, {
            style: 'currency',
            currency,
            maximumFractionDigits: 2,
        }).format(value);
    } catch {
        return `${value.toFixed(2)} ${currency}`;
    }
};

const CurrencyConverter = observer(() => {
    const { client, transactions } = useStore();
    const baseCurrency = client?.currency || 'USD';
    const [targetCurrency, setTargetCurrency] = React.useState(baseCurrency);
    const [rates, setRates] = React.useState<RateMap>({ [baseCurrency]: 1 });
    const [isOpen, setIsOpen] = React.useState(false);
    const [isLoading, setIsLoading] = React.useState(false);
    const [error, setError] = React.useState('');

    React.useEffect(() => {
        setTargetCurrency(current => current || baseCurrency);
        setRates(current => ({ ...current, [baseCurrency]: 1 }));
    }, [baseCurrency]);

    React.useEffect(() => {
        if (!isOpen || rates[targetCurrency]) return;
        let cancelled = false;
        setIsLoading(true);
        setError('');
        fetch(`https://api.frankfurter.app/latest?from=${encodeURIComponent(baseCurrency)}`)
            .then(response => {
                if (!response.ok) throw new Error('Rate request failed');
                return response.json();
            })
            .then(data => {
                if (cancelled) return;
                setRates(current => ({ ...current, ...(data.rates || {}), [baseCurrency]: 1 }));
            })
            .catch(() => {
                if (!cancelled) setError('Live rates are temporarily unavailable.');
            })
            .finally(() => {
                if (!cancelled) setIsLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, [baseCurrency, isOpen, rates, targetCurrency]);

    const statistics = (transactions?.statistics || {}) as {
        total_stake?: number;
        total_payout?: number;
        total_profit?: number;
    };
    const currencyOptions = CURRENCIES.some(([code]) => code === baseCurrency)
        ? CURRENCIES
        : ([[baseCurrency, `${baseCurrency} account currency`], ...CURRENCIES] as CurrencyOption[]);
    const hasRate = targetCurrency === baseCurrency || typeof rates[targetCurrency] === 'number';
    const rate = hasRate ? rates[targetCurrency] || 1 : 0;
    const values: Array<[string, number]> = [
        ['Account balance', Number(client?.balance || 0)],
        ['Total stake', Number(statistics.total_stake || 0)],
        ['Total payout', Number(statistics.total_payout || 0)],
        ['Profit / loss', Number(statistics.total_profit || 0)],
    ];

    return (
        <div className='currency-converter'>
            <button
                type='button'
                className='currency-converter__trigger'
                onClick={() => setIsOpen(current => !current)}
                aria-expanded={isOpen}
                aria-label='Open currency converter'
                title='Currency converter'
            >
                <span aria-hidden='true'>💱</span>
                <span className='currency-converter__trigger-label'>Convert</span>
            </button>
            {isOpen && (
                <div className='currency-converter__panel' role='dialog' aria-label='Currency converter'>
                    <div className='currency-converter__heading'>
                        <div>
                            <strong>Currency converter</strong>
                            <small>Live conversion from {baseCurrency}</small>
                        </div>
                        <button type='button' className='currency-converter__close' onClick={() => setIsOpen(false)} aria-label='Close currency converter'>×</button>
                    </div>
                    <label className='currency-converter__select-label' htmlFor='nexttrade-target-currency'>Show values in</label>
                    <select
                        id='nexttrade-target-currency'
                        value={targetCurrency}
                        onChange={event => setTargetCurrency(event.target.value)}
                    >
                        {currencyOptions.map(([code, label]) => (
                            <option value={code} key={code}>{code} — {label}</option>
                        ))}
                    </select>
                    <div className='currency-converter__rate'>1 {baseCurrency} = {isLoading ? '…' : hasRate ? `${rate.toFixed(4)} ${targetCurrency}` : 'Unavailable'}</div>
                    <div className='currency-converter__values'>
                        {values.map(([label, value]) => (
                            <div className='currency-converter__value' key={label}>
                                <span>{label}</span>
                                <strong>{hasRate ? formatValue(value * rate, targetCurrency) : '—'}</strong>
                            </div>
                        ))}
                    </div>
                    {error && <small className='currency-converter__error'>{error}</small>}
                    <small className='currency-converter__note'>Rates are indicative. Your Deriv account remains in {baseCurrency}.</small>
                </div>
            )}
        </div>
    );
});

export default CurrencyConverter;
