# Research notes — CFD Analyst Desk

Researched 2 Dec 2026 before building. Sources are linked in-line.

## 1. TradingView widgets

- **Web Component format (current, Oct 2026).** TradingView moved the
  Advanced Chart, Screener, Economic Calendar and Heatmap to Web Components
  ([What's new for Widgets](https://www.tradingview.com/widget-docs/whats-new)).
  Embed is one module script + one element, and attributes update live:
  ```html
  <script type="module" src="https://widgets.tradingview-widget.com/w/en/tv-advanced-chart.js"></script>
  <tv-advanced-chart symbol="NASDAQ:AAPL" interval="1D"></tv-advanced-chart>
  ```
  Changing `symbol` / `interval` from page code updates the chart in place —
  no reload. That is what the desk's symbol switcher uses.
- **Legacy script embeds still serve** (s3.tradingview.com/external-embedding/
  `embed-widget-*.js` with a JSON config block). They are the proven format
  for Technical Analysis, Symbol Info, Economic Calendar (`embed-widget-events.js`),
  Screener, Market Overview and Ticker Tape, and they can be re-injected with
  a new symbol by clearing the container and re-creating the script tag.
  The desk uses legacy embeds for those widgets and the Web Component for
  the main chart.
- **Top Stories was replaced by News Feed** (Oct 2026, Web Component). The
  legacy timeline embed (`embed-widget-timeline.js`) is kept on the desk as a
  second news source, but the primary news panel does not depend on it.
- **Technical Analysis widget** rates a symbol Strong Sell → Strong Buy from
  oscillators + moving averages, with a new look/stats view in the Oct 2026
  release. Used as the desk's "direction at a glance" panel.

## 2. Pine Script v6 — trend / direction

- `ta.supertrend(factor, atrPeriod)` returns `[line, direction]`, and the
  direction convention is the classic trap: **−1 = bullish (uptrend),
  +1 = bearish (downtrend)**. Multiple v6 guides confirm it, e.g.
  [Horizon Trading — Automate a Supertrend Strategy in Pine v6](https://www.horizontrading.ai/learn/automate-supertrend-strategy-pine-script)
  and [TradersPost — AI Pine Script Moving Average Indicators](https://blog.traderspost.io/article/ai-pine-script-trend-moving-average-indicators).
  The desk's scripts read it the right way round.
- **Confirmed-bar flips:** `barstate.isconfirmed and direction < 0 and direction[1] > 0`
  so flip labels/alerts never repaint mid-bar.
- **Supertrend math:** upper band = (high+low)/2 + factor × ATR, lower band =
  (high+low)/2 − factor × ATR. The multiplier drives sensitivity more than
  the ATR period; defaults 10 / 3.0.
- **Filters used on the desk:** EMA 200 for regime (price above/below) and
  ADX ≥ 20 for "strong" trend, both standard practice for cutting false flips.
- All three scripts are **original code written for this desk** (not copies of
  public scripts), kept short and standard-built-in-only so they compile clean
  in the Pine Editor. Verify by pasting into Pine Editor — it reports any
  error before adding to chart.

## 3. Market news without an API key

- **InstNews free tier** ([instnews.net](https://www.instnews.net/stock-market-news-api)):
  `GET https://www.instnews.net/api/news?tickers=NVDA&limit=5` — no signup, no
  key, 50 items/request, 30 req/min, 7-day history, 44 financial RSS sources,
  ticker filtering, sentiment labels on paid tiers. Best fit for a static
  frontend: direct `fetch()`, normalised JSON, links back to publishers.
- **Fallback:** Google News RSS search
  (`news.google.com/rss/search?q=<terms>&hl=en&gl=US&ceid=US:en`) via the
  rss2json proxy (`api.rss2json.com/v1/api.json?rss_url=…`), also keyless.
- **Also considered:** Finnhub / Alpha Vantage / Twelve Data news (all need a
  key — noted in README as optional upgrades, not wired in); Yahoo Finance
  RSS (CORS-unfriendly from a static page); a self-hosted RSS aggregator
  (overkill for a static desk — the two keyless routes above cover it).
- The desk also embeds TradingView's own news (Symbol Info widget per
  symbol + Top Stories timeline), so headlines survive even if both free
  APIs are down.

## 4. CFD symbols used (TradingView format)

| Desk label | TradingView symbol | Why |
|---|---|---|
| XAUUSD | OANDA:XAUUSD | OANDA CFD feed, the standard gold CFD symbol |
| EURUSD / GBPUSD / USDJPY | FX:EURUSD etc. | TradingView's own forex feed |
| US30 | TVC:DJI | Dow Jones index |
| NAS100 | NASDAQ:NDX | Nasdaq 100 index |
| SPX500 | TVC:SPX | S&P 500 index |
| USOIL | TVC:USOIL | WTI crude |
| BTCUSD / ETHUSD | BITSTAMP:BTCUSD etc. | Spot crypto (no CFD feed on TV) |
| SOL / XRP / DOGE / ADA / LINK / BNB / LTC / AVAX | BINANCE:SOLUSDT etc. | Most liquid USDT pairs; always resolve on TradingView |

The chart allows symbol change, so any TradingView symbol can be typed in.

## 5. What the desk deliberately does NOT do

- No trading, no order buttons, no broker connection, no account login.
- No signals: every "direction" readout is labelled as a summary/indicator,
  and the footer carries a leverage risk warning.
- No API keys in the repo. News works keyless; a key-based provider can be
  added later in `assets/js/app.js` (`fetchInstNews`).
