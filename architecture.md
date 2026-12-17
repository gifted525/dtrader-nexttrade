# NEXTTRADE Platform Architecture

This persistent deployment preserves the supplied Rsbuild + React single-page Deriv Bot implementation. The existing product style is retained: a compact trading workspace with NEXTTRADE branding, light/dark theme support, dashboard navigation, Blockly strategy construction, Deriv SmartCharts, tutorials, and execution controls.

The platform is a static frontend build with runtime connections to Deriv OAuth and WebSocket services. The main navigation includes a focused Manual Trading workspace adapted from the supplied DTrader template, positioned after Analysis Tool. It deliberately excludes DTrader’s logo, sign-up, login, and parallel provider/store shell.

Manual Trading reuses `api_base.api` and `useApiBase` from the existing NextTrade bot-skeleton API layer. Live ticks, proposal quotes, and purchases therefore use the same Deriv WebSocket client and account authorization state as Bot Builder and Charts; no second API client or OAuth flow is mounted.

The navigation rail is styled as floating rounded tabs. Active tabs use a purple treatment in dark theme and a Tiffany-blue surface with purple border/accent treatment in light theme.
