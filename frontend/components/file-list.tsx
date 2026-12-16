"use client";

import { File01Icon, SourceCodeIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useEffect, useState } from "react";
import { IconButton } from "@/components/icon-button";
import { PreviewSheet } from "@/components/preview-sheet";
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

export function FileList({
  files,
  onDeleted,
}: {
  files: StoredFile[] | undefined;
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

  if (!files) {
    return (
      <div className="flex flex-col gap-2">
        <Skeleton className="h-16" />
        <Skeleton className="h-16" />
      </div>
    );
  }

  const live = files.filter((file) => file.expires_at === null || file.expires_at > now);

  return (
    <>
      {live.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <HourglassIcon />
            </EmptyMedia>
            <EmptyTitle>No files right now</EmptyTitle>
            <EmptyDescription>Uploads appear here until their timer runs out.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <ItemGroup className="gap-2">
          {live.map((file) => (
            <Item key={file.id} role="listitem" variant="outline">
              <ItemMedia variant="icon">
                <HugeiconsIcon icon={isTextFile(file.name) ? SourceCodeIcon : File01Icon} strokeWidth={2} />
              </ItemMedia>
              <ItemContent className="min-w-0">
                <ItemTitle className="break-all">{file.name}</ItemTitle>
                <ItemDescription className="tabular-nums">
                  {formatSize(file.size)},{" "}
                  {file.expires_at === null ? "never expires" : `${formatRemaining(file.expires_at - now)} left`}
                </ItemDescription>
              </ItemContent>
              <ItemActions className="gap-1">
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
            </Item>
          ))}
        </ItemGroup>
      )}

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
