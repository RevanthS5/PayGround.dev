import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const secretKey = req.headers.get("x-stripe-secret-key");

    if (!secretKey || !secretKey.startsWith("sk_")) {
      return NextResponse.json({ error: "Invalid Stripe secret key" }, { status: 400 });
    }

    const stripe = new Stripe(secretKey);
    const paymentIntent = await stripe.paymentIntents.capture(id);

    return NextResponse.json({
      id: paymentIntent.id,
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
