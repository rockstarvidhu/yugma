"use client";
import { createContext, useContext, useState, type ReactNode } from "react";
import { usePaymentStage } from "./PaymentStage";

type Offer = { code: string; original: number; amount: number };
const Promo = createContext<{
  offer?: Offer;
  checking: boolean;
  setPaying: (value: boolean) => void;
} | null>(null);
export function useCheckoutPromo() {
  return useContext(Promo);
}
const money = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    currency: "INR",
    style: "currency",
    minimumFractionDigits: value % 100 ? 2 : 0,
  }).format(value / 100);

export function PaymentTotal({
  draftId,
  eligiblePrice,
  original,
  total,
  live,
  children,
}: {
  draftId: string;
  eligiblePrice?: number;
  original?: number;
  total: string;
  live: boolean;
  children: ReactNode;
}) {
  const [state] = usePaymentStage("ready");
  const [code, setCode] = useState("");
  const [checking, setChecking] = useState(false);
  const [paying, setPaying] = useState(false);
  const [offer, setOffer] = useState<Offer>();
  const [error, setError] = useState("");
  const editable = state === "ready" && !!eligiblePrice && !original;
  const before = original ?? offer?.original;
  const due =
    offer?.amount ?? (original ? Math.floor(original / 2) : undefined);
  async function apply() {
    if (!eligiblePrice || checking || paying) return;
    const entered = code.trim().toUpperCase();
    if (!/^YUGMA50$/.test(entered)) {
      setError("Check the promo code and try again.");
      return;
    }
    setChecking(true);
    setError("");
    try {
      const response = await fetch("/api/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          draftId,
          promo: { code: entered, original: eligiblePrice, quoteOnly: true },
        }),
      });
      const data = await response.json();
      if (
        !response.ok ||
        data.original !== eligiblePrice ||
        data.amount !== Math.floor(eligiblePrice / 2)
      ) {
        setError(data.error || "Couldn’t apply this code. Try again.");
        return;
      }
      setOffer({ code: entered, original: eligiblePrice, amount: data.amount });
      setCode("");
    } catch {
      setError("Couldn’t check this code. Try again.");
    } finally {
      setChecking(false);
    }
  }
  return (
    <Promo.Provider
      value={{
        offer,
        checking: checking || (editable && !!code.trim()),
        setPaying,
      }}
    >
      {editable && !offer && (
        <form
          className="yc-promo"
          onSubmit={(event) => {
            event.preventDefault();
            void apply();
          }}
        >
          <label htmlFor="yc-code">
            Promo code <span>(optional)</span>
          </label>
          <div>
            <input
              id="yc-code"
              autoComplete="off"
              spellCheck={false}
              value={code}
              maxLength={32}
              placeholder="Enter code"
              disabled={paying || checking}
              onChange={(event) => {
                setCode(event.target.value);
                setError("");
              }}
            />
            <button type="submit" disabled={!code.trim() || paying || checking}>
              {checking ? "Checking…" : "Apply"}
            </button>
          </div>
          {error && <small role="alert">{error}</small>}
          {code.trim() && (
            <small>
              Apply the code or clear it to continue at the regular price.
            </small>
          )}
        </form>
      )}
      {before && due && (
        <div className="yc-promo" role="status">
          <div>
            <b>Promo discount · 50% off</b>
            <b>−{money(before - due)}</b>
          </div>
          {editable && (
            <div>
              <small>
                Applied. First 15 accounts through 31 January 2027 (IST). Select
                Pay to lock your spot for this invitation.
              </small>
              <button
                type="button"
                disabled={paying}
                onClick={() => setOffer(undefined)}
              >
                Remove
              </button>
            </div>
          )}
        </div>
      )}
      <div className="yc-row yc-total">
        <div>
          <b>Total</b>
          <p>
            {live
              ? "One-time payment in INR"
              : "Test payment · No money will be charged"}
          </p>
        </div>
        <strong>{offer ? money(offer.amount) : total}</strong>
      </div>
      <div className="yc-controls">{children}</div>
    </Promo.Provider>
  );
}
