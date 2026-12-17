import React from 'react';
import classNames from 'classnames';
import { Localize } from '@deriv-com/translations';
import './strategy-navigator.scss';

type StrategyItem = {
    id?: string;
    name?: string;
};

type TabOption = {
    id: number;
    label: string;
    emoji: string;
};

type StrategyNavigatorProps = {
    strategies?: StrategyItem[];
    activeTab?: number;
    visibleTabs?: number[];
    tabOrder?: number[];
    onSelectTab: (tab: number) => void;
    onToggleTab?: (tab: number) => void;
    onMoveTab?: (tab: number, direction: -1 | 1) => void;
    onClose?: () => void;
    compact?: boolean;
};

export const tabOptions: TabOption[] = [
    { id: 0, label: 'Dashboard', emoji: '🏠' },
    { id: 1, label: 'Free Bots', emoji: '🤖' },
    { id: 2, label: 'Bot Builder', emoji: '🧩' },
    { id: 3, label: 'Analysis Tool', emoji: '📊' },
    { id: 4, label: 'Manual Trading', emoji: '💹' },
    { id: 5, label: 'Charts', emoji: '📈' },
    { id: 6, label: 'Copy Trading', emoji: '🔁' },
    { id: 7, label: 'Tutorials', emoji: '📚' },
];

const StrategyNavigator = ({
    strategies = [],
    activeTab = 0,
    visibleTabs = tabOptions.map(tab => tab.id),
    tabOrder = tabOptions.map(tab => tab.id),
    onSelectTab,
    onToggleTab,
    onMoveTab,
    onClose,
    compact = false,
}: StrategyNavigatorProps) => (
    <aside
        aria-label='Tab Navigator'
        className={classNames('strategy-navigator', {
            'strategy-navigator--compact': compact,
        })}
    >
        <div className='strategy-navigator__frame'>
            <div className='strategy-navigator__header'>
                <div>
                    <span className='strategy-navigator__eyebrow'>NEXTTRADE</span>
                    <h2><Localize i18n_default_text='🔗 Tab Navigator' /></h2>
                </div>
                {onClose && (
                    <button className='strategy-navigator__close' type='button' aria-label='Close Tab Navigator' onClick={onClose}>
                        ×
                    </button>
                )}
            </div>

            <p className='strategy-navigator__description'>
                <Localize i18n_default_text='Turn tabs on or off, then arrange their order on the tab list.' />
            </p>

            <div className='strategy-navigator__section'>
                <div className='strategy-navigator__section-heading'>
                    <span className='strategy-navigator__section-title'><Localize i18n_default_text='Tab list' /></span>
                    <span className='strategy-navigator__count'>{visibleTabs.length}/{tabOptions.length}</span>
                </div>
                <div className='strategy-navigator__tabs'>
                    {tabOrder.map((tabId, index) => {
                        const tab = tabOptions.find(option => option.id === tabId);
                        if (!tab) return null;
                        const isVisible = visibleTabs.includes(tab.id);

                        return (
                            <div className={classNames('strategy-navigator__tab-row', {
                                'strategy-navigator__tab-row--active': activeTab === tab.id,
                                'strategy-navigator__tab-row--hidden': !isVisible,
                            })} key={tab.id}>
                                <button
                                    className='strategy-navigator__tab'
                                    type='button'
                                    onClick={() => onSelectTab(tab.id)}
                                    disabled={!isVisible}
                                >
                                    <span aria-hidden='true'>{tab.emoji}</span>
                                    {tab.label}
                                </button>
                                {onToggleTab && (
                                    <button
                                        className='strategy-navigator__visibility'
                                        type='button'
                                        aria-label={`${isVisible ? 'Hide' : 'Show'} ${tab.label}`}
                                        aria-pressed={isVisible}
                                        onClick={() => onToggleTab(tab.id)}
                                    >
                                        {isVisible ? '●' : '○'}
                                    </button>
                                )}
                                {onMoveTab && (
                                    <div className='strategy-navigator__move-controls'>
                                        <button
                                            type='button'
                                            aria-label={`Move ${tab.label} up`}
                                            disabled={index === 0}
                                            onClick={() => onMoveTab(tab.id, -1)}
                                        >
                                            ↑
                                        </button>
                                        <button
                                            type='button'
                                            aria-label={`Move ${tab.label} down`}
                                            disabled={index === tabOrder.length - 1}
                                            onClick={() => onMoveTab(tab.id, 1)}
                                        >
                                            ↓
                                        </button>
                                    </div>
                                )}
                            </div>
                        );
                    })}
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
