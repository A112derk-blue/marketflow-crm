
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

  function injectStyles() {
    if (document.getElementById("mf-live-market-css")) return;

    const style = document.createElement("style");
    style.id = "mf-live-market-css";
    style.textContent = `
      .mf-market{background:#121215;border:1px solid #303036;
        border-radius:18px;padding:20px;margin:22px 0;color:#f7f7f8}
      .mf-market-head{display:flex;justify-content:space-between;
        align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:18px}
      .mf-market-head h2{font-size:19px;margin:0 0 5px}
      .mf-market-muted{color:#9999a3;font-size:12px}
      .mf-market-status{color:#36c98b;font-size:12px}
      .mf-market-refresh{background:#ff7200;color:#fff;border:0;
        border-radius:9px;padding:10px 14px;font-weight:700}
      .mf-market-refresh:disabled{opacity:.6}
      .mf-market-cards{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));
        gap:12px;margin-bottom:18px}
      .mf-market-card{background:#19191d;border:1px solid #303036;
        border-radius:13px;padding:14px;min-width:0}
      .mf-market-card strong{display:block;font-size:20px;margin:8px 0}
      .mf-market-card small{color:#9999a3}
      .mf-market-search{width:100%;max-width:320px;background:#19191d;
        color:#fff;border:1px solid #38383f;border-radius:9px;
        padding:11px 12px;outline:none}
      .mf-market-table-wrap{overflow-x:auto}
      .mf-market-table{width:100%;border-collapse:collapse;min-width:570px}
      .mf-market-table th{text-align:right;color:#9999a3;font-size:11px;
        font-weight:600;padding:12px 10px;border-bottom:1px solid #303036}
      .mf-market-table th:first-child,.mf-market-table td:first-child{text-align:left}
      .mf-market-table td{text-align:right;padding:13px 10px;
        border-bottom:1px solid #29292e;font-size:13px;white-space:nowrap}
      .mf-market-coin{font-weight:700}
      .mf-market-coin small{display:block;color:#9999a3;font-weight:400;margin-top:3px}
      .mf-market-up{color:#36c98b}
      .mf-market-down{color:#ff6875}
      .mf-market-empty{padding:22px;text-align:center;color:#9999a3}
      .mf-market-foot{margin-top:13px;color:#9999a3;font-size:11px}
      @media(max-width:600px){
        .mf-market{padding:14px}
        .mf-market-cards{grid-template-columns:1fr}
        .mf-market-card strong{font-size:18px}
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
      const changeClass = change >= 0 ? "mf-market-up" : "mf-market-down";
      const sign = change > 0 ? "+" : "";

      return `
        <tr>
          <td>
            <span class="mf-market-coin">${asset.name}</span>
            <small>${asset.ticker}</small>
          </td>
          <td>${money(asset.price)}</td>
          <td class="${changeClass}">${sign}${change.toFixed(2)}%</td>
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
      const el = document.getElementById(id);
      if (el && asset) el.textContent = money(asset.price);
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
    if (status) status.textContent = "Updating market data...";

    try {
      const symbols = assets.map(asset => asset.symbol);
      const url = API + "?symbols=" + encodeURIComponent(JSON.stringify(symbols));

      const response = await fetch(url, {
        method: "GET",
        cache: "no-store"
      });

      if (!response.ok) {
        throw new Error("Market data request failed (" + response.status + ")");
      }

      const result = await response.json();

      if (!Array.isArray(result)) {
        throw new Error("Unexpected market data response");
      }

      lastData = assets.map(asset => {
        const row = result.find(item => item.symbol === asset.symbol);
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
      if (status) status.textContent = "● Live data updated at " + now;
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

    if (timer) clearInterval(timer);

    const search = document.getElementById("mfMarketSearch");
    if (search) search.addEventListener("input", renderRows);

    const button = document.getElementById("mfMarketRefresh");
    if (button) button.addEventListener("click", refresh);

    refresh();
    timer = setInterval(refresh, 60000);
  }

  function stop() {
    if (timer) clearInterval(timer);
    timer = null;
  }

  window.MarketFlowLiveMarket = { start, stop, refresh };
})();
