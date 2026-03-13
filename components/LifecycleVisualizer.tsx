"use client";

import { useState } from "react";

// ─── State metadata ──────────────────────────────────────────────────────────

interface AllowedAction {
  label: string;
  description: string;
  endpoint: string;
  actionKey: "confirm" | "capture" | "none";
  actor: "frontend" | "backend" | "stripe" | "customer";
}

interface StateInfo {
  label: string;
  description: string;
  actor: string;
  actorColor: string;
  allowedAction: AllowedAction;
  apiSnippet: { label: string; nodejs: string; curl: string };
}

const STATE_INFO: Record<string, StateInfo> = {
  requires_payment_method: {
    label: "Awaiting Payment Method",
    description:
      "PaymentIntent created. No payment method attached. The frontend collects card details via Stripe Elements and calls confirmCardPayment() or confirmPayment() to attach and confirm.",
    actor: "Frontend",
    actorColor: "text-indigo-300 bg-indigo-900/40 border-indigo-700",
    allowedAction: {
      label: "Confirm Payment",
      description: "Frontend attaches a payment method via Stripe Elements and confirms the payment.",
      endpoint: "stripe.confirmCardPayment(clientSecret, { payment_method })",
      actionKey: "none",
      actor: "frontend",
    },
    apiSnippet: {
      label: "Confirm payment (client-side)",
      nodejs: `// Called from the browser via Stripe.js
const { error, paymentIntent } = await stripe.confirmCardPayment(
  clientSecret,
  { payment_method: { card: cardElement } }
);`,
      curl: `# Client-side only — use stripe.confirmCardPayment() or
# stripe.confirmPayment() in the browser via Stripe.js`,
    },
  },

  requires_confirmation: {
    label: "Backend Confirmation Required",
    description:
      "Payment method attached but not yet confirmed. When confirmation_method is manual, the backend must explicitly call confirm() before Stripe initiates processing with the card network.",
    actor: "Backend",
    actorColor: "text-orange-300 bg-orange-900/40 border-orange-700",
    allowedAction: {
      label: "Confirm via Backend",
      description: "Backend calls paymentIntents.confirm() to trigger processing.",
      endpoint: "POST /v1/payment_intents/{id}/confirm",
      actionKey: "confirm",
      actor: "backend",
    },
    apiSnippet: {
      label: "Confirm payment intent",
      nodejs: `await stripe.paymentIntents.confirm(paymentIntentId);
// Transitions: requires_confirmation → processing`,
      curl: `curl -X POST https://api.stripe.com/v1/payment_intents/{id}/confirm \\
  -u sk_test_...:`,
    },
  },

  processing: {
    label: "Processing",
    description:
      "Stripe is communicating with the card network and issuing bank to authorize the payment. This is usually brief. No action required — subscribe to webhooks for reliable completion notifications.",
    actor: "Stripe",
    actorColor: "text-blue-300 bg-blue-900/40 border-blue-700",
    allowedAction: {
      label: "Awaiting Stripe",
      description: "No action required. Stripe will transition to succeeded, requires_capture, or requires_action.",
      endpoint: "GET /v1/payment_intents/{id}",
      actionKey: "none",
      actor: "stripe",
    },
    apiSnippet: {
      label: "Poll for status",
      nodejs: `const pi = await stripe.paymentIntents.retrieve(paymentIntentId);
// Or listen to webhooks:
// payment_intent.succeeded
// payment_intent.payment_failed`,
      curl: `curl https://api.stripe.com/v1/payment_intents/{id} \\
  -u sk_test_...:`,
    },
  },

  requires_capture: {
    label: "Awaiting Capture",
    description:
      "Funds are authorized and held on the customer's card but not yet settled. The authorization hold expires in 7 days. Call capture() to settle the funds to your Stripe balance.",
    actor: "Backend",
    actorColor: "text-cyan-300 bg-cyan-900/40 border-cyan-700",
    allowedAction: {
      label: "Capture Funds",
      description: "Settle the authorized hold — funds transfer to your Stripe balance.",
      endpoint: "POST /v1/payment_intents/{id}/capture",
      actionKey: "capture",
      actor: "backend",
    },
    apiSnippet: {
      label: "Capture funds",
      nodejs: `await stripe.paymentIntents.capture(paymentIntentId);
// Transitions: requires_capture → succeeded`,
      curl: `curl -X POST https://api.stripe.com/v1/payment_intents/{id}/capture \\
  -u sk_test_...:`,
    },
  },

  requires_action: {
    label: "Customer Authentication Required",
    description:
      "Additional authentication required — typically 3DS or SCA. Stripe.js automatically handles the redirect or popup flow. No backend action needed; the browser resolves the promise once authentication completes.",
    actor: "Customer",
    actorColor: "text-purple-300 bg-purple-900/40 border-purple-700",
    allowedAction: {
      label: "3DS handled by Stripe.js",
      description: "Stripe.js manages the authentication popup/redirect automatically.",
      endpoint: "stripe.handleNextAction({ clientSecret })",
      actionKey: "none",
      actor: "customer",
    },
    apiSnippet: {
      label: "Handle next action (automatic)",
      nodejs: `// Stripe.js handles 3DS automatically when you call:
const { error, paymentIntent } =
  await stripe.confirmCardPayment(clientSecret);
// confirmPayment() also handles this transparently`,
      curl: `# 3DS is a browser interaction — cannot be triggered via cURL.
# Use stripe.js confirmCardPayment() or confirmPayment().`,
    },
  },

  succeeded: {
    label: "Succeeded",
    description:
      "Payment complete. Funds are captured and will settle to your Stripe balance within 1–2 business days. The PaymentIntent is now terminal and immutable.",
    actor: "Done",
    actorColor: "text-green-300 bg-green-900/40 border-green-700",
    allowedAction: {
      label: "No action required",
      description: "Use latest_charge for receipts, refunds, or dispute management.",
      endpoint: "GET /v1/payment_intents/{id}",
      actionKey: "none",
      actor: "stripe",
    },
    apiSnippet: {
      label: "Retrieve final state",
      nodejs: `const pi = await stripe.paymentIntents.retrieve(paymentIntentId);
// pi.status === 'succeeded'
// pi.latest_charge — charge ID for receipts / refunds`,
      curl: `curl https://api.stripe.com/v1/payment_intents/{id} \\
  -u sk_test_...:`,
    },
  },

  canceled: {
    label: "Canceled",
    description:
      "The PaymentIntent was canceled or expired. Uncaptured authorizations are automatically released and the hold is lifted from the customer's card.",
    actor: "Done",
    actorColor: "text-red-300 bg-red-900/40 border-red-700",
    allowedAction: {
      label: "Create new PaymentIntent",
      description: "This PaymentIntent cannot be reused. Create a new one to retry.",
      endpoint: "POST /v1/payment_intents",
      actionKey: "none",
      actor: "backend",
    },
    apiSnippet: {
      label: "Create a new PaymentIntent",
      nodejs: `const pi = await stripe.paymentIntents.create({
  amount: 2000,
  currency: 'usd',
});`,
      curl: `curl https://api.stripe.com/v1/payment_intents \\
  -u sk_test_...: \\
  -d amount=2000 \\
  -d currency=usd`,
    },
  },
};

// ─── Status ring colors ───────────────────────────────────────────────────────

const STATUS_RING: Record<string, string> = {
  requires_payment_method: "border-yellow-500 text-yellow-300 bg-yellow-500/10 ring-yellow-500/30",
  requires_confirmation:   "border-orange-500 text-orange-300 bg-orange-500/10 ring-orange-500/30",
  requires_capture:        "border-cyan-500   text-cyan-300   bg-cyan-500/10   ring-cyan-500/30",
  processing:              "border-blue-500   text-blue-300   bg-blue-500/10   ring-blue-500/30",
  requires_action:         "border-purple-500 text-purple-300 bg-purple-500/10 ring-purple-500/30",
  succeeded:               "border-green-500  text-green-300  bg-green-500/10  ring-green-500/30",
  canceled:                "border-red-500    text-red-300    bg-red-500/10    ring-red-500/30",
};

// ─── Flow computation ─────────────────────────────────────────────────────────

function getFlow(capture = "automatic", confirmation = "automatic"): string[] {
  const flow = ["requires_payment_method"];
  if (confirmation === "manual") flow.push("requires_confirmation");
  flow.push("processing");
  if (capture === "manual") flow.push("requires_capture");
  flow.push("succeeded");
  return flow;
}

// ─── Props ────────────────────────────────────────────────────────────────────

interface Props {
  status: string | null;
  captureMethod?: string;
  confirmationMethod?: string;
  paymentIntentId?: string;
  secretKey?: string;
  onStatusChange?: (status: string) => void;
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function LifecycleVisualizer({
  status,
  captureMethod,
  confirmationMethod,
  paymentIntentId,
  secretKey,
  onStatusChange,
}: Props) {
  const hasConfig = !!(captureMethod || confirmationMethod);
  const flow = getFlow(captureMethod, confirmationMethod);

  if (!status && !hasConfig) {
    return (
      <Shell>
        <div className="flex items-center gap-2.5 py-4 text-zinc-600">
          <div className="w-2 h-2 rounded-full bg-zinc-800 border border-zinc-700" />
          <p className="text-xs font-mono">Connect Stripe to begin tracking payment state</p>
        </div>
      </Shell>
    );
  }

  // Predicted: config set, no intent yet — show requires_payment_method as start
  const displayStatus = status ?? "requires_payment_method";
  const info: StateInfo = STATE_INFO[displayStatus] ?? {
    label: displayStatus,
    description: "Stripe returned an unexpected status.",
    actor: "Unknown",
    actorColor: "text-zinc-400 bg-zinc-800 border-zinc-700",
    allowedAction: {
      label: "No action", description: "", endpoint: "", actionKey: "none", actor: "stripe",
    },
    apiSnippet: {
      label: "Retrieve",
      nodejs: `stripe.paymentIntents.retrieve(id)`,
      curl: `curl https://api.stripe.com/v1/payment_intents/{id} -u sk_test_...:`,
    },
  };
  const isPredicted = !status;

  return (
    <Shell>
      {/* Mode badge */}
      <ModeBadge
        predicted={isPredicted}
        captureMethod={captureMethod}
        confirmationMethod={confirmationMethod}
      />

      {/* Flow diagram */}
      <FlowDiagram
        flow={flow}
        activeStatus={displayStatus}
        realStatus={status}
      />

      {/* STATE section */}
      <Section label="STATE">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-mono text-zinc-500 mb-0.5">{displayStatus}</p>
            <p className="text-sm font-semibold text-white leading-snug">{info.label}</p>
            <p className="text-xs text-zinc-400 leading-relaxed mt-1.5">{info.description}</p>
          </div>
          <div className="flex flex-col items-end gap-1.5 shrink-0">
            {isPredicted && (
              <span className="text-xs text-zinc-600 font-mono">start state</span>
            )}
            <span className={`text-xs font-medium px-2 py-0.5 rounded-full border ${info.actorColor}`}>
              {info.actor}
            </span>
          </div>
        </div>
      </Section>

      {/* ALLOWED ACTIONS section */}
      <Section label="ALLOWED ACTIONS">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1">
            <p className="text-xs font-semibold text-white mb-0.5">{info.allowedAction.label}</p>
            <p className="text-xs text-zinc-400 leading-relaxed">{info.allowedAction.description}</p>
            <p className="text-xs font-mono text-zinc-600 mt-1.5 break-all">
              {info.allowedAction.endpoint}
            </p>
          </div>
          {!isPredicted && (
            <ActionButton
              actionKey={info.allowedAction.actionKey}
              paymentIntentId={paymentIntentId}
              secretKey={secretKey}
              onStatusChange={onStatusChange}
            />
          )}
        </div>
      </Section>

      {/* API CALL section */}
      <Section label="API CALL">
        <ApiSnippet snippet={info.apiSnippet} />
      </Section>
    </Shell>
  );
}

// ─── Shell ────────────────────────────────────────────────────────────────────

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-zinc-900 border border-zinc-700 rounded-xl overflow-hidden">
      <div className="px-5 py-4 border-b border-zinc-800 flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-white">Lifecycle</h2>
          <p className="text-zinc-500 text-xs mt-0.5">PaymentIntent state machine</p>
        </div>
      </div>
      <div className="p-5 space-y-4">{children}</div>
    </div>
  );
}

// ─── Section wrapper ──────────────────────────────────────────────────────────

function Section({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-[10px] font-semibold tracking-widest uppercase text-zinc-600 mb-2">
        {label}
      </p>
      <div className="bg-zinc-800/40 border border-zinc-700/50 rounded-lg p-3.5">
        {children}
      </div>
    </div>
  );
}

// ─── Mode badge ───────────────────────────────────────────────────────────────

function ModeBadge({
  predicted,
  captureMethod,
  confirmationMethod,
}: {
  predicted: boolean;
  captureMethod?: string;
  confirmationMethod?: string;
}) {
  return (
    <div className="flex items-center gap-2 flex-wrap">
      <span
        className={`text-xs font-mono px-2 py-0.5 rounded-full border ${
          predicted
            ? "text-zinc-500 border-zinc-700 bg-zinc-800"
            : "text-green-400 border-green-800 bg-green-900/30"
        }`}
      >
        {predicted ? "○ predicted" : "● live"}
      </span>
      {captureMethod && (
        <span className="text-xs text-zinc-600 font-mono">
          capture: <span className="text-zinc-400">{captureMethod}</span>
          {" · "}
          confirmation: <span className="text-zinc-400">{confirmationMethod ?? "automatic"}</span>
        </span>
      )}
    </div>
  );
}

// ─── Flow diagram ─────────────────────────────────────────────────────────────

function FlowDiagram({
  flow,
  activeStatus,
  realStatus,
}: {
  flow: string[];
  activeStatus: string;
  realStatus: string | null;
}) {
  const activeIndex = flow.indexOf(activeStatus);
  const isPredicted = !realStatus;

  return (
    <div className="flex flex-wrap items-center gap-y-3 gap-x-1">
      {flow.map((step, i) => {
        const isActive = step === activeStatus;
        const isPast   = !isPredicted && activeIndex > i;
        const ringClass = STATUS_RING[step] ?? "border-zinc-500 text-zinc-300 bg-zinc-700/30 ring-zinc-500/30";

        return (
          <div key={step} className="flex items-center gap-1">
            <div className="relative">
              {isActive && isPredicted && (
                <span className="absolute -top-4 left-1/2 -translate-x-1/2 text-[9px] text-zinc-500 whitespace-nowrap font-sans">
                  starts here
                </span>
              )}
              <div
                className={`px-2.5 py-1 rounded-full border text-xs font-mono transition-all ${
                  isActive
                    ? `${ringClass} font-semibold ring-2 ring-offset-1 ring-offset-zinc-900`
                    : isPast
                    ? "border-zinc-800 text-zinc-600 line-through"
                    : "border-zinc-800 text-zinc-700 border-dashed"
                }`}
              >
                {step}
              </div>
            </div>
            {i < flow.length - 1 && (
              <span className={`text-xs ${isPast ? "text-zinc-600" : "text-zinc-800"}`}>→</span>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ─── Action buttons ───────────────────────────────────────────────────────────

function ActionButton({
  actionKey,
  paymentIntentId,
  secretKey,
  onStatusChange,
}: {
  actionKey: string;
  paymentIntentId?: string;
  secretKey?: string;
  onStatusChange?: (status: string) => void;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (actionKey === "none" || !paymentIntentId || !secretKey) return null;

  const endpoint =
    actionKey === "capture"
      ? `/api/payment-intents/${paymentIntentId}/capture`
      : `/api/payment-intents/${paymentIntentId}/confirm`;

  const label     = actionKey === "capture" ? "Capture →" : "Confirm via Backend →";
  const loadLabel = actionKey === "capture" ? "Capturing..." : "Confirming...";
  const color     = actionKey === "capture"
    ? "bg-cyan-600 hover:bg-cyan-500"
    : "bg-orange-600 hover:bg-orange-500";

  async function handleAction() {
    setError("");
    setLoading(true);
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "x-stripe-secret-key": secretKey! },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Action failed");
      onStatusChange?.(data.status);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-1 shrink-0">
      <button
        onClick={handleAction}
        disabled={loading}
        className={`${color} disabled:opacity-50 text-white text-xs font-medium px-3.5 py-1.5 rounded-lg transition-colors flex items-center gap-1.5`}
      >
        {loading ? (
          <>
            <span className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            {loadLabel}
          </>
        ) : (
          label
        )}
      </button>
      {error && <p className="text-xs text-red-400 text-right max-w-32">{error}</p>}
    </div>
  );
}

// ─── API snippet ──────────────────────────────────────────────────────────────

function ApiSnippet({
  snippet,
}: {
  snippet: { label: string; nodejs: string; curl: string };
}) {
  const [tab, setTab] = useState<"nodejs" | "curl">("nodejs");

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs text-zinc-500">{snippet.label}</span>
        <div className="flex gap-1">
          {(["nodejs", "curl"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`text-xs px-2 py-0.5 rounded transition-colors ${
                tab === t ? "bg-zinc-700 text-zinc-200" : "text-zinc-500 hover:text-zinc-300"
              }`}
            >
              {t === "nodejs" ? "Node.js" : "cURL"}
            </button>
          ))}
        </div>
      </div>
      <pre className="text-xs font-mono text-zinc-300 bg-zinc-900/80 border border-zinc-700/40 rounded-lg p-3 overflow-x-auto leading-relaxed whitespace-pre">
        {tab === "nodejs" ? snippet.nodejs : snippet.curl}
      </pre>
    </div>
  );
}
