"use client";

import { useEffect, useState } from "react";
import { Composer } from "@/components/composer";
import { FileList } from "@/components/file-list";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { SquareLock01Icon } from "@/components/ui/square-lock-01";
import { errorMessage, listFiles, setPassword, type StoredFile } from "@/lib/api";

const REFRESH_MS = 15_000;

export function Dashboard() {
  const [files, setFiles] = useState<StoredFile[]>();
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function refresh() {
      try {
        const latest = await listFiles();
        if (!active) return;
        setFiles(latest);
        setError("");
      } catch (err) {
        if (active) setError(errorMessage(err));
      }
    }
    refresh();
    const timer = setInterval(refresh, REFRESH_MS);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 animate-in flex-col gap-12 px-6 py-12 duration-500 fade-in slide-in-from-bottom-3 motion-reduce:animate-none sm:py-20">
      <header className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-2">
          <h1 className="font-serif text-5xl leading-none tracking-tight">upload_thing</h1>
          <p className="text-muted-foreground">Share files and text that delete themselves.</p>
        </div>
        <Button variant="outline" onClick={() => setPassword(null)}>
          <SquareLock01Icon data-icon="inline-start" />
          Lock
        </Button>
      </header>

      <div className="grid items-start gap-12 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-8">
        <Composer
          onUploaded={(file) => setFiles((current) => [file, ...(current ?? []).filter(({ id }) => id !== file.id)])}
        />

        <section
          className="flex flex-col gap-4 lg:sticky lg:top-8 lg:max-h-[calc(100svh-4rem)] lg:overflow-y-auto"
          aria-labelledby="files-heading"
        >
          <h2 id="files-heading" className="text-lg font-medium">
            Files
          </h2>
          {error && (
            <Alert variant="destructive">
              <AlertTitle>Could not refresh the list</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          {(files || !error) && (
            <FileList files={files} onDeleted={(id) => setFiles((current) => current?.filter((file) => file.id !== id))} />
          )}
        </section>
      </div>
    </main>
  );
}
