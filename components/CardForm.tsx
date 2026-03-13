"use client";

import { useState } from "react";
import {
  CardElement,
  PaymentElement,
  useStripe,
  useElements,
} from "@stripe/react-stripe-js";

interface Props {
  clientSecret: string;
  paymentMethodTypes: string[];
  onPaymentConfirmed: (result: object) => void;
}

const CARD_ELEMENT_STYLE = {
  style: {
    base: {
      fontSize: "14px",
      color: "#e4e4e7",
      "::placeholder": { color: "#52525b" },
      iconColor: "#a5b4fc",
    },
    invalid: { color: "#f87171" },
  },
};

/** card-only flow → CardElement + confirmCardPayment */
function CardOnlyForm({
  clientSecret,
  onPaymentConfirmed,
}: {
  clientSecret: string;
  onPaymentConfirmed: (r: object) => void;
}) {
  const stripe = useStripe();
  const elements = useElements();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [succeeded, setSucceeded] = useState(false);

  async function handleSubmit(e: { preventDefault(): void }) {
    e.preventDefault();
    if (!stripe || !elements) return;

    setError("");
    setLoading(true);
    const cardEl = elements.getElement(CardElement);
    if (!cardEl) { setLoading(false); return; }

    const { error: stripeError, paymentIntent } = await stripe.confirmCardPayment(
      clientSecret,
      { payment_method: { card: cardEl } }
    );

    if (stripeError) {
      setError(stripeError.message ?? "Payment failed");
    } else if (paymentIntent) {
      setSucceeded(true);
      onPaymentConfirmed(paymentIntent);
    }
    setLoading(false);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-3">
        <CardElement options={CARD_ELEMENT_STYLE} />
      </div>
      <StatusMessages error={error} succeeded={succeeded} />
      <SubmitButton loading={loading} disabled={!stripe || succeeded} succeeded={succeeded} />
    </form>
  );
}

/** us_bank_account / link / mixed → PaymentElement + confirmPayment */
function GenericPaymentForm({
  onPaymentConfirmed,
}: {
  onPaymentConfirmed: (r: object) => void;
}) {
  const stripe = useStripe();
  const elements = useElements();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [succeeded, setSucceeded] = useState(false);

  async function handleSubmit(e: { preventDefault(): void }) {
    e.preventDefault();
    if (!stripe || !elements) return;

    setError("");
    setLoading(true);

    const { error: stripeError, paymentIntent } = await stripe.confirmPayment({
      elements,
      confirmParams: { return_url: window.location.href },
      redirect: "if_required",
    });

    if (stripeError) {
      setError(stripeError.message ?? "Payment failed");
    } else if (paymentIntent) {
      setSucceeded(true);
      onPaymentConfirmed(paymentIntent);
    }
    setLoading(false);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-4">
        <PaymentElement
          options={{
            layout: "tabs",
          }}
        />
      </div>
      <StatusMessages error={error} succeeded={succeeded} />
      <SubmitButton loading={loading} disabled={!stripe || succeeded} succeeded={succeeded} />
    </form>
  );
}

function StatusMessages({ error, succeeded }: { error: string; succeeded: boolean }) {
  return (
    <>
      {error && <p className="text-red-400 text-xs">{error}</p>}
      {succeeded && <p className="text-green-400 text-xs font-medium">Payment confirmed!</p>}
    </>
  );
}

function SubmitButton({
  loading,
  disabled,
  succeeded,
}: {
  loading: boolean;
  disabled: boolean;
  succeeded: boolean;
}) {
  return (
    <button
      type="submit"
      disabled={loading || disabled}
      className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-sm font-medium py-2 rounded-lg transition-colors flex items-center justify-center gap-2"
    >
      {loading ? (
        <>
          <span className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          Processing...
        </>
      ) : succeeded ? (
        "Payment Confirmed"
      ) : (
        "Confirm Payment"
      )}
    </button>
  );
}

/** Hint text describing which test credentials to use */
function TestHints({ paymentMethodTypes }: { paymentMethodTypes: string[] }) {
  const isCardOnly = paymentMethodTypes.length === 1 && paymentMethodTypes[0] === "card";
  const hasBankAccount = paymentMethodTypes.includes("us_bank_account");
  const hasLink = paymentMethodTypes.includes("link");

  const docsLink = (
    <p className="text-zinc-600 text-xs mt-2">
      Full list of test cards, bank accounts, and edge cases:{" "}
      <a
        href="https://docs.stripe.com/testing"
        target="_blank"
        rel="noopener noreferrer"
        className="text-indigo-400 hover:text-indigo-300 underline underline-offset-2 transition-colors"
      >
        docs.stripe.com/testing
      </a>
    </p>
  );

  if (isCardOnly) {
    return (
      <div className="space-y-0">
        <p className="text-zinc-500 text-xs">
          Test card:{" "}
          <code className="text-indigo-400 bg-zinc-800 px-1.5 py-0.5 rounded">
            4242 4242 4242 4242
          </code>{" "}
          · Any future expiry · Any CVC
        </p>
        {docsLink}
      </div>
    );
  }

  return (
    <div className="space-y-1 text-xs text-zinc-500">
      {hasBankAccount && (
        <p>
          Bank account:{" "}
          <code className="text-indigo-400 bg-zinc-800 px-1.5 py-0.5 rounded">
            Routing 110000000
          </code>{" "}
          /{" "}
          <code className="text-indigo-400 bg-zinc-800 px-1.5 py-0.5 rounded">
            Account 000123456789
          </code>
        </p>
      )}
      {hasLink && <p>Link: use a test email address to authenticate.</p>}
      {paymentMethodTypes.includes("card") && (
        <p>
          Card:{" "}
          <code className="text-indigo-400 bg-zinc-800 px-1.5 py-0.5 rounded">
            4242 4242 4242 4242
          </code>
        </p>
      )}
      {docsLink}
    </div>
  );
}

export default function CardForm({ clientSecret, paymentMethodTypes, onPaymentConfirmed }: Props) {
  const isCardOnly = paymentMethodTypes.length === 1 && paymentMethodTypes[0] === "card";
  const methodLabel = paymentMethodTypes.join(", ");

  return (
    <div className="bg-zinc-900 border border-zinc-700 rounded-xl p-6 space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-white">Confirm Payment</h2>
        <p className="text-zinc-500 text-xs mt-0.5">
          Methods:{" "}
          <span className="text-zinc-300 font-mono">{methodLabel}</span>
        </p>
      </div>

      <TestHints paymentMethodTypes={paymentMethodTypes} />

      {isCardOnly ? (
        <CardOnlyForm
          clientSecret={clientSecret}
          onPaymentConfirmed={onPaymentConfirmed}
        />
      ) : (
        <GenericPaymentForm onPaymentConfirmed={onPaymentConfirmed} />
      )}
    </div>
  );
}
