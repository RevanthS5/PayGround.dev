"use client";

// ─── Static data ──────────────────────────────────────────────────────────────

const LEARNING_GOALS = [
  {
    icon: "⬡",
    title: "Payment State Machines",
    body: "Every serious payment system models transactions as state machines — not simple function calls. Learn why that matters and how each state transition maps to a real-world event.",
  },
  {
    icon: "⚡",
    title: "Event-Driven Payment Backends",
    body: "Reliable payment systems react to events, not polling. Understand why webhooks are the foundation of correct payment integrations and how to reason about them.",
  },
  {
    icon: "⟳",
    title: "Authorization vs. Capture",
    body: "Authorizing funds and settling them are separate steps. Learn when to split them, what holds mean for customers, and how this affects your integration design.",
  },
  {
    icon: "⇄",
    title: "State ↔ Event Mapping",
    body: "Every state transition produces an event. Seeing both side-by-side makes it clear how your backend should be structured to handle payments reliably.",
  },
  {
    icon: "{}",
    title: "Live API Response Inspection",
    body: "Read the actual API objects that a payment provider returns at each stage — not sanitized documentation, but the raw JSON your backend will process.",
  },
];

const WORKFLOW_STEPS = [
  {
    num: "01",
    label: "Setup",
    description: "Connect your Stripe test keys. Validated against the live API — never stored on a server.",
    numColor: "text-indigo-400",
    border: "border-indigo-800/50",
  },
  {
    num: "02",
    label: "Create",
    description: "Configure a payment object. Choose capture method, confirmation method, payment types, and metadata.",
    numColor: "text-blue-400",
    border: "border-blue-800/50",
  },
  {
    num: "03",
    label: "Pay",
    description: "Attach a real payment method and confirm the payment. Trigger backend actions at each gate.",
    numColor: "text-cyan-400",
    border: "border-cyan-800/50",
  },
  {
    num: "04",
    label: "Inspect",
    description: "Examine the final state, the raw API object, and the complete webhook event timeline.",
    numColor: "text-green-400",
    border: "border-green-800/50",
  },
];

const ARCH_STEPS = [
  { label: "Browser",              color: "text-indigo-300 border-indigo-700/60 bg-indigo-900/20" },
  { label: "Next.js API Routes",   color: "text-blue-300   border-blue-700/60   bg-blue-900/20" },
  { label: "Stripe API",           color: "text-cyan-300   border-cyan-700/60   bg-cyan-900/20" },
  { label: "Events API",           color: "text-green-300  border-green-700/60  bg-green-900/20" },
  { label: "Lifecycle Visualizer", color: "text-amber-300  border-amber-700/60  bg-amber-900/20" },
];

const LIFECYCLE_STATES = [
  { label: "requires_payment_method", color: "border-yellow-600 text-yellow-300 bg-yellow-900/20" },
  { label: "processing",              color: "border-blue-600   text-blue-300   bg-blue-900/20" },
  { label: "requires_capture",        color: "border-cyan-600   text-cyan-300   bg-cyan-900/20" },
  { label: "succeeded",               color: "border-green-600  text-green-300  bg-green-900/20" },
];

const LIFECYCLE_VARIATIONS = [
  {
    capture: "automatic",
    confirmation: "automatic",
    flow: "Confirmed and captured immediately — the default flow.",
    badge: "default",
  },
  {
    capture: "manual",
    confirmation: "automatic",
    flow: "Auto-confirmed but funds only authorized. Backend must call capture() to settle.",
    badge: "backend",
  },
  {
    capture: "automatic",
    confirmation: "manual",
    flow: "Payment method attached; backend must call confirm() to initiate processing.",
    badge: "backend",
  },
  {
    capture: "manual",
    confirmation: "manual",
    flow: "Backend must explicitly confirm and then capture — full manual control.",
    badge: "backend",
  },
];

const WEBHOOK_EVENTS = [
  { type: "payment_intent.created",                   color: "text-yellow-300 border-yellow-700/50 bg-yellow-900/10" },
  { type: "payment_intent.processing",                color: "text-blue-300   border-blue-700/50   bg-blue-900/10" },
  { type: "payment_intent.amount_capturable_updated", color: "text-cyan-300   border-cyan-700/50   bg-cyan-900/10" },
  { type: "payment_intent.succeeded",                 color: "text-green-300  border-green-700/50  bg-green-900/10" },
  { type: "charge.succeeded",                         color: "text-green-300  border-green-700/50  bg-green-900/10" },
  { type: "charge.captured",                          color: "text-green-300  border-green-700/50  bg-green-900/10" },
];

const INTEGRATION_STEPS = [
  "You connect Stripe test keys (publishable + secret key).",
  "PayGround creates and manipulates real PaymentIntent objects via Stripe\u2019s API.",
  "Actions — attaching a payment method, confirming, capturing — trigger state transitions.",
  "Stripe emits events as those states change.",
  "PayGround retrieves events using Stripe\u2019s Events API and renders them in the webhook visualizer.",
];

// ─── Component ────────────────────────────────────────────────────────────────

interface Props {
  onGetStarted: () => void;
}

export default function LandingPage({ onGetStarted }: Props) {
  return (
    <div className="min-h-screen bg-zinc-950 text-white">
      {/* ── Nav ── */}
      <header className="border-b border-zinc-800/60 px-6 py-4 sticky top-0 bg-zinc-950/90 backdrop-blur z-10">
        <div className="max-w-5xl mx-auto flex items-center gap-3">
          <div className="w-7 h-7 bg-indigo-600 rounded-lg flex items-center justify-center text-xs font-bold shrink-0">
            P
          </div>
          <span className="text-sm font-semibold text-white">PayGround</span>
          <span className="text-xs text-zinc-600 ml-1 hidden sm:inline">Explore Payment Lifecycles and Webhook Events</span>
          <button
            onClick={onGetStarted}
            className="ml-auto bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium px-4 py-1.5 rounded-lg transition-colors"
          >
            Open Playground →
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 pb-24">

        {/* ── Hero ── */}
        <section className="pt-20 pb-16 text-center">
          <h1 className="text-4xl sm:text-5xl font-bold text-white leading-tight mb-5">
            Payment Systems Are{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-cyan-400">
              State Machines
            </span>
          </h1>

          <p className="text-zinc-400 text-lg max-w-2xl mx-auto leading-relaxed mb-4">
            Most tutorials show you API calls. PayGround shows you what actually happens
            inside the payment system — the state machine advancing, the events firing,
            the lifecycle unfolding in real time.
          </p>

          <p className="text-zinc-500 text-sm max-w-xl mx-auto leading-relaxed mb-3">
            Every production payment integration is built on two foundational concepts:
            state machines that track payment progress and event-driven architecture that
            signals what actually happened. PayGround makes both visible.
          </p>

          {/* Concrete "not a simulation" line */}
          <p className="text-zinc-300 text-sm font-mono max-w-md mx-auto mb-10">
            Real PaymentIntent objects. Real webhook events. Test mode only.
          </p>

          <div className="flex items-center justify-center gap-4 flex-wrap">
            <button
              onClick={onGetStarted}
              className="bg-indigo-600 hover:bg-indigo-500 text-white font-medium px-8 py-3 rounded-xl transition-colors text-sm"
            >
              Open Playground →
            </button>
            <div className="flex items-center gap-1.5 text-xs text-zinc-600 border border-zinc-800 px-3 py-2 rounded-lg font-mono">
              <span className="w-1.5 h-1.5 rounded-full bg-zinc-600" />
              Currently powered by Stripe APIs
            </div>
          </div>
        </section>

        {/* ── Two core concepts ── */}
        <section className="mb-16">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="bg-zinc-900 border border-indigo-800/50 rounded-xl p-6">
              <div className="flex items-center gap-2.5 mb-4">
                <div className="w-8 h-8 rounded-lg bg-indigo-900/60 border border-indigo-700/50 flex items-center justify-center text-indigo-400 text-base">
                  ⬡
                </div>
                <h3 className="text-sm font-semibold text-white">State Machines</h3>
              </div>
              <p className="text-xs text-zinc-400 leading-relaxed mb-4">
                A payment isn&apos;t a single transaction — it&apos;s a series of state transitions driven
                by actions from the customer, your backend, and the payment network. Each state
                represents a well-defined phase with specific allowed actions and valid next states.
              </p>
              <p className="text-xs text-zinc-500 leading-relaxed">
                Understanding the state machine means you know exactly what a payment is doing at
                any moment, how to handle failures at each stage, and why idempotency matters.
                These patterns are common across Stripe, Adyen, Braintree, PayPal, and Square.
              </p>
            </div>

            <div className="bg-zinc-900 border border-cyan-800/50 rounded-xl p-6">
              <div className="flex items-center gap-2.5 mb-4">
                <div className="w-8 h-8 rounded-lg bg-cyan-900/60 border border-cyan-700/50 flex items-center justify-center text-cyan-400 text-base">
                  ⚡
                </div>
                <h3 className="text-sm font-semibold text-white">Event-Driven Architecture</h3>
              </div>
              <p className="text-xs text-zinc-400 leading-relaxed mb-4">
                Payment providers emit events whenever object states change. Robust backends
                react to these events rather than polling — your system fulfils orders, sends
                receipts, and updates databases in response to what actually happened, not
                what you assumed would happen.
              </p>
              <p className="text-xs text-zinc-500 leading-relaxed">
                Webhooks are how payment providers deliver this event stream. Getting webhook
                handling right — idempotency, ordering, retries — is one of the most important
                skills in payment engineering.
              </p>
            </div>
          </div>
        </section>

        {/* ── Divider ── */}
        <div className="border-t border-zinc-800/60 mb-16" />

        {/* ── What you'll learn ── */}
        <section className="mb-16">
          <SectionHeader
            tag="LEARNING GOALS"
            title="What PayGround Teaches"
            subtitle="Five payment engineering skills that apply to any provider — practiced here through real interactions with live APIs."
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-8">
            {LEARNING_GOALS.map((g) => (
              <div
                key={g.title}
                className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 hover:border-zinc-700 transition-colors"
              >
                <div className="text-indigo-400 font-mono text-xl mb-3">{g.icon}</div>
                <h3 className="text-sm font-semibold text-white mb-1.5">{g.title}</h3>
                <p className="text-xs text-zinc-500 leading-relaxed">{g.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ── Divider ── */}
        <div className="border-t border-zinc-800/60 mb-16" />

        {/* ── How It Works ── */}
        <section className="mb-16">
          <SectionHeader
            tag="WORKFLOW"
            title="How It Works"
            subtitle="Four steps that mirror a real payment integration — each building directly on the last."
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-8">
            {WORKFLOW_STEPS.map((step, i) => (
              <div key={step.label} className="relative">
                {i < WORKFLOW_STEPS.length - 1 && (
                  <span className="hidden lg:block absolute top-5 left-full w-4 text-zinc-700 text-xs text-center z-10">
                    →
                  </span>
                )}
                <div className={`bg-zinc-900 border rounded-xl p-5 h-full ${step.border}`}>
                  <div className={`text-xs font-mono font-bold mb-3 ${step.numColor}`}>
                    {step.num}
                  </div>
                  <h3 className="text-sm font-semibold text-white mb-1.5">{step.label}</h3>
                  <p className="text-xs text-zinc-500 leading-relaxed">{step.description}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ── Divider ── */}
        <div className="border-t border-zinc-800/60 mb-16" />

        {/* ── Under The Hood ── */}
        <section className="mb-16">
          <SectionHeader
            tag="UNDER THE HOOD"
            title="How PayGround Works Internally"
            subtitle="No backend database. No event store. Stripe is the source of truth — PayGround is a thin visualization layer on top."
          />

          {/* Architecture flow */}
          <div className="mt-8 bg-zinc-900 border border-zinc-800 rounded-xl p-6">
            <p className="text-[10px] font-semibold tracking-widest uppercase text-zinc-600 mb-4">
              Data Flow
            </p>
            <div className="flex flex-wrap items-center gap-2 mb-6">
              {ARCH_STEPS.map((s, i) => (
                <div key={s.label} className="flex items-center gap-2">
                  <span className={`text-xs font-mono px-2.5 py-1 rounded-full border ${s.color}`}>
                    {s.label}
                  </span>
                  {i < ARCH_STEPS.length - 1 && (
                    <span className="text-zinc-700 text-xs">→</span>
                  )}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-zinc-800/40 border border-zinc-700/40 rounded-lg p-3.5">
                <p className="text-xs font-semibold text-zinc-300 mb-1">Frontend</p>
                <p className="text-xs text-zinc-500 leading-relaxed">
                  React + Stripe.js Elements collect payment details and drive the UI.
                  Keys stay in the browser — never sent to any server except Stripe.
                </p>
              </div>
              <div className="bg-zinc-800/40 border border-zinc-700/40 rounded-lg p-3.5">
                <p className="text-xs font-semibold text-zinc-300 mb-1">API Layer</p>
                <p className="text-xs text-zinc-500 leading-relaxed">
                  Next.js API routes act as thin proxies to Stripe. Each route constructs a fresh
                  Stripe client from the user&apos;s secret key — nothing is persisted server-side.
                </p>
              </div>
              <div className="bg-zinc-800/40 border border-zinc-700/40 rounded-lg p-3.5">
                <p className="text-xs font-semibold text-zinc-300 mb-1">Event Retrieval</p>
                <p className="text-xs text-zinc-500 leading-relaxed">
                  The webhook visualizer polls Stripe&apos;s Events API every 2 seconds and
                  filters by PaymentIntent ID. Stripe is the event store.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ── Divider ── */}
        <div className="border-t border-zinc-800/60 mb-16" />

        {/* ── Stripe implementation ── */}
        <section className="mb-8">
          <SectionHeader
            tag="CURRENT PROVIDER: STRIPE"
            title="How Stripe Models These Concepts"
            subtitle="PayGround currently uses Stripe test APIs to demonstrate universal payment patterns. The concepts transfer; the implementation details are Stripe-specific."
          />

          {/* Provider note */}
          <div className="flex items-start gap-2.5 bg-zinc-900 border border-zinc-700/50 rounded-lg px-4 py-3 mt-6 mb-4">
            <span className="text-zinc-500 text-xs leading-none mt-0.5 shrink-0">i</span>
            <p className="text-xs text-zinc-500 leading-relaxed">
              The underlying patterns — state machines, webhook event streams, authorization and capture
              — are common across payment providers including Adyen, Braintree, PayPal, Checkout.com, and Square.
              Additional provider support is planned.
            </p>
          </div>

          {/* How PayGround integrates with Stripe */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 mb-8">
            <p className="text-[10px] font-semibold tracking-widest uppercase text-zinc-600 mb-3">
              Integration Flow
            </p>
            <div className="space-y-2.5">
              {INTEGRATION_STEPS.map((step, i) => (
                <div key={i} className="flex items-start gap-3">
                  <span className="text-xs font-mono text-indigo-500 font-semibold shrink-0 pt-px">
                    {i + 1}.
                  </span>
                  <p className="text-xs text-zinc-400 leading-relaxed">{step}</p>
                </div>
              ))}
            </div>
            <p className="text-xs text-zinc-600 mt-3">
              Because Stripe test mode is used, all flows are real but no actual money moves.
            </p>
          </div>
        </section>

        {/* ── Lifecycle State Machine ── */}
        <section className="mb-10">
          <p className="text-[10px] font-semibold tracking-widest uppercase text-zinc-600 mb-4">
            Stripe PaymentIntent · State Machine
          </p>
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6">
            <div className="flex flex-wrap items-center gap-2 mb-6">
              {LIFECYCLE_STATES.map((s, i) => (
                <div key={s.label} className="flex items-center gap-2">
                  <span className={`text-xs font-mono px-2.5 py-1 rounded-full border ${s.color}`}>
                    {s.label}
                  </span>
                  {i < LIFECYCLE_STATES.length - 1 && (
                    <span className="text-zinc-700 text-xs">→</span>
                  )}
                </div>
              ))}
            </div>

            <div className="divide-y divide-zinc-800/60">
              {[
                { step: "Create PaymentIntent",       desc: "A payment object is created with amount and currency. No payment method attached yet.", state: "requires_payment_method" },
                { step: "Attach Payment Method",       desc: "Customer provides card or bank details via Stripe Elements. Method is attached to the intent.", state: "→ confirm" },
                { step: "Confirm",                     desc: "Stripe communicates with the card network or bank to authorize the payment.", state: "processing" },
                { step: "Capture (manual only)",       desc: "Authorization hold can be captured separately. Backend calls capture() to settle funds.", state: "requires_capture" },
                { step: "Succeeded",                   desc: "Payment complete. Funds settle to your Stripe balance within 1–2 business days.", state: "succeeded" },
              ].map(({ step, desc, state }) => (
                <div key={step} className="flex items-start gap-4 py-3">
                  <div className="shrink-0 w-36">
                    <p className="text-xs font-semibold text-zinc-300">{step}</p>
                  </div>
                  <p className="text-xs text-zinc-500 leading-relaxed flex-1">{desc}</p>
                  <span className="text-xs font-mono text-zinc-700 shrink-0 hidden sm:block">{state}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Lifecycle Variations ── */}
        <section className="mb-16">
          <p className="text-[10px] font-semibold tracking-widest uppercase text-zinc-600 mb-4">
            Stripe PaymentIntent · Configuration Variations
          </p>
          <div className="space-y-3">
            {LIFECYCLE_VARIATIONS.map((v) => (
              <div
                key={`${v.capture}-${v.confirmation}`}
                className="bg-zinc-900 border border-zinc-800 rounded-xl px-5 py-4 flex flex-col sm:flex-row sm:items-center gap-3"
              >
                <div className="flex items-center gap-3 shrink-0">
                  <div className="text-center">
                    <p className="text-[10px] text-zinc-600 uppercase tracking-widest mb-1">capture</p>
                    <span className="text-xs font-mono text-zinc-300 bg-zinc-800 border border-zinc-700 px-2 py-0.5 rounded">
                      {v.capture}
                    </span>
                  </div>
                  <span className="text-zinc-700 text-xs">×</span>
                  <div className="text-center">
                    <p className="text-[10px] text-zinc-600 uppercase tracking-widest mb-1">confirmation</p>
                    <span className="text-xs font-mono text-zinc-300 bg-zinc-800 border border-zinc-700 px-2 py-0.5 rounded">
                      {v.confirmation}
                    </span>
                  </div>
                </div>
                <div className="sm:border-l sm:border-zinc-800 sm:pl-4 flex-1">
                  <p className="text-xs text-zinc-400 leading-relaxed">{v.flow}</p>
                </div>
                <div className="shrink-0">
                  {v.badge === "default" ? (
                    <span className="text-xs text-green-400 border border-green-800/50 bg-green-900/10 px-2 py-0.5 rounded-full">
                      default
                    </span>
                  ) : (
                    <span className="text-xs text-amber-400 border border-amber-800/50 bg-amber-900/10 px-2 py-0.5 rounded-full">
                      backend required
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ── Webhook Events ── */}
        <section className="mb-16">
          <p className="text-[10px] font-semibold tracking-widest uppercase text-zinc-600 mb-4">
            Stripe Webhooks · Event Stream
          </p>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
              <p className="text-xs font-semibold text-zinc-400 mb-3">
                Events emitted during a payment flow
              </p>
              <div className="space-y-2">
                {WEBHOOK_EVENTS.map((e) => (
                  <div key={e.type} className="flex items-center gap-2.5">
                    <span className={`text-xs font-mono px-2 py-0.5 rounded border ${e.color}`}>
                      {e.type}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
              <p className="text-xs font-semibold text-zinc-400 mb-3">
                How PayGround surfaces events
              </p>
              <div className="space-y-4">
                {[
                  {
                    layer: "Layer 1",
                    title: "Event Timeline",
                    desc: "Chronological list of all events emitted for the PaymentIntent, with color-coded type badges.",
                    color: "text-indigo-400",
                  },
                  {
                    layer: "Layer 2",
                    title: "Event Metadata",
                    desc: "Event ID, object type, lifecycle state mapping, mode, timestamp, and request ID.",
                    color: "text-blue-400",
                  },
                  {
                    layer: "Layer 3",
                    title: "Raw Payload",
                    desc: "Full JSON — the exact payload Stripe would deliver to your webhook endpoint.",
                    color: "text-cyan-400",
                  },
                ].map((l) => (
                  <div key={l.layer} className="flex items-start gap-3">
                    <span className={`text-xs font-mono font-semibold shrink-0 pt-0.5 ${l.color}`}>
                      {l.layer}
                    </span>
                    <div>
                      <p className="text-xs font-semibold text-zinc-300">{l.title}</p>
                      <p className="text-xs text-zinc-500 leading-relaxed mt-0.5">{l.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ── Bottom CTA ── */}
        <section className="py-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl px-8 py-10 text-center">
            <h2 className="text-2xl font-bold text-white mb-3">See it in motion</h2>
            <p className="text-zinc-500 text-sm max-w-md mx-auto leading-relaxed mb-2">
              Abstract concepts click when you interact with the real thing. Run a payment
              flow, watch the state machine advance, and see the event stream populate live.
            </p>
            <p className="text-zinc-700 text-xs font-mono mb-8">
              Requires Stripe test keys · stripe.com/dashboard → Developers → API keys
            </p>
            <button
              onClick={onGetStarted}
              className="bg-indigo-600 hover:bg-indigo-500 text-white font-medium px-10 py-3 rounded-xl transition-colors text-sm"
            >
              Open Playground →
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}

// ─── Section header ───────────────────────────────────────────────────────────

function SectionHeader({
  tag,
  title,
  subtitle,
}: {
  tag: string;
  title: string;
  subtitle: string;
}) {
  return (
    <div>
      <p className="text-[10px] font-semibold tracking-widest uppercase text-indigo-500 mb-2">
        {tag}
      </p>
      <h2 className="text-2xl font-bold text-white mb-2">{title}</h2>
      <p className="text-zinc-500 text-sm leading-relaxed max-w-xl">{subtitle}</p>
    </div>
  );
}
