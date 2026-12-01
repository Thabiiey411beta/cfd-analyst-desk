# CFD Analyst Desk

A free, static CFD analysis desk: live TradingView charts, trend-direction
Pine Script indicators, an economic calendar, a forex screener and market
news. Analysis only — not financial advice, not a signal service, no trading.

**Live demo:** deploy to Vercel or GitHub Pages (see below), or open
`index.html` from any static host.

## What is on the desk

| Panel | What it does |
|---|---|
| Ticker tape | Live prices: gold, EUR/USD, GBP/USD, USD/JPY, US30, NAS100, SPX500, US oil, BTC, ETH, SOL, XRP, DOGE, ADA, LINK, BNB, LTC, AVAX |
| Advanced chart | Full TradingView chart (Web Component, Oct 2026 format). Symbol + timeframe switcher; search any symbol inside the chart |
| Direction — Technical Summary | TradingView buy/sell summary from oscillators + moving averages |
| Symbol Info & News | Key facts + TradingView news for the selected symbol |
| Market Overview | Forex / indices / commodities / crypto watchlists with mini charts |
| Forex Screener | Sortable forex screener (overview, performance, oscillators) |
| Cryptocurrency Market | Sortable crypto screener (overview, performance, oscillators) — BTC, ETH, SOL, XRP, DOGE, ADA, LINK, BNB, LTC, AVAX and more |
| Economic Calendar | High/medium/low impact events, US/EU/UK/JP/AU/CA/CH/CN/ZA |
| Market News | Free InstNews API (44 financial RSS sources, no key) with Google News RSS fallback; tabs for forex, indices, gold & oil, crypto |
| Pine Scripts | Three original Pine Script v6 indicators with copy buttons |

## Pine Script indicators (`pine/`)

1. **CFD Trend Direction Pro** (`trend-direction-pro.pine`)
   Supertrend + EMA 50/200 + ADX. Green/red Supertrend line, background tint
   by trend strength, LONG/SHORT labels on confirmed flips, dashboard table
   (direction, ADX, price vs EMA 200, Supertrend level), LONG/SHORT alerts.
2. **CFD Trend Change Oscillator** (`trend-change-oscillator.pine`)
   MACD histogram zero-cross + RSI side filter. Triangles mark the bar where
   momentum changes direction. Use with #1: direction from #1, timing from #2.
3. **CFD Sessions & ATR Bands** (`cfd-session-volatility.pine`)
   ATR(14) bands around price + London (07:00–16:00 UTC) / New York
   (12:00–21:00 UTC) session shading. Shows when volatility clusters and how
   far price normally travels.

### How to add a script to TradingView

1. Open the chart (here or tradingview.com) → **Pine Editor** at the bottom.
2. **Open → New indicator**, select all template text, delete it.
3. Press **Copy script** on the desk (or copy the `.pine` file) and paste.
4. **Add to chart**. Tune settings with the gear icon.
5. Alerts: right-click chart → **Add alert** → Condition → pick the
   indicator's alert (e.g. "Trend flipped LONG").

Note the Supertrend direction convention these scripts rely on:
`ta.supertrend()` returns direction **−1 = bullish, +1 = bearish**. Reading it
the other way round inverts every signal.

## News sources

- Primary: [InstNews](https://www.instnews.net/stock-market-news-api) free
  tier — `https://www.instnews.net/api/news`, no signup, no key, 50 items per
  request, 30 requests/minute, 7-day history, sentiment labels on Pro only.
- Fallback: Google News RSS via rss2json (no key).
- Also on the page: TradingView Top Stories widget.

## Run it locally

```bash
# any static server works, e.g.
python3 -m http.server 8000
# open http://localhost:8000
```

Opening `index.html` directly from disk (`file://`) works for the
TradingView widgets, but the Pine Script viewer and the news feed use
`fetch()`, which needs http — use the local server above.

## Deploy

- **Vercel:** `vercel` in this folder, or import the repo on vercel.com
  (framework preset: Other, no build step).
- **GitHub Pages:** Settings → Pages → Deploy from branch → `main` → `/ (root)`.

## Files

```
index.html                  the desk
assets/css/style.css        dark theme
assets/js/app.js            symbol switching, clock/sessions, news, pine loader
pine/trend-direction-pro.pine
pine/trend-change-oscillator.pine
pine/cfd-session-volatility.pine
RESEARCH.md                 what was researched before building, and why
```

## Risk warning

CFDs are leveraged products and can result in losses exceeding deposits.
This desk is an educational analysis tool. Nothing here is financial advice,
a recommendation, or a signal to trade. Indicators are lagging and describe
what price has done — they do not predict it.
