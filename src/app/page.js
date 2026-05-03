"use client";

import { useState, useEffect, useCallback } from "react";

function formatINR(n) {
  return "₹" + Number(n).toLocaleString("en-IN");
}

function Spinner() {
  return (
    <div className="loading">
      <div className="spinner" />
      Fetching...
    </div>
  );
}

function StatsRow({ diff, latest }) {
  if (!diff && !latest) return null;
  return (
    <div className="stats">
      <div className="stat-card">
        <div className="label">Current FBB</div>
        <div className="value blue">{diff?.diff.newCount ?? latest?.parts?.length ?? "—"}</div>
      </div>
      {diff && (
        <>
          <div className="stat-card">
            <div className="label">Previous</div>
            <div className="value">{diff.diff.oldCount}</div>
          </div>
          <div className="stat-card">
            <div className="label">Added</div>
            <div className="value green">+{diff.diff.added.length}</div>
          </div>
          <div className="stat-card">
            <div className="label">Dropped</div>
            <div className="value red">-{diff.diff.dropped.length}</div>
          </div>
          <div className="stat-card">
            <div className="label">Price Changes</div>
            <div className="value">{diff.diff.priceChanges.length}</div>
          </div>
          <div className="stat-card">
            <div className="label">Stock Moved</div>
            <div className="value">{diff.diff.stockChanges.totalChanged}</div>
          </div>
        </>
      )}
    </div>
  );
}

function PartsTable({ parts, showDiff, type }) {
  if (!parts || parts.length === 0) return <div className="empty">No parts</div>;
  return (
    <div style={{ overflowX: "auto" }}>
      <table>
        <thead>
          <tr>
            <th>Part</th>
            <th>Brand</th>
            <th className="price">Price</th>
            {showDiff === "price" && <th className="price">Change</th>}
            <th className="stock">Stock</th>
            {showDiff === "stock" && <th className="stock">Change</th>}
            <th>Category</th>
          </tr>
        </thead>
        <tbody>
          {parts.map((p, i) => (
            <tr key={p.id || i}>
              <td>
                <span style={{ color: "var(--text)" }}>{p.name}</span>
                {p.oem && <span className="badge oem" style={{ marginLeft: 6 }}>OEM</span>}
                {type === "added" && <span className="badge added" style={{ marginLeft: 6 }}>NEW</span>}
                {type === "dropped" && <span className="badge dropped" style={{ marginLeft: 6 }}>GONE</span>}
              </td>
              <td style={{ color: "var(--text-dim)" }}>{p.brand}</td>
              <td className="price">{formatINR(p.newPrice || p.price)}</td>
              {showDiff === "price" && (
                <td className={`price ${p.priceDiff > 0 ? "diff-up" : "diff-down"}`}>
                  {p.priceDiff > 0 ? "↑" : "↓"} {formatINR(Math.abs(p.priceDiff))} ({p.pricePct > 0 ? "+" : ""}{p.pricePct.toFixed(1)}%)
                </td>
              )}
              <td className="stock">{p.newStock ?? p.stock ?? "?"}</td>
              {showDiff === "stock" && (
                <td className={`stock ${p.stockDiff > 0 ? "diff-up" : "diff-down"}`}>
                  {p.stockDiff > 0 ? "+" : ""}{p.stockDiff}
                </td>
              )}
              <td style={{ color: "var(--text-muted)", fontSize: 11 }}>{p.category}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function SearchView({ vehicle }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [oem, setOem] = useState(false);
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);

  const search = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ vehicle });
    if (query) params.set("q", query);
    if (category) params.set("category", category);
    if (oem) params.set("oem", "true");
    const res = await fetch(`/api/search?${params}`);
    setResults(await res.json());
    setLoading(false);
  }, [vehicle, query, category, oem]);

  useEffect(() => {
    const t = setTimeout(() => {
      if (query.length >= 2 || category || oem) search();
    }, 400);
    return () => clearTimeout(t);
  }, [query, category, oem, search]);

  return (
    <div>
      <div className="search-bar">
        <input
          placeholder="Search parts (e.g. bush, timing, brake)..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <input
          placeholder="Category filter..."
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          style={{ maxWidth: 200 }}
        />
        <label style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 13, color: "var(--text-dim)", cursor: "pointer" }}>
          <input type="checkbox" checked={oem} onChange={(e) => setOem(e.target.checked)} />
          OEM only
        </label>
      </div>
      {loading && <Spinner />}
      {results && !loading && (
        <>
          <div style={{ color: "var(--text-dim)", fontSize: 12, marginBottom: 12, fontFamily: "var(--mono)" }}>
            {results.count} results / {results.totalCatalog} total · Snapshot: {results.date}
          </div>
          <PartsTable parts={results.results} />
        </>
      )}
    </div>
  );
}

function WatchlistView({ vehicle }) {
  const [data, setData] = useState(null);
  const [newTerm, setNewTerm] = useState("");
  const [loading, setLoading] = useState(true);

  const loadWatchlist = useCallback(async () => {
    const res = await fetch(`/api/watchlist?vehicle=${vehicle}`);
    setData(await res.json());
    setLoading(false);
  }, [vehicle]);

  useEffect(() => { loadWatchlist(); }, [loadWatchlist]);

  const addTerm = async () => {
    if (!newTerm.trim()) return;
    await fetch("/api/watchlist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ vehicle, action: "add", term: newTerm.trim() }),
    });
    setNewTerm("");
    loadWatchlist();
  };

  const removeTerm = async (term) => {
    await fetch("/api/watchlist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ vehicle, action: "remove", term }),
    });
    loadWatchlist();
  };

  if (loading) return <Spinner />;

  return (
    <div>
      <div className="watchlist-input">
        <input
          placeholder="Add part to watch (e.g. package tray, timing belt)..."
          value={newTerm}
          onChange={(e) => setNewTerm(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && addTerm()}
          style={{ flex: 1, background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 6, padding: "8px 12px", color: "var(--text)", fontFamily: "var(--mono)", fontSize: 13 }}
        />
        <button className="btn primary" onClick={addTerm}>Add</button>
      </div>
      {data?.matches?.length === 0 && <div className="empty">No items in watchlist</div>}
      {data?.matches?.map((m) => (
        <div key={m.term} className="watchlist-item">
          <div>
            <div className="term">{m.term}</div>
            {m.inStock ? (
              <div className="status diff-up" style={{ marginTop: 4 }}>
                IN STOCK — {m.parts.length} match{m.parts.length > 1 ? "es" : ""}:
                {m.parts.map((p) => ` ${p.name} (₹${p.price}, stk:${p.stock})`).join(",")}
              </div>
            ) : (
              <div className="status" style={{ color: "var(--text-muted)", marginTop: 4 }}>
                Not in current FBB catalog
              </div>
            )}
          </div>
          <button className="remove" onClick={() => removeTerm(m.term)}>✕</button>
        </div>
      ))}
      <div style={{ color: "var(--text-muted)", fontSize: 11, marginTop: 16, fontFamily: "var(--mono)" }}>
        Snapshot: {data?.snapshotDate || "none"}
      </div>
    </div>
  );
}

export default function Home() {
  const [vehicle, setVehicle] = useState("gypsy");
  const [tab, setTab] = useState("diff");
  const [diff, setDiff] = useState(null);
  const [loading, setLoading] = useState(true);
  const [fetching, setFetching] = useState(false);
  const [fetchMsg, setFetchMsg] = useState("");

  const vehicles = [
    { key: "gypsy", label: "Gypsy 1.3L 4WD" },
    { key: "octavia_elegance", label: "Octavia TDI Elegance" },
    { key: "octavia_style", label: "Octavia TDI Style" },
  ];

  const loadDiff = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/diff?vehicle=${vehicle}`);
      const data = await res.json();
      if (data.error) {
        setDiff(null);
      } else {
        setDiff(data);
      }
    } catch {
      setDiff(null);
    }
    setLoading(false);
  }, [vehicle]);

  useEffect(() => {
    if (tab === "diff") loadDiff();
  }, [tab, vehicle, loadDiff]);

  const triggerFetch = async () => {
    setFetching(true);
    setFetchMsg("Fetching from Boodmo...");
    try {
      const key = prompt("Enter API key:");
      if (!key) { setFetching(false); setFetchMsg(""); return; }
      const res = await fetch(`/api/fetch?vehicle=${vehicle}&key=${key}`);
      const data = await res.json();
      if (data.ok) {
        setFetchMsg(`Fetched ${data.fetched} parts. Reloading...`);
        setTimeout(() => { loadDiff(); setFetchMsg(""); setFetching(false); }, 1500);
      } else {
        setFetchMsg(`Error: ${data.error}`);
        setFetching(false);
      }
    } catch (err) {
      setFetchMsg(`Error: ${err.message}`);
      setFetching(false);
    }
  };

  return (
    <div className="container">
      <div className="header">
        <h1>boodmo/fbb</h1>
        <span className="subtitle">Fulfilled-by-Boodmo inventory tracker</span>
      </div>

      <div className="vehicle-select">
        {vehicles.map((v) => (
          <button
            key={v.key}
            className={`tab ${vehicle === v.key ? "active" : ""}`}
            onClick={() => setVehicle(v.key)}
          >
            {v.label}
          </button>
        ))}
      </div>

      <div style={{ display: "flex", gap: 8, marginBottom: 24, alignItems: "center" }}>
        <div className="tabs">
          {[
            { key: "diff", label: "Diff" },
            { key: "search", label: "Search" },
            { key: "watchlist", label: "Watchlist" },
          ].map((t) => (
            <button
              key={t.key}
              className={`tab ${tab === t.key ? "active" : ""}`}
              onClick={() => setTab(t.key)}
            >
              {t.label}
            </button>
          ))}
        </div>
        <button className="btn" onClick={triggerFetch} disabled={fetching} style={{ marginLeft: "auto" }}>
          {fetching ? "Fetching..." : "Fetch Now"}
        </button>
      </div>

      {fetchMsg && (
        <div style={{ color: "var(--yellow)", fontFamily: "var(--mono)", fontSize: 12, marginBottom: 16 }}>
          {fetchMsg}
        </div>
      )}

      {tab === "diff" && (
        <>
          {loading ? (
            <Spinner />
          ) : diff ? (
            <>
              <div style={{ color: "var(--text-dim)", fontSize: 12, marginBottom: 16, fontFamily: "var(--mono)" }}>
                {diff.from.date} {diff.from.savedAt?.split("T")[1]?.slice(0, 5)} → {diff.to.date} {diff.to.savedAt?.split("T")[1]?.slice(0, 5)}
              </div>
              <StatsRow diff={diff} />

              {diff.diff.added.length > 0 && (
                <div className="section">
                  <div className="section-header">
                    Added <span className="count">{diff.diff.added.length}</span>
                  </div>
                  <PartsTable parts={diff.diff.added} type="added" />
                </div>
              )}

              {diff.diff.dropped.length > 0 && (
                <div className="section">
                  <div className="section-header">
                    Dropped <span className="count">{diff.diff.dropped.length}</span>
                  </div>
                  <PartsTable parts={diff.diff.dropped} type="dropped" />
                </div>
              )}

              {diff.diff.priceChanges.length > 0 && (
                <div className="section">
                  <div className="section-header">
                    Price Changes <span className="count">{diff.diff.priceChanges.length}</span>
                  </div>
                  <PartsTable parts={diff.diff.priceChanges} showDiff="price" />
                </div>
              )}

              {(diff.diff.stockChanges.drops.length > 0 || diff.diff.stockChanges.gains.length > 0) && (
                <div className="section">
                  <div className="section-header">
                    Stock Changes <span className="count">{diff.diff.stockChanges.totalChanged}</span>
                  </div>
                  <PartsTable
                    parts={[...diff.diff.stockChanges.drops, ...diff.diff.stockChanges.gains.reverse()]}
                    showDiff="stock"
                  />
                </div>
              )}
            </>
          ) : (
            <div className="empty">
              No snapshots yet. Click "Fetch Now" to pull the first snapshot.
              <br />After two fetches, diffs will appear here.
            </div>
          )}
        </>
      )}

      {tab === "search" && <SearchView vehicle={vehicle} />}
      {tab === "watchlist" && <WatchlistView vehicle={vehicle} />}
    </div>
  );
}
