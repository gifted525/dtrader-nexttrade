import { useState } from 'react';

import { useStore } from '@deriv/stores';
import { Localize } from '@deriv-com/translations';

import { TradeChart } from '../Chart';

import CopyTradingPanel from './copy-trading-panel';

import './chart-view-switcher.scss';

type TTradeView = 'chart' | 'copy-trading';

const ChartViewSwitcher = () => {
    const { ui } = useStore();
    const [activeView, setActiveView] = useState<TTradeView>('chart');

    return (
        <div
            className={`trade-chart-switcher ${ui.is_dark_mode_on ? 'trade-chart-switcher--dark' : 'trade-chart-switcher--light'}`}
        >
            <div className='trade-chart-switcher__controls' role='group' aria-label='Trade view'>
                <button
                    className='trade-chart-switcher__button'
                    type='button'
                    aria-pressed={activeView === 'chart'}
                    onClick={() => setActiveView('chart')}
                >
                    <Localize i18n_default_text='Chart' />
                </button>
                <button
                    className='trade-chart-switcher__button'
                    type='button'
                    aria-pressed={activeView === 'copy-trading'}
                    onClick={() => setActiveView('copy-trading')}
                >
                    <Localize i18n_default_text='Copy trading' />
                </button>
            </div>
            <div className='trade-chart-switcher__content'>
                {activeView === 'chart' ? <TradeChart /> : <CopyTradingPanel />}
            </div>
        </div>
    );
};

export default ChartViewSwitcher;
