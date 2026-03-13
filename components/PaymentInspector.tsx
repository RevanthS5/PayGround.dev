"use client";

import { useState, useEffect, useRef } from "react";

interface Props {
  paymentIntentId: string;
  secretKey: string;
  initialData?: object;
  /** When this value changes, the inspector auto-fetches the latest state from Stripe. */
  syncStatus?: string | null;
}

export default function PaymentInspector({
  paymentIntentId,
  secretKey,
  initialData,
  syncStatus,
}: Props) {
  const [data, setData] = useState<object | null>(initialData ?? null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<"summary" | "raw">("summary");
  const [lastSynced, setLastSynced] = useState<Date | null>(null);

  // Skip the first render — initialData already covers the creation snapshot.
  const isFirstRender = useRef(true);
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    if (syncStatus) refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [syncStatus]);

  async function refresh() {
    setError("");
    setLoading(true);
    try {
      const res = await fetch(`/api/payment-intents/${paymentIntentId}`, {
        headers: { "x-stripe-secret-key": secretKey },
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Failed to retrieve");
      setData(json);
      setLastSynced(new Date());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  }

  const summary = data as Record<string, unknown> | null;

  return (
    <div className="bg-zinc-900 border border-zinc-700 rounded-xl p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-1">
        <h2 className="text-base font-semibold text-white">API Inspector</h2>
        <div className="flex items-center gap-2">
          {loading && (
            <span className="flex items-center gap-1 text-xs text-zinc-500">
              <span className="w-2.5 h-2.5 border-2 border-zinc-600 border-t-zinc-400 rounded-full animate-spin" />
              Syncing...
            </span>
          )}
          {!loading && lastSynced && (
            <span className="text-xs text-zinc-600">
              synced {lastSynced.toLocaleTimeString()}
            </span>
          )}
          <button
            onClick={refresh}
            disabled={loading}
            className="text-xs text-indigo-400 hover:text-indigo-300 disabled:opacity-50 transition-colors border border-indigo-800/60 hover:border-indigo-600 px-2.5 py-1 rounded-lg"
          >
            Refresh
          </button>
        </div>
      </div>

      <p className="text-zinc-600 text-xs font-mono mb-4 break-all">{paymentIntentId}</p>

      {/* Tabs */}
      <div className="flex gap-2 mb-4">
        {(["summary", "raw"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`text-xs px-3 py-1.5 rounded-lg transition-colors ${
              tab === t
                ? "bg-indigo-600 text-white"
                : "text-zinc-400 hover:text-white border border-zinc-700"
            }`}
          >
            {t === "summary" ? "Summary" : "Raw JSON"}
          </button>
        ))}
      </div>

      {error && <p className="text-red-400 text-xs mb-3">{error}</p>}

      {/* Summary view */}
      {summary && tab === "summary" && (
        <div className="space-y-2.5">
          {[
            { label: "ID",     value: String(summary.id ?? "") },
            {
              label: "Status",
              value: String(summary.status ?? ""),
              highlight: true,
            },
            {
              label: "Amount",
              value: `${((Number(summary.amount) || 0) / 100).toFixed(2)} ${String(summary.currency ?? "").toUpperCase()}`,
            },
            {
              label: "Created",
              value: summary.created
                ? new Date(Number(summary.created) * 1000).toLocaleString()
                : "",
            },
          ].map(({ label, value, highlight }) => (
            <div key={label} className="flex justify-between items-center">
              <span className="text-xs text-zinc-500">{label}</span>
              <span
                className={`font-mono text-xs ${
                  highlight ? "text-indigo-300 font-medium" : "text-zinc-300"
                }`}
              >
                {value}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Raw JSON view */}
      {summary && tab === "raw" && (
        <pre className="text-xs text-zinc-300 bg-zinc-800 rounded-lg p-4 overflow-auto max-h-80 leading-relaxed">
          {JSON.stringify((summary as Record<string, unknown>).raw ?? summary, null, 2)}
        </pre>
      )}

      {!summary && !error && (
        <p className="text-zinc-600 text-xs">Click Refresh to load the latest data from Stripe.</p>
      )}
    </div>
  );
}
