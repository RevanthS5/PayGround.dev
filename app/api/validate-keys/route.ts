import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";

export async function POST(req: NextRequest) {
  try {
    const { secretKey } = await req.json();

    if (!secretKey || !secretKey.startsWith("sk_")) {
      return NextResponse.json({ error: "Secret key must start with sk_" }, { status: 400 });
    }

    const stripe = new Stripe(secretKey);
    // Lightweight call — just confirms the key is valid and active
    await stripe.balance.retrieve();

    return NextResponse.json({ valid: true });
  } catch (err) {
    // Stripe throws StripeAuthenticationError for bad keys
    const message = err instanceof Error ? err.message : "Invalid key";
    return NextResponse.json({ error: message }, { status: 401 });
  }
}
