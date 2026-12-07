
(function () {
  "use strict";

  const SENTIMENT_API = "https://api.alternative.me/fng/?limit=1";
  const FX_API = "https://api.frankfurter.dev/v2/rate/usd/ngn";
  const GLOBAL_API = "https://api.coinlore.net/api/global/";
  const COINGECKO_FUNCTION = "coingecko-market";

  const tickerMap = {
    bitcoin: "BTC",
    ethereum: "ETH",
    binancecoin: "BNB",
    solana: "SOL",
    ripple: "XRP",
    tron: "TRX",
    dogecoin: "DOGE",
    cardano: "ADA",
    chainlink: "LINK",
    "avalanche-2": "AVAX",
    litecoin: "LTC",
    "bitcoin-cash": "BCH",
    polkadot: "DOT",
    uniswap: "UNI",
    cosmos: "ATOM"
  };

  let timer = null;
  let loading = false;
  let lastData = [];
  let sentimentLastFetch = 0;
  let fxLastFetch = 0;
  let globalLastFetch = 0;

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
      return { symbol: "▲", sign: "+", className: "mf-market-up" };
    }

    if (change < 0) {
      return { symbol: "▼", sign: "", className: "mf-market-down" };
    }

    return { symbol: "●", sign: "", className: "mf-market-neutral" };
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
        display:flex;justify-content:space-between;align-items:center;
        gap:12px;flex-wrap:wrap;margin-bottom:18px;
      }
      .mf-market-head h2 {
        font-size:19px;margin:0 0 6px;letter-spacing:-.4px;
      }
      .mf-market-muted {
        color:var(--mfe-muted,#aaa4b8);font-size:12px;margin-bottom:5px;
      }
      .mf-market-status {
        color:var(--mfe-success,#43c99a);font-size:11px;
        overflow-wrap:anywhere;
      }
      .mf-market-refresh {
        background:linear-gradient(135deg,#8b5cf6,#7041d5);
        color:#fff;border:0;border-radius:9px;padding:10px 14px;
        font-weight:700;cursor:pointer;
      }
      .mf-market-refresh:disabled {opacity:.6;cursor:wait;}
      .mf-market-overview {margin-bottom:20px;}
      .mf-market-overview-title {
        font-size:14px;font-weight:750;margin:0 0 12px;
      }
      .mf-market-overview-grid {
        display:grid;grid-template-columns:repeat(2,minmax(0,1fr));
        gap:11px;
      }
      .mf-market-overview-card {
        background:var(--mfe-surface-2,#181522);
        border:1px solid var(--mfe-line,rgba(196,181,253,.12));
        border-radius:13px;padding:15px;min-width:0;
      }
      .mf-market-overview-label {
        color:var(--mfe-muted,#aaa4b8);font-size:11px;
        display:flex;align-items:center;gap:7px;margin-bottom:10px;
      }
      .mf-market-overview-value {
        font-size:23px;font-weight:800;letter-spacing:-.5px;
        overflow-wrap:anywhere;
      }
      .mf-market-overview-detail {
        color:var(--mfe-muted,#aaa4b8);font-size:10px;
        margin-top:7px;line-height:1.5;
      }
      .mf-market-source {
        color:var(--mfe-muted,#aaa4b8);font-size:10px;margin-top:5px;
      }
      .mf-market-source a {
        color:var(--mfe-purple-soft,#a78bfa);text-decoration:none;
      }
      .mf-market-source a:hover {text-decoration:underline;}
      .mf-market-fear {
        font-size:11px;font-weight:750;padding:4px 8px;
        border-radius:7px;display:inline-block;margin-top:7px;
      }
      .mf-market-cards {
        display:grid;grid-template-columns:repeat(3,minmax(0,1fr));
        gap:12px;margin-bottom:18px;
      }
      .mf-market-card {
        background:var(--mfe-surface-2,#181522);
        border:1px solid var(--mfe-line,rgba(196,181,253,.12));
        border-radius:13px;padding:15px;min-width:0;
        transition:border-color .2s,transform .2s;
      }
      .mf-market-card:hover {
        border-color:rgba(167,139,250,.45);transform:translateY(-2px);
      }
      .mf-market-card strong {
        display:block;font-size:21px;margin:9px 0 7px;
        overflow-wrap:anywhere;
      }
      .mf-market-card small {
        color:var(--mfe-muted,#aaa4b8);font-size:11px;
      }
      .mf-market-card-change {
        display:inline-flex;align-items:center;gap:5px;
        font-size:11px;font-weight:750;margin-bottom:7px;
      }
      .mf-market-search {
        width:100%;max-width:360px;box-sizing:border-box;
        background:var(--mfe-surface-2,#181522);
        color:var(--mfe-text,#f7f5fc);
        border:1px solid var(--mfe-line-strong,rgba(196,181,253,.22));
        border-radius:9px;padding:12px;outline:none;
      }
      .mf-market-search:focus {
        border-color:var(--mfe-purple-soft,#a78bfa);
      }
      .mf-market-table-wrap {
        width:100%;overflow-x:auto;-webkit-overflow-scrolling:touch;
      }
      .mf-market-table {
        width:100%;border-collapse:collapse;min-width:540px;
      }
      .mf-market-table th {
        text-align:right;color:var(--mfe-muted,#aaa4b8);
        font-size:10px;font-weight:700;padding:13px 10px;
        border-bottom:1px solid var(--mfe-line,rgba(196,181,253,.12));
        white-space:nowrap;
      }
      .mf-market-table th:first-child,
      .mf-market-table td:first-child {text-align:left;}
      .mf-market-table td {
        text-align:right;padding:14px 10px;
        border-bottom:1px solid var(--mfe-line,rgba(196,181,253,.12));
        font-size:12px;white-space:nowrap;
      }
      .mf-market-table tbody tr:hover {background:rgba(167,139,250,.045);}
      .mf-market-coin {display:block;font-weight:750;}
      .mf-market-coin small {
        display:block;color:var(--mfe-muted,#aaa4b8);
        font-weight:500;margin-top:3px;
      }
      .mf-market-up {color:var(--mfe-success,#43c99a);}
      .mf-market-down {color:var(--mfe-danger,#fb7185);}
      .mf-market-neutral {color:var(--mfe-muted,#aaa4b8);}
      .mf-market-change {
        display:inline-flex;align-items:center;justify-content:center;
        gap:4px;padding:5px 8px;border-radius:7px;
        font-size:11px;font-weight:750;
      }
      .mf-market-change.mf-market-up {background:rgba(67,201,154,.11);}
      .mf-market-change.mf-market-down {background:rgba(251,113,133,.11);}
      .mf-market-change.mf-market-neutral {background:rgba(170,164,184,.10);}
      .mf-market-empty {
        padding:22px;text-align:center;color:var(--mfe-muted,#aaa4b8);
      }
      .mf-market-foot {
        margin-top:13px;color:var(--mfe-muted,#aaa4b8);font-size:10px;
      }
      @media(max-width:600px) {
        .mf-market {padding:13px;border-radius:14px;}
        .mf-market-head h2 {font-size:17px;}
        .mf-market-overview-grid {gap:7px;}
        .mf-market-overview-card {padding:11px 9px;border-radius:10px;}
        .mf-market-overview-value {font-size:18px;}
        .mf-market-overview-label {font-size:10px;}
        .mf-market-cards {gap:7px;}
        .mf-market-card {padding:10px 8px;border-radius:10px;}
        .mf-market-card strong {font-size:14px;margin:8px 0 6px;}
        .mf-market-card small {font-size:9px;}
        .mf-market-card-change {font-size:9px;}
        .mf-market-table {min-width:0;}
        .mf-market-table th,.mf-market-table td {
          padding:11px 5px;font-size:10px;
        }
        .mf-market-table th:nth-child(4),
        .mf-market-table td:nth-child(4) {display:none;}
        .mf-market-change {padding:4px 5px;font-size:9px;}
        .mf-market-refresh {padding:9px 11px;font-size:11px;}
      }
      @media(max-width:350px) {
        .mf-market-overview-value {font-size:15px;}
        .mf-market-card strong {font-size:12px;}
        .mf-market-table th,.mf-market-table td {
          font-size:9px;padding:9px 3px;
        }
      }
    `;

    document.head.appendChild(style);
  }

  function createOverview() {
    const market = document.querySelector(".mf-market");

    if (!market || document.getElementById("mfMarketOverview")) return;

    const overview = document.createElement("section");
    overview.id = "mfMarketOverview";
    overview.className = "mf-market-overview";

    overview.innerHTML = `
      <h3 class="mf-market-overview-title">Market Overview</h3>

      <div class="mf-market-overview-grid">

        <div class="mf-market-overview-card">
          <div class="mf-market-overview-label">
            <span>💱</span> USD / NGN reference
          </div>
          <div class="mf-market-overview-value" id="mfOverviewFX">
            Loading...
          </div>
          <div class="mf-market-overview-detail" id="mfOverviewFXDate">
            Fetching reference exchange rate
          </div>
          <div class="mf-market-source">
            Source: <a href="https://frankfurter.dev/" target="_blank" rel="noopener">Frankfurter</a>
          </div>
        </div>

        <div class="mf-market-overview-card">
          <div class="mf-market-overview-label">
            <span>🧭</span> Crypto Fear & Greed
          </div>
          <div class="mf-market-overview-value" id="mfOverviewSentiment">
            Loading...
          </div>
          <div id="mfOverviewSentimentLabel" class="mf-market-fear">
            Fetching sentiment
          </div>
          <div class="mf-market-source">
            Data by <a href="https://alternative.me/crypto/fear-and-greed-index/" target="_blank" rel="noopener">Alternative.me</a>
          </div>
        </div>

        <div class="mf-market-overview-card">
          <div class="mf-market-overview-label">
            <span>📊</span> Tracked 24h volume
          </div>
          <div class="mf-market-overview-value" id="mfOverviewVolume">
            Loading...
          </div>
          <div class="mf-market-overview-detail">
            Combined volume of 15 tracked assets
          </div>
        </div>

        <div class="mf-market-overview-card">
          <div class="mf-market-overview-label">
            <span>↗</span> Tracked market direction
          </div>
          <div class="mf-market-overview-value" id="mfOverviewDirection">
            Loading...
          </div>
          <div class="mf-market-overview-detail" id="mfOverviewBreadth">
            Comparing 24-hour movements
          </div>
        </div>

        <div class="mf-market-overview-card">
          <div class="mf-market-overview-label">
            <span>🌍</span> Total crypto market cap
          </div>
          <div class="mf-market-overview-value" id="mfOverviewGlobalCap">
            Loading...
          </div>
          <div class="mf-market-overview-detail" id="mfOverviewGlobalCapChange">
            Global market valuation
          </div>
        </div>

        <div class="mf-market-overview-card">
          <div class="mf-market-overview-label">
            <span>₿</span> Bitcoin dominance
          </div>
          <div class="mf-market-overview-value" id="mfOverviewBTCDominance">
            Loading...
          </div>
          <div class="mf-market-overview-detail">
            Bitcoin share of total crypto market
          </div>
        </div>

        <div class="mf-market-overview-card">
          <div class="mf-market-overview-label">
            <span>📈</span> Global 24h volume
          </div>
          <div class="mf-market-overview-value" id="mfOverviewGlobalVolume">
            Loading...
          </div>
          <div class="mf-market-overview-detail">
            Trading volume across the global crypto market
          </div>
          <div class="mf-market-source">
            Global data by <a href="https://www.coinlore.com/cryptocurrency-data-api" target="_blank" rel="noopener">CoinLore</a>
          </div>
        </div>

      </div>
    `;

    const cards = market.querySelector(".mf-market-cards");

    if (cards) {
      market.insertBefore(overview, cards);
    } else {
      market.appendChild(overview);
    }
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

  function updateTrackedOverview() {
    if (!lastData.length) return;

    const totalVolume = lastData.reduce(
      (sum, asset) => sum + Number(asset.volume || 0),
      0
    );

    const rising = lastData.filter(
      asset => Number(asset.change) > 0
    ).length;

    const falling = lastData.filter(
      asset => Number(asset.change) < 0
    ).length;

    const unchanged = lastData.length - rising - falling;

    const volumeElement = document.getElementById("mfOverviewVolume");
    const directionElement = document.getElementById("mfOverviewDirection");
    const breadthElement = document.getElementById("mfOverviewBreadth");

    if (volumeElement) {
      volumeElement.textContent = compact(totalVolume);
    }

    if (directionElement) {
      if (rising > falling) {
        directionElement.textContent = "Mostly positive";
        directionElement.className =
          "mf-market-overview-value mf-market-up";
      } else if (falling > rising) {
        directionElement.textContent = "Mostly negative";
        directionElement.className =
          "mf-market-overview-value mf-market-down";
      } else {
        directionElement.textContent = "Mixed market";
        directionElement.className =
          "mf-market-overview-value mf-market-neutral";
      }
    }

    if (breadthElement) {
      breadthElement.textContent =
        rising + " rising · " +
        falling + " falling · " +
        unchanged + " unchanged";
    }
  }

  async function refreshSentiment(force) {
    const now = Date.now();
    if (!force && now - sentimentLastFetch < 300000) return;

    try {
      const response = await fetch(SENTIMENT_API, { cache: "no-store" });
      if (!response.ok) throw new Error("Sentiment request failed");

      const result = await response.json();
      const reading = result?.data?.[0];
      if (!reading) throw new Error("No sentiment reading returned");

      const value = Number(reading.value);
      if (!Number.isFinite(value)) throw new Error("Invalid sentiment value");

      const valueElement = document.getElementById("mfOverviewSentiment");
      const labelElement = document.getElementById("mfOverviewSentimentLabel");

      if (valueElement) valueElement.textContent = value + " / 100";

      let label = reading.value_classification || "Unavailable";
      let color = "var(--mfe-muted,#aaa4b8)";
      let background = "rgba(170,164,184,.10)";

      if (value <= 24) {
        color = "#fb7185";
        background = "rgba(251,113,133,.12)";
      } else if (value <= 44) {
        color = "#f59e0b";
        background = "rgba(245,158,11,.12)";
      } else if (value <= 55) {
        color = "#a78bfa";
        background = "rgba(167,139,250,.12)";
      } else if (value <= 74) {
        color = "#43c99a";
        background = "rgba(67,201,154,.12)";
      } else {
        color = "#36c98b";
        background = "rgba(54,201,139,.15)";
      }

      if (labelElement) {
        labelElement.textContent = label;
        labelElement.style.color = color;
        labelElement.style.background = background;
      }

      sentimentLastFetch = now;

    } catch (error) {
      console.warn("MarketFlow sentiment:", error);

      const valueElement = document.getElementById("mfOverviewSentiment");
      const labelElement = document.getElementById("mfOverviewSentimentLabel");

      if (valueElement && valueElement.textContent === "Loading...") {
        valueElement.textContent = "Unavailable";
      }

      if (labelElement && labelElement.textContent === "Fetching sentiment") {
        labelElement.textContent = "Could not load sentiment";
      }
    }
  }

  async function refreshFX(force) {
    const now = Date.now();
    if (!force && now - fxLastFetch < 1800000) return;

    try {
      const response = await fetch(FX_API, { cache: "no-store" });
      if (!response.ok) throw new Error("Exchange rate request failed");

      const result = await response.json();
      const rate = Number(result.rate);

      if (!Number.isFinite(rate) || rate <= 0) {
        throw new Error("Invalid exchange rate");
      }

      const valueElement = document.getElementById("mfOverviewFX");
      const dateElement = document.getElementById("mfOverviewFXDate");

      if (valueElement) {
        valueElement.textContent =
          "₦" + rate.toLocaleString("en-NG", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
          });
      }

      if (dateElement) {
        dateElement.textContent =
          "Reference rate · " + (result.date || "Latest available") +
          " · Not a parallel-market quote";
      }

      fxLastFetch = now;

    } catch (error) {
      console.warn("MarketFlow USD/NGN:", error);

      const valueElement = document.getElementById("mfOverviewFX");
      const dateElement = document.getElementById("mfOverviewFXDate");

      if (valueElement && valueElement.textContent === "Loading...") {
        valueElement.textContent = "Unavailable";
      }

      if (dateElement && dateElement.textContent.includes("Fetching")) {
        dateElement.textContent = "Reference rate temporarily unavailable";
      }
    }
  }

  async function refreshGlobalMarket(force) {
    const now = Date.now();
    if (!force && now - globalLastFetch < 300000) return;

    try {
      const response = await fetch(GLOBAL_API, { cache: "no-store" });
      if (!response.ok) throw new Error("Global market request failed");

      const result = await response.json();
      const data = Array.isArray(result) ? result[0] : result;

      if (!data) throw new Error("Invalid global market response");

      const marketCap = Number(data.total_mcap);
      const volume = Number(data.total_volume);
      const dominance = Number(data.btc_d);
      const marketChange = Number(data.mcap_change);

      if (
        !Number.isFinite(marketCap) ||
        !Number.isFinite(volume) ||
        !Number.isFinite(dominance)
      ) {
        throw new Error("Incomplete global market data");
      }

      const capElement = document.getElementById("mfOverviewGlobalCap");
      const dominanceElement = document.getElementById("mfOverviewBTCDominance");
      const volumeElement = document.getElementById("mfOverviewGlobalVolume");
      const changeElement = document.getElementById("mfOverviewGlobalCapChange");

      if (capElement) capElement.textContent = compact(marketCap);
      if (dominanceElement) dominanceElement.textContent = dominance.toFixed(2) + "%";
      if (volumeElement) volumeElement.textContent = compact(volume);

      if (changeElement) {
        if (Number.isFinite(marketChange)) {
          const sign = marketChange > 0 ? "+" : "";
          changeElement.textContent =
            "24h market cap change: " + sign + marketChange.toFixed(2) + "%";
        } else {
          changeElement.textContent = "Global market valuation";
        }
      }

      globalLastFetch = now;

    } catch (error) {
      console.warn("MarketFlow global market:", error);

      [
        "mfOverviewGlobalCap",
        "mfOverviewBTCDominance",
        "mfOverviewGlobalVolume"
      ].forEach(id => {
        const element = document.getElementById(id);

        if (element && element.textContent === "Loading...") {
          element.textContent = "Unavailable";
        }
      });
    }
  }

  async function refreshOverview(force) {
    updateTrackedOverview();

    await Promise.all([
      refreshSentiment(Boolean(force)),
      refreshFX(Boolean(force)),
      refreshGlobalMarket(Boolean(force))
    ]);

    updateTrackedOverview();
  }

  async function refresh() {
    if (loading) return;

    const body = document.getElementById("mfMarketRows");
    if (!body) return;

    loading = true;

    const button = document.getElementById("mfMarketRefresh");
    const status = document.getElementById("mfMarketStatus");

    let timeoutId = null;
    let controller = null;

    if (button) {
      button.disabled = true;
      button.textContent = "Updating...";
    }

    if (status) {
      status.textContent = "Authenticating market data request...";
    }

    try {
      const client = window.MarketFlowSupabaseClient;

      if (
        !client ||
        !client.auth ||
        !client.supabaseUrl ||
        !client.supabaseKey
      ) {
        throw new Error(
          "MarketFlow Supabase client is not ready. Reload the page and try again."
        );
      }

      const { data: authData, error: authError } =
        await client.auth.getSession();

      if (authError) {
        throw new Error(
          "Could not verify your MarketFlow session: " + authError.message
        );
      }

      const accessToken = authData?.session?.access_token;

      if (!accessToken) {
        throw new Error(
          "Your session has expired. Sign out, sign in again, then refresh market data."
        );
      }

      controller = new AbortController();

      timeoutId = setTimeout(() => {
        controller.abort();
      }, 20000);

      const functionUrl =
        client.supabaseUrl.replace(/\/$/, "") +
        "/functions/v1/" + encodeURIComponent(COINGECKO_FUNCTION);

      const response = await fetch(functionUrl, {
        method: "GET",
        headers: {
          "apikey": client.supabaseKey,
          "Authorization": "Bearer " + accessToken,
          "Accept": "application/json"
        },
        cache: "no-store",
        signal: controller.signal
      });

      const responseText = await response.text();
      let data = null;

      try {
        data = responseText ? JSON.parse(responseText) : null;
      } catch (_) {
        throw new Error(
          "Supabase returned a non-JSON response (HTTP " +
          response.status + "). Check the Edge Function deployment."
        );
      }

      if (!response.ok) {
        const serverMessage =
          data?.error ||
          data?.message ||
          data?.msg ||
          response.statusText ||
          "Unknown server error";

        throw new Error(
          "CoinGecko function returned HTTP " +
          response.status + ": " + serverMessage
        );
      }

      if (!data || !Array.isArray(data.markets)) {
        throw new Error(
          data?.error ||
          "The Edge Function responded, but its markets list is missing."
        );
      }

      const parsedAssets = data.markets.map(coin => {
        const ticker = tickerMap[coin.id];

        if (!ticker) return null;

        const price = Number(coin.current_price);
        const change = Number(coin.price_change_percentage_24h);

        if (!Number.isFinite(price) || !Number.isFinite(change)) {
          return null;
        }

        return {
          name: String(coin.name || ticker),
          ticker,
          price,
          change,
          volume: Number(coin.total_volume || 0)
        };
      }).filter(Boolean);

      if (!parsedAssets.length) {
        throw new Error(
          "CoinGecko returned no usable cryptocurrency prices."
        );
      }

      lastData = parsedAssets;

      renderRows();
      updateCards();
      updateTrackedOverview();

      const now = new Date().toLocaleTimeString();

      if (status) {
        status.textContent =
          "● CoinGecko live data updated at " + now;
      }

      refreshOverview(false);

    } catch (error) {
      console.error("MarketFlow CoinGecko:", error);

      let message = error?.message || "Unknown error";

      if (error?.name === "AbortError") {
        message = "The market data request timed out after 20 seconds.";
      }

      if (status) {
        status.textContent = lastData.length
          ? "Refresh failed: " + message +
            " Showing the last successful update."
          : "Market error: " + message;
      }

      if (!lastData.length && body) {
        body.innerHTML =
          '<tr><td colspan="4" class="mf-market-empty">' +
          "Market data is temporarily unavailable." +
          "</td></tr>";
      }

    } finally {
      if (timeoutId) clearTimeout(timeoutId);

      controller = null;
      loading = false;

      if (button) {
        button.disabled = false;
        button.textContent = "↻ Refresh";
      }
    }
  }

  function start() {
    injectStyles();
    createOverview();

    if (timer) {
      clearInterval(timer);
      timer = null;
    }

    const search = document.getElementById("mfMarketSearch");
    if (search) search.oninput = renderRows;

    const button = document.getElementById("mfMarketRefresh");
    if (button) button.onclick = refresh;

    refresh();
    refreshOverview(false);

    timer = setInterval(refresh, 60000);
  }

  function stop() {
    if (timer) clearInterval(timer);
    timer = null;
  }

  window.MarketFlowLiveMarket = {
    start,
    stop,
    refresh
  };

})();
