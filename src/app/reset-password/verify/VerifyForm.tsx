"use client";
import { useActionState, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { verifyRecoveryCode } from "../actions";

export function VerifyForm() {
  const [state, action, pending] = useActionState(verifyRecoveryCode, null);
  const field = useRef<HTMLInputElement>(null);
  const [email, setEmail] = useState("");
  // The fragment stays out of HTTP requests. Opening the page cannot consume a code.
  useEffect(() => {
    const code = new URLSearchParams(window.location.hash.slice(1)).get("code");
    if (code !== null) {
      history.replaceState(history.state, "", location.pathname);
      if (field.current && /^\d{6,10}$/.test(code)) field.current.value = code;
    }
  }, []);
  const style = "w-full rounded-sm border border-current/30 bg-white p-3";
  return (
    <form action={action} className="grid gap-4">
      <label className="grid gap-1">
        Email address
        <input
          required
          className={style}
          type="email"
          name="email"
          autoComplete="username"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
      </label>
      <label className="grid gap-1">
        Code from your email
        <input
          required
          ref={field}
          className={style}
          name="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]{6,10}"
        />
      </label>
      {state && <p role="alert">{state.message}</p>}
      <Button type="submit" disabled={pending}>
        Continue to reset password
      </Button>
    </form>
  );
}
