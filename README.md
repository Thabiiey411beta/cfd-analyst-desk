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
| Pine Scripts | Five Pine Script v6 indicators with copy buttons + "Add to chart" (copies the script and opens TradingView's Pine Editor — one paste puts it on the live chart) |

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
4. **CFD Unified Webhook** (`cfd-unified-webhook.pine`)
   All four pillars in one script: trend (Supertrend + EMA 200 + HTF
   Supertrend bias), structure (confirmed BOS / CHoCH), liquidity (sweeps +
   volume), trigger (ATR trailing stop). Fires only at 4/4 confluence on a
   confirmed bar, and one `alert()` call sends one JSON payload — all
   `alert()` calls in a script count as a single TradingView alert.

5. **Market Rhythm [Thomas]** (`market-rhythm-thomas.pine`)
   Not ours — by Thomas-Sterling, MPL-2.0 open-source, fetched read-only
   from the Pine Editor at https://www.tradingview.com/script/U76wds1R-Market-Rhythm-Thomas/
   Range high/low (prior bars), confirmed breakout, retest (0.30× ATR,
   15-bar wait, close in the breakout direction), BUY/SELL signals, fixed
   Entry + TP1/TP2/TP3, 2×8 dashboard (EMA 50/200 trend, market phase,
   current price, entry, targets). Default levels are gold prices
   (3620 / 3650 / 3690 / 3720) — change them per symbol.

### Webhook automation (script 4)

1. Add the script to your chart, then **Alt+A** → Condition →
   **"Any alert() function call"**. Frequency: **Once Per Bar Close**.
2. Notifications tab → **Webhook URL** → paste your bridge URL. Test first
   with https://webhook.site, then a paper-trading bridge — never straight
   to live.
3. The alert sends JSON like this:
   ```json
   {"event":"CFD_DESK_SIGNAL","ticker":"BINANCE:SOLUSDT","side":"LONG","price":142.35,"sl":140.12,"tp1":144.58,"tp2":146.81,"atr":1.49,"tf":"5","time":"2026-12-02 00:45","score":4}
   ```
   SL = 1.5× ATR, TP1 = 1.5× ATR, TP2 = 3× ATR (tunable in the script).
4. **Testing checklist:** Day 1 — code on the chart, check markers match
   the dashboard. Days 2–3 — point the webhook at an inspector and confirm
   every JSON field parses inside TradingView's ~3s timeout. Days 4–7 —
   forward-test on 1m–5m live data for a full week, compare webhook
   timestamps against chart markers, then decide about capital.

Facts that shape this setup (verified in TradingView's own alert docs):
- `alert()` messages are built from script values with `str.format` — they
  do **not** process `{{ticker}}` placeholders (those work in
  `alertcondition()` messages and the alert dialog's Message field instead).
- All `alert()` calls in one script = **one** alert slot. `alertcondition()`
  calls each count separately and add to the plot count — that is why this
  script uses `alert()` only.
- TradingView halts alerts if more than 15 fire within 3 minutes.
- Editing a script does **not** update an existing alert (alerts snapshot
  the script). Delete and recreate the alert after any change.
- Alerts expire (Plus plans: 60 days) — renew them or trades silently stop.
- The native no-code multi-condition builder needs Plus/Premium and caps at
  5 AND-only conditions; the Pine route works on any plan within your
  plan's active-alert count.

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
pine/cfd-unified-webhook.pine
pine/market-rhythm-thomas.pine
RESEARCH.md                 what was researched before building, and why
```

## Risk warning

CFDs are leveraged products and can result in losses exceeding deposits.
This desk is an educational analysis tool. Nothing here is financial advice,
a recommendation, or a signal to trade. Indicators are lagging and describe
what price has done — they do not predict it.
