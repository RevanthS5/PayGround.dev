"use client";

import { useState, useEffect, useRef, useCallback } from "react";

// ─── Types ────────────────────────────────────────────────────────────────────

interface StripeEvent {
  id: string;
  type: string;
  created: number;
  livemode: boolean;
  data: { object: Record<string, unknown> };
  request: { id: string | null; idempotency_key: string | null } | null;
}

// ─── Event display metadata ───────────────────────────────────────────────────

const EVENT_META: Record<
  string,
  { label: string; lifecycleState: string; pillColor: string; dotColor: string }
> = {
  "payment_intent.created": {
    label: "PaymentIntent Created",
    lifecycleState: "requires_payment_method",
    pillColor: "text-yellow-300 border-yellow-700/60 bg-yellow-900/20",
    dotColor: "border-yellow-500 bg-yellow-500/20",
  },
  "payment_intent.processing": {
    label: "Processing Started",
    lifecycleState: "processing",
    pillColor: "text-blue-300 border-blue-700/60 bg-blue-900/20",
    dotColor: "border-blue-500 bg-blue-500/20",
  },
  "payment_intent.amount_capturable_updated": {
    label: "Funds Authorized (Capturable)",
    lifecycleState: "requires_capture",
    pillColor: "text-cyan-300 border-cyan-700/60 bg-cyan-900/20",
    dotColor: "border-cyan-500 bg-cyan-500/20",
  },
  "payment_intent.succeeded": {
    label: "Payment Succeeded",
    lifecycleState: "succeeded",
    pillColor: "text-green-300 border-green-700/60 bg-green-900/20",
    dotColor: "border-green-500 bg-green-500/20",
  },
  "payment_intent.payment_failed": {
    label: "Payment Failed",
    lifecycleState: "—",
    pillColor: "text-red-300 border-red-700/60 bg-red-900/20",
    dotColor: "border-red-500 bg-red-500/20",
  },
  "payment_intent.canceled": {
    label: "PaymentIntent Canceled",
    lifecycleState: "canceled",
    pillColor: "text-red-300 border-red-700/60 bg-red-900/20",
    dotColor: "border-red-500 bg-red-500/20",
  },
  "payment_intent.requires_action": {
    label: "Customer Action Required (3DS)",
    lifecycleState: "requires_action",
    pillColor: "text-purple-300 border-purple-700/60 bg-purple-900/20",
    dotColor: "border-purple-500 bg-purple-500/20",
  },
};

const POLL_INTERVAL_MS = 2000;

// ─── Props ────────────────────────────────────────────────────────────────────

interface Props {
  paymentIntentId: string | null;
  secretKey: string;
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function WebhookVisualizer({ paymentIntentId, secretKey }: Props) {
  const [events, setEvents] = useState<StripeEvent[]>([]);
  const [initialLoading, setInitialLoading] = useState(true);
  const [error, setError] = useState("");
  const [lastPoll, setLastPoll] = useState<Date | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [expandedTab, setExpandedTab] = useState<"metadata" | "raw">("metadata");

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchEvents = useCallback(async () => {
    if (!paymentIntentId) return;
    try {
      const res = await fetch(
        `/api/events?paymentIntentId=${encodeURIComponent(paymentIntentId)}`,
        { headers: { "x-stripe-secret-key": secretKey } }
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Failed to fetch events");
      setEvents(json.events ?? []);
      setLastPoll(new Date());
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setInitialLoading(false);
    }
  }, [paymentIntentId, secretKey]);

  useEffect(() => {
    if (!paymentIntentId) return;
    fetchEvents();
    intervalRef.current = setInterval(fetchEvents, POLL_INTERVAL_MS);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [fetchEvents, paymentIntentId]);

  // Sort oldest → newest so the timeline reads top-to-bottom chronologically
  const sorted = [...events].sort((a, b) => a.created - b.created);
  const latestIndex = sorted.length - 1;

  // ── Placeholder: no PaymentIntent yet ────────────────────────────────────
  if (!paymentIntentId) {
    return (
      <div className="bg-zinc-900 border border-zinc-700 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-zinc-800">
          <h2 className="text-base font-semibold text-white">Webhook Events</h2>
          <p className="text-zinc-500 text-xs mt-0.5">Live event stream via Stripe Events API</p>
        </div>
        <div className="p-5 space-y-4">
          <div className="flex items-start gap-2.5 bg-indigo-950/50 border border-indigo-800/40 rounded-lg px-3.5 py-2.5">
            <span className="text-indigo-400 text-sm leading-none mt-0.5">💡</span>
            <div className="space-y-0.5">
              <p className="text-xs font-semibold text-indigo-300">Forward webhooks locally</p>
              <p className="text-xs text-indigo-300/60 font-mono leading-relaxed">
                stripe listen --forward-to localhost:3000/api/webhook
              </p>
              <p className="text-xs text-zinc-600 pt-0.5">
                Events are fetched directly from Stripe — no local listener required.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2.5 py-2 text-zinc-600">
            <span className="w-2 h-2 rounded-full border border-zinc-700 bg-zinc-800" />
            <p className="text-xs font-mono">Waiting for a PaymentIntent — events will appear here.</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-zinc-900 border border-zinc-700 rounded-xl overflow-hidden">
      {/* Header */}
      <div className="px-5 py-4 border-b border-zinc-800 flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-white">Webhook Events</h2>
          <p className="text-zinc-500 text-xs mt-0.5">
            Live event stream via Stripe Events API
          </p>
        </div>
        <div className="flex items-center gap-2">
          {initialLoading ? (
            <span className="text-xs text-zinc-600">Loading...</span>
          ) : (
            <>
              <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
              <span className="text-xs text-zinc-600 font-mono">
                {lastPoll ? `polled ${lastPoll.toLocaleTimeString()}` : "polling..."}
              </span>
            </>
          )}
        </div>
      </div>

      <div className="p-5">
        {/* Setup tip */}
        <div className="flex items-start gap-2.5 bg-indigo-950/50 border border-indigo-800/40 rounded-lg px-3.5 py-2.5 mb-4">
          <span className="text-indigo-400 text-sm leading-none mt-0.5">💡</span>
          <div className="space-y-0.5">
            <p className="text-xs font-semibold text-indigo-300">Forward webhooks locally</p>
            <p className="text-xs text-indigo-300/60 font-mono leading-relaxed">
              stripe listen --forward-to localhost:3000/api/webhook
            </p>
            <p className="text-xs text-zinc-600 pt-0.5">
              Events below are fetched directly from Stripe — no local listener required.
            </p>
          </div>
        </div>

        {error && <p className="text-red-400 text-xs mb-3">{error}</p>}

        {/* Empty state */}
        {sorted.length === 0 && !initialLoading && (
          <div className="flex items-center gap-2.5 py-3 text-zinc-600">
            <span className="w-2 h-2 rounded-full border border-zinc-700 bg-zinc-800 animate-pulse" />
            <p className="text-xs font-mono">No events yet — polling every 2s...</p>
          </div>
        )}

        {/* Timeline */}
        {sorted.length > 0 && (
          <div className="relative">
            {/* Vertical connector line */}
            <div className="absolute left-[7px] top-3 bottom-3 w-px bg-zinc-800" />

            <div className="space-y-0.5">
              {sorted.map((event, i) => {
                const meta = EVENT_META[event.type];
                const isLatest = i === latestIndex;
                const isExpanded = expandedId === event.id;
                const dotColor = meta?.dotColor ?? "border-zinc-600 bg-zinc-800";

                return (
                  <div key={event.id}>
                    {/* Row button */}
                    <button
                      onClick={() => {
                        setExpandedId(isExpanded ? null : event.id);
                        setExpandedTab("metadata");
                      }}
                      className="w-full text-left pl-6 pr-3 py-2 rounded-lg hover:bg-zinc-800/50 transition-colors group relative"
                    >
                      {/* Timeline dot */}
                      <div
                        className={`absolute left-1.5 top-1/2 -translate-y-1/2 w-3 h-3 rounded-full border-2 transition-colors ${dotColor} ${
                          isLatest ? "ring-2 ring-offset-1 ring-offset-zinc-900 ring-current" : ""
                        }`}
                      />

                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2 min-w-0 flex-wrap">
                          <span
                            className={`text-xs font-mono px-2 py-0.5 rounded border whitespace-nowrap ${
                              meta?.pillColor ?? "text-zinc-400 border-zinc-700 bg-zinc-800/50"
                            }`}
                          >
                            {event.type}
                          </span>
                          {meta && (
                            <span className="text-xs text-zinc-500">{meta.label}</span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-xs text-zinc-600 font-mono">
                            {new Date(event.created * 1000).toLocaleTimeString()}
                          </span>
                          <span
                            className={`text-zinc-600 group-hover:text-zinc-400 text-sm transition-all ${
                              isExpanded ? "rotate-90" : ""
                            }`}
                          >
                            ›
                          </span>
                        </div>
                      </div>
                    </button>

                    {/* Expanded detail panel */}
                    {isExpanded && (
                      <div className="ml-6 mb-1 bg-zinc-800/40 border border-zinc-700/50 rounded-lg overflow-hidden">
                        {/* Tab bar */}
                        <div className="flex border-b border-zinc-700/50">
                          {(["metadata", "raw"] as const).map((t) => (
                            <button
                              key={t}
                              onClick={() => setExpandedTab(t)}
                              className={`text-xs px-3 py-2 transition-colors ${
                                expandedTab === t
                                  ? "text-white border-b-2 border-indigo-500"
                                  : "text-zinc-500 hover:text-zinc-300"
                              }`}
                            >
                              {t === "metadata" ? "Event Metadata" : "Raw Payload"}
                            </button>
                          ))}
                        </div>

                        {/* Metadata tab — Layer 2 */}
                        {expandedTab === "metadata" && (
                          <div className="p-3.5 space-y-2.5">
                            {[
                              { label: "Event ID", value: event.id },
                              { label: "Type", value: event.type },
                              {
                                label: "Object Type",
                                value:
                                  (event.data.object.object as string | undefined) ?? "—",
                              },
                              {
                                label: "Object ID",
                                value: (event.data.object.id as string | undefined) ?? "—",
                              },
                              {
                                label: "Lifecycle State",
                                value: meta?.lifecycleState ?? "—",
                              },
                              {
                                label: "Timestamp",
                                value: new Date(event.created * 1000).toLocaleString(),
                              },
                              {
                                label: "Mode",
                                value: event.livemode ? "Live" : "Test",
                              },
                              {
                                label: "Request ID",
                                value: event.request?.id ?? "—",
                              },
                            ].map(({ label, value }) => (
                              <div key={label} className="flex justify-between items-start gap-3">
                                <span className="text-xs text-zinc-500 shrink-0 pt-0.5">
                                  {label}
                                </span>
                                <span className="text-xs font-mono text-zinc-300 text-right break-all">
                                  {value}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Raw payload tab — Layer 3 */}
                        {expandedTab === "raw" && (
                          <pre className="p-3.5 text-xs text-zinc-300 font-mono overflow-auto max-h-72 leading-relaxed">
                            {JSON.stringify(event, null, 2)}
                          </pre>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Footer count */}
        {sorted.length > 0 && (
          <p className="text-xs text-zinc-700 font-mono mt-3 text-right">
            {sorted.length} event{sorted.length !== 1 ? "s" : ""}
          </p>
        )}
      </div>
    </div>
  );
}
