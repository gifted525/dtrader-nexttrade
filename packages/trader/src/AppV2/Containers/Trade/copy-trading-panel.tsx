import React, { useState } from 'react';
import { observer } from 'mobx-react-lite';

import { useMutation, useQuery } from '@deriv/api';
import { useStore } from '@deriv/stores';
import { Localize } from '@deriv-com/translations';

import './copy-trading-panel.scss';

type TCopyTradingFeedback = {
    message: string;
    type: 'error' | 'success';
};

type TCopyTrader = {
    loginid?: string;
    max_trade_stake?: number | null;
    token?: string;
};

const MAX_COPY_TRADERS = 20;

const getApiError = (response: unknown): string | undefined => {
    if (!response || typeof response !== 'object' || !('error' in response)) return undefined;
    const error = (response as { error?: unknown }).error;
    if (!error || typeof error !== 'object' || !('message' in error)) return 'Deriv could not complete that request.';
    return typeof (error as { message?: unknown }).message === 'string'
        ? (error as { message: string }).message
        : 'Deriv could not complete that request.';
};

const getThrownError = (error: unknown): string =>
    error instanceof Error ? error.message : 'The request could not be completed. Try again.';

const CopyTradingPanel = () => {
    const { client } = useStore();
    const { currency, is_logged_in, loginid } = client;
    const [traderToken, setTraderToken] = useState('');
    const [maxStake, setMaxStake] = useState('1');
    const [feedback, setFeedback] = useState<TCopyTradingFeedback | null>(null);
    const [isAdding, setIsAdding] = useState(false);
    const [stoppingLoginId, setStoppingLoginId] = useState<string | null>(null);

    const copyTradingQuery = useQuery('copytrading_list', {
        payload: { loginid: loginid || undefined },
        options: {
            enabled: Boolean(is_logged_in && loginid),
            refetchOnWindowFocus: true,
        },
    });
    const startCopyMutation = useMutation('copy_start');
    const stopCopyMutation = useMutation('copy_stop');

    const traders = (copyTradingQuery.data?.copytrading_list?.traders ?? []) as TCopyTrader[];
    const listError =
        getApiError(copyTradingQuery.data) ??
        (copyTradingQuery.error ? getThrownError(copyTradingQuery.error) : undefined);
    const isListReady = Boolean(
        is_logged_in && loginid && !copyTradingQuery.isLoading && !copyTradingQuery.isFetching && !listError
    );
    const hasReachedLimit = traders.length >= MAX_COPY_TRADERS;

    const handleStartCopying = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setFeedback(null);

        const token = traderToken.trim();
        const stake = Number(maxStake);

        if (!is_logged_in || !loginid) {
            setFeedback({ type: 'error', message: 'Connect a Deriv account before starting copy trading.' });
            return;
        }
        if (!token) {
            setFeedback({ type: 'error', message: 'Enter the trader token supplied by the account owner.' });
            return;
        }
        if (!Number.isFinite(stake) || stake <= 0) {
            setFeedback({ type: 'error', message: 'Enter a maximum stake greater than zero.' });
            return;
        }
        if (traders.length >= MAX_COPY_TRADERS) {
            setFeedback({ type: 'error', message: `You can copy up to ${MAX_COPY_TRADERS} traders on this account.` });
            return;
        }
        if (traders.some(trader => trader.token === token)) {
            setFeedback({ type: 'error', message: 'You are already copying this trader.' });
            return;
        }

        setIsAdding(true);
        try {
            const response = await startCopyMutation.mutateAsync({
                payload: {
                    copy_start: token,
                    max_trade_stake: stake,
                    loginid,
                },
            });
            const apiError = getApiError(response);
            if (apiError) throw new Error(apiError);

            setFeedback({ type: 'success', message: 'Copy trading is now active for this trader.' });
            await copyTradingQuery.refetch();
        } catch (error) {
            setFeedback({ type: 'error', message: getThrownError(error) });
        } finally {
            setTraderToken('');
            setIsAdding(false);
        }
    };

    const handleStopCopying = async (trader: TCopyTrader) => {
        if (!trader.token || !loginid) {
            setFeedback({ type: 'error', message: 'Refresh the trader list before stopping this connection.' });
            return;
        }

        setFeedback(null);
        setStoppingLoginId(trader.loginid ?? 'trader');
        try {
            const response = await stopCopyMutation.mutateAsync({
                payload: {
                    copy_stop: trader.token,
                    loginid,
                },
            });
            const apiError = getApiError(response);
            if (apiError) throw new Error(apiError);

            setFeedback({ type: 'success', message: 'Copy trading has stopped for this trader.' });
            await copyTradingQuery.refetch();
        } catch (error) {
            setFeedback({ type: 'error', message: getThrownError(error) });
        } finally {
            setStoppingLoginId(null);
        }
    };

    const renderStartButtonLabel = () => {
        if (isAdding) return <Localize i18n_default_text='Connecting…' />;
        if (hasReachedLimit) return <Localize i18n_default_text='Connection limit reached' />;
        return <Localize i18n_default_text='Start copying' />;
    };

    const renderConnectedTraders = () => {
        if (copyTradingQuery.isLoading) {
            return (
                <p className='copy-trading-panel__empty' role='status'>
                    <Localize i18n_default_text='Loading connected traders…' />
                </p>
            );
        }
        if (listError) {
            return (
                <p className='copy-trading-panel__empty' role='alert'>
                    {listError}
                </p>
            );
        }
        if (traders.length === 0) {
            return (
                <p className='copy-trading-panel__empty' role='status'>
                    <Localize i18n_default_text='No traders connected yet.' />
                </p>
            );
        }

        return (
            <ul className='copy-trading-panel__list'>
                {traders.map((trader, index) => {
                    const traderLabel = trader.loginid || `Trader ${index + 1}`;
                    const isStopping = stoppingLoginId === (trader.loginid ?? 'trader');

                    return (
                        <li className='copy-trading-panel__connection' key={`${traderLabel}-${index}`}>
                            <div>
                                <strong>{traderLabel}</strong>
                                <span>
                                    <Localize i18n_default_text='Max stake' />: {trader.max_trade_stake ?? 'No cap'}{' '}
                                    {currency || 'USD'}
                                </span>
                            </div>
                            <button
                                className='copy-trading-panel__stop-button'
                                type='button'
                                onClick={() => handleStopCopying(trader)}
                                disabled={!trader.token || Boolean(stoppingLoginId)}
                                aria-label={`Stop copying ${traderLabel}`}
                            >
                                {isStopping ? (
                                    <Localize i18n_default_text='Stopping…' />
                                ) : (
                                    <Localize i18n_default_text='Stop' />
                                )}
                            </button>
                        </li>
                    );
                })}
            </ul>
        );
    };

    return (
        <section className='copy-trading-panel' aria-labelledby='copy-trading-title'>
            <header className='copy-trading-panel__header'>
                <div>
                    <h2 id='copy-trading-title'>Copy trading</h2>
                    <p>
                        <Localize i18n_default_text='Follow traders from your connected Deriv account.' />
                    </p>
                </div>
                <div className='copy-trading-panel__account'>
                    <span className='copy-trading-panel__status-dot' aria-hidden='true' />
                    <span>
                        {is_logged_in && loginid ? (
                            <>
                                <Localize i18n_default_text='Copying to' /> {loginid}
                            </>
                        ) : (
                            <Localize i18n_default_text='Account not connected' />
                        )}
                    </span>
                </div>
            </header>

            <p className='copy-trading-panel__notice'>
                <Localize i18n_default_text='Copied trades execute automatically on this account. Set a per-trade maximum and stop copying at any time.' />
            </p>

            {!is_logged_in || !loginid ? (
                <div className='copy-trading-panel__empty' role='status'>
                    <h3>
                        <Localize i18n_default_text='Connect a trading account' />
                    </h3>
                    <p>
                        <Localize i18n_default_text='Sign in with a Deriv account authorized for trading. The app requests trade access only.' />
                    </p>
                </div>
            ) : (
                <>
                    <form className='copy-trading-panel__form' onSubmit={handleStartCopying}>
                        <div className='copy-trading-panel__section-heading'>
                            <div>
                                <h3>
                                    <Localize i18n_default_text='Add a trader' />
                                </h3>
                                <span>
                                    {traders.length} / {MAX_COPY_TRADERS} <Localize i18n_default_text='connections' />
                                </span>
                            </div>
                        </div>

                        <label className='copy-trading-panel__field' htmlFor='copy-trading-source-token'>
                            <span>
                                <Localize i18n_default_text='Source trader API token' />
                            </span>
                            <input
                                id='copy-trading-source-token'
                                type='password'
                                autoComplete='new-password'
                                spellCheck={false}
                                value={traderToken}
                                onChange={event => setTraderToken(event.target.value)}
                                disabled={!isListReady || hasReachedLimit || isAdding}
                                placeholder='Paste a token shared by the source trader'
                                aria-describedby='copy-trading-token-help'
                            />
                        </label>
                        <p id='copy-trading-token-help' className='copy-trading-panel__help'>
                            <Localize i18n_default_text='Use only a token shared by the source trader, never your own account token. It is sent to Deriv and not saved in browser or app storage.' />
                        </p>

                        <label className='copy-trading-panel__field' htmlFor='copy-trading-max-stake'>
                            <span>
                                <Localize i18n_default_text='Maximum stake per copied trade' /> ({currency || 'USD'})
                            </span>
                            <input
                                id='copy-trading-max-stake'
                                type='number'
                                inputMode='decimal'
                                min='0.01'
                                step='0.01'
                                value={maxStake}
                                onChange={event => setMaxStake(event.target.value)}
                                disabled={!isListReady || hasReachedLimit || isAdding}
                            />
                        </label>
                        <p className='copy-trading-panel__help'>
                            <Localize i18n_default_text='This is a maximum stake cap, not a fixed stake or a daily loss limit.' />
                        </p>

                        <button
                            className='copy-trading-panel__primary-button'
                            type='submit'
                            disabled={!isListReady || hasReachedLimit || isAdding || !traderToken.trim()}
                        >
                            {renderStartButtonLabel()}
                        </button>
                    </form>

                    <div className='copy-trading-panel__connections'>
                        <div className='copy-trading-panel__section-heading'>
                            <h3>
                                <Localize i18n_default_text='Connected traders' />
                            </h3>
                            <button
                                className='copy-trading-panel__refresh-button'
                                type='button'
                                onClick={() => copyTradingQuery.refetch()}
                                disabled={copyTradingQuery.isFetching}
                            >
                                <Localize i18n_default_text='Refresh' />
                            </button>
                        </div>

                        {renderConnectedTraders()}
                    </div>
                </>
            )}

            {feedback && (
                <p
                    className={`copy-trading-panel__feedback copy-trading-panel__feedback--${feedback.type}`}
                    role={feedback.type === 'error' ? 'alert' : 'status'}
                >
                    {feedback.message}
                </p>
            )}
        </section>
    );
};

export default observer(CopyTradingPanel);
