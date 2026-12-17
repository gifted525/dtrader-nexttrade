type TTabsTitle = {
    [key: string]: string | number;
};

type TDashboardTabIndex = {
    [key: string]: number;
};

export const tabs_title: TTabsTitle = Object.freeze({
    WORKSPACE: 'Workspace',
    CHART: 'Chart',
});

export const DBOT_TABS: TDashboardTabIndex = Object.freeze({
    DASHBOARD: 0,
    FREE_BOTS: 1,
    BOT_BUILDER: 2,
    ANALYSIS_TOOL: 3,
    MANUAL_TRADING: 4,
    CHART: 5,
    COPY_TRADING: 6,
    TUTORIAL: 7,
});

export const MAX_STRATEGIES = 10;

export const TAB_IDS = [
    'id-dbot-dashboard',
    'id-free-bots',
    'id-bot-builder',
    'id-analysis-tool',
    'id-manual-trading',
    'id-charts',
    'id-copy-trading',
    'id-tutorials',
];

export const DEBOUNCE_INTERVAL_TIME = 500;
