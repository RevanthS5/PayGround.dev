"use client";

import { useState, useEffect } from "react";

interface PaymentIntentResult {
  id: string;
  client_secret: string;
  status: string;
  amount: number;
  currency: string;
  created: number;
  raw: object;
}

interface MetadataRow {
  id: number;
  key: string;
  value: string;
}

export interface PaymentConfig {
  paymentMethodTypes: string[];
  captureMethod: string;
  confirmationMethod: string;
}

interface Props {
  secretKey: string;
  onPaymentIntentCreated: (result: PaymentIntentResult) => void;
  onConfigChange: (config: PaymentConfig) => void;
}

const CURRENCIES = ["usd", "eur", "gbp", "cad", "aud", "jpy", "inr", "sgd", "chf", "mxn"];
const ZERO_DECIMAL = new Set(["jpy", "krw", "vnd", "bif", "gnf"]);

const PAYMENT_METHOD_OPTIONS = [
  { value: "card",             label: "card" },
  { value: "us_bank_account",  label: "us_bank_account" },
  { value: "link",             label: "link" },
];

const CAPTURE_METHODS = ["automatic", "automatic_async", "manual"] as const;
const CONFIRMATION_METHODS = ["automatic", "manual"] as const;

// ─── Combination validation ───────────────────────────────────────────────────

type ValidationResult =
  | { state: "valid" }
  | { state: "backend_required"; reasons: string[] }
  | { state: "invalid"; reason: string };

function validateConfig(
  paymentMethodTypes: string[],
  captureMethod: string,
  confirmationMethod: string
): ValidationResult {
  // us_bank_account and link do not support manual capture
  const noManualCapture = ["us_bank_account", "link"];
  if (captureMethod === "manual" && paymentMethodTypes.some((m) => noManualCapture.includes(m))) {
    const bad = paymentMethodTypes.filter((m) => noManualCapture.includes(m)).join(", ");
    return {
      state: "invalid",
      reason: `${bad} does not support manual capture — bank debits and wallets cannot be separately authorized and captured.`,
    };
  }

  const reasons: string[] = [];
  if (confirmationMethod === "manual") {
    reasons.push("Backend must call POST /payment_intents/{id}/confirm to initiate processing.");
  }
  if (captureMethod === "manual") {
    reasons.push("Backend must call POST /payment_intents/{id}/capture to settle authorized funds.");
  }

  if (reasons.length > 0) return { state: "backend_required", reasons };
  return { state: "valid" };
}

let metaIdCounter = 2;

export default function PaymentCreator({ secretKey, onPaymentIntentCreated, onConfigChange }: Props) {
  // Config state
  const [amount, setAmount] = useState("20.00");
  const [currency, setCurrency] = useState("usd");
  const [paymentMethodTypes, setPaymentMethodTypes] = useState<string[]>(["card"]);
  const [captureMethod, setCaptureMethod] = useState<string>("automatic");
  const [confirmationMethod, setConfirmationMethod] = useState<string>("automatic");
  const [metadataRows, setMetadataRows] = useState<MetadataRow[]>([
    { id: 1, key: "", value: "" },
  ]);

  // Notify parent whenever config changes
  useEffect(() => {
    onConfigChange({ paymentMethodTypes, captureMethod, confirmationMethod });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paymentMethodTypes, captureMethod, confirmationMethod]);

  // Submit state
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // --- Validation ---
  const validation = validateConfig(paymentMethodTypes, captureMethod, confirmationMethod);

  // --- Derived payload (what hits Stripe) ---
  const cur = currency.toLowerCase();
  const numericAmount = parseFloat(amount) || 0;
  const stripeAmount = ZERO_DECIMAL.has(cur)
    ? Math.round(numericAmount)
    : Math.round(numericAmount * 100);

  const metadataObject = metadataRows
    .filter((r) => r.key.trim() !== "")
    .reduce<Record<string, string>>((acc, r) => {
      acc[r.key.trim()] = r.value;
      return acc;
    }, {});

  const payload: Record<string, unknown> = {
    amount: stripeAmount,
    currency: cur,
    payment_method_types: paymentMethodTypes,
    capture_method: captureMethod,
    confirmation_method: confirmationMethod,
  };
  if (Object.keys(metadataObject).length > 0) {
    payload.metadata = metadataObject;
  }

  // --- Handlers ---
  function togglePaymentMethod(value: string) {
    setPaymentMethodTypes((prev) =>
      prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value]
    );
  }

  function addMetadataRow() {
    setMetadataRows((prev) => [...prev, { id: metaIdCounter++, key: "", value: "" }]);
  }

  function removeMetadataRow(id: number) {
    setMetadataRows((prev) => prev.filter((r) => r.id !== id));
  }

  function updateMetadataRow(id: number, field: "key" | "value", val: string) {
    setMetadataRows((prev) =>
      prev.map((r) => (r.id === id ? { ...r, [field]: val } : r))
    );
  }

  async function handleCreate() {
    if (paymentMethodTypes.length === 0) {
      setError("Select at least one payment method type.");
      return;
    }
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/payment-intents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          secretKey,
          amount,
          currency,
          payment_method_types: paymentMethodTypes,
          capture_method: captureMethod,
          confirmation_method: confirmationMethod,
          metadata: metadataObject,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create payment intent");
      onPaymentIntentCreated(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="bg-zinc-900 border border-zinc-700 rounded-xl overflow-hidden">
      {/* Header */}
      <div className="px-6 py-4 border-b border-zinc-800">
        <h2 className="text-base font-semibold text-white">Payment Creator</h2>
        <p className="text-zinc-500 text-xs mt-0.5">
          Configure the PaymentIntent payload — live preview updates as you type.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-zinc-800">
        {/* ── Left: Configure ── */}
        <div className="p-6 space-y-5">
          <p className="text-xs font-semibold text-zinc-400 uppercase tracking-widest">
            Configure API Payload
          </p>

          {/* Amount + Currency */}
          <div className="flex gap-3">
            <div className="flex-1">
              <label className="block text-xs text-zinc-400 mb-1.5">
                amount
                <span className="text-zinc-600 ml-1 normal-case font-normal">
                  ({ZERO_DECIMAL.has(cur) ? "units" : "dollars → cents"})
                </span>
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-indigo-500 font-mono"
              />
            </div>
            <div className="w-28">
              <label className="block text-xs text-zinc-400 mb-1.5">currency</label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500 font-mono"
              >
                {CURRENCIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>

          {/* payment_method_types */}
          <div>
            <label className="block text-xs text-zinc-400 mb-2">payment_method_types</label>
            <div className="flex flex-wrap gap-2">
              {PAYMENT_METHOD_OPTIONS.map(({ value, label }) => {
                const checked = paymentMethodTypes.includes(value);
                return (
                  <button
                    key={value}
                    type="button"
                    onClick={() => togglePaymentMethod(value)}
                    className={`px-2.5 py-1 rounded-md border text-xs font-mono transition-colors ${
                      checked
                        ? "bg-indigo-600/20 border-indigo-500 text-indigo-300"
                        : "bg-zinc-800 border-zinc-700 text-zinc-500 hover:border-zinc-500"
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* capture_method */}
          <div>
            <label className="block text-xs text-zinc-400 mb-1.5">capture_method</label>
            <div className="flex gap-2">
              {CAPTURE_METHODS.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setCaptureMethod(m)}
                  className={`flex-1 py-1.5 rounded-lg border text-xs font-mono transition-colors ${
                    captureMethod === m
                      ? "bg-indigo-600/20 border-indigo-500 text-indigo-300"
                      : "bg-zinc-800 border-zinc-700 text-zinc-500 hover:border-zinc-500"
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          {/* confirmation_method */}
          <div>
            <label className="block text-xs text-zinc-400 mb-1.5">confirmation_method</label>
            <div className="flex gap-2">
              {CONFIRMATION_METHODS.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setConfirmationMethod(m)}
                  className={`flex-1 py-1.5 rounded-lg border text-xs font-mono transition-colors ${
                    confirmationMethod === m
                      ? "bg-indigo-600/20 border-indigo-500 text-indigo-300"
                      : "bg-zinc-800 border-zinc-700 text-zinc-500 hover:border-zinc-500"
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          {/* metadata */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs text-zinc-400">metadata</label>
              <button
                type="button"
                onClick={addMetadataRow}
                className="text-xs text-indigo-400 hover:text-indigo-300 transition-colors"
              >
                + add key
              </button>
            </div>
            <div className="space-y-2">
              {metadataRows.map((row) => (
                <div key={row.id} className="flex gap-2 items-center">
                  <input
                    type="text"
                    placeholder="key"
                    value={row.key}
                    onChange={(e) => updateMetadataRow(row.id, "key", e.target.value)}
                    className="flex-1 bg-zinc-800 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-indigo-500 font-mono"
                  />
                  <input
                    type="text"
                    placeholder="value"
                    value={row.value}
                    onChange={(e) => updateMetadataRow(row.id, "value", e.target.value)}
                    className="flex-1 bg-zinc-800 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-indigo-500 font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => removeMetadataRow(row.id)}
                    className="text-zinc-600 hover:text-red-400 transition-colors text-base leading-none px-1"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ── Right: Live payload preview ── */}
        <div className="p-6 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <p className="text-xs font-semibold text-zinc-400 uppercase tracking-widest">
              API Payload
            </p>
            <div className="flex items-center gap-1.5 text-xs text-zinc-600">
              <span className="font-mono text-zinc-700">POST</span>
              <span className="font-mono text-indigo-400/70">/v1/payment_intents</span>
            </div>
          </div>

          <pre className="flex-1 bg-zinc-800/60 border border-zinc-700 rounded-xl p-4 text-xs font-mono text-zinc-200 overflow-auto leading-relaxed min-h-48">
            {JSON.stringify(payload, null, 2)}
          </pre>

          {ZERO_DECIMAL.has(cur) && (
            <p className="text-xs text-amber-500/70 mt-2">
              {cur.toUpperCase()} is a zero-decimal currency — amount is passed as-is.
            </p>
          )}
        </div>
      </div>

      {/* Footer: validation status + Create button */}
      <div className="px-6 py-4 border-t border-zinc-800 space-y-3">
        {/* Validation banner */}
        {validation.state === "invalid" && (
          <div className="flex items-start gap-2.5 bg-red-900/20 border border-red-800/50 rounded-lg px-3.5 py-2.5">
            <span className="text-red-400 text-sm leading-none mt-0.5">✕</span>
            <div>
              <p className="text-xs font-semibold text-red-300 mb-0.5">Invalid combination</p>
              <p className="text-xs text-red-400/80 leading-relaxed">{validation.reason}</p>
            </div>
          </div>
        )}

        {validation.state === "backend_required" && (
          <div className="flex items-start gap-2.5 bg-indigo-950/50 border border-indigo-800/40 rounded-lg px-3.5 py-2.5">
            <span className="text-indigo-400 text-sm leading-none mt-0.5">💡</span>
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-indigo-300">Dev Tip — how this flow works</p>
              {validation.reasons.map((r, i) => (
                <p key={i} className="text-xs text-indigo-300/70 leading-relaxed font-mono">{r}</p>
              ))}
              <p className="text-xs text-zinc-500 pt-0.5">
                Use the <span className="text-zinc-300">Lifecycle panel</span> to simulate these backend calls after creation.
              </p>
            </div>
          </div>
        )}

        {validation.state === "valid" && !error && (
          <div className="flex items-center gap-2 text-xs text-zinc-600">
            <span className="text-green-500">✓</span>
            <span>Standard flow — ready to create PaymentIntent on Stripe.</span>
          </div>
        )}

        {/* API error from Stripe */}
        {error && (
          <p className="text-red-400 text-xs">{error}</p>
        )}

        {/* Create button */}
        <div className="flex justify-end">
          <button
            type="button"
            onClick={handleCreate}
            disabled={loading || paymentMethodTypes.length === 0 || validation.state === "invalid"}
            className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-medium px-5 py-2 rounded-lg transition-colors flex items-center gap-2"
          >
            {loading ? (
              <>
                <span className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Creating...
              </>
            ) : (
              "Create PaymentIntent"
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
