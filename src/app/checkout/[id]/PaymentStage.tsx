"use client";
import {
  createContext,
  useContext,
  useState,
  type ReactNode,
  type Dispatch,
  type SetStateAction,
} from "react";
import type { CheckoutState } from "@/lib/checkout/contract";
import { V4Icon } from "@/components/storefront/V4Icon";

const Stage = createContext<
  [CheckoutState, Dispatch<SetStateAction<CheckoutState>>] | null
>(null);
export function PaymentProvider({
  state,
  children,
}: {
  state: CheckoutState;
  children: ReactNode;
}) {
  const value = useState(state);
  return (
    <Stage.Provider value={value}>
      <main className="yc" data-payment={value[0]}>
        {children}
      </main>
    </Stage.Provider>
  );
}
export function usePaymentStage(initial: CheckoutState) {
  const standalone = useState(initial);
  return useContext(Stage) ?? standalone;
}
export function PaymentSteps() {
  const verified = useContext(Stage)?.[0] === "verified";
  return (
    <ol aria-label="Checkout steps">
      <li>
        <span>
          <V4Icon name="check" size={16} />
        </span>
        Personalise
      </li>
      <li aria-current={!verified ? "step" : undefined}>
        <span>2</span>Payment
      </li>
      <li aria-current={verified ? "step" : undefined}>
        <span>3</span>Confirmation
      </li>
    </ol>
  );
}
const titles: Record<CheckoutState, string> = {
  ready: "Almost yours.",
  processing: "Checking your payment",
  pending: "Resume payment",
  failed: "Payment failed",
  verified: "Payment confirmed",
  suspended: "Payment on hold",
  revoked: "Guest access disabled",
};
export function PaymentHeading() {
  const state = useContext(Stage)?.[0] ?? "ready";
  return (
    <div className="yc-intro">
      <h1>{titles[state]}</h1>
      {state === "ready" && (
        <p>Take one last look at your invitation before you pay.</p>
      )}
    </div>
  );
}
