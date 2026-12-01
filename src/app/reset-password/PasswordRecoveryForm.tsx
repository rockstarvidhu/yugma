"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/Button";
import { resetPassword, sendRecoveryEmail } from "./actions";

const inputClass = "w-full rounded-sm border border-current/30 bg-white p-3";

export function PasswordRecoveryForm({ recovering }: { recovering: boolean }) {
  const [state, action, pending] = useActionState(
    recovering ? resetPassword : sendRecoveryEmail,
    null,
  );

  return (
    <form action={action} className="grid gap-4">
      {recovering ? (
        <>
          <label className="grid gap-1">
            New password
            <input
              className={inputClass}
              name="password"
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
            />
          </label>
          <label className="grid gap-1">
            Confirm new password
            <input
              className={inputClass}
              name="confirmation"
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
            />
          </label>
        </>
      ) : (
        <label className="grid gap-1">
          Email address
          <input
            className={inputClass}
            name="email"
            type="email"
            autoComplete="username"
            required
          />
        </label>
      )}
      {state && <p role={state.sent ? "status" : "alert"}>{state.message}</p>}
      <Button type="submit" disabled={pending}>
        {recovering ? "Save new password" : "Send reset link"}
      </Button>
    </form>
  );
}
