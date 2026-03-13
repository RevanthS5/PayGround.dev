"use client";

import { useState } from "react";
import { loadStripe } from "@stripe/stripe-js";
import { Elements } from "@stripe/react-stripe-js";

import ProviderSetup from "@/components/ProviderSetup";
import PaymentCreator, { type PaymentConfig } from "@/components/PaymentCreator";
import CardForm from "@/components/CardForm";
import LifecycleVisualizer from "@/components/LifecycleVisualizer";
import PaymentInspector from "@/components/PaymentInspector";
import WebhookVisualizer from "@/components/WebhookVisualizer";
import LandingPage from "@/components/LandingPage";

interface PaymentIntentData {
  id: string;
  client_secret: string;
  status: string;
  amount: number;
  currency: string;
  created: number;
  raw: object;
}

const STEPS = ["Setup", "Create", "Pay", "Inspect"] as const;
type Step = (typeof STEPS)[number];

export default function Home() {
  const [showLanding, setShowLanding] = useState(true);
  const [secretKey, setSecretKey] = useState("");
  const [stripePromise, setStripePromise] = useState<ReturnType<typeof loadStripe> | null>(null);
  const [paymentIntent, setPaymentIntent] = useState<PaymentIntentData | null>(null);
  const [confirmedStatus, setConfirmedStatus] = useState<string | null>(null);
  const [showDisconnectMenu, setShowDisconnectMenu] = useState(false);
  const [paymentConfig, setPaymentConfig] = useState<PaymentConfig>({
    paymentMethodTypes: ["card"],
    captureMethod: "automatic",
    confirmationMethod: "automatic",
  });

  const isConnected = !!stripePromise;

  const currentStep: Step = !isConnected
    ? "Setup"
    : !paymentIntent
    ? "Create"
    : !confirmedStatus
    ? "Pay"
    : "Inspect";

  const currentStepIndex = STEPS.indexOf(currentStep);

  function handleKeysSet(pk: string, sk: string) {
    setSecretKey(sk);
    setStripePromise(loadStripe(pk));
  }

  function handleDisconnect() {
    setSecretKey("");
    setStripePromise(null);
    setPaymentIntent(null);
    setConfirmedStatus(null);
    setShowDisconnectMenu(false);
  }

  function handlePaymentIntentCreated(data: PaymentIntentData) {
    setPaymentIntent(data);
    setConfirmedStatus(null);
  }

  function handlePaymentConfirmed(result: object) {
    const pi = result as { status: string };
    setConfirmedStatus(pi.status);
  }

  function handleStatusChange(status: string) {
    setConfirmedStatus(status);
  }

  function handleReturnToLanding() {
    setSecretKey("");
    setStripePromise(null);
    setPaymentIntent(null);
    setConfirmedStatus(null);
    setShowDisconnectMenu(false);
    setShowLanding(true);
  }

  const currentStatus = confirmedStatus ?? paymentIntent?.status ?? null;

  if (showLanding) {
    return <LandingPage onGetStarted={() => setShowLanding(false)} />;
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-white">
      {/* Header */}
      <header className="border-b border-zinc-800 px-6 py-4">
        <div className="max-w-6xl mx-auto flex items-center gap-3">
          <button
            onClick={handleReturnToLanding}
            className="flex items-center gap-2 hover:opacity-80 transition-opacity"
            title="Back to home"
          >
            <div className="w-7 h-7 bg-indigo-600 rounded-lg flex items-center justify-center text-xs font-bold">
              P
            </div>
            <span className="text-base font-semibold text-white">PayGround</span>
          </button>
          <span className="text-xs text-zinc-600 ml-1">Explore Payment Lifecycles and Webhook Events</span>

          {isConnected && (
            <div className="ml-auto relative">
              <button
                onClick={() => setShowDisconnectMenu((v) => !v)}
                className="flex items-center gap-1.5 text-xs bg-green-900/40 text-green-400 border border-green-800 hover:border-green-600 px-2.5 py-1 rounded-full transition-colors"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-green-400" />
                Stripe Connected
                <svg className="w-3 h-3 opacity-60" viewBox="0 0 12 12" fill="currentColor">
                  <path d="M6 8L2 4h8L6 8z" />
                </svg>
              </button>

              {showDisconnectMenu && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setShowDisconnectMenu(false)} />
                  <div className="absolute right-0 top-full mt-2 z-20 bg-zinc-800 border border-zinc-700 rounded-xl shadow-xl min-w-44 py-1 overflow-hidden">
                    <div className="px-3 py-2 border-b border-zinc-700">
                      <p className="text-xs text-zinc-400">Test mode</p>
                      <p className="text-xs text-zinc-600 mt-0.5 truncate">sk_test_••••••••</p>
                    </div>
                    <button
                      onClick={handleDisconnect}
                      className="w-full text-left px-3 py-2 text-xs text-red-400 hover:bg-zinc-700 transition-colors"
                    >
                      Disconnect from Stripe
                    </button>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-8 space-y-6">
        {/* Step indicator */}
        <div className="flex items-center gap-2">
          {STEPS.map((step, i) => {
            const isDone = i < currentStepIndex;
            const isActive = i === currentStepIndex;
            return (
              <div key={step} className="flex items-center gap-2">
                <div className="flex items-center gap-2">
                  <div
                    className={`w-5 h-5 rounded-full flex items-center justify-center text-xs font-medium transition-colors ${
                      isDone
                        ? "bg-indigo-600 text-white"
                        : isActive
                        ? "bg-indigo-600 text-white ring-2 ring-indigo-400/30"
                        : "bg-zinc-800 text-zinc-600"
                    }`}
                  >
                    {isDone ? (
                      <svg className="w-3 h-3" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M2 6l3 3 5-5" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    ) : (
                      i + 1
                    )}
                  </div>
                  <span
                    className={`text-xs ${
                      isActive ? "text-white font-medium" : isDone ? "text-zinc-400" : "text-zinc-600"
                    }`}
                  >
                    {step}
                  </span>
                </div>
                {i < STEPS.length - 1 && (
                  <span className="text-zinc-700 text-xs mx-1">›</span>
                )}
              </div>
            );
          })}

          {currentStep !== "Setup" && (
            <button
              onClick={handleDisconnect}
              className="ml-auto flex items-center gap-1.5 text-xs text-zinc-500 hover:text-red-400 border border-zinc-800 hover:border-red-900 px-2.5 py-1 rounded-lg transition-colors"
            >
              <svg className="w-3 h-3" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M9 3L3 9M3 3l6 6" strokeLinecap="round" />
              </svg>
              Exit
            </button>
          )}
        </div>

        {/* ── Setup step ── */}
        {currentStep === "Setup" && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <ProviderSetup
                isConnected={false}
                onKeysSet={handleKeysSet}
                onDisconnect={handleDisconnect}
              />
              <LifecycleVisualizer status={null} />
            </div>
            <WebhookVisualizer paymentIntentId={null} secretKey="" />
          </div>
        )}

        {/* ── Create step ── */}
        {currentStep === "Create" && (
          <div className="space-y-6">
            <ProviderSetup
              isConnected={true}
              onKeysSet={handleKeysSet}
              onDisconnect={handleDisconnect}
            />
            {/* Full-width PaymentCreator with internal 2-col */}
            <PaymentCreator
              secretKey={secretKey}
              onPaymentIntentCreated={handlePaymentIntentCreated}
              onConfigChange={setPaymentConfig}
            />
            <LifecycleVisualizer
              status={currentStatus}
              captureMethod={paymentConfig.captureMethod}
              confirmationMethod={paymentConfig.confirmationMethod}
            />
            <WebhookVisualizer paymentIntentId={null} secretKey={secretKey} />
          </div>
        )}

        {/* ── Pay step ── */}
        {currentStep === "Pay" && paymentIntent && stripePromise && (
          <div className="space-y-6">
            <ProviderSetup
              isConnected={true}
              onKeysSet={handleKeysSet}
              onDisconnect={handleDisconnect}
            />
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Elements
                stripe={stripePromise}
                options={{ clientSecret: paymentIntent.client_secret }}
              >
                <CardForm
                  clientSecret={paymentIntent.client_secret}
                  paymentMethodTypes={paymentConfig.paymentMethodTypes}
                  onPaymentConfirmed={handlePaymentConfirmed}
                />
              </Elements>
              <div className="space-y-6">
                <LifecycleVisualizer
                  status={currentStatus}
                  captureMethod={paymentConfig.captureMethod}
                  confirmationMethod={paymentConfig.confirmationMethod}
                  paymentIntentId={paymentIntent.id}
                  secretKey={secretKey}
                  onStatusChange={handleStatusChange}
                />
                <PaymentInspector
                  paymentIntentId={paymentIntent.id}
                  secretKey={secretKey}
                  initialData={paymentIntent}
                  syncStatus={currentStatus}
                />
              </div>
            </div>
            <WebhookVisualizer
              paymentIntentId={paymentIntent.id}
              secretKey={secretKey}
            />
          </div>
        )}

        {/* ── Inspect step ── */}
        {currentStep === "Inspect" && paymentIntent && (
          <div className="space-y-6">
            <ProviderSetup
              isConnected={true}
              onKeysSet={handleKeysSet}
              onDisconnect={handleDisconnect}
            />
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <PaymentInspector
                paymentIntentId={paymentIntent.id}
                secretKey={secretKey}
                initialData={paymentIntent}
                syncStatus={currentStatus}
              />
              <LifecycleVisualizer
                status={currentStatus}
                captureMethod={paymentConfig.captureMethod}
                confirmationMethod={paymentConfig.confirmationMethod}
                paymentIntentId={paymentIntent.id}
                secretKey={secretKey}
                onStatusChange={handleStatusChange}
              />
            </div>
            <WebhookVisualizer
              paymentIntentId={paymentIntent.id}
              secretKey={secretKey}
            />
          </div>
        )}
      </main>
    </div>
  );
}
