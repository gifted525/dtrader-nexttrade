import React from 'react';
import { observer } from 'mobx-react-lite';
import { useApiBase } from '@/hooks/useApiBase';
import { useStore } from '@/hooks/useStore';
import './virtual-balance.scss';

const TARGET_LOGINID = 'DOT93075208';
const INITIAL_VIRTUAL_CREDIT = 800;

const formatMoney = (amount: number, currency: string) => {
    try {
        return new Intl.NumberFormat(undefined, {
            style: 'currency',
            currency,
            maximumFractionDigits: 2,
        }).format(amount);
    } catch {
        return `${amount.toFixed(2)} ${currency}`;
    }
};

const VirtualBalance = observer(() => {
    const { activeLoginid } = useApiBase();
    const { client, transactions } = useStore();
    const [virtualCredit, setVirtualCredit] = React.useState<number | null>(null);
    const loginid = String(activeLoginid || client?.loginid || '').trim().toUpperCase();
    const isTargetAccount = loginid === TARGET_LOGINID;

    React.useEffect(() => {
        if (!isTargetAccount) {
            setVirtualCredit(null);
            return;
        }

        const storageKey = `nexttrade:virtual-demo-credit:${TARGET_LOGINID}`;
        const stored = window.localStorage.getItem(storageKey);
        const parsed = stored === null ? INITIAL_VIRTUAL_CREDIT : Number(stored);
        const safeCredit = Number.isFinite(parsed) && parsed >= 0 ? parsed : INITIAL_VIRTUAL_CREDIT;
        if (stored === null || parsed !== safeCredit) window.localStorage.setItem(storageKey, String(safeCredit));
        setVirtualCredit(safeCredit);
    }, [isTargetAccount]);

    if (!isTargetAccount || virtualCredit === null) return null;

    const currency = client?.currency || 'USD';
    const realBalance = Number(client?.balance || 0);
    const simulatedStake = Number(transactions?.statistics?.total_stake || 0);
    const simulatedBalance = Math.max(0, virtualCredit - simulatedStake);

    return (
        <div className='virtual-balance' aria-label='Real and simulated balances'>
            <div className='virtual-balance__root-label'>ROOT · local simulation</div>
            <div className='virtual-balance__item'>
                <span className='virtual-balance__label'>Real Deriv</span>
                <strong>{formatMoney(realBalance, currency)}</strong>
            </div>
            <div className='virtual-balance__divider' aria-hidden='true' />
            <div className='virtual-balance__item virtual-balance__item--simulated'>
                <span className='virtual-balance__label'>Local demo</span>
                <strong>{formatMoney(simulatedBalance, currency)}</strong>
            </div>
            <span className='virtual-balance__note'>800 virtual credit − recorded stakes</span>
        </div>
    );
});

export default VirtualBalance;
