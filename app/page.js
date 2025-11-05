"use client";

import { useEffect, useMemo, useState } from "react";
import { fetchScannerData } from "../lib/fx";
import Sparkline from "../components/Sparkline";

const ALL_PAIRS = [
  "EURUSD","GBPUSD","USDJPY","USDCHF","USDCAD","AUDUSD","NZDUSD",
  "EURJPY","GBPJPY","EURGBP","EURCHF","AUDJPY","CADJPY","CHFJPY",
  "EURAUD","EURNZD","GBPAUD","GBPNZD","AUDCAD","AUDCHF","NZDJPY"
];

const DEFAULT_PAIRS = [
  "EURUSD","GBPUSD","USDJPY","USDCHF","USDCAD","AUDUSD","NZDUSD","EURJPY","GBPJPY","EURGBP"
];

const TIMEFRAMES = [
  { label: "7D", days: 7 },
  { label: "14D", days: 14 },
  { label: "30D", days: 30 },
  { label: "90D", days: 90 },
];

function formatPct(v){
  if (v === null || Number.isNaN(v)) return "-";
  const s = (v*100).toFixed(2) + "%";
  return v > 0 ? "+"+s : s;
}

function formatNum(v){
  if (v === null || Number.isNaN(v)) return "-";
  if (v > 100) return v.toFixed(2);
  if (v > 10) return v.toFixed(3);
  return v.toFixed(5);
}

export default function Page(){
  const [pairs, setPairs] = useState(DEFAULT_PAIRS);
  const [timeframe, setTimeframe] = useState(TIMEFRAMES[2]);
  const [query, setQuery] = useState("");
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [sort, setSort] = useState({ key: "changePct", dir: "desc" });
  const [watchlist, setWatchlist] = useState([]);

  useEffect(()=>{
    try{ const w = JSON.parse(localStorage.getItem("watchlist")||"[]"); setWatchlist(w);}catch{}
  },[]);

  useEffect(()=>{ localStorage.setItem("watchlist", JSON.stringify(watchlist)); },[watchlist]);

  const filteredPairs = useMemo(()=>{
    const base = pairs;
    if (!query.trim()) return base;
    return base.filter(p=>p.toLowerCase().includes(query.trim().toLowerCase()));
  },[pairs, query]);

  const sortedRows = useMemo(()=>{
    const arr = [...rows];
    arr.sort((a,b)=>{
      const av = a[sort.key] ?? -Infinity; const bv = b[sort.key] ?? -Infinity;
      if (av === bv) return a.pair.localeCompare(b.pair);
      return sort.dir === "asc" ? av - bv : bv - av;
    });
    return arr;
  },[rows, sort]);

  async function load(){
    setLoading(true);
    try{
      const data = await fetchScannerData(filteredPairs, timeframe.days);
      setRows(data);
    }catch(err){
      console.error(err);
      setRows([]);
    }finally{ setLoading(false); }
  }

  useEffect(()=>{ load(); },[JSON.stringify(filteredPairs), timeframe.days]);

  function toggleWatch(pair){
    setWatchlist((prev)=> prev.includes(pair) ? prev.filter(p=>p!==pair) : [...prev, pair]);
  }

  const kpis = useMemo(()=>{
    if (!rows.length) return null;
    const movers = [...rows].filter(r=>Number.isFinite(r.changePct));
    movers.sort((a,b)=> (b.changePct??-Infinity) - (a.changePct??-Infinity));
    const losers = [...rows].filter(r=>Number.isFinite(r.changePct));
    losers.sort((a,b)=> (a.changePct??Infinity) - (b.changePct??Infinity));
    const vols = [...rows].filter(r=>Number.isFinite(r.volatility));
    vols.sort((a,b)=> (b.volatility??-Infinity) - (a.volatility??-Infinity));
    return {
      topGainer: movers[0],
      topLoser: losers[0],
      mostVolatile: vols[0],
      avgVol: (rows.reduce((s,r)=>s+(Number.isFinite(r.volatility)?r.volatility:0),0) / rows.filter(r=>Number.isFinite(r.volatility)).length) || null,
    };
  },[rows]);

  function th(label, key){
    const active = sort.key === key;
    const dir = active ? (sort.dir === "asc" ? "?" : "?") : "";
    return (
      <th className="th" onClick={()=> setSort(active? { key, dir: sort.dir === "asc"?"desc":"asc" } : { key, dir: "desc" })}>
        {label} {dir}
      </th>
    );
  }

  return (
    <div className="container">
      <div className="header">
        <div className="brand">
          <div className="logo" />
          <div>
            <h1>Best Forex Scanner</h1>
            <div style={{color:"var(--muted)", fontSize:12}}>Top movers, volatility, RSI, and sparklines</div>
          </div>
        </div>
        <div className="controls">
          <input className="input" placeholder="Search pairs (e.g. EURUSD)" value={query} onChange={e=>setQuery(e.target.value)} />
          <select className="select" value={timeframe.days} onChange={e=>setTimeframe(TIMEFRAMES.find(t=>t.days===Number(e.target.value)))}>
            {TIMEFRAMES.map(t=> <option key={t.days} value={t.days}>{t.label}</option>)}
          </select>
          <select className="select" value={JSON.stringify(pairs)} onChange={e=>setPairs(JSON.parse(e.target.value))}>
            <option value={JSON.stringify(DEFAULT_PAIRS)}>Core majors</option>
            <option value={JSON.stringify(ALL_PAIRS)}>All pairs</option>
          </select>
          <button className="button" onClick={load} disabled={loading}>{loading?"Loading?":"Refresh"}</button>
        </div>
      </div>

      <div className="kpis">
        <div className="card">
          <h3>Top gainer</h3>
          <div className="value">{kpis?.topGainer ? `${kpis.topGainer.pair} ${formatPct(kpis.topGainer.changePct)}` : "-"}</div>
        </div>
        <div className="card">
          <h3>Top loser</h3>
          <div className="value">{kpis?.topLoser ? `${kpis.topLoser.pair} ${formatPct(kpis.topLoser.changePct)}` : "-"}</div>
        </div>
        <div className="card">
          <h3>Most volatile</h3>
          <div className="value">{kpis?.mostVolatile ? `${kpis.mostVolatile.pair} ${(kpis.mostVolatile.volatility*100).toFixed(2)}%` : "-"}</div>
        </div>
        <div className="card">
          <h3>Avg volatility</h3>
          <div className="value">{kpis?.avgVol ? (kpis.avgVol*100).toFixed(2) + "%" : "-"}</div>
        </div>
      </div>

      <table className="table">
        <thead>
          <tr className="tr" style={{background:"transparent", border:"none"}}>
            {th("Pair","pair")}
            {th("Last","last")}
            {th(`${timeframe.label} Chg %`,`changePct`)}
            {th("Volatility","volatility")}
            {th("RSI","rsi")}
            <th className="th spark">Sparkline</th>
            <th className="th">Watch</th>
          </tr>
        </thead>
        <tbody>
          {sortedRows.length===0 && (
            <tr><td colSpan={7}><div className="empty">{loading?"Loading data?":"No data"}</div></td></tr>
          )}
          {sortedRows.map(row=>{
            const isUp = (row.changePct??0) > 0;
            const inWatch = watchlist.includes(row.pair);
            return (
              <tr key={row.pair} className="tr">
                <td className="td pair">{row.pair}</td>
                <td className="td">{formatNum(row.last)}</td>
                <td className="td">
                  <span className={`chip ${isUp?"good":"bad"}`}>{formatPct(row.changePct)}</span>
                </td>
                <td className="td">{row.volatility!=null ? (row.volatility*100).toFixed(2)+"%" : "-"}</td>
                <td className="td">{row.rsi!=null ? row.rsi.toFixed(0) : "-"}</td>
                <td className="td spark"><Sparkline data={row.spark} /></td>
                <td className="td"><button className={`button watch`} onClick={()=>toggleWatch(row.pair)}>{inWatch?"?":"?"}</button></td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <div className="footer">Data via Frankfurter (ECB daily). For education only.</div>
    </div>
  );
}
