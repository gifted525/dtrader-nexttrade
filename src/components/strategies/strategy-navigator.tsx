import React, { useRef } from 'react';
import classNames from 'classnames';
import { Localize } from '@deriv-com/translations';
import './strategy-navigator.scss';

type TabOption = {
    id: number;
    label: string;
    emoji: string;
};

type StrategyNavigatorProps = {
    activeTab?: number;
    visibleTabs?: number[];
    tabOrder?: number[];
    onSelectTab: (tab: number) => void;
    onToggleTab?: (tab: number) => void;
    onReorderTabs?: (sourceTab: number, targetTab: number) => void;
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
    activeTab = 0,
    visibleTabs = tabOptions.map(tab => tab.id),
    tabOrder = tabOptions.map(tab => tab.id),
    onSelectTab,
    onToggleTab,
    onReorderTabs,
    onClose,
    compact = false,
}: StrategyNavigatorProps) => {
    const draggedTab = useRef<number | null>(null);

    return (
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
                    <Localize i18n_default_text='Turn tabs on or off, then drag them to arrange the tab list.' />
                </p>

                <div className='strategy-navigator__section'>
                    <div className='strategy-navigator__section-heading'>
                        <span className='strategy-navigator__section-title'><Localize i18n_default_text='Tab list' /></span>
                        <span className='strategy-navigator__count'>{visibleTabs.length}/{tabOptions.length}</span>
                    </div>
                    <div className='strategy-navigator__tabs'>
                        {tabOrder.map(tabId => {
                            const tab = tabOptions.find(option => option.id === tabId);
                            if (!tab) return null;
                            const isVisible = visibleTabs.includes(tab.id);

                            return (
                                <div
                                    className={classNames('strategy-navigator__tab-row', {
                                        'strategy-navigator__tab-row--active': activeTab === tab.id,
                                        'strategy-navigator__tab-row--hidden': !isVisible,
                                        'strategy-navigator__tab-row--dragging': draggedTab.current === tab.id,
                                    })}
                                    draggable={Boolean(onReorderTabs)}
                                    key={tab.id}
                                    onDragStart={() => {
                                        draggedTab.current = tab.id;
                                    }}
                                    onDragOver={event => event.preventDefault()}
                                    onDrop={() => {
                                        if (draggedTab.current !== null && draggedTab.current !== tab.id) {
                                            onReorderTabs?.(draggedTab.current, tab.id);
                                        }
                                        draggedTab.current = null;
                                    }}
                                    onDragEnd={() => {
                                        draggedTab.current = null;
                                    }}
                                >
                                    <span className='strategy-navigator__drag-handle' aria-hidden='true' title='Drag to reorder'>⠿</span>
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
                                            title={`${isVisible ? 'Hide' : 'Show'} ${tab.label} on the tab border`}
                                            onClick={() => onToggleTab(tab.id)}
                                        >
                                            {isVisible ? 'ON' : 'OFF'}
                                        </button>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>

                <div className='strategy-navigator__section strategy-navigator__saved'>
                    <div className='strategy-navigator__section-heading'>
                        <span className='strategy-navigator__section-title'><Localize i18n_default_text='Strategies' /></span>
                        <span className='strategy-navigator__count'>0</span>
                    </div>
                    <p className='strategy-navigator__empty'>
                        <Localize i18n_default_text='Strategies will appear here later.' />
                    </p>
                </div>
            </div>
        </aside>
    );
};

export default StrategyNavigator;
