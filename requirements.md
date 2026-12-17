# NEXTTRADE Requirements

- Preserve the supplied NEXTTRADE Deriv Bot Platform implementation and its existing feature set.
- Keep OAuth sign-up/login, dashboard, bot builder, charts, automated execution controls, free bots, analysis tools, tutorials, guides, FAQs, and instructional media.
- Preserve the existing NEXTTRADE branding and responsive light/dark interface.
- Add a Manual Trading tab immediately after Analysis Tool, adapting the supplied DTrader trade surface to the existing NextTrade shell.
- Keep the embedded Manual Trading view focused on market, Rise/Fall, duration, stake, quote, payout, and purchase controls; omit DTrader logo, sign-up, and login controls while preserving platform-wide NextTrade OAuth sign-up/login.
- Use the existing NextTrade/Deriv WebSocket API singleton for Manual Trading, Bot Builder, and Charts rather than introducing a second API or auth provider.
- Present the main navigation as floating rounded tabs with purple active treatment in dark theme and Tiffany-blue/purple active treatment in light theme.
- Host the verified app persistently without changing the product scope.
