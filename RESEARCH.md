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

## 6. Webhook automation (script 4)

Verified against TradingView's own
[Alerts FAQ](https://www.tradingview.com/pine-script-docs/faq/alerts/) and
the [multi-condition alerts guide](https://fxnx.com/en/blog/tradingview-multi-condition-alerts-how-set-them-up):

- **`alert()` = one alert.** Every `alert()` call in a script appears as a
  single "Any alert() function call" option and counts as one alert slot,
  however many calls the code has. `alertcondition()` calls each count
  separately and add to the plot count — the unified script uses `alert()`
  only, so four pillars cost one slot.
- **`alert()` does not process `{{placeholders}}`.** Its message is a series
  string built in code (`str.format` + `str.tostring`), so the JSON payload
  is assembled from `syminfo.ticker`, `close`, ATR-derived levels and
  `timeframe.period`. The `{{ticker}}` / `{{close}}` placeholders belong in
  `alertcondition()` messages or the alert dialog's Message field.
- **Once Per Bar Close + `barstate.isconfirmed`.** Both are needed: the
  dialog frequency and the in-code gate. Anything else lets intrabar wicks
  fire "ghost" webhooks that vanish when the candle closes.
- **Frequency halt:** more than 15 alerts within 3 minutes and TradingView
  halts further alerts. The 4/4 confluence gate is what keeps the script
  under that ceiling.
- **Snapshot behaviour:** creating an alert snapshots the script, its inputs
  and the chart. Editing the script does not update the alert — delete and
  recreate it.
- **Expiry:** alerts expire (Plus plans: 60 days). Renew or they stop firing.
- **Native builder limits:** the no-code multi-condition builder needs
  Plus/Premium, caps at 5 conditions, AND-only, no OR logic, no
  cross-symbol checks. The Pine route has none of those limits, but your
  plan's active-alert count still applies.
- **Webhook timeout ~3s:** the receiving bridge must answer fast or the
  delivery fails.
- **Repainting audit applied to script 4:** no `lookahead_on`, no unconfirmed
  zigzag pivots (pivots come from confirmed `ta.pivothigh`/`ta.pivotlow`),
  HTF data via `request.security(..., lookahead=barmerge.lookahead_off)`,
  signals gated by `barstate.isconfirmed`.

Concepts in script 4 (`pine/cfd-unified-webhook.pine`) are inspired by the named community scripts (UT Bot
Alerts — QuantNomad; Supertrend — KivancOzbilgic; Smart Money Concepts —
LuxAlgo; Liquidity Sweep Pro — PROTRADER9; Range Filter — DonovanWall;
Squeeze Momentum — LazyBear). The code is an original implementation, not a
copy of any of them.

## 8. "Add to chart" button (every Pine card)

- Each card has an **Add to chart** button next to Copy script. One click
  copies the script and opens TradingView's chart / Pine Editor in a new
  tab; a toast on the desk says: paste with Ctrl+V, then click Add to
  chart in the editor.
- Honest limit: TradingView's embedded chart widget has no API for loading
  custom Pine code, so no web page can inject a script straight onto the
  live chart — the button does the closest real thing (copy + open editor).
  True one-click adding would need the four original scripts published on
  TradingView (then they appear in the chart's Indicators dialog under
  Favorites). Not done — publishing is public under the account that posts
  it, so it waits on Newton's go-ahead.

## 7. Market Rhythm [Thomas] (script 5, third-party)

- By Thomas-Sterling, published open-source under MPL-2.0 at
  https://www.tradingview.com/script/U76wds1R-Market-Rhythm-Thomas/.
  Fetched read-only from the Pine Editor; nothing was saved or published
  on TradingView. Included with the author's MPL-2.0 header intact, as the
  licence requires. Editor-verified: 557 lines (last code line 555).
- What it does: range high/low of the prior 20 bars, breakout on a
  confirmed close beyond the range (BO triangle markers), retest of the
  broken level within 0.30× ATR with a close back through it in the
  breakout direction on a confirmed bar, setup expiring after 15 bars,
  BUY/SELL retest signals, fixed user-defined Entry + TP1/TP2/TP3 with
  right-side labels, and a 2×8 dashboard — MARKET TREND from EMA 50/200,
  MARKET PHASE (bull/bear breakout / in range), CURRENT PRICE, ENTRY,
  TARGET 1/2/3. Four `alertcondition()` alerts (breakout + retest entry,
  both directions) — each counts as its own alert slot, unlike the
  unified webhook script's single `alert()`.
- Default Entry/TP levels are gold prices (3620 / 3650 / 3690 / 3720).
- Fetch history (why the file header says what it says): the first fetch
  returned a different, shorter copy (~271 lines) that did not match the
  script page's description — no EMA 50/200, no Market Phase, no Entry or
  Target dashboard rows — and was discarded. The copy in the repo was
  verified line by line against the editor and matches the published
  description exactly. One placement fix was needed in the fetched copy:
  the ENTRY / TP1 / TP2 / TP3 blocks of §13 arrived at column 0, outside
  the `if barstate.islast` block, but they use startBar / endBar, which
  are declared inside that block — at column 0 the script would not
  compile ("Undeclared identifier"). They were indented inside the block,
  the only placement where the script compiles and the levels draw. The
  fix is documented in the file's header.
