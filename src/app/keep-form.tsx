"use client";

import { startTransition, type ComponentProps } from "react";

/**
 * A form that keeps what was typed when the server refuses it.
 * React empties a plain action form after every send, which would lose a long ride report.
 */
export function KeepForm({ action, ...props }: Omit<ComponentProps<"form">, "action"> & { action: (form: FormData) => Promise<void> }) {
  return (
    <form
      {...props}
      action={action}
      onSubmit={(e) => {
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        startTransition(() => action(form));
      }}
    />
  );
}
