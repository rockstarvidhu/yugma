"use client";
import { useActionState } from "react";
import { updateAccountName } from "@/app/account/actions";

export function AccountNameForm({
  name,
  email,
}: {
  name?: string;
  email?: string;
}) {
  const [result, action, pending] = useActionState(updateAccountName, null);
  return (
    <form action={action} className="ux-settings-form">
      <label>
        Full name
        <input
          name="name"
          autoComplete="name"
          defaultValue={name}
          maxLength={100}
          required
        />
      </label>
      <label>
        Email address
        <input value={email ?? ""} type="email" autoComplete="email" readOnly />
      </label>
      <button
        className="yv4-button yv4-button--solid"
        type="submit"
        disabled={pending}
      >
        {pending ? "Saving…" : "Save changes"}
      </button>
      {result && <p role={result.ok ? "status" : "alert"}>{result.message}</p>}
    </form>
  );
}
