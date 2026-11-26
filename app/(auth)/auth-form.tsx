"use client";
// Client Component: needs useActionState (a hook) for pending state + errors.
// The Server Action is passed in from the server page as a prop.

import { useActionState } from "react";
import type { FormState } from "@/lib/validations";

type Field = { name: string; label: string; type: string; autoComplete?: string };

export function AuthForm({
  action,
  fields,
  submitLabel,
  next,
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  fields: Field[];
  submitLabel: string;
  next?: string;
}) {
  const [state, formAction, pending] = useActionState(action, {});

  return (
    // Progressive enhancement: <form action={serverAction}> works before JS loads
    <form action={formAction} className="flex flex-col gap-4">
      {next && <input type="hidden" name="next" value={next} />}
      {fields.map((f) => (
        <label key={f.name} className="flex flex-col gap-1 text-sm">
          <span className="font-medium">{f.label}</span>
          <input
            name={f.name}
            type={f.type}
            autoComplete={f.autoComplete}
            defaultValue={state.fields?.[f.name]}
            required
            aria-invalid={!!state.errors?.[f.name]}
            className="rounded-md border border-zinc-300 bg-transparent px-3 py-2 outline-none focus:border-indigo-500 dark:border-zinc-700"
          />
          {state.errors?.[f.name]?.map((e) => (
            <span key={e} className="text-xs text-red-600">
              {e}
            </span>
          ))}
        </label>
      ))}
      {state.message && (
        <p role="alert" className="text-sm text-red-600">
          {state.message}
        </p>
      )}
      <button
        disabled={pending}
        className="rounded-md bg-indigo-600 px-3 py-2 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-60"
      >
        {pending ? "Please wait…" : submitLabel}
      </button>
    </form>
  );
}
