"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/Button";
import { resetPassword, sendRecoveryEmail } from "./actions";

const inputClass = "w-full rounded-sm border border-current/30 bg-white p-3";

export function PasswordRecoveryForm({
  recovering,
  invalidLink,
}: {
  recovering: boolean;
  invalidLink: boolean;
}) {
  const [email, setEmail] = useState("");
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
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            type="email"
            autoComplete="username"
            required
          />
        </label>
      )}
      {!recovering && invalidLink && !state && !email && (
        <p role="alert">
          This reset link couldn’t be used. Request a new link below and use
          only the latest email.
        </p>
      )}
      {state && <p role={state.sent ? "status" : "alert"}>{state.message}</p>}
      <Button type="submit" disabled={pending}>
        {recovering ? "Save new password" : "Send reset link"}
      </Button>
    </form>
  );
}
