"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Papa from "papaparse";

// ─── Types ────────────────────────────────────────────────────────────────────
interface CountryData {
  country: string;
  rank: number;
  score: number;
  high: number;
  low: number;
  gdp: number;
  family: number;
  lifexp: number;
  freedom: number;
  generosity: number;
  corruption: number;
  dystopia: number;
}

interface FeatureValues {
  gdp: number;
  family: number;
  lifexp: number;
  freedom: number;
  generosity: number;
  corruption: number;
  dystopia: number;
  high: number;
  low: number;
}

interface HistoryItem {
  id: string;
  name: string;
  score: number;
  color: string;
  values: FeatureValues;
  isEditing?: boolean;
}

// ─── Feature Config ───────────────────────────────────────────────────────────
const FEATURES: {
  key: keyof FeatureValues;
  label: string;
  description: string;
  min: number;
  max: number;
  step: number;
  icon: string;
}[] = [
  {
    key: "gdp",
    label: "GDP per Capita",
    description: "Economic wealth contribution",
    min: 0,
    max: 2.1,
    step: 0.001,
    icon: "💰",
  },
  {
    key: "family",
    label: "Social Support",
    description: "Family & community ties",
    min: 0,
    max: 1.65,
    step: 0.001,
    icon: "👨‍👩‍👧",
  },
  {
    key: "lifexp",
    label: "Life Expectancy",
    description: "Health & longevity factor",
    min: 0,
    max: 1.05,
    step: 0.001,
    icon: "❤️",
  },
  {
    key: "freedom",
    label: "Freedom",
    description: "Freedom of life choices",
    min: 0,
    max: 0.75,
    step: 0.001,
    icon: "🕊️",
  },
  {
    key: "generosity",
    label: "Generosity",
    description: "Charitable giving behavior",
    min: 0,
    max: 0.84,
    step: 0.001,
    icon: "🤲",
  },
  {
    key: "corruption",
    label: "Trust (Gov't)",
    description: "Absence of corruption",
    min: 0,
    max: 0.53,
    step: 0.001,
    icon: "⚖️",
  },
  {
    key: "dystopia",
    label: "Dystopia Residual",
    description: "Baseline comparison value",
    min: 0,
    max: 3.12,
    step: 0.001,
    icon: "🌐",
  },
  {
    key: "high",
    label: "Upper CI",
    description: "Confidence interval upper bound",
    min: 2.3,
    max: 7.9,
    step: 0.001,
    icon: "📈",
  },
  {
    key: "low",
    label: "Lower CI",
    description: "Confidence interval lower bound",
    min: 2.3,
    max: 7.7,
    step: 0.001,
    icon: "📉",
  },
];

const DEFAULT_VALUES: FeatureValues = {
  gdp: 1.0,
  family: 1.0,
  lifexp: 0.5,
  freedom: 0.3,
  generosity: 0.2,
  corruption: 0.15,
  dystopia: 2.0,
  high: 5.5,
  low: 4.5,
};

const API_URL =
  "https://sklearn-model-happy-prediction.onrender.com/predict";

// ─── Score color helper ───────────────────────────────────────────────────────
function scoreColor(score: number): string {
  if (score >= 6.5) return "#4ade80"; // green
  if (score >= 5) return "#f5c842";   // gold
  if (score >= 3.5) return "#fb923c"; // orange
  return "#f87171";                    // red
}

function scoreLabel(score: number): string {
  if (score >= 6.5) return "Very Happy";
  if (score >= 5) return "Moderately Happy";
  if (score >= 3.5) return "Struggling";
  return "Unhappy";
}

// ─── Gauge SVG Component ──────────────────────────────────────────────────────
function HappinessGauge({
  score,
  isLoading,
}: {
  score: number | null;
  isLoading: boolean;
}) {
  const radius = 80;
  const circumference = Math.PI * radius; // half circle
  const pct = score !== null ? Math.min(Math.max((score - 2) / 6, 0), 1) : 0;
  const offset = circumference - pct * circumference;
  const color = score !== null ? scoreColor(score) : "#3a3a50";

  return (
    <div className="flex flex-col items-center">
      <svg width="220" height="120" viewBox="0 0 220 120">
        {/* Background arc */}
        <path
          d="M 20 110 A 90 90 0 0 1 200 110"
          fill="none"
          stroke="#252533"
          strokeWidth="12"
          strokeLinecap="round"
        />
        {/* Colored arc */}
        <path
          d="M 20 110 A 90 90 0 0 1 200 110"
          fill="none"
          stroke={color}
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={isLoading ? circumference : offset}
          style={{ transition: "stroke-dashoffset 0.8s cubic-bezier(0.4,0,0.2,1), stroke 0.4s ease" }}
        />
        {/* Tick marks */}
        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
          const angle = Math.PI + t * Math.PI;
          const cx = 110 + 90 * Math.cos(angle);
          const cy = 110 + 90 * Math.sin(angle);
          const cx2 = 110 + 78 * Math.cos(angle);
          const cy2 = 110 + 78 * Math.sin(angle);
          return (
            <line
              key={t}
              x1={cx} y1={cy} x2={cx2} y2={cy2}
              stroke="#3a3a50"
              strokeWidth="2"
            />
          );
        })}
        {/* Score text */}
        <text
          x="110"
          y="90"
          textAnchor="middle"
          fontFamily="Syne, sans-serif"
          fontSize="28"
          fontWeight="800"
          fill={isLoading ? "#3a3a50" : color}
          style={{ transition: "fill 0.4s ease" }}
        >
          {isLoading ? "···" : score !== null ? score.toFixed(3) : "—"}
        </text>
        <text x="110" y="108" textAnchor="middle" fontSize="10" fill="#5a5a7a" fontFamily="DM Sans, sans-serif">
          {score !== null && !isLoading ? scoreLabel(score) : "HAPPINESS SCORE"}
        </text>
        {/* Labels */}
        <text x="16" y="122" fontSize="9" fill="#5a5a7a" fontFamily="DM Mono, monospace">2.0</text>
        <text x="195" y="122" fontSize="9" fill="#5a5a7a" fontFamily="DM Mono, monospace">8.0</text>
      </svg>
    </div>
  );
}

// ─── Slider Row Component ─────────────────────────────────────────────────────
function SliderRow({
  feature,
  value,
  onChange,
}: {
  feature: (typeof FEATURES)[0];
  value: number;
  onChange: (v: number) => void;
}) {
  const pct = ((value - feature.min) / (feature.max - feature.min)) * 100;
  const trackStyle = {
    background: `linear-gradient(to right, #f5c842 ${pct}%, #252533 ${pct}%)`,
  };

  return (
    <div className="group py-3 border-b border-ink-600/40 last:border-0">
      <div className="flex items-center justify-between mb-1.5">
        <div className="flex items-center gap-2">
          <span className="text-base">{feature.icon}</span>
          <div>
            <p className="text-sm font-medium text-gray-200 font-display leading-none">
              {feature.label}
            </p>
            <p className="text-xs text-ink-300 mt-0.5">{feature.description}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="font-mono text-sm font-medium text-gold-400 bg-ink-600/50 px-2 py-0.5 rounded">
            {value.toFixed(3)}
          </span>
        </div>
      </div>
      <input
        type="range"
        min={feature.min}
        max={feature.max}
        step={feature.step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        style={trackStyle}
        className="w-full"
      />
      <div className="flex justify-between mt-0.5">
        <span className="text-xs text-ink-400 font-mono">{feature.min}</span>
        <span className="text-xs text-ink-400 font-mono">{feature.max}</span>
      </div>
    </div>
  );
}

// ─── Main App ─────────────────────────────────────────────────────────────────
export default function HappinessPredictor() {
  const [countries, setCountries] = useState<CountryData[]>([]);
  const [selectedCountry, setSelectedCountry] = useState<string>("");
  const [values, setValues] = useState<FeatureValues>(DEFAULT_VALUES);
  const [prediction, setPrediction] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [showNameDialog, setShowNameDialog] = useState(false);
  const [comparisonName, setComparisonName] = useState("");
  const [apiStatus, setApiStatus] = useState<"idle" | "ok" | "error">("idle");
  const [sortOrder, setSortOrder] = useState<"desc" | "asc">("desc"); // desc = más felices primero

  // Load CSV
  useEffect(() => {
    fetch("/felicidad.csv")
      .then((r) => r.text())
      .then((text) => {
        const result = Papa.parse<CountryData>(text, {
          header: true,
          dynamicTyping: true,
          skipEmptyLines: true,
        });
        setCountries(result.data);
      });
  }, []);

  // Debounced prediction call
  const predict = useCallback(async (vals: FeatureValues) => {
    setIsLoading(true);
    setError(null);
    try {
      const features = [
        vals.high,
        vals.low,
        vals.gdp,
        vals.family,
        vals.lifexp,
        vals.freedom,
        vals.generosity,
        vals.corruption,
        vals.dystopia,
      ];
      const res = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ features }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const score = data.prediction?.[0] ?? null;
      setPrediction(score);
      setApiStatus("ok");
    } catch (e) {
      setError("Could not reach prediction API. Check your connection.");
      setApiStatus("error");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => predict(values), 400);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [values, predict]);

  // Country selector
  function handleCountryChange(name: string) {
    setSelectedCountry(name);
    if (!name) return;
    const c = countries.find((c) => c.country === name);
    if (!c) return;
    setValues({
      gdp: c.gdp,
      family: c.family,
      lifexp: c.lifexp,
      freedom: c.freedom,
      generosity: c.generosity,
      corruption: c.corruption,
      dystopia: c.dystopia,
      high: c.high,
      low: c.low,
    });
  }

  function handleSliderChange(key: keyof FeatureValues, val: number) {
    setValues((prev) => ({ ...prev, [key]: val }));
    // deselect country since we modified values
    setSelectedCountry("");
  }

  function handleReset() {
    setSelectedCountry("");
    setValues(DEFAULT_VALUES);
    setPrediction(null);
  }

  function handleAddToHistory() {
    if (prediction === null) return;
    setShowNameDialog(true);
    setComparisonName(selectedCountry || "Custom");
  }

  function handleSaveComparison() {
    if (!comparisonName.trim() || prediction === null) return;
    
    const newItem: HistoryItem = {
      id: Date.now().toString(),
      name: comparisonName.trim(),
      score: prediction,
      color: scoreColor(prediction),
      values: { ...values },
      isEditing: false
    };
    
    setHistory(prev => [newItem, ...prev.slice(0, 4)]);
    setShowNameDialog(false);
    setComparisonName("");
  }

  function handleEditName(id: string) {
    setHistory(prev => prev.map(item => 
      item.id === id ? { ...item, isEditing: true } : item
    ));
  }

  function handleSaveEdit(id: string, newName: string) {
    setHistory(prev => prev.map(item => 
      item.id === id ? { ...item, name: newName.trim(), isEditing: false } : item
    ));
  }

  function handleCancelEdit(id: string) {
    setHistory(prev => prev.map(item => 
      item.id === id ? { ...item, isEditing: false } : item
    ));
  }

  function toggleSortOrder() {
    setSortOrder(prev => prev === "desc" ? "asc" : "desc");
  }

  const sortedHistory = [...history].sort((a, b) => {
    return sortOrder === "desc" ? b.score - a.score : a.score - b.score;
  });

  const countryData = countries.find((c) => c.country === selectedCountry);

  return (
    <main className="min-h-screen relative z-10">
      {/* Header */}
      <header className="border-b border-ink-600/30 bg-ink-800/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gold-400 flex items-center justify-center text-ink-900 font-bold text-sm font-display">
              😊
            </div>
            <div>
              <h1 className="font-display font-bold text-lg text-white leading-none">
                World Happiness Predictor
              </h1>
              <p className="text-xs text-ink-300 mt-0.5">
                ML-powered score estimation · dataset
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`w-2 h-2 rounded-full ${
                apiStatus === "ok"
                  ? "bg-green-400 animate-pulse"
                  : apiStatus === "error"
                  ? "bg-red-400"
                  : "bg-ink-400"
              }`}
            />
            <span className="text-xs text-ink-300 font-mono hidden sm:block">
              {apiStatus === "ok"
                ? "API Connected"
                : apiStatus === "error"
                ? "API Offline"
                : "Connecting…"}
            </span>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* ── Left Panel: Controls ── */}
        <div className="lg:col-span-2 space-y-5">
          {/* Country Selector */}
          <div className="bg-ink-700/60 backdrop-blur rounded-2xl border border-ink-600/40 p-5">
            <h2 className="font-display font-semibold text-white text-sm uppercase tracking-widest mb-4 flex items-center gap-2">
              <span className="w-5 h-5 rounded-md bg-gold-400/20 border border-gold-400/30 flex items-center justify-center text-gold-400 text-xs">
                🌍
              </span>
              Country Preset
            </h2>
            <div className="flex flex-col sm:flex-row gap-3">
              <select
                value={selectedCountry}
                onChange={(e) => handleCountryChange(e.target.value)}
                className="flex-1 bg-ink-600/50 border border-ink-500/50 rounded-xl px-4 py-3 text-sm text-gray-200 font-body focus:outline-none focus:border-gold-400/60 focus:ring-1 focus:ring-gold-400/30 transition-all min-w-0"
              >
                <option value="">— Select a country —</option>
                {countries.map((c) => (
                  <option key={c.country} value={c.country}>
                    {c.country} (Rank #{c.rank} · {c.score?.toFixed(3)})
                  </option>
                ))}
              </select>
              <button
                onClick={handleReset}
                className="px-4 py-3 rounded-xl border border-ink-500/50 bg-ink-600/30 text-ink-300 text-sm hover:border-red-400/50 hover:text-red-400 hover:bg-red-400/5 transition-all font-medium sm:w-auto w-full"
              >
                Clear
              </button>
            </div>

            {/* Country stats badge */}
            {countryData && (
              <div className="mt-3 flex flex-wrap gap-2 animate-slide-up">
                <span className="px-2 py-1 rounded-md bg-ink-600/50 text-xs text-ink-300 border border-ink-500/30">
                  Rank{" "}
                  <span className="text-gold-400 font-mono font-medium">
                    #{countryData.rank}
                  </span>{" "}
                  of 155
                </span>
                <span className="px-2 py-1 rounded-md bg-ink-600/50 text-xs text-ink-300 border border-ink-500/30">
                  Official Score:{" "}
                  <span className="text-gold-400 font-mono font-medium">
                    {countryData.score?.toFixed(3)}
                  </span>
                </span>
                <span className="px-2 py-1 rounded-md bg-ink-600/50 text-xs text-ink-300 border border-ink-500/30">
                  CI:{" "}
                  <span className="text-gold-400 font-mono font-medium">
                    [{countryData.low?.toFixed(3)}, {countryData.high?.toFixed(3)}]
                  </span>
                </span>
              </div>
            )}
          </div>

          {/* Sliders Panel */}
          <div className="bg-ink-700/60 backdrop-blur rounded-2xl border border-ink-600/40 p-5">
            <h2 className="font-display font-semibold text-white text-sm uppercase tracking-widest mb-1 flex items-center gap-2">
              <span className="w-5 h-5 rounded-md bg-gold-400/20 border border-gold-400/30 flex items-center justify-center text-gold-400 text-xs">
                🎛
              </span>
              Feature Parameters
            </h2>
            <p className="text-xs text-ink-300 mb-4">
              Adjust sliders to modify parameters and see the prediction update in real-time.
              {selectedCountry && (
                <span className="ml-1 text-gold-400/70">
                  (Loaded from {selectedCountry} — modify freely)
                </span>
              )}
            </p>
            <div>
              {FEATURES.map((f) => (
                <SliderRow
                  key={f.key}
                  feature={f}
                  value={values[f.key]}
                  onChange={(v) => handleSliderChange(f.key, v)}
                />
              ))}
            </div>
          </div>
        </div>

        {/* ── Right Panel: Prediction ── */}
        <div className="space-y-5">
          {/* Score Card */}
          <div className="bg-ink-700/60 backdrop-blur rounded-2xl border border-ink-600/40 p-5 text-center relative overflow-hidden">
            {/* Glow */}
            {prediction !== null && (
              <div
                className="absolute top-0 left-1/2 -translate-x-1/2 w-40 h-40 rounded-full opacity-10 blur-3xl pointer-events-none"
                style={{ background: scoreColor(prediction) }}
              />
            )}

            <h2 className="font-display font-semibold text-white text-sm uppercase tracking-widest mb-4 flex items-center justify-center gap-2">
              <span className="w-5 h-5 rounded-md bg-gold-400/20 border border-gold-400/30 flex items-center justify-center text-xs">
                📊
              </span>
              Predicted Score
            </h2>

            <HappinessGauge score={prediction} isLoading={isLoading} />

            {isLoading && (
              <p className="text-xs text-ink-300 mt-2 animate-pulse2 font-mono">
                Querying model…
              </p>
            )}

            {error && (
              <div className="mt-3 bg-red-500/10 border border-red-500/30 rounded-xl p-3">
                <p className="text-xs text-red-400">{error}</p>
                <p className="text-xs text-ink-400 mt-1">
                  The API may be starting up (cold start ~30s)
                </p>
              </div>
            )}

            {prediction !== null && !isLoading && !error && (
              <div className="mt-4 space-y-2">
                <div
                  className="inline-block px-4 py-1.5 rounded-full text-xs font-medium font-display border"
                  style={{
                    color: scoreColor(prediction),
                    borderColor: `${scoreColor(prediction)}40`,
                    backgroundColor: `${scoreColor(prediction)}10`,
                  }}
                >
                  {scoreLabel(prediction)}
                </div>

                {/* Percentile bar */}
                <div className="mt-3 text-left">
                  <div className="flex justify-between text-xs text-ink-300 mb-1">
                    <span>Global Range</span>
                    <span className="font-mono">
                      {(((prediction - 2) / 6) * 100).toFixed(0)}th pct.
                    </span>
                  </div>
                  <div className="h-1.5 bg-ink-600/50 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-700"
                      style={{
                        width: `${Math.min(Math.max(((prediction - 2) / 6) * 100, 0), 100)}%`,
                        backgroundColor: scoreColor(prediction),
                      }}
                    />
                  </div>
                  <div className="flex justify-between text-xs text-ink-400 mt-1 font-mono">
                    <span>2.0</span>
                    <span>8.0</span>
                  </div>
                </div>

                <button
                  onClick={handleAddToHistory}
                  className="w-full mt-2 py-2 rounded-xl border border-gold-400/30 bg-gold-400/5 text-gold-400 text-xs font-medium hover:bg-gold-400/10 transition-all"
                >
                  + Save to Comparison
                </button>
              </div>
            )}
          </div>

          {/* Parameters Summary */}
          <div className="bg-ink-700/60 backdrop-blur rounded-2xl border border-ink-600/40 p-5">
            <h2 className="font-display font-semibold text-white text-sm uppercase tracking-widest mb-3 flex items-center gap-2">
              <span className="w-5 h-5 rounded-md bg-gold-400/20 border border-gold-400/30 flex items-center justify-center text-xs">
                📋
              </span>
              Current Values
            </h2>
            <div className="space-y-1">
              {FEATURES.map((f) => {
                const pct = ((values[f.key] - f.min) / (f.max - f.min)) * 100;
                return (
                  <div key={f.key} className="flex items-center gap-2">
                    <span className="text-xs text-ink-300 w-24 truncate">{f.label}</span>
                    <div className="flex-1 h-1 bg-ink-600/50 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gold-400/70 rounded-full transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="text-xs font-mono text-ink-300 w-12 text-right">
                      {values[f.key].toFixed(2)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* History */}
          {history.length > 0 && (
            <div className="bg-ink-700/60 backdrop-blur rounded-2xl border border-ink-600/40 p-5">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3">
                  <h2 className="font-display font-semibold text-white text-sm uppercase tracking-widest flex items-center gap-2">
                    <span className="w-5 h-5 rounded-md bg-gold-400/20 border border-gold-400/30 flex items-center justify-center text-xs">
                      🏆
                    </span>
                    Comparison
                  </h2>
                  <button
                    onClick={toggleSortOrder}
                    className="text-xs text-ink-300 hover:text-gold-400 transition-colors flex items-center gap-1 px-2 py-1 rounded border border-ink-500/30 hover:border-gold-400/30"
                    title={`Sort: ${sortOrder === "desc" ? "Most happy first" : "Least happy first"}`}
                  >
                    {sortOrder === "desc" ? "↓" : "↑"}
                  </button>
                </div>
                <button
                  onClick={() => setHistory([])}
                  className="text-xs text-ink-400 hover:text-red-400 transition-colors"
                >
                  Clear
                </button>
              </div>
              <div className="space-y-2">
                {sortedHistory.map((h) => (
                  <div key={h.id} className="flex items-center gap-3 animate-slide-up">
                    <div className="w-6 h-6 rounded-md flex items-center justify-center text-xs font-bold font-display"
                      style={{ background: `${h.color}20`, color: h.color }}>
                      {sortedHistory.indexOf(h) + 1}
                    </div>
                    {h.isEditing ? (
                      <div className="flex items-center gap-2 flex-1">
                        <input
                          type="text"
                          defaultValue={h.name}
                          className="flex-1 bg-ink-600/50 border border-ink-500/50 rounded px-2 py-1 text-sm text-gray-200 focus:outline-none focus:border-gold-400/60"
                          onKeyPress={(e) => {
                            if (e.key === 'Enter') {
                              handleSaveEdit(h.id, (e.target as HTMLInputElement).value);
                            }
                          }}
                          onBlur={(e) => handleSaveEdit(h.id, (e.target as HTMLInputElement).value)}
                          autoFocus
                        />
                        <button
                          onClick={() => handleCancelEdit(h.id)}
                          className="text-xs text-ink-400 hover:text-red-400"
                        >
                          ✕
                        </button>
                      </div>
                    ) : (
                      <>
                        <span 
                          className="text-sm text-gray-300 flex-1 truncate cursor-pointer hover:text-gold-400 transition-colors"
                          onClick={() => handleEditName(h.id)}
                          title="Click to edit name"
                        >
                          {h.name}
                        </span>
                        <span className="font-mono text-sm font-medium" style={{ color: h.color }}>
                          {h.score.toFixed(3)}
                        </span>
                        <div className="w-16 h-1 bg-ink-600/50 rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${((h.score - 2) / 6) * 100}%`,
                              backgroundColor: h.color,
                            }}
                          />
                        </div>
                      </>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Name Dialog Modal */}
      {showNameDialog && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-ink-700 border border-ink-600 rounded-2xl p-6 max-w-md w-full">
            <h3 className="font-display font-semibold text-white text-lg mb-4">
              Name Your Comparison
            </h3>
            <p className="text-sm text-ink-300 mb-4">
              Give a name to this happiness score comparison for easy reference.
            </p>
            <input
              type="text"
              value={comparisonName}
              onChange={(e) => setComparisonName(e.target.value)}
              placeholder="e.g., My Custom Scenario"
              className="w-full bg-ink-600/50 border border-ink-500/50 rounded-xl px-4 py-3 text-sm text-gray-200 font-body focus:outline-none focus:border-gold-400/60 focus:ring-1 focus:ring-gold-400/30 transition-all mb-4"
              autoFocus
              onKeyPress={(e) => {
                if (e.key === 'Enter') {
                  handleSaveComparison();
                }
              }}
            />
            <div className="flex gap-3">
              <button
                onClick={handleSaveComparison}
                disabled={!comparisonName.trim()}
                className="flex-1 py-2 rounded-xl border border-gold-400/30 bg-gold-400/5 text-gold-400 text-sm font-medium hover:bg-gold-400/10 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Save Comparison
              </button>
              <button
                onClick={() => {
                  setShowNameDialog(false);
                  setComparisonName("");
                }}
                className="flex-1 py-2 rounded-xl border border-ink-500/50 bg-ink-600/30 text-ink-300 text-sm hover:border-red-400/50 hover:text-red-400 hover:bg-red-400/5 transition-all font-medium"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="border-t border-ink-600/30 mt-4 py-4 text-center">
        <p className="text-xs text-ink-400">
          Powered by{" "}
          <a
            href="https://sklearn-model-happy-prediction.onrender.com"
            target="_blank"
            rel="noopener noreferrer"
            className="text-gold-400/70 hover:text-gold-400 transition-colors font-mono"
          >
            sklearn-model-happy-prediction
          </a>{" "}
          · World Happiness Report Dataset
        </p>
      </footer>
    </main>
  );
}
