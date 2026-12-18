// @ts-nocheck — vendored bot code with known upstream type gaps; see AGENTS.md
import React, { lazy, Suspense, useEffect, useState } from 'react';
import classNames from 'classnames';
import { observer } from 'mobx-react-lite';
import { useLocation, useNavigate } from 'react-router';
import ChunkLoader from '@/components/loader/chunk-loader';
import { generateOAuthURL } from '@/components/shared';
import { redirectToOAuthFromUserGesture } from '@/external/deriv-core';
import DesktopWrapper from '@/components/shared_ui/desktop-wrapper';
import Dialog from '@/components/shared_ui/dialog';
import MobileWrapper from '@/components/shared_ui/mobile-wrapper';
import Tabs from '@/components/shared_ui/tabs/tabs';
import TradeTypeConfirmationModal from '@/components/trade-type-confirmation-modal';
import TradingViewModal from '@/components/trading-view-chart/trading-view-modal';
import AnalysisToolModal from '@/components/analysis-tool/analysis-tool-modal';
import AnalysisToolContent from '@/components/analysis-tool/analysis-tool-content';
import { DBOT_TABS, TAB_IDS } from '@/constants/bot-contents';
import { api_base, updateWorkspaceName } from '@/external/bot-skeleton';
import { CONNECTION_STATUS } from '@/external/bot-skeleton/services/api/observables/connection-status-stream';
import { isDbotRTL } from '@/external/bot-skeleton/utils/workspace';
import { useApiBase } from '@/hooks/useApiBase';
import { useStore } from '@/hooks/useStore';
import {
    disableUrlParameterApplication,
    enableUrlParameterApplication,
    setupTradeTypeChangeListener,
} from '@/utils/blockly-url-param-handler';
import {
    checkAndShowTradeTypeModal,
    getModalState,
    handleTradeTypeCancel,
    handleTradeTypeConfirm,
    resetUrlParamProcessing,
    setModalStateChangeCallback,
} from '@/utils/trade-type-modal-handler';
import {
    LabelPairedChartLineCaptionRegularIcon,
    LabelPairedObjectsColumnCaptionRegularIcon,
    LabelPairedPuzzlePieceTwoCaptionBoldIcon,
} from '@deriv/quill-icons/LabelPaired';
import { LegacyGuide1pxIcon } from '@deriv/quill-icons/Legacy';
import { Localize, localize } from '@deriv-com/translations';
import { useDevice } from '@deriv-com/ui';
import RunPanel from '../../components/run-panel';
import ChartModal from '../chart/chart-modal';
import Dashboard from '../dashboard';
import RunStrategy from '../dashboard/run-strategy';
import FreeBots from './free-bots';
import ManualTrading from '../manual-trading/manual-trading';
import CopyTrading from '../copy-trading/copy-trading';
import StrategyNavigator, { tabOptions } from '@/components/strategies/strategy-navigator';
import SocialLinks from '@/components/social-links/social-links';
import './main.scss';

const ChartWrapper = lazy(() => import('../chart/chart-wrapper'));
const Tutorial = lazy(() => import('../tutorials'));

const normalizeTabIds = (candidate: unknown, fallback: number[], requireAll = false) => {
    if (!Array.isArray(candidate)) return fallback;
    const valid = new Set(fallback);
    const unique = candidate.filter((id): id is number => typeof id === 'number' && valid.has(id));
    const deduped = unique.filter((id, index) => unique.indexOf(id) === index);
    const completed = requireAll ? [...deduped, ...fallback.filter(id => !deduped.includes(id))] : deduped;
    return completed.length ? completed : fallback;
};

const AppWrapper = observer(() => {
    const { connectionStatus } = useApiBase();
    const { dashboard, load_modal, run_panel, quick_strategy, summary_card, blockly_store } = useStore();
    const { is_loading } = blockly_store;
    const {
        active_tab,
        active_tour,
        is_chart_modal_visible,
        is_trading_view_modal_visible,
        setActiveTab,
        setWebSocketState,
        setActiveTour,
        setTourDialogVisibility,
    } = dashboard;
    const { dashboard_strategies } = load_modal;
    const {
        is_dialog_open,
        is_drawer_open,
        dialog_options,
        onCancelButtonClick,
        onCloseDialog,
        onOkButtonClick,
        stopBot,
    } = run_panel;
    const { is_open } = quick_strategy;
    const { cancel_button_text, ok_button_text, title, message, dismissable, is_closed_on_cancel } = dialog_options as {
        [key: string]: string;
    };
    const { clear } = summary_card;
    const { DASHBOARD, BOT_BUILDER } = DBOT_TABS;
    const init_render = React.useRef(true);
    const hash = ['dashboard', 'free_bots', 'bot_builder', 'analysis_tool', 'manual_trading', 'chart', 'copy_trading', 'tutorial'];
    const { isDesktop } = useDevice();
    const location = useLocation();
    const navigate = useNavigate();
    const [left_tab_shadow, setLeftTabShadow] = useState<boolean>(false);
    const [right_tab_shadow, setRightTabShadow] = useState<boolean>(false);
    const [is_strategy_page_open, setIsStrategyPageOpen] = useState(false);
    const [is_social_page_open, setIsSocialPageOpen] = useState(false);
    const default_tab_order = tabOptions.map(tab => tab.id);
    const [tab_order, setTabOrder] = useState<number[]>(() => {
        try {
            const saved = JSON.parse(localStorage.getItem('nexttrade:tab-order') || 'null');
            return normalizeTabIds(saved, default_tab_order, true);
        } catch {
            return default_tab_order;
        }
    });
    const [visible_tabs, setVisibleTabs] = useState<number[]>(() => {
        try {
            const saved = JSON.parse(localStorage.getItem('nexttrade:visible-tabs') || 'null');
            return normalizeTabIds(saved, default_tab_order);
        } catch {
            return default_tab_order;
        }
    });

    // Trade type modal state
    const [tradeTypeModalState, setTradeTypeModalState] = useState(getModalState());

    /**
     * Helper function to get modal props with enhanced type safety and clear documentation
     *
     * Props serve distinct purposes:
     * - current_trade_type: Technical identifier for API/internal use (format: "category/type")
     * - current_trade_type_display_name: Human-readable name for UI display
     *
     * This separation ensures proper data flow between technical systems and user interface
     */
    const getTradeTypeModalProps = () => {
        const { tradeTypeData } = tradeTypeModalState;

        return {
            is_visible: tradeTypeModalState.isVisible,
            trade_type_display_name: tradeTypeData?.displayName || '',

            // Technical identifier for internal/API use (e.g., "callput/callput")
            // Used by backend systems and technical integrations
            current_trade_type: tradeTypeData?.currentTradeType
                ? `${tradeTypeData.currentTradeType.tradeTypeCategory}/${tradeTypeData.currentTradeType.tradeType}`
                : 'N/A',

            // Human-readable display name for UI (e.g., "Rise/Fall")
            // Used for user-facing text and modal content
            current_trade_type_display_name: tradeTypeData?.currentTradeTypeDisplayName || 'N/A',

            onConfirm: handleTradeTypeConfirm,
            onCancel: handleTradeTypeCancel,
        };
    };

    // App Builder embeds the bot at /bot/preview — open the bot builder there by
    // default (instead of the dashboard) when no explicit #tab hash is present.
    const is_preview_mode = window.location.pathname.includes('/preview');
    let tab_value: number | string = active_tab;
    const GetHashedValue = (tab: number) => {
        tab_value = location.hash?.split('#')[1];
        if (!tab_value) return is_preview_mode ? BOT_BUILDER : tab;
        return Number(hash.indexOf(String(tab_value)));
    };
    const active_hash_tab = GetHashedValue(active_tab);
    const visible_tab_order = tab_order.filter(tab_id => visible_tabs.includes(tab_id) && default_tab_order.includes(tab_id));

    // Set up modal state change listener
    React.useEffect(() => {
        setModalStateChangeCallback(new_state => {
            setTradeTypeModalState(new_state);
        });
    }, [is_loading]);

    // Reset URL parameter processing when location changes
    React.useEffect(() => {
        resetUrlParamProcessing();
    }, [location.search]);

    React.useEffect(() => {
        const el_dashboard = document.getElementById('id-dbot-dashboard');
        const el_tutorial = document.getElementById('id-tutorials');

        const observer_dashboard = new window.IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setLeftTabShadow(false);
                    return;
                }
                setLeftTabShadow(true);
            },
            {
                root: null,
                threshold: 0.5, // set offset 0.1 means trigger if atleast 10% of element in viewport
            }
        );

        const observer_tutorial = new window.IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setRightTabShadow(false);
                    return;
                }
                setRightTabShadow(true);
            },
            {
                root: null,
                threshold: 0.5, // set offset 0.1 means trigger if atleast 10% of element in viewport
            }
        );
        observer_dashboard.observe(el_dashboard);
        observer_tutorial.observe(el_tutorial);
    });

    React.useEffect(() => {
        if (connectionStatus !== CONNECTION_STATUS.OPENED) {
            const is_bot_running = document.getElementById('db-animation__stop-button') !== null;
            if (is_bot_running) {
                clear();
                stopBot();
                api_base.setIsRunning(false);
                setWebSocketState(false);
            }
        }
    }, [clear, connectionStatus, setWebSocketState, stopBot]);

    // Update tab shadows height to match bot builder height
    const updateTabShadowsHeight = () => {
        const botBuilderEl = document.getElementById('id-bot-builder');
        const leftShadow = document.querySelector('.tabs-shadow--left') as HTMLElement;
        const rightShadow = document.querySelector('.tabs-shadow--right') as HTMLElement;

        if (botBuilderEl && leftShadow && rightShadow) {
            const height = botBuilderEl.offsetHeight;
            leftShadow.style.height = `${height}px`;
            rightShadow.style.height = `${height}px`;
        }
    };

    React.useEffect(() => {
        let pollTimeoutId: ReturnType<typeof setTimeout> | null = null;

        // Handle URL trade type parameters when switching to Bot Builder tab
        if (active_tab === BOT_BUILDER) {
            // Use requestAnimationFrame to ensure Blockly workspace is fully initialized
            requestAnimationFrame(() => {
                // Disable automatic URL parameter application to prevent changes before modal
                disableUrlParameterApplication();

                // Set up listener for manual trade type changes (only once)
                setupTradeTypeChangeListener();

                // Create unified handler for both immediate and delayed execution
                const handleTradeTypeModal = () => {
                    checkAndShowTradeTypeModal(
                        // onConfirm: Changes are now handled by the modal component
                        () => {
                            // Re-enable URL parameter application for future parameters
                            enableUrlParameterApplication();
                        },
                        // onCancel: URL parameter removal is now handled by the modal component
                        () => {}
                    );
                };

                // Wait for Blockly to finish loading before checking for URL parameters
                if (!blockly_store.is_loading) {
                    // Blockly is loaded, but add longer delay to ensure workspace is fully initialized
                    // and trade type fields are populated
                    setTimeout(() => {
                        handleTradeTypeModal();
                    }, 500);
                } else {
                    // Blockly is still loading, wait for it to finish with optimized polling
                    let pollAttempts = 0;
                    const maxPollAttempts = 10; // Maximum 5 seconds (10 * 500ms) - optimized performance

                    const checkBlocklyLoaded = () => {
                        if (!blockly_store.is_loading) {
                            handleTradeTypeModal();
                            return; // Exit polling once loaded
                        }

                        if (pollAttempts < maxPollAttempts) {
                            pollAttempts++;
                            // Use 500ms intervals for better performance (5x improvement from 100ms)
                            pollTimeoutId = setTimeout(checkBlocklyLoaded, 500);
                        } else {
                            console.warn(
                                'Blockly loading timeout after 5 seconds - proceeding without URL parameter check'
                            );
                        }
                    };

                    checkBlocklyLoaded();
                }
            });
        }

        // Cleanup function to prevent memory leaks
        return () => {
            if (pollTimeoutId) {
                clearTimeout(pollTimeoutId);
                pollTimeoutId = null;
            }
        };
    }, [active_tab, is_loading]);

    React.useEffect(() => {
        // Run on mount and when active tab changes
        updateTabShadowsHeight();

        if (is_open) {
            setTourDialogVisibility(false);
        }
        if (init_render.current) {
            setActiveTab(Number(active_hash_tab));
            if (!isDesktop) handleTabChange(Number(active_hash_tab));
            init_render.current = false;
        } else {
            // Preserve URL parameters when navigating
            const currentSearch = window.location.search;
            navigate(`${currentSearch}#${hash[active_tab] || hash[0]}`);
        }
        if (active_tour !== '') {
            setActiveTour('');
        }

        // Prevent scrolling when tutorial tab is active (only on mobile)
        const mainElement = document.querySelector('.main__container');
        if (active_tab === DBOT_TABS.TUTORIAL && !isDesktop) {
            document.body.style.overflow = 'hidden';
            if (mainElement instanceof HTMLElement) {
                mainElement.classList.add('no-scroll');
            }
        } else {
            document.body.style.overflow = '';
            if (mainElement instanceof HTMLElement) {
                mainElement.classList.remove('no-scroll');
            }
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [active_tab]);

    React.useEffect(() => {
        const trashcan_init_id = setTimeout(() => {
            if (active_tab === BOT_BUILDER && Blockly?.derivWorkspace?.trashcan) {
                const trashcanY = window.innerHeight - 250;
                let trashcanX;
                if (is_drawer_open) {
                    trashcanX = isDbotRTL() ? 380 : window.innerWidth - 460;
                } else {
                    trashcanX = isDbotRTL() ? 20 : window.innerWidth - 100;
                }
                Blockly?.derivWorkspace?.trashcan?.setTrashcanPosition(trashcanX, trashcanY);
            }
        }, 100);

        return () => {
            clearTimeout(trashcan_init_id); // Clear the timeout on unmount
        };
        //eslint-disable-next-line react-hooks/exhaustive-deps
    }, [active_tab, is_drawer_open]);

    useEffect(() => {
        let timer: ReturnType<typeof setTimeout>;
        if (dashboard_strategies.length > 0) {
            // Needed to pass this to the Callback Queue as on tab changes
            // document title getting override by 'Bot | Deriv' only
            timer = setTimeout(() => {
                updateWorkspaceName();
            });
        }
        return () => {
            if (timer) clearTimeout(timer);
        };
    }, [dashboard_strategies, active_tab]);

    const handleTabChange = React.useCallback(
        (tab_index: number) => {
            setActiveTab(tab_index);
            const el_id = TAB_IDS[tab_index];
            if (el_id) {
                const el_tab = document.getElementById(el_id);
                setTimeout(() => {
                    el_tab?.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
                }, 10);
            }
        },
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [active_tab]
    );

    const handleVisibleTabChange = React.useCallback(
        (tab_position: number) => {
            handleTabChange(visible_tab_order[tab_position] ?? visible_tab_order[0] ?? 0);
        },
        [handleTabChange, visible_tab_order]
    );

    const handleToggleTab = React.useCallback(
        (tab_id: number) => {
            setVisibleTabs(current => {
                if (current.includes(tab_id) && current.length === 1) return current;
                const next_visible_tabs = current.includes(tab_id)
                    ? current.filter(id => id !== tab_id)
                    : [...current, tab_id];
                if (active_tab === tab_id && !next_visible_tabs.includes(tab_id)) {
                    const fallback_tab = tab_order.find(id => next_visible_tabs.includes(id));
                    handleTabChange(fallback_tab ?? DBOT_TABS.DASHBOARD);
                }
                return normalizeTabIds(next_visible_tabs, default_tab_order);
            });
        },
        [active_tab, default_tab_order, handleTabChange, tab_order]
    );

    const handleReorderTabs = React.useCallback((source_tab: number, target_tab: number) => {
        setTabOrder(current_order => {
            const source_index = current_order.indexOf(source_tab);
            const target_index = current_order.indexOf(target_tab);
            if (source_index < 0 || target_index < 0 || source_index === target_index) return current_order;
            const next_order = [...current_order];
            next_order.splice(source_index, 1);
            next_order.splice(target_index, 0, source_tab);
            return next_order;
        });
    }, []);

    React.useEffect(() => {
        const openStrategies = () => setIsStrategyPageOpen(true);
        const openSocials = () => setIsSocialPageOpen(true);
        window.addEventListener('nexttrade:open-strategies', openStrategies);
        window.addEventListener('nexttrade:open-socials', openSocials);
        return () => {
            window.removeEventListener('nexttrade:open-strategies', openStrategies);
            window.removeEventListener('nexttrade:open-socials', openSocials);
        };
    }, []);

    React.useEffect(() => {
        localStorage.setItem('nexttrade:tab-order', JSON.stringify(tab_order));
    }, [tab_order]);

    React.useEffect(() => {
        localStorage.setItem('nexttrade:visible-tabs', JSON.stringify(visible_tabs));
    }, [visible_tabs]);

    const tab_definitions: Record<number, React.ReactElement> = {
        0: (
            <div
                label={
                    <>
                        <LabelPairedObjectsColumnCaptionRegularIcon height='24px' width='24px' fill='var(--text-general)' />
                        <Localize i18n_default_text='🏠 Dashboard' />
                    </>
                }
                id='id-dbot-dashboard'
            >
                <Dashboard handleTabChange={handleTabChange} />
            </div>
        ),
        1: (
            <div label={<Localize i18n_default_text='🤖 Free Bots' />} id='id-free-bots'>
                <FreeBots handleTabChange={handleTabChange} />
            </div>
        ),
        2: (
            <div
                label={
                    <>
                        <LabelPairedPuzzlePieceTwoCaptionBoldIcon height='24px' width='24px' fill='var(--text-general)' />
                        <Localize i18n_default_text='🧩 Bot Builder' />
                    </>
                }
                id='id-bot-builder'
            />
        ),
        3: (
            <div
                label={
                    <>
                        <LabelPairedChartLineCaptionRegularIcon height='24px' width='24px' fill='var(--text-general)' />
                        <Localize i18n_default_text='📊 Analysis Tool' />
                    </>
                }
                id='id-analysis-tool'
            >
                <AnalysisToolContent />
            </div>
        ),
        4: (
            <div label={<Localize i18n_default_text='💹 Manual Trading' />} id='id-manual-trading'>
                <ManualTrading />
            </div>
        ),
        5: (
            <div
                label={
                    <>
                        <LabelPairedChartLineCaptionRegularIcon height='24px' width='24px' fill='var(--text-general)' />
                        <Localize i18n_default_text='📈 Charts' />
                    </>
                }
                id={is_chart_modal_visible || is_trading_view_modal_visible ? 'id-charts--disabled' : 'id-charts'}
            >
                <Suspense fallback={<ChunkLoader message={localize('Please wait, loading chart...')} />}>
                    <ChartWrapper show_digits_stats={false} />
                </Suspense>
            </div>
        ),
        6: (
            <div label={<Localize i18n_default_text='🔁 Copy Trading' />} id='id-copy-trading'>
                <CopyTrading />
            </div>
        ),
        7: (
            <div
                label={
                    <>
                        <LegacyGuide1pxIcon
                            height='16px'
                            width='16px'
                            fill='var(--text-general)'
                            className='icon-general-fill-g-path'
                        />
                        <Localize i18n_default_text='📚 Tutorials' />
                    </>
                }
                id='id-tutorials'
            >
                <div className='tutorials-wrapper'>
                    <Suspense fallback={<ChunkLoader message={localize('Please wait, loading tutorials...')} />}>
                        <Tutorial handleTabChange={handleTabChange} />
                    </Suspense>
                </div>
            </div>
        ),
    };

    // [AI]
    const handleLoginGeneration = async () => {
        const redirected = await redirectToOAuthFromUserGesture(() => generateOAuthURL());
        if (!redirected) console.error('OAuth redirect was not completed');
    };
    // [/AI]
    return (
        <React.Fragment>
            <div className='main'>
                <div
                    className={classNames('main__container', {
                        'main__container--active': active_tour && active_tab === DASHBOARD && !isDesktop,
                    })}
                >
                    <div>
                        {!isDesktop && left_tab_shadow && <span className='tabs-shadow tabs-shadow--left' />}{' '}
                        <Tabs
                            active_index={Math.max(0, visible_tab_order.indexOf(active_tab))}
                            className='main__tabs'
                            has_active_line={false}
                            has_bottom_line={false}
                            onTabItemClick={handleVisibleTabChange}
                            top
                        >
                            {visible_tab_order.map(tab_id => React.cloneElement(tab_definitions[tab_id], { key: tab_id }))}
                        </Tabs>
                        {!isDesktop && (
                            <div className='main__mobile-shortcuts' aria-label='Mobile shortcuts'>
                                <button
                                    type='button'
                                    onClick={() => setIsStrategyPageOpen(true)}
                                    className='main__mobile-shortcut'
                                >
                                    🔗 Tabs
                                </button>
                            </div>
                        )}
                        <button
                            aria-label='Open tab navigator'
                            className='main__tab-navigator-trigger'
                            onClick={() => setIsStrategyPageOpen(true)}
                            title='Open tab navigator'
                            type='button'
                        >
                            🔗
                        </button>
                        {!isDesktop && right_tab_shadow && <span className='tabs-shadow tabs-shadow--right' />}{' '}
                    </div>
                </div>
            </div>
            {is_strategy_page_open && (
                <div className='strategy-navigator__overlay' role='dialog' aria-modal='true' aria-label='Strategies'>
                    <div className='strategy-navigator__overlay-backdrop' onClick={() => setIsStrategyPageOpen(false)} />
                    <div className='strategy-navigator__overlay-content'>
                        <StrategyNavigator
                            activeTab={active_tab}
                            compact
                            onClose={() => setIsStrategyPageOpen(false)}
                            onReorderTabs={handleReorderTabs}
                            onSelectTab={tab => {
                                handleTabChange(tab);
                                setIsStrategyPageOpen(false);
                            }}
                            onToggleTab={handleToggleTab}
                            tabOrder={tab_order}
                            visibleTabs={visible_tabs}
                        />
                    </div>
                </div>
            )}
            {is_social_page_open && (
                <div className='social-links__overlay' role='dialog' aria-modal='true' aria-label='Social platforms'>
                    <div className='social-links__overlay-backdrop' onClick={() => setIsSocialPageOpen(false)} />
                    <div className='social-links__overlay-content'>
                        <SocialLinks compact onClose={() => setIsSocialPageOpen(false)} />
                    </div>
                </div>
            )}
            <DesktopWrapper>
                <div className='main__run-strategy-wrapper'>
                    <RunStrategy />
                    <RunPanel />
                </div>
                <ChartModal />
                <TradingViewModal />
                <AnalysisToolModal />
            </DesktopWrapper>
            <MobileWrapper>{!is_open && <RunPanel />}</MobileWrapper>
            <Dialog
                cancel_button_text={cancel_button_text || localize('Cancel')}
                className='dc-dialog__wrapper--fixed'
                confirm_button_text={ok_button_text || localize('Ok')}
                has_close_icon
                is_mobile_full_width={false}
                is_visible={is_dialog_open}
                onCancel={onCancelButtonClick}
                onClose={onCloseDialog}
                onConfirm={onOkButtonClick || onCloseDialog}
                portal_element_id='modal_root'
                title={title}
                login={handleLoginGeneration}
                dismissable={dismissable} // Prevents closing on outside clicks
                is_closed_on_cancel={is_closed_on_cancel}
            >
                {message}
            </Dialog>

            {/* Trade Type Confirmation Modal */}
            {(() => {
                const modalProps = getTradeTypeModalProps();
                return (
                    <TradeTypeConfirmationModal
                        is_visible={modalProps.is_visible}
                        trade_type_display_name={modalProps.trade_type_display_name}
                        current_trade_type={modalProps.current_trade_type}
                        current_trade_type_display_name={modalProps.current_trade_type_display_name}
                        onConfirm={modalProps.onConfirm}
                        onCancel={modalProps.onCancel}
                    />
                );
            })()}
        </React.Fragment>
    );
});

export default AppWrapper;
