"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { errorMessage, unlock } from "@/lib/api";

export function LockScreen() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      await unlock(password);
    } catch (err) {
      setError(errorMessage(err));
      setPending(false);
    }
  }

  return (
    <main className="flex h-svh min-h-120 flex-col justify-between p-6 sm:p-10 lg:p-16">
      <p className="text-lg font-semibold">upload-thing</p>

      <div className="flex max-w-xl animate-in flex-col gap-6 duration-700 ease-out fade-in slide-in-from-bottom-3 motion-reduce:slide-in-from-bottom-0">
        <div className="flex flex-col gap-4">
          <h1 className="text-5xl font-semibold tracking-tight text-balance sm:text-6xl">
            Share a file.
            <br />
            Then let it go.
          </h1>
          <p className="max-w-md text-lg text-pretty text-foreground/80">
            Drop files or paste code, choose how long they last, and they delete themselves.
          </p>
        </div>

        <form onSubmit={submit}>
          <Field data-invalid={!!error} className="max-w-md">
            <FieldLabel htmlFor="password" className="sr-only">
              Password
            </FieldLabel>
            <div className="flex gap-2">
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                placeholder="Shared password"
                autoFocus
                required
                value={password}
                aria-invalid={!!error}
                aria-describedby="password-error"
                className="h-10 bg-background/70"
                onChange={(event) => setPassword(event.target.value)}
              />
              <Button type="submit" size="lg" disabled={pending}>
                {pending && <Spinner data-icon="inline-start" />}
                Open files
              </Button>
            </div>
            {/* Fixed height, so an error does not push the form up. */}
            <div id="password-error" className="h-5">
              <FieldError>{error}</FieldError>
            </div>
          </Field>
        </form>
      </div>
    </main>
  );
}
