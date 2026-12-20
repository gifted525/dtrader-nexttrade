import React from 'react';
import { observer } from 'mobx-react-lite';
import { api_base } from '@/external/bot-skeleton';
import { requestOptionsProposalForQS } from '@/external/bot-skeleton/scratch/options-proposal-handler';
import { CONNECTION_STATUS } from '@/external/bot-skeleton/services/api/observables/connection-status-stream';
import { useApiBase } from '@/hooks/useApiBase';
import './manual-trading.scss';

type TMarket = {
    symbol: string;
    display_name: string;
};

type TProposal = {
    id?: string;
    ask_price?: number;
    payout?: number;
    longcode?: string;
};

type TContractOption = { value: string; label: string };

const CONTRACT_OPTIONS: TContractOption[] = [
    { value: 'CALL', label: 'Rise' },
    { value: 'PUT', label: 'Fall' },
    { value: 'CALLE', label: 'Rise Equals' },
    { value: 'PUTE', label: 'Fall Equals' },
    { value: 'CALL_BARRIER', label: 'Rise with Barrier' },
    { value: 'PUT_BARRIER', label: 'Fall with Barrier' },
    { value: 'ONETOUCH', label: 'Touch' },
    { value: 'NOTOUCH', label: 'No Touch' },
    { value: 'EXPIRYRANGE', label: 'Ends Between' },
    { value: 'EXPIRYMISS', label: 'Ends Outside' },
    { value: 'EXPIRYRANGEE', label: 'Ends Between (Extended)' },
    { value: 'RANGE', label: 'Stays Between' },
    { value: 'UPORDOWN', label: 'Goes Outside' },
    { value: 'DIGITMATCH', label: 'Matches' },
    { value: 'DIGITDIFF', label: 'Differs' },
    { value: 'DIGITEVEN', label: 'Even' },
    { value: 'DIGITODD', label: 'Odd' },
    { value: 'DIGITOVER', label: 'Over' },
    { value: 'DIGITUNDER', label: 'Under' },
    { value: 'MULTUP', label: 'Multiplier Up' },
    { value: 'MULTDOWN', label: 'Multiplier Down' },
    { value: 'TURBOSLONG', label: 'Turbo Long' },
    { value: 'TURBOSSHORT', label: 'Turbo Short' },
    { value: 'VANILLALONGCALL', label: 'Vanilla Call' },
    { value: 'VANILLALONGPUT', label: 'Vanilla Put' },
    { value: 'ACCU', label: 'Accumulator' },
    { value: 'ASIANU', label: 'Asian Up' },
    { value: 'ASIAND', label: 'Asian Down' },
    { value: 'RESETCALL', label: 'Reset Call' },
    { value: 'RESETPUT', label: 'Reset Put' },
    { value: 'TICKHIGH', label: 'High Tick' },
    { value: 'TICKLOW', label: 'Low Tick' },
    { value: 'RUNHIGH', label: 'Only Ups' },
    { value: 'RUNLOW', label: 'Only Downs' },
    { value: 'CALLSPREAD', label: 'Call Spread' },
    { value: 'PUTSPREAD', label: 'Put Spread' },
    { value: 'LBHIGHLOW', label: 'High-Low' },
    { value: 'LBFLOATCALL', label: 'Close-Low' },
    { value: 'LBFLOATPUT', label: 'High-Close' },
];

const DIGIT_CONTRACTS = new Set(['DIGITMATCH', 'DIGITDIFF', 'DIGITOVER', 'DIGITUNDER']);
const BARRIER_CONTRACTS = new Set([
    ...DIGIT_CONTRACTS,
    'ONETOUCH',
    'NOTOUCH',
    'EXPIRYRANGE',
    'EXPIRYMISS',
    'EXPIRYRANGEE',
    'RANGE',
    'UPORDOWN',
    'CALL_BARRIER',
    'PUT_BARRIER',
]);

const FALLBACK_MARKETS: TMarket[] = [
    { symbol: 'R_100', display_name: 'Volatility 100 Index' },
    { symbol: 'R_75', display_name: 'Volatility 75 Index' },
    { symbol: 'R_50', display_name: 'Volatility 50 Index' },
    { symbol: '1HZ100V', display_name: 'Volatility 100 (1s) Index' },
];

const ManualTrading = observer(() => {
    const { connectionStatus, isAuthorized, authData } = useApiBase();
    const [symbol, setSymbol] = React.useState('R_100');
    const [contractType, setContractType] = React.useState('CALL');
    const [duration, setDuration] = React.useState('5');
    const [durationUnit, setDurationUnit] = React.useState('t');
    const [barrier, setBarrier] = React.useState('5');
    const [stake, setStake] = React.useState('1');
    const [quote, setQuote] = React.useState<number | null>(null);
    const [proposal, setProposal] = React.useState<TProposal | null>(null);
    const [status, setStatus] = React.useState('Select a market and request a quote to begin.');
    const [isLoading, setIsLoading] = React.useState(false);
    const [isBuying, setIsBuying] = React.useState(false);

    const markets = React.useMemo(() => {
        const configuredMarkets = (api_base.active_symbols || [])
            .map((market: any) => ({
                symbol: market.underlying_symbol || market.symbol,
                display_name: market.display_name || market.name || market.underlying_symbol || market.symbol,
            }))
            .filter((market: TMarket) => market.symbol);

        const uniqueMarkets = new Map<string, TMarket>();
        [...configuredMarkets, ...FALLBACK_MARKETS].forEach(market => uniqueMarkets.set(market.symbol, market));
        return Array.from(uniqueMarkets.values()).slice(0, 24);
    }, [connectionStatus]);

    React.useEffect(() => {
        let isMounted = true;
        let subscriptionId: string | undefined;
        let subscription: { unsubscribe?: () => void } | undefined;

        const subscribeToTicks = async () => {
            const client = api_base.api as any;
            if (!client || client.connection?.readyState !== WebSocket.OPEN) return;

            try {
                subscription = client.onMessage?.().subscribe(({ data }: any) => {
                    if (data?.msg_type === 'tick' && data.tick?.symbol === symbol && isMounted) {
                        setQuote(Number(data.tick.quote));
                    }
                });

                const response = await Promise.resolve(client.send({ ticks: symbol, subscribe: 1 }));
                subscriptionId = response?.subscription?.id;
                if (isMounted && response?.tick?.quote !== undefined) setQuote(Number(response.tick.quote));
            } catch (error) {
                if (isMounted) setStatus('Live quote is waiting for the shared Deriv connection.');
            }
        };

        subscribeToTicks();
        return () => {
            isMounted = false;
            subscription?.unsubscribe?.();
            const client = api_base.api as any;
            if (subscriptionId && client?.send) client.send({ forget: subscriptionId });
        };
    }, [symbol, connectionStatus]);

    const requestQuote = async () => {
        const client = api_base.api as any;
        if (!client || client.connection?.readyState !== WebSocket.OPEN) {
            setStatus('Connect to Deriv before requesting a quote.');
            return;
        }

        setIsLoading(true);
        setProposal(null);
        setStatus('Requesting a live proposal from Deriv…');
        try {
            const response = await requestOptionsProposalForQS(
                {
                    amount: Number(stake),
                    currency: authData?.currency || 'USD',
                    underlying_symbol: symbol,
                    contract_type: contractType,
                    duration: Number(duration),
                    duration_unit: durationUnit,
                    basis: 'stake',
                    ...(BARRIER_CONTRACTS.has(contractType) ? { barrier: Number(barrier) } : {}),
                },
                client
            );
            const nextProposal = (response?.proposal || response) as unknown as TProposal;
            setProposal(nextProposal);
            setStatus('Quote ready. Review the details before buying.');
        } catch (error: any) {
            setStatus(error?.message || error?.error?.message || 'The proposal could not be created.');
        } finally {
            setIsLoading(false);
        }
    };

    const buyContract = async () => {
        const client = api_base.api as any;
        if (!isAuthorized) {
            setStatus('Authorize a Deriv account in the main NextTrade account controls before buying.');
            return;
        }
        if (!proposal?.id || !client?.send) {
            setStatus('Request a fresh quote before buying.');
            return;
        }

        setIsBuying(true);
        setStatus('Submitting the manual trade…');
        try {
            const response = await Promise.resolve(client.send({ buy: proposal.id, price: proposal.ask_price }));
            if (response?.error) throw response.error;
            setStatus(`Trade submitted${response?.buy?.contract_id ? `: ${response.buy.contract_id}` : '.'}`);
            setProposal(null);
        } catch (error: any) {
            setStatus(error?.message || error?.error?.message || 'The trade could not be submitted.');
        } finally {
            setIsBuying(false);
        }
    };

    const connectionLabel =
        connectionStatus === CONNECTION_STATUS.OPENED ? 'Connected to NextTrade API' : 'Waiting for Deriv connection';
    const selectedContract = CONTRACT_OPTIONS.find(option => option.value === contractType);
    const usesBarrier = BARRIER_CONTRACTS.has(contractType);

    return (
        <section className='manual-trading' aria-label='Manual Trading'>
            <div className='manual-trading__header'>
                <div>
                    <p className='manual-trading__eyebrow'>DTrader workspace</p>
                    <h1>Manual Trading</h1>
                    <p className='manual-trading__intro'>
                        Trade directly with the same Deriv API connection used by NextTrade Bot Builder and Charts.
                    </p>
                </div>
                <div className='manual-trading__connection' data-status={connectionStatus}>
                    <span className='manual-trading__connection-dot' />
                    {connectionLabel}
                </div>
            </div>

            <div className='manual-trading__workspace'>
                <div className='manual-trading__market-card'>
                    <div className='manual-trading__card-heading'>
                        <div>
                            <span className='manual-trading__label'>Market</span>
                            <h2>{markets.find(market => market.symbol === symbol)?.display_name || symbol}</h2>
                        </div>
                        <div className='manual-trading__quote'>
                            <span>Live quote</span>
                            <strong>{quote === null ? '—' : quote.toFixed(2)}</strong>
                        </div>
                    </div>
                    <label className='manual-trading__field'>
                        <span>Symbol</span>
                        <select value={symbol} onChange={event => setSymbol(event.target.value)}>
                            {markets.map(market => (
                                <option key={market.symbol} value={market.symbol}>
                                    {market.display_name} ({market.symbol})
                                </option>
                            ))}
                        </select>
                    </label>
                    <div className='manual-trading__price-grid'>
                        <div>
                            <span className='manual-trading__label'>Contract type</span>
                            <select
                                className='manual-trading__contract-select'
                                aria-label='Contract type'
                                value={contractType}
                                onChange={event => {
                                    setContractType(event.target.value);
                                    setProposal(null);
                                }}
                            >
                                {CONTRACT_OPTIONS.map(option => (
                                    <option key={option.value} value={option.value}>
                                        {option.label} ({option.value})
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div className='manual-trading__mini-stat'>
                            <span>Selected</span>
                            <strong>{selectedContract?.label || contractType}</strong>
                        </div>
                    </div>
                </div>

                <div className='manual-trading__trade-card'>
                    <div className='manual-trading__card-heading'>
                        <div>
                            <span className='manual-trading__label'>Trade parameters</span>
                            <h2>{selectedContract?.label || contractType}</h2>
                        </div>
                        <span className='manual-trading__badge'>DTrader</span>
                    </div>
                    <div className='manual-trading__form-grid'>
                        <label className='manual-trading__field'>
                            <span>Duration</span>
                            <div className='manual-trading__input-with-suffix'>
                                <input min='1' type='number' value={duration} onChange={event => setDuration(event.target.value)} />
                                <select value={durationUnit} onChange={event => setDurationUnit(event.target.value)} aria-label='Duration unit'>
                                    <option value='t'>ticks</option>
                                    <option value='s'>seconds</option>
                                    <option value='m'>minutes</option>
                                    <option value='h'>hours</option>
                                    <option value='d'>days</option>
                                </select>
                            </div>
                        </label>
                        <label className='manual-trading__field'>
                            <span>Stake</span>
                            <div className='manual-trading__input-with-suffix'>
                                <input min='0.35' step='0.01' type='number' value={stake} onChange={event => setStake(event.target.value)} />
                                <em>{authData?.currency || 'USD'}</em>
                            </div>
                        </label>
                        {usesBarrier && (
                            <label className='manual-trading__field'>
                                <span>Barrier</span>
                                <input
                                    type='number'
                                    min={DIGIT_CONTRACTS.has(contractType) ? '0' : undefined}
                                    max={DIGIT_CONTRACTS.has(contractType) ? '9' : undefined}
                                    value={barrier}
                                    onChange={event => setBarrier(event.target.value)}
                                />
                            </label>
                        )}
                    </div>
                    <div className='manual-trading__payout'>
                        <span>Estimated payout</span>
                        <strong>{proposal?.payout ? `${proposal.payout.toFixed(2)} ${authData?.currency || 'USD'}` : 'Request a quote'}</strong>
                    </div>
                    <div className='manual-trading__actions'>
                        <button className='manual-trading__quote-button' disabled={isLoading} onClick={requestQuote} type='button'>
                            {isLoading ? 'Loading quote…' : 'Get quote'}
                        </button>
                        <button className='manual-trading__buy-button' disabled={isBuying || !proposal} onClick={buyContract} type='button'>
                            {isBuying ? 'Buying…' : 'Buy contract'}
                        </button>
                    </div>
                    <p className='manual-trading__status' role='status'>{status}</p>
                </div>
            </div>

            <div className='manual-trading__notes'>
                <div>
                    <strong>One API, two workspaces</strong>
                    <span>Manual Trading, Bot Builder, and Charts reuse the existing NextTrade Deriv WebSocket client.</span>
                </div>
                <div>
                    <strong>No separate DTrader login shell</strong>
                    <span>This embedded view intentionally omits DTrader sign-up, login, and logo controls.</span>
                </div>
            </div>
        </section>
    );
});

export default ManualTrading;
