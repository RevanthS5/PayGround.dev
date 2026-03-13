import { NextRequest, NextResponse } from "next/server";

/**
 * POST /api/webhook
 *
 * Lightweight Stripe webhook receiver.
 * Optionally verifies the signature if STRIPE_WEBHOOK_SECRET is set.
 * Events are not stored here — the Inspect screen fetches them
 * directly from Stripe's Events API (/api/events).
 *
 * To forward events locally:
 *   stripe listen --forward-to localhost:3000/api/webhook
 */
export async function POST(req: NextRequest) {
  const body = await req.text();
  const sig = req.headers.get("stripe-signature");
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  let payload: { type?: string; id?: string };

  if (webhookSecret && sig) {
    const Stripe = (await import("stripe")).default;
    try {
      // constructEvent only needs the webhook secret, not a valid API key.
      // We pass a structurally valid dummy so the Stripe constructor accepts it.
      const stripe = new Stripe("sk_test_00000000000000000000000000000000000000000000000000");
      const event = stripe.webhooks.constructEvent(body, sig, webhookSecret);
      payload = event;
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Signature mismatch";
      console.error("[webhook] Signature verification failed:", msg);
      return NextResponse.json({ error: msg }, { status: 400 });
    }
  } else {
    try {
      payload = JSON.parse(body);
    } catch {
      return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
    }
  }

  console.log(`[webhook] ${payload.type ?? "unknown"} — ${payload.id ?? "no-id"}`);
  return NextResponse.json({ received: true });
}
