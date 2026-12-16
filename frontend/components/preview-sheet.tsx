"use client";

import { useEffect, useState } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Copy01Icon } from "@/components/ui/copy-01";
import { Download01Icon } from "@/components/ui/download-01";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import { downloadFile, errorMessage, getContent, type StoredFile } from "@/lib/api";
import { formatSize } from "@/lib/files";

// shortcut: shows the first 500 KB so huge files cannot freeze the tab; use a virtualized viewer to show more
const PREVIEW_BYTES = 500_000;

export function PreviewSheet({ file, onClose }: { file: StoredFile; onClose: () => void }) {
  const [content, setContent] = useState<{ blob: Blob; text: string } | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    getContent(file.id)
      .then(async (blob) => ({ blob, text: await blob.slice(0, PREVIEW_BYTES).text() }))
      .then(
        (loaded) => active && setContent(loaded),
        (err) => active && setError(errorMessage(err)),
      );
    return () => {
      active = false;
    };
  }, [file.id]);

  async function copy() {
    if (!content) return;
    try {
      await navigator.clipboard.writeText(await content.blob.text());
      toast.add({ type: "success", title: "Copied" });
    } catch {
      toast.add({ type: "error", title: "Could not copy", description: "Your browser blocked clipboard access." });
    }
  }

  return (
    <Sheet open onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="data-[side=right]:w-full data-[side=right]:sm:max-w-3xl">
        <SheetHeader className="pr-14">
          <SheetTitle className="break-all">{file.name}</SheetTitle>
          <SheetDescription>
            {formatSize(file.size)}
            {file.size > PREVIEW_BYTES && ". Showing the first 500 KB. Copy and download include everything."}
          </SheetDescription>
        </SheetHeader>
        <div className="min-h-0 flex-1 px-6">
          {error ? (
            <Alert variant="destructive">
              <AlertTitle>Could not open the preview</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : content ? (
            <pre
              tabIndex={0}
              aria-label="File content"
              className="h-full overflow-auto rounded-lg border bg-background p-4 font-mono text-sm leading-relaxed"
            >
              {content.text}
            </pre>
          ) : (
            <Skeleton className="h-full" />
          )}
        </div>
        <SheetFooter className="flex-row">
          <Button disabled={!content} onClick={copy}>
            <Copy01Icon data-icon="inline-start" />
            Copy all
          </Button>
          <Button
            variant="outline"
            onClick={() =>
              downloadFile(file).catch((err) =>
                toast.add({ type: "error", title: "Could not download", description: errorMessage(err) }),
              )
            }
          >
            <Download01Icon data-icon="inline-start" />
            Download
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
