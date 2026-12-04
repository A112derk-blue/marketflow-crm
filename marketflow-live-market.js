
(function () {
  "use strict";

  const API = "https://data-api.binance.vision/api/v3/ticker/24hr";

  const assets = [
    { symbol: "BTCUSDT", name: "Bitcoin", ticker: "BTC" },
    { symbol: "ETHUSDT", name: "Ethereum", ticker: "ETH" },
    { symbol: "BNBUSDT", name: "BNB", ticker: "BNB" },
    { symbol: "SOLUSDT", name: "Solana", ticker: "SOL" },
    { symbol: "XRPUSDT", name: "XRP", ticker: "XRP" },
    { symbol: "TRXUSDT", name: "TRON", ticker: "TRX" },
    { symbol: "DOGEUSDT", name: "Dogecoin", ticker: "DOGE" },
    { symbol: "ADAUSDT", name: "Cardano", ticker: "ADA" },
    { symbol: "LINKUSDT", name: "Chainlink", ticker: "LINK" },
    { symbol: "AVAXUSDT", name: "Avalanche", ticker: "AVAX" },
    { symbol: "LTCUSDT", name: "Litecoin", ticker: "LTC" },
    { symbol: "BCHUSDT", name: "Bitcoin Cash", ticker: "BCH" },
    { symbol: "DOTUSDT", name: "Polkadot", ticker: "DOT" },
    { symbol: "UNIUSDT", name: "Uniswap", ticker: "UNI" },
    { symbol: "ATOMUSDT", name: "Cosmos", ticker: "ATOM" }
  ];

  let timer = null;
  let loading = false;
  let lastData = [];

  function money(value) {
    const n = Number(value);

    if (!Number.isFinite(n)) return "—";

    return "$" + n.toLocaleString("en-US", {
      minimumFractionDigits: n < 1 ? 4 : 2,
      maximumFractionDigits: n < 1 ? 6 : 2
    });
  }

  function compact(value) {
    return "$" + Number(value || 0).toLocaleString("en-US", {
      notation: "compact",
      maximumFractionDigits: 2
    });
  }

  function movement(value) {
    const change = Number(value || 0);

    if (change > 0) {
      return {
        symbol: "▲",
        sign: "+",
        className: "mf-market-up"
      };
    }

    if (change < 0) {
      return {
        symbol: "▼",
        sign: "",
        className: "mf-market-down"
      };
    }

    return {
      symbol: "●",
      sign: "",
      className: "mf-market-neutral"
    };
  }

  function injectStyles() {
    if (document.getElementById("mf-live-market-css")) return;

    const style = document.createElement("style");
    style.id = "mf-live-market-css";

    style.textContent = `
      .mf-market {
        background:var(--mfe-surface,#12101b);
        border:1px solid var(--mfe-line-strong,rgba(196,181,253,.22));
        border-radius:18px;
        padding:20px;
        margin:22px 0;
        color:var(--mfe-text,#f7f5fc);
        box-shadow:0 12px 34px rgba(0,0,0,.16);
      }

      .mf-market-head {
        display:flex;
        justify-content:space-between;
        align-items:center;
        gap:12px;
        flex-wrap:wrap;
        margin-bottom:18px;
      }

      .mf-market-head h2 {
        font-size:19px;
        margin:0 0 6px;
        letter-spacing:-.4px;
      }

      .mf-market-muted {
        color:var(--mfe-muted,#aaa4b8);
        font-size:12px;
        margin-bottom:5px;
      }

      .mf-market-status {
        color:var(--mfe-success,#43c99a);
        font-size:11px;
      }

      .mf-market-refresh {
        background:linear-gradient(135deg,#8b5cf6,#7041d5);
        color:#fff;
        border:0;
        border-radius:9px;
        padding:10px 14px;
        font-weight:700;
        cursor:pointer;
      }

      .mf-market-refresh:disabled {
        opacity:.6;
        cursor:wait;
      }

      .mf-market-cards {
        display:grid;
        grid-template-columns:repeat(3,minmax(0,1fr));
        gap:12px;
        margin-bottom:18px;
      }

      .mf-market-card {
        background:var(--mfe-surface-2,#181522);
        border:1px solid var(--mfe-line,rgba(196,181,253,.12));
        border-radius:13px;
        padding:15px;
        min-width:0;
        transition:border-color .2s,transform .2s;
      }

      .mf-market-card:hover {
        border-color:rgba(167,139,250,.45);
        transform:translateY(-2px);
      }

      .mf-market-card strong {
        display:block;
        font-size:21px;
        margin:9px 0 7px;
        overflow-wrap:anywhere;
      }

      .mf-market-card small {
        color:var(--mfe-muted,#aaa4b8);
        font-size:11px;
      }

      .mf-market-card-change {
        display:inline-flex;
        align-items:center;
        gap:5px;
        font-size:11px;
        font-weight:750;
        margin-bottom:7px;
      }

      .mf-market-search {
        width:100%;
        max-width:360px;
        box-sizing:border-box;
        background:var(--mfe-surface-2,#181522);
        color:var(--mfe-text,#f7f5fc);
        border:1px solid var(--mfe-line-strong,rgba(196,181,253,.22));
        border-radius:9px;
        padding:12px;
        outline:none;
      }

      .mf-market-search:focus {
        border-color:var(--mfe-purple-soft,#a78bfa);
      }

      .mf-market-table-wrap {
        width:100%;
        overflow-x:auto;
        -webkit-overflow-scrolling:touch;
      }

      .mf-market-table {
        width:100%;
        border-collapse:collapse;
        min-width:540px;
      }

      .mf-market-table th {
        text-align:right;
        color:var(--mfe-muted,#aaa4b8);
        font-size:10px;
        font-weight:700;
        padding:13px 10px;
        border-bottom:1px solid var(--mfe-line,rgba(196,181,253,.12));
        white-space:nowrap;
      }

      .mf-market-table th:first-child,
      .mf-market-table td:first-child {
        text-align:left;
      }

      .mf-market-table td {
        text-align:right;
        padding:14px 10px;
        border-bottom:1px solid var(--mfe-line,rgba(196,181,253,.12));
        font-size:12px;
        white-space:nowrap;
      }

      .mf-market-table tbody tr:hover {
        background:rgba(167,139,250,.045);
      }

      .mf-market-coin {
        display:block;
        font-weight:750;
      }

      .mf-market-coin small {
        display:block;
        color:var(--mfe-muted,#aaa4b8);
        font-weight:500;
        margin-top:3px;
      }

      .mf-market-up {
        color:var(--mfe-success,#43c99a);
      }

      .mf-market-down {
        color:var(--mfe-danger,#fb7185);
      }

      .mf-market-neutral {
        color:var(--mfe-muted,#aaa4b8);
      }

      .mf-market-change {
        display:inline-flex;
        align-items:center;
        justify-content:center;
        gap:4px;
        padding:5px 8px;
        border-radius:7px;
        font-size:11px;
        font-weight:750;
      }

      .mf-market-change.mf-market-up {
        background:rgba(67,201,154,.11);
      }

      .mf-market-change.mf-market-down {
        background:rgba(251,113,133,.11);
      }

      .mf-market-change.mf-market-neutral {
        background:rgba(170,164,184,.10);
      }

      .mf-market-empty {
        padding:22px;
        text-align:center;
        color:var(--mfe-muted,#aaa4b8);
      }

      .mf-market-foot {
        margin-top:13px;
        color:var(--mfe-muted,#aaa4b8);
        font-size:10px;
      }

      @media(max-width:600px) {
        .mf-market {
          padding:13px;
          border-radius:14px;
        }

        .mf-market-head h2 {
          font-size:17px;
        }

        .mf-market-cards {
          gap:7px;
        }

        .mf-market-card {
          padding:10px 8px;
          border-radius:10px;
        }

        .mf-market-card strong {
          font-size:14px;
          margin:8px 0 6px;
        }

        .mf-market-card small {
          font-size:9px;
        }

        .mf-market-card-change {
          font-size:9px;
        }

        .mf-market-table {
          min-width:0;
        }

        .mf-market-table th,
        .mf-market-table td {
          padding:11px 5px;
          font-size:10px;
        }

        .mf-market-table th:nth-child(4),
        .mf-market-table td:nth-child(4) {
          display:none;
        }

        .mf-market-change {
          padding:4px 5px;
          font-size:9px;
        }

        .mf-market-refresh {
          padding:9px 11px;
          font-size:11px;
        }
      }

      @media(max-width:350px) {
        .mf-market-card strong {
          font-size:12px;
        }

        .mf-market-table th,
        .mf-market-table td {
          font-size:9px;
          padding:9px 3px;
        }
      }
    `;

    document.head.appendChild(style);
  }

  function renderRows() {
    const body = document.getElementById("mfMarketRows");

    if (!body) return;

    const search = (
      document.getElementById("mfMarketSearch")?.value || ""
    ).trim().toLowerCase();

    const filtered = lastData.filter(asset =>
      asset.name.toLowerCase().includes(search) ||
      asset.ticker.toLowerCase().includes(search)
    );

    if (!filtered.length) {
      body.innerHTML =
        '<tr><td colspan="4" class="mf-market-empty">No matching assets found.</td></tr>';
      return;
    }

    body.innerHTML = filtered.map(asset => {
      const change = Number(asset.change);
      const trend = movement(change);

      return `
        <tr>
          <td>
            <span class="mf-market-coin">
              ${asset.name}
              <small>${asset.ticker}</small>
            </span>
          </td>

          <td>${money(asset.price)}</td>

          <td>
            <span class="mf-market-change ${trend.className}">
              ${trend.symbol}
              ${trend.sign}${change.toFixed(2)}%
            </span>
          </td>

          <td>${compact(asset.volume)}</td>
        </tr>
      `;
    }).join("");
  }

  function updateCards() {
    const cardMap = [
      ["BTC", "mfMarketBTC"],
      ["ETH", "mfMarketETH"],
      ["TRX", "mfMarketTRX"]
    ];

    cardMap.forEach(([ticker, id]) => {
      const asset = lastData.find(item => item.ticker === ticker);
      const priceElement = document.getElementById(id);

      if (!priceElement || !asset) return;

      priceElement.textContent = money(asset.price);

      let changeElement = document.getElementById(id + "Change");

      if (!changeElement) {
        changeElement = document.createElement("div");
        changeElement.id = id + "Change";
        changeElement.className = "mf-market-card-change";

        priceElement.insertAdjacentElement("afterend", changeElement);
      }

      const change = Number(asset.change);
      const trend = movement(change);

      changeElement.className =
        "mf-market-card-change " + trend.className;

      changeElement.textContent =
        trend.symbol + " " +
        trend.sign + change.toFixed(2) + "% (24h)";
    });
  }

  async function refresh() {
    if (loading) return;

    const body = document.getElementById("mfMarketRows");

    if (!body) return;

    loading = true;

    const button = document.getElementById("mfMarketRefresh");
    const status = document.getElementById("mfMarketStatus");

    if (button) {
      button.disabled = true;
      button.textContent = "Updating...";
    }

    if (status) {
      status.textContent = "Updating market data...";
    }

    try {
      const symbols = assets.map(asset => asset.symbol);

      const url = API +
        "?symbols=" +
        encodeURIComponent(JSON.stringify(symbols));

      const response = await fetch(url, {
        method: "GET",
        cache: "no-store"
      });

      if (!response.ok) {
        throw new Error(
          "Market data request failed (" + response.status + ")"
        );
      }

      const result = await response.json();

      if (!Array.isArray(result)) {
        throw new Error("Unexpected market data response");
      }

      lastData = assets.map(asset => {
        const row = result.find(
          item => item.symbol === asset.symbol
        );

        if (!row) return null;

        return {
          name: asset.name,
          ticker: asset.ticker,
          price: Number(row.lastPrice),
          change: Number(row.priceChangePercent),
          volume: Number(row.quoteVolume)
        };
      }).filter(item =>
        item &&
        Number.isFinite(item.price) &&
        Number.isFinite(item.change)
      );

      renderRows();
      updateCards();

      const now = new Date().toLocaleTimeString();

      if (status) {
        status.textContent = "● Live data updated at " + now;
      }

    } catch (error) {
      console.error("MarketFlow live market:", error);

      if (status) {
        status.textContent = lastData.length
          ? "Could not refresh. Showing the last successful update."
          : "Market data is temporarily unavailable. Please try again.";
      }

      if (!lastData.length && body) {
        body.innerHTML =
          '<tr><td colspan="4" class="mf-market-empty">Market data is temporarily unavailable.</td></tr>';
      }

    } finally {
      loading = false;

      if (button) {
        button.disabled = false;
        button.textContent = "↻ Refresh";
      }
    }
  }

  function start() {
    injectStyles();

    if (timer) {
      clearInterval(timer);
      timer = null;
    }

    const search = document.getElementById("mfMarketSearch");

    if (search) {
      search.oninput = renderRows;
    }

    const button = document.getElementById("mfMarketRefresh");

    if (button) {
      button.onclick = refresh;
    }

    refresh();

    timer = setInterval(refresh, 60000);
  }

  function stop() {
    if (timer) {
      clearInterval(timer);
    }

    timer = null;
  }

  window.MarketFlowLiveMarket = {
    start,
    stop,
    refresh
  };

})();
