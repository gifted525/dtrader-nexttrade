import React from 'react';
import { formatMoney, getCurrencyDisplayCode } from '@/components/shared';
import { useCurrencyDisplay } from '@/components/currency-converter/currency-converter-utils';

type TMoneyProps = {
    amount: number | string;
    className: string;
    currency: string;
    has_sign: boolean;
    should_format: boolean;
    show_currency: boolean; // if true, append currency symbol
};

const Money = ({
    amount = 0,
    className,
    currency = 'USD',
    has_sign,
    should_format = true,
    show_currency = false,
}: Partial<TMoneyProps>) => {
    const display = useCurrencyDisplay(currency);
    let sign = '';
    if (Number(amount) && (Number(amount) < 0 || has_sign)) {
        sign = Number(amount) > 0 ? '+' : '-';
    }

    // if it's formatted already then don't make any changes unless we should remove extra -/+ signs
    const value = has_sign || should_format ? Math.abs(Number(amount)) : amount;
    const converted_value = Number(value) * display.rate;
    const final_amount = should_format ? formatMoney(display.currency, converted_value, true, 0, 0) : value;

    return (
        <React.Fragment>
            <span>{has_sign && sign}</span>
            <span data-testid='dt_span' className={className}>
                {final_amount} {show_currency && getCurrencyDisplayCode(display.currency)}
            </span>
        </React.Fragment>
    );
};

export default React.memo(Money);
