import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";

/**
 * GET /api/events?paymentIntentId=pi_xxx
 *
 * Fetches recent Stripe events related to a specific PaymentIntent.
 * Stripe stores all generated events — no local storage needed.
 * The frontend polls this endpoint every 2 seconds.
 */
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const paymentIntentId = searchParams.get("paymentIntentId");
  const secretKey = req.headers.get("x-stripe-secret-key");

  if (!secretKey || !secretKey.startsWith("sk_")) {
    return NextResponse.json({ error: "Invalid Stripe secret key" }, { status: 400 });
  }

  if (!paymentIntentId) {
    return NextResponse.json({ error: "paymentIntentId is required" }, { status: 400 });
  }

  try {
    const stripe = new Stripe(secretKey);

    // Fetch recent events. Stripe doesn't expose a direct filter by related
    // object in the list endpoint, so we pull up to 100 and filter client-side.
    const response = await stripe.events.list({ limit: 100 });

    // Keep only payment_intent events that belong to this PaymentIntent.
    const events = response.data.filter((event) => {
      if (!event.type.startsWith("payment_intent.")) return false;
      const obj = event.data.object as { id?: string };
      return obj.id === paymentIntentId;
    });

    return NextResponse.json({ events });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
