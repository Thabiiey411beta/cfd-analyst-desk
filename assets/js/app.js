/* CFD Analyst Desk — app logic
   - Symbol switching (TradingView Web Component chart + legacy TA / Symbol Info widgets)
   - SAST clock + session badges
   - Market news: InstNews free API (no key) with Google News RSS fallback
   - Pine Script loader + copy buttons
*/
(function () {
  "use strict";

  /* ------------------------------------------------------------------ */
  /* Instruments                                                         */
  /* ------------------------------------------------------------------ */
  var SYMBOLS = [
    { label: "XAUUSD", name: "Gold — XAUUSD", tv: "OANDA:XAUUSD", tickers: "XAU" },
    { label: "EURUSD", name: "Euro / US Dollar", tv: "FX:EURUSD", tickers: "EURUSD" },
    { label: "GBPUSD", name: "Pound / US Dollar", tv: "FX:GBPUSD", tickers: "GBPUSD" },
    { label: "USDJPY", name: "US Dollar / Yen", tv: "FX:USDJPY", tickers: "USDJPY" },
    { label: "US30", name: "US 30 — Dow Jones", tv: "TVC:DJI", tickers: "DJI" },
    { label: "NAS100", name: "NAS 100 — Nasdaq", tv: "NASDAQ:NDX", tickers: "NDX" },
    { label: "SPX500", name: "SPX 500 — S&P 500", tv: "TVC:SPX", tickers: "SPX" },
    { label: "USOIL", name: "US Oil — WTI", tv: "TVC:USOIL", tickers: "USOIL" },
    { label: "BTCUSD", name: "Bitcoin / US Dollar", tv: "BITSTAMP:BTCUSD", tickers: "BTC" },
    { label: "ETHUSD", name: "Ethereum / US Dollar", tv: "BITSTAMP:ETHUSD", tickers: "ETH" },
    { label: "SOLUSD", name: "Solana / US Dollar", tv: "BINANCE:SOLUSDT", tickers: "SOL" },
    { label: "XRPUSD", name: "XRP / US Dollar", tv: "BINANCE:XRPUSDT", tickers: "XRP" },
    { label: "DOGEUSD", name: "Dogecoin / US Dollar", tv: "BINANCE:DOGEUSDT", tickers: "DOGE" },
    { label: "ADAUSD", name: "Cardano / US Dollar", tv: "BINANCE:ADAUSDT", tickers: "ADA" },
    { label: "LINKUSD", name: "Chainlink / US Dollar", tv: "BINANCE:LINKUSDT", tickers: "LINK" },
    { label: "BNBUSD", name: "BNB / US Dollar", tv: "BINANCE:BNBUSDT", tickers: "BNB" },
    { label: "LTCUSD", name: "Litecoin / US Dollar", tv: "BINANCE:LTCUSDT", tickers: "LTC" },
    { label: "AVAXUSD", name: "Avalanche / US Dollar", tv: "BINANCE:AVAXUSDT", tickers: "AVAX" }
  ];
  var current = SYMBOLS[0];

  var chartEl = document.getElementById("tv-chart");
  var chartTitle = document.getElementById("chart-title");

  /* Legacy TradingView widgets are script embeds: to change symbol we
     clear the container and re-inject the script with a new JSON config. */
  function injectWidget(containerId, scriptSrc, config) {
    var container = document.getElementById(containerId);
    if (!container) return;
    container.innerHTML = "";
    var wrap = document.createElement("div");
    wrap.className = "tradingview-widget-container";
    var widget = document.createElement("div");
    widget.className = "tradingview-widget-container__widget";
    wrap.appendChild(widget);
    var script = document.createElement("script");
    script.type = "text/javascript";
    script.async = true;
    script.src = scriptSrc;
    script.textContent = JSON.stringify(config);
    wrap.appendChild(script);
    container.appendChild(wrap);
  }

  function renderSideWidgets() {
    injectWidget("ta-widget",
      "https://s3.tradingview.com/external-embedding/embed-widget-technical-analysis.js",
      {
        symbol: current.tv,
        interval: "1h",
        width: "100%",
        height: 380,
        colorTheme: "dark",
        isTransparent: false,
        locale: "en",
        showIntervalTabs: true
      });
    injectWidget("symbol-info-widget",
      "https://s3.tradingview.com/external-embedding/embed-widget-symbol-info.js",
      {
        symbol: current.tv,
        width: "100%",
        locale: "en",
        colorTheme: "dark",
        isTransparent: false
      });
  }

  function setSymbol(sym) {
    current = sym;
    chartTitle.textContent = sym.name;
    if (chartEl) chartEl.setAttribute("symbol", sym.tv);
    renderSideWidgets();
    document.querySelectorAll("#symbol-buttons button").forEach(function (b) {
      b.classList.toggle("active", b.dataset.tv === sym.tv);
    });
    loadNews(currentNewsTab, sym.tickers);
  }

  /* Symbol buttons */
  var btnWrap = document.getElementById("symbol-buttons");
  SYMBOLS.forEach(function (sym) {
    var b = document.createElement("button");
    b.type = "button";
    b.textContent = sym.label;
    b.dataset.tv = sym.tv;
    if (sym === current) b.classList.add("active");
    b.addEventListener("click", function () { setSymbol(sym); });
    btnWrap.appendChild(b);
  });

  /* Custom symbol */
  document.getElementById("custom-symbol-btn").addEventListener("click", function () {
    var v = document.getElementById("custom-symbol-input").value.trim().toUpperCase();
    if (!v) return;
    var sym = { label: v, name: v, tv: v, tickers: "" };
    setSymbol(sym);
  });
  document.getElementById("custom-symbol-input").addEventListener("keydown", function (e) {
    if (e.key === "Enter") document.getElementById("custom-symbol-btn").click();
  });

  /* Timeframes — the Web Component chart updates live on attribute change */
  document.querySelectorAll("#timeframe-buttons button").forEach(function (b) {
    b.addEventListener("click", function () {
      document.querySelectorAll("#timeframe-buttons button").forEach(function (x) {
        x.classList.remove("active");
      });
      b.classList.add("active");
      if (chartEl) chartEl.setAttribute("interval", b.dataset.tf);
    });
  });

  /* ------------------------------------------------------------------ */
  /* Clock + sessions (SAST)                                             */
  /* ------------------------------------------------------------------ */
  var SESSIONS = [
    { name: "Sydney", open: 1 * 60, close: 7 * 60 },
    { name: "Tokyo", open: 2 * 60, close: 8 * 60 },
    { name: "London", open: 10 * 60, close: 18 * 60 + 30 },
    { name: "New York", open: 16 * 60 + 30, close: 23 * 60 }
  ];

  function tickClock() {
    var now = new Date();
    var fmt = new Intl.DateTimeFormat("en-ZA", {
      timeZone: "Africa/Johannesburg",
      hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false
    });
    var clock = document.getElementById("clock");
    if (clock) clock.textContent = fmt.format(now) + " SAST";

    var parts = new Intl.DateTimeFormat("en-ZA", {
      timeZone: "Africa/Johannesburg",
      hour: "numeric", minute: "numeric", hour12: false
    }).formatToParts(now);
    var h = 0, m = 0;
    parts.forEach(function (p) {
      if (p.type === "hour") h = parseInt(p.value, 10);
      if (p.type === "minute") m = parseInt(p.value, 10);
    });
    var mins = h * 60 + m;
    var box = document.getElementById("sessions");
    if (box) {
      box.innerHTML = "";
      SESSIONS.forEach(function (s) {
        var open = mins >= s.open && mins < s.close;
        var span = document.createElement("span");
        span.className = "session" + (open ? " open" : " closed");
        span.textContent = s.name + (open ? " ● open" : " ○ closed");
        box.appendChild(span);
      });
    }
  }
  tickClock();
  setInterval(tickClock, 1000);

  /* ------------------------------------------------------------------ */
  /* Market news                                                         */
  /* ------------------------------------------------------------------ */
  var NEWS_TABS = {
    "all":      { tickers: "",   google: "forex markets stocks" },
    "forex":    { tickers: "EURUSD,GBPUSD,USDJPY", google: "forex EUR USD GBP" },
    "indices":  { tickers: "SPX,NDX,DJI", google: "stock market indices Dow Nasdaq" },
    "gold-oil": { tickers: "XAU,USOIL",    google: "gold oil price" },
    "crypto":   { tickers: "BTC,ETH,SOL,XRP,DOGE,ADA,LINK,BNB", google: "bitcoin ethereum solana xrp crypto" }
  };
  var currentNewsTab = "all";
  var newsList = document.getElementById("news-list");

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function timeAgo(dateStr) {
    var d = new Date(dateStr);
    if (isNaN(d.getTime())) return "";
    var diff = Date.now() - d.getTime();
    if (diff < 0) diff = 0;
    var mins = Math.floor(diff / 60000);
    if (mins < 1) return "just now";
    if (mins < 60) return mins + "m ago";
    var hrs = Math.floor(mins / 60);
    if (hrs < 24) return hrs + "h ago";
    return Math.floor(hrs / 24) + "d ago";
  }

  function renderNews(items) {
    if (!items || !items.length) {
      newsList.innerHTML = '<p class="news-error">No headlines right now — try the TradingView Top Stories below.</p>';
      return;
    }
    newsList.innerHTML = "";
    items.slice(0, 20).forEach(function (it) {
      var title = it.title || it.headline || "Untitled";
      var url = it.url || it.link || "#";
      var source = it.source || it.source_name || it.publisher || "";
      var when = it.published_at || it.published || it.publishedAt || it.date || it.pubDate || it.time || "";
      var sent = (it.sentiment_label || it.sentiment || "").toLowerCase();
      var row = document.createElement("div");
      row.className = "news-item";
      var sentHtml = "";
      if (sent === "bullish" || sent === "bearish" || sent === "neutral") {
        sentHtml = '<span class="news-sentiment ' + sent + '">' + sent + "</span>";
      }
      row.innerHTML =
        '<span class="news-time">' + esc(timeAgo(when)) + "</span>" +
        '<a href="' + esc(url) + '" target="_blank" rel="noopener">' + esc(title) + "</a>" +
        sentHtml +
        (source ? '<span class="news-source">' + esc(source) + "</span>" : "");
      newsList.appendChild(row);
    });
  }

  function fetchInstNews(tickers) {
    var url = "https://www.instnews.net/api/news?limit=30";
    if (tickers) url += "&tickers=" + encodeURIComponent(tickers);
    return fetch(url).then(function (r) {
      if (!r.ok) throw new Error("instnews HTTP " + r.status);
      return r.json();
    }).then(function (data) {
      var items = Array.isArray(data) ? data : (data.items || data.news || data.results || []);
      if (!items.length) throw new Error("instnews empty");
      return items;
    });
  }

  function fetchGoogleNews(query) {
    var rss = "https://news.google.com/rss/search?q=" + encodeURIComponent(query) +
      "&hl=en&gl=US&ceid=US:en";
    var url = "https://api.rss2json.com/v1/api.json?rss_url=" + encodeURIComponent(rss);
    return fetch(url).then(function (r) {
      if (!r.ok) throw new Error("rss2json HTTP " + r.status);
      return r.json();
    }).then(function (data) {
      var items = (data.items || []).map(function (it) {
        return { title: it.title, url: it.link, source: "Google News", published_at: it.pubDate };
      });
      if (!items.length) throw new Error("google news empty");
      return items;
    });
  }

  function loadNews(tab, symbolTickers) {
    currentNewsTab = tab;
    var cfg = NEWS_TABS[tab] || NEWS_TABS.all;
    var tickers = symbolTickers || cfg.tickers;
    newsList.innerHTML = '<p class="loading">Loading headlines…</p>';
    fetchInstNews(tickers).then(renderNews).catch(function () {
      return fetchGoogleNews(cfg.google).then(renderNews);
    }).catch(function () {
      newsList.innerHTML = '<p class="news-error">News feed is unreachable right now — check the TradingView Top Stories below, or try again in a few minutes.</p>';
    });
  }

  document.querySelectorAll("#news-tabs button").forEach(function (b) {
    b.addEventListener("click", function () {
      document.querySelectorAll("#news-tabs button").forEach(function (x) {
        x.classList.remove("active");
      });
      b.classList.add("active");
      loadNews(b.dataset.news, "");
    });
  });

  loadNews("all", current.tickers);
  setInterval(function () { loadNews(currentNewsTab, ""); }, 5 * 60 * 1000);

  /* ------------------------------------------------------------------ */
  /* Pine Script loader + copy                                           */
  /* ------------------------------------------------------------------ */
  function loadPine() {
    document.querySelectorAll("pre.pine-code[data-pine-src]").forEach(function (pre) {
      fetch(pre.dataset.pineSrc).then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.text();
      }).then(function (text) {
        pre.textContent = text;
      }).catch(function () {
        pre.textContent = "Could not load the script file here (open this page over http, or use the raw file link above).";
      });
    });
  }

  function copyText(text, btn) {
    function done() {
      var old = btn.textContent;
      btn.textContent = "Copied ✓";
      btn.classList.add("copied");
      setTimeout(function () {
        btn.textContent = old;
        btn.classList.remove("copied");
      }, 2000);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(function () {
        fallbackCopy(text, done);
      });
    } else {
      fallbackCopy(text, done);
    }
  }

  function fallbackCopy(text, done) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); } catch (e) { /* ignore */ }
    document.body.removeChild(ta);
    done();
  }

  document.querySelectorAll(".copy-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var src = btn.dataset.pine;
      var pre = btn.closest(".pine-card").querySelector("pre.pine-code");
      if (pre && pre.textContent && pre.textContent.indexOf("Loading") !== 0 &&
          pre.textContent.indexOf("Could not load") !== 0) {
        copyText(pre.textContent, btn);
      } else {
        fetch(src).then(function (r) { return r.text(); }).then(function (text) {
          copyText(text, btn);
        }).catch(function () {
          btn.textContent = "Copy failed — open the raw file link";
        });
      }
    });
  });

  /* Add to chart: TradingView's embedded chart cannot take Pine code
     directly, so this does the closest real thing in one click — copy the
     script and open the Pine Editor, where one paste + "Add to chart"
     puts it on the live chart. */
  var toastEl = document.getElementById("pine-toast");
  var toastTimer = null;
  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove("show"); }, 7000);
  }

  document.querySelectorAll(".add-chart-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var src = btn.dataset.pine;
      var pre = btn.closest(".pine-card").querySelector("pre.pine-code");
      function go(text) {
        copyText(text, btn);
        window.open("https://www.tradingview.com/chart/", "_blank", "noopener");
        showToast("Script copied — in the Pine Editor press Ctrl+V to paste, then click Add to chart.");
      }
      if (pre && pre.textContent && pre.textContent.indexOf("Loading") !== 0 &&
          pre.textContent.indexOf("Could not load") !== 0) {
        go(pre.textContent);
      } else {
        fetch(src).then(function (r) { return r.text(); }).then(go).catch(function () {
          showToast("Could not load the script — open the raw file link and copy it from there.");
        });
      }
    });
  });

  loadPine();
  renderSideWidgets();
})();
