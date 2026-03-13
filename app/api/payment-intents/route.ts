import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";

// Zero-decimal currencies — amount is passed as-is (no cents conversion)
const ZERO_DECIMAL_CURRENCIES = new Set([
  "bif", "clp", "gnf", "jpy", "kmf", "krw", "mga", "pyg",
  "rwf", "ugx", "vnd", "vuv", "xaf", "xof", "xpf",
]);

export async function POST(req: NextRequest) {
  try {
    const {
      amount,
      currency,
      secretKey,
      payment_method_types,
      capture_method,
      confirmation_method,
      metadata,
    } = await req.json();

    if (!secretKey || !secretKey.startsWith("sk_")) {
      return NextResponse.json({ error: "Invalid Stripe secret key" }, { status: 400 });
    }
    if (!amount || isNaN(Number(amount)) || Number(amount) <= 0) {
      return NextResponse.json({ error: "Invalid amount" }, { status: 400 });
    }
    if (!currency) {
      return NextResponse.json({ error: "Currency is required" }, { status: 400 });
    }

    const cur = currency.toLowerCase();
    const stripeAmount = ZERO_DECIMAL_CURRENCIES.has(cur)
      ? Math.round(Number(amount))
      : Math.round(Number(amount) * 100);

    const stripe = new Stripe(secretKey);

    const params: Stripe.PaymentIntentCreateParams = {
      amount: stripeAmount,
      currency: cur,
    };

    if (Array.isArray(payment_method_types) && payment_method_types.length > 0) {
      params.payment_method_types = payment_method_types;
    }
    if (capture_method) {
      params.capture_method = capture_method;
    }
    if (confirmation_method) {
      params.confirmation_method = confirmation_method;
    }
    if (metadata && typeof metadata === "object" && Object.keys(metadata).length > 0) {
      params.metadata = metadata;
    }

    const paymentIntent = await stripe.paymentIntents.create(params);

    return NextResponse.json({
      id: paymentIntent.id,
      client_secret: paymentIntent.client_secret,
      status: paymentIntent.status,
      amount: paymentIntent.amount,
      currency: paymentIntent.currency,
      created: paymentIntent.created,
      raw: paymentIntent,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
