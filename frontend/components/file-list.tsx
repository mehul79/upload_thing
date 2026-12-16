"use client";

import { File01Icon, SourceCodeIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useEffect, useState } from "react";
import { IconButton } from "@/components/icon-button";
import { PreviewSheet } from "@/components/preview-sheet";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Delete02Icon } from "@/components/ui/delete-02";
import { Download01Icon } from "@/components/ui/download-01";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { HourglassIcon } from "@/components/ui/hourglass";
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemTitle } from "@/components/ui/item";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import { ViewIcon } from "@/components/ui/view";
import { deleteFile, downloadFile, errorMessage, type StoredFile } from "@/lib/api";
import { formatRemaining, formatSize, isTextFile } from "@/lib/files";
import { cn } from "@/lib/utils";

export function FileList({
  files,
  error,
  onDeleted,
}: {
  files: StoredFile[] | undefined;
  error: string;
  onDeleted: (id: string) => void;
}) {
  const [now, setNow] = useState(() => Date.now());
  const [preview, setPreview] = useState<StoredFile | null>(null);
  const [deleting, setDeleting] = useState<StoredFile | null>(null);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  async function run(title: string, action: () => Promise<void>) {
    try {
      await action();
    } catch (error) {
      toast.add({ type: "error", title, description: errorMessage(error) });
    }
  }

  const live = files?.filter((file) => file.expires_at === null || file.expires_at > now);

  return (
    <>
      <Card className="min-h-0">
        <CardHeader>
          <CardTitle>
            <h2>Files</h2>
          </CardTitle>
          {!!live?.length && <CardAction className="text-muted-foreground tabular-nums">{live.length}</CardAction>}
        </CardHeader>
        <CardContent className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto">
          {error && (
            <Alert variant="destructive">
              <AlertTitle>Could not refresh the list</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          {!live ? (
            !error && (
              <>
                <Skeleton className="h-16 shrink-0" />
                <Skeleton className="h-16 shrink-0" />
              </>
            )
          ) : live.length === 0 ? (
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <HourglassIcon />
                </EmptyMedia>
                <EmptyTitle>Nothing here yet</EmptyTitle>
                <EmptyDescription>Files stay here until their timer runs out.</EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <ItemGroup className="gap-2">
              {live.map((file) => {
                const left = file.expires_at === null ? null : file.expires_at - now;
                return (
                  <Item
                    key={file.id}
                    role="listitem"
                    variant="muted"
                    size="sm"
                    className="relative flex-nowrap overflow-hidden transition-[opacity,translate] duration-200 ease-out motion-safe:starting:-translate-y-2 starting:opacity-0"
                  >
                    <ItemMedia variant="icon">
                      <HugeiconsIcon icon={isTextFile(file.name) ? SourceCodeIcon : File01Icon} strokeWidth={2} />
                    </ItemMedia>
                    <ItemContent className="min-w-0">
                      <ItemTitle className="break-all">{file.name}</ItemTitle>
                      <ItemDescription className="tabular-nums">
                        {formatSize(file.size)},{" "}
                        <span className={cn(left !== null && left < 60_000 && "text-warning")}>
                          {left === null ? "never expires" : `${formatRemaining(left)} left`}
                        </span>
                      </ItemDescription>
                    </ItemContent>
                    <ItemActions className="gap-0">
                      {isTextFile(file.name) && (
                        <IconButton icon={ViewIcon} label={`Preview ${file.name}`} onClick={() => setPreview(file)} />
                      )}
                      <IconButton
                        icon={Download01Icon}
                        label={`Download ${file.name}`}
                        onClick={() => run("Could not download", () => downloadFile(file))}
                      />
                      <IconButton icon={Delete02Icon} label={`Delete ${file.name}`} onClick={() => setDeleting(file)} />
                    </ItemActions>
                    {left !== null && (
                      <span
                        aria-hidden
                        className="absolute inset-x-0 bottom-0 h-0.5 origin-left bg-foreground/30 transition-transform duration-1000 ease-linear"
                        style={{ transform: `scaleX(${left / (file.expires_at! - file.created_at)})` }}
                      />
                    )}
                  </Item>
                );
              })}
            </ItemGroup>
          )}
        </CardContent>
      </Card>

      {preview && <PreviewSheet key={preview.id} file={preview} onClose={() => setPreview(null)} />}

      <AlertDialog open={!!deleting} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this file?</AlertDialogTitle>
            <AlertDialogDescription className="break-all">
              {deleting?.name} will be removed for everyone. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                if (!deleting) return;
                setDeleting(null);
                run("Could not delete", async () => {
                  await deleteFile(deleting.id);
                  onDeleted(deleting.id);
                });
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
