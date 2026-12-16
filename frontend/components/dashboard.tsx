"use client";

import { useEffect, useState } from "react";
import { Composer } from "@/components/composer";
import { FileList } from "@/components/file-list";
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
    // On large screens the page itself never scrolls: long content scrolls inside its own panel.
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 p-4 sm:p-6 lg:h-svh lg:min-h-140 lg:flex-none lg:py-8">
      <header className="flex items-center justify-between gap-4">
        <h1 className="text-lg font-semibold">upload-thing</h1>
        <Button variant="outline" onClick={() => setPassword(null)}>
          <SquareLock01Icon data-icon="inline-start" />
          Lock
        </Button>
      </header>
      <div className="grid min-h-0 flex-1 gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:grid-rows-1">
        <Composer
          onUploaded={(file) => setFiles((current) => [file, ...(current ?? []).filter(({ id }) => id !== file.id)])}
        />
        <FileList
          files={files}
          error={error}
          onDeleted={(id) => setFiles((current) => current?.filter((file) => file.id !== id))}
        />
      </div>
    </main>
  );
}
