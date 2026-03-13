"use client";

import { useState, useEffect } from "react";

interface Props {
  isConnected: boolean;
  onKeysSet: (publishableKey: string, secretKey: string) => void;
  onDisconnect: () => void;
}

type ValidationState = "idle" | "validating" | "valid" | "error";

const STORAGE_PK = "paylab_pk";
const STORAGE_SK = "paylab_sk";

export default function ProviderSetup({ isConnected, onKeysSet, onDisconnect }: Props) {
  const [publishableKey, setPublishableKey] = useState("");
  const [secretKey, setSecretKey] = useState("");
  const [error, setError] = useState("");
  const [validation, setValidation] = useState<ValidationState>("idle");

  // Pre-fill from localStorage on mount
  useEffect(() => {
    const pk = localStorage.getItem(STORAGE_PK) ?? "";
    const sk = localStorage.getItem(STORAGE_SK) ?? "";
    if (pk) setPublishableKey(pk);
    if (sk) setSecretKey(sk);
  }, []);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    if (!publishableKey.startsWith("pk_test_")) {
      setError("Publishable key must start with pk_test_");
      return;
    }
    if (!secretKey.startsWith("sk_test_")) {
      setError("Secret key must start with sk_test_");
      return;
    }

    setValidation("validating");

    try {
      const res = await fetch("/api/validate-keys", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ secretKey }),
      });
      const data = await res.json();

      if (!res.ok) {
        setValidation("error");
        setError(`Stripe rejected the secret key: ${data.error}`);
        return;
      }

      setValidation("valid");
      localStorage.setItem(STORAGE_PK, publishableKey);
      localStorage.setItem(STORAGE_SK, secretKey);
      onKeysSet(publishableKey, secretKey);
    } catch {
      setValidation("error");
      setError("Could not reach validation endpoint. Is the dev server running?");
    }
  }

  function handleDisconnect() {
    setPublishableKey("");
    setSecretKey("");
    setError("");
    setValidation("idle");
    localStorage.removeItem(STORAGE_PK);
    localStorage.removeItem(STORAGE_SK);
    onDisconnect();
  }

  if (isConnected) {
    return (
      <div className="bg-zinc-900 border border-zinc-700 rounded-xl p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-2 h-2 rounded-full bg-green-400 shadow-[0_0_6px_rgba(74,222,128,0.6)]" />
            <div>
              <h2 className="text-sm font-semibold text-white">Stripe Connected</h2>
              <p className="text-zinc-500 text-xs mt-0.5">Test mode · Keys verified against Stripe API</p>
            </div>
          </div>
          <button
            onClick={handleDisconnect}
            className="text-xs text-red-400 hover:text-red-300 border border-red-900 hover:border-red-700 px-3 py-1.5 rounded-lg transition-colors"
          >
            Disconnect
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-zinc-900 border border-zinc-700 rounded-xl p-6">
      <h2 className="text-lg font-semibold text-white mb-1">Provider Setup</h2>
      <p className="text-zinc-400 text-sm mb-5">
        Enter your Stripe test keys. Keys are validated against the live Stripe API and stay in your browser session only.
      </p>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-zinc-400 mb-1">
            Publishable Key <span className="text-zinc-600">(pk_test_...)</span>
          </label>
          <input
            type="text"
            value={publishableKey}
            onChange={(e) => { setPublishableKey(e.target.value); setValidation("idle"); }}
            placeholder="pk_test_..."
            className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-indigo-500"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-zinc-400 mb-1">
            Secret Key <span className="text-zinc-600">(sk_test_...)</span>
          </label>
          <input
            type="password"
            value={secretKey}
            onChange={(e) => { setSecretKey(e.target.value); setValidation("idle"); }}
            placeholder="sk_test_..."
            className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-indigo-500"
          />
        </div>

        {error && <p className="text-red-400 text-xs">{error}</p>}

        <button
          type="submit"
          disabled={validation === "validating"}
          className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-sm font-medium py-2 rounded-lg transition-colors flex items-center justify-center gap-2"
        >
          {validation === "validating" ? (
            <>
              <span className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              Validating with Stripe...
            </>
          ) : (
            "Initialize Stripe"
          )}
        </button>
      </form>
    </div>
  );
}
