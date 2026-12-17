import React from 'react';
import { observer } from 'mobx-react-lite';
import { api_base } from '@/external/bot-skeleton';
import { CONNECTION_STATUS } from '@/external/bot-skeleton/services/api/observables/connection-status-stream';
import { useApiBase } from '@/hooks/useApiBase';
import './copy-trading.scss';

type TFollower = {
    id: number;
    name: string;
    accountId: string;
    stake: string;
};

type TActivity = {
    id: number;
    time: string;
    message: string;
};

const CopyTrading = observer(() => {
    const { connectionStatus, isAuthorized, authData } = useApiBase();
    const [symbol, setSymbol] = React.useState('R_100');
    const [quote, setQuote] = React.useState<number | null>(null);
    const [followers, setFollowers] = React.useState<TFollower[]>([]);
    const [followerName, setFollowerName] = React.useState('');
    const [followerAccountId, setFollowerAccountId] = React.useState('');
    const [followerStake, setFollowerStake] = React.useState('1');
    const [activities, setActivities] = React.useState<TActivity[]>([]);
    const [status, setStatus] = React.useState('Waiting for the shared Deriv connection.');

    const isConnected = connectionStatus === CONNECTION_STATUS.OPENED;
    const accountId = authData?.loginid || 'No account linked';
    const accountType = isAuthorized ? (authData?.is_virtual ? 'DEMO' : 'REAL') : '—';
    const currency = authData?.currency || 'USD';

    const addActivity = React.useCallback((message: string) => {
        setActivities(current => [
            { id: Date.now(), time: new Date().toLocaleTimeString(), message },
            ...current,
        ].slice(0, 8));
    }, []);

    React.useEffect(() => {
        let mounted = true;
        let subscription: { unsubscribe?: () => void } | undefined;
        let subscriptionId: string | undefined;
        const client = api_base.api as any;

        if (!client || client.connection?.readyState !== WebSocket.OPEN) {
            setQuote(null);
            setStatus('Waiting for the shared Deriv connection.');
            return () => undefined;
        }

        const subscribeToTicks = async () => {
            try {
                subscription = client.onMessage?.().subscribe(({ data }: any) => {
                    if (mounted && data?.msg_type === 'tick' && data.tick?.symbol === symbol) {
                        setQuote(Number(data.tick.quote));
                    }
                });
                const response = await Promise.resolve(client.send({ ticks: symbol, subscribe: 1 }));
                subscriptionId = response?.subscription?.id;
                if (mounted) {
                    if (response?.tick?.quote !== undefined) setQuote(Number(response.tick.quote));
                    setStatus('Connected to the shared NextTrade Deriv API.');
                }
            } catch {
                if (mounted) setStatus('Connected to the shared NextTrade API; live quote updates may be delayed.');
            }
        };

        subscribeToTicks();
        return () => {
            mounted = false;
            subscription?.unsubscribe?.();
            if (subscriptionId && client?.send) client.send({ forget: subscriptionId });
        };
    }, [connectionStatus, symbol]);

    React.useEffect(() => {
        if (isConnected) addActivity('Shared NextTrade WebSocket is connected.');
    }, [addActivity, isConnected]);

    const addFollower = (event: React.FormEvent) => {
        event.preventDefault();
        if (!followerName.trim() || !followerAccountId.trim() || Number(followerStake) <= 0) return;
        setFollowers(current => [
            ...current,
            {
                id: Date.now(),
                name: followerName.trim(),
                accountId: followerAccountId.trim(),
                stake: followerStake,
            },
        ]);
        setFollowerName('');
        setFollowerAccountId('');
        setFollowerStake('1');
        setStatus('Follower saved for setup. Secure account authorization is required before copying.');
        addActivity('Follower setup added locally; no trade credentials were stored.');
    };

    return (
        <section className='copy-trading' aria-label='Copy Trading'>
            <div className='copy-trading__header'>
                <div>
                    <p className='copy-trading__eyebrow'>DERIV ACCOUNT MANAGEMENT</p>
                    <h1>Copy Trading <span>terminal</span></h1>
                    <p className='copy-trading__intro'>Manage a master account and follower setup from the same NextTrade connection used by Manual Trading, Bot Builder, and Charts.</p>
                </div>
                <div className='copy-trading__connection' data-status={isConnected ? 'opened' : 'closed'}>
                    <span className='copy-trading__connection-dot' />
                    {isConnected ? 'Connected to NextTrade API' : 'Waiting for Deriv connection'}
                </div>
            </div>

            <div className='copy-trading__stats'>
                <article><span>Master account</span><strong>{isAuthorized ? 'ACTIVE' : 'NOT CONNECTED'}</strong><small>{accountId} · {accountType}</small></article>
                <article><span>Follower setup</span><strong>{followers.length} <em>/ 50</em></strong><small>Accounts prepared in this session</small></article>
                <article><span>Copy engine</span><strong>READY</strong><small>Secure backend authorization required</small></article>
                <article><span>Live quote</span><strong>{quote === null ? '—' : quote.toFixed(2)}</strong><small>{symbol} · {currency}</small></article>
            </div>

            <div className='copy-trading__grid'>
                <article className='copy-trading__card'>
                    <div className='copy-trading__card-heading'><div><p className='copy-trading__label'>01 / SOURCE ACCOUNT</p><h2>Master connection</h2></div><span className={`copy-trading__pill ${isAuthorized ? 'is-active' : ''}`}>{isAuthorized ? 'ACTIVE' : 'INACTIVE'}</span></div>
                    <p className='copy-trading__description'>The master is the authenticated NextTrade account currently connected to Deriv. No PAT is collected or stored in this tab.</p>
                    <div className='copy-trading__account'><strong>{accountId}</strong><span>{accountType} account · {currency}</span></div>
                    <div className='copy-trading__live-row'><label>Live market<select value={symbol} onChange={event => setSymbol(event.target.value)}><option value='R_100'>Volatility 100 Index</option><option value='R_75'>Volatility 75 Index</option><option value='1HZ100V'>Volatility 100 (1s) Index</option></select></label><div><span>API route</span><strong>NextTrade / Deriv</strong></div></div>
                    <p className='copy-trading__status' role='status'>{status}</p>
                </article>

                <article className='copy-trading__card copy-trading__engine'>
                    <div className='copy-trading__card-heading'><div><p className='copy-trading__label'>02 / EXECUTION CONTROL</p><h2>Copy engine</h2></div><span className='copy-trading__pill'>NOT CONFIGURED</span></div>
                    <div className='copy-trading__engine-box'><span>↗</span><div><strong>Secure backend required</strong><small>The attached frontend expects protected server routes for follower authorization, trade routing, idempotency, and emergency stops.</small></div></div>
                    <button className='copy-trading__disabled-button' type='button' disabled>Start copying</button>
                    <p className='copy-trading__note'>This prevents the UI from claiming trades were copied when no secure multi-account execution service is connected.</p>
                </article>
            </div>

            <article className='copy-trading__card copy-trading__followers'>
                <div className='copy-trading__card-heading'><div><p className='copy-trading__label'>03 / DESTINATION ACCOUNTS</p><h2>Follower setup</h2><p className='copy-trading__description'>Prepare follower details for the secure authorization service. Credentials are intentionally not requested here.</p></div><strong className='copy-trading__count'>{followers.length} / 50</strong></div>
                <form className='copy-trading__form' onSubmit={addFollower}><label>Follower name<input value={followerName} onChange={event => setFollowerName(event.target.value)} placeholder='Name or username' required /></label><label>Account ID<input value={followerAccountId} onChange={event => setFollowerAccountId(event.target.value)} placeholder='e.g. CR7654321' required /></label><label>Copy stake<input min='0.35' step='0.01' type='number' value={followerStake} onChange={event => setFollowerStake(event.target.value)} required /></label><button type='submit'>＋ Add follower</button></form>
                <div className='copy-trading__table-wrap'><table><thead><tr><th>FOLLOWER</th><th>ACCOUNT</th><th>STAKE</th><th>STATUS</th><th>ACTION</th></tr></thead><tbody>{followers.length ? followers.map(follower => <tr key={follower.id}><td>{follower.name}</td><td>{follower.accountId}</td><td>{currency} {Number(follower.stake).toFixed(2)}</td><td><span className='copy-trading__pending'>PENDING AUTHORIZATION</span></td><td><button type='button' onClick={() => setFollowers(current => current.filter(item => item.id !== follower.id))}>Remove</button></td></tr>) : <tr><td colSpan={5} className='copy-trading__empty'>No follower accounts added yet.</td></tr>}</tbody></table></div>
            </article>

            <article className='copy-trading__card copy-trading__activity'><div className='copy-trading__card-heading'><div><p className='copy-trading__label'>04 / LIVE MONITOR</p><h2>Connection activity</h2></div><button type='button' onClick={() => setActivities([])}>Clear view</button></div>{activities.length ? activities.map(activity => <div className='copy-trading__activity-row' key={activity.id}><time>{activity.time}</time><span>{activity.message}</span></div>) : <p className='copy-trading__empty'>No activity received yet.</p>}</article>
        </section>
    );
});

export default CopyTrading;
