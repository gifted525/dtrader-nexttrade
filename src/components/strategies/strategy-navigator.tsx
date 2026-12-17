import React from 'react';
import classNames from 'classnames';
import { Localize } from '@deriv-com/translations';
import './strategy-navigator.scss';

type StrategyItem = {
    id?: string;
    name?: string;
};

type StrategyNavigatorProps = {
    strategies?: StrategyItem[];
    activeTab?: number;
    onSelectTab: (tab: number) => void;
    onClose?: () => void;
    compact?: boolean;
};

const tabOptions = [
    { id: 0, label: 'Dashboard', emoji: '🏠' },
    { id: 2, label: 'Bot Builder', emoji: '🧩' },
    { id: 4, label: 'Manual Trading', emoji: '💹' },
    { id: 5, label: 'Charts', emoji: '📈' },
    { id: 6, label: 'Copy Trading', emoji: '🔁' },
];

const StrategyNavigator = ({
    strategies = [],
    activeTab = 0,
    onSelectTab,
    onClose,
    compact = false,
}: StrategyNavigatorProps) => (
    <aside
        aria-label='Strategies navigator'
        className={classNames('strategy-navigator', {
            'strategy-navigator--compact': compact,
        })}
    >
        <div className='strategy-navigator__frame'>
            <div className='strategy-navigator__header'>
                <div>
                    <span className='strategy-navigator__eyebrow'>NEXTTRADE</span>
                    <h2><Localize i18n_default_text='Strategies' /></h2>
                </div>
                {onClose && (
                    <button className='strategy-navigator__close' type='button' aria-label='Close Strategies' onClick={onClose}>
                        ×
                    </button>
                )}
            </div>

            <p className='strategy-navigator__description'>
                <Localize i18n_default_text='Choose the workspace or strategy view to display.' />
            </p>

            <div className='strategy-navigator__section'>
                <span className='strategy-navigator__section-title'><Localize i18n_default_text='Display on chart' /></span>
                <div className='strategy-navigator__tabs'>
                    {tabOptions.map(tab => (
                        <button
                            className={classNames('strategy-navigator__tab', {
                                'strategy-navigator__tab--active': activeTab === tab.id,
                            })}
                            key={tab.id}
                            type='button'
                            onClick={() => onSelectTab(tab.id)}
                        >
                            <span aria-hidden='true'>{tab.emoji}</span>
                            {tab.label}
                        </button>
                    ))}
                </div>
            </div>

            <div className='strategy-navigator__section strategy-navigator__saved'>
                <div className='strategy-navigator__section-heading'>
                    <span className='strategy-navigator__section-title'><Localize i18n_default_text='Saved strategies' /></span>
                    <span className='strategy-navigator__count'>{strategies.length}</span>
                </div>
                {strategies.length ? (
                    <ul>
                        {strategies.slice(0, 6).map(strategy => (
                            <li key={strategy.id || strategy.name}>
                                <span aria-hidden='true'>◈</span>
                                <span>{strategy.name || 'Untitled strategy'}</span>
                            </li>
                        ))}
                    </ul>
                ) : (
                    <p className='strategy-navigator__empty'>
                        <Localize i18n_default_text='Your saved strategies will appear here.' />
                    </p>
                )}
            </div>
        </div>
    </aside>
);

export default StrategyNavigator;
