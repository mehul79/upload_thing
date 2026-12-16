"use client";

import { Cancel01Icon, File01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useRef, useState, type DragEvent } from "react";
import { DEFAULT_TIMER, TimerPicker, timerMinutes } from "@/components/timer-picker";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { ClipboardPasteIcon } from "@/components/ui/clipboard-paste";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemTitle } from "@/components/ui/item";
import { Progress, ProgressLabel, ProgressValue } from "@/components/ui/progress";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import { Upload01Icon } from "@/components/ui/upload-01";
import { errorMessage, MAX_BYTES, uploadFile, type StoredFile } from "@/lib/api";
import { formatSize, PASTE_FORMATS } from "@/lib/files";
import { cn } from "@/lib/utils";

export function Composer({ onUploaded }: { onUploaded: (file: StoredFile) => void }) {
  const [tab, setTab] = useState("upload");
  const [timer, setTimer] = useState(DEFAULT_TIMER);
  const [queue, setQueue] = useState<File[]>([]);
  const [text, setText] = useState("");
  const [name, setName] = useState("");
  const [format, setFormat] = useState("txt");
  const [dragging, setDragging] = useState(false);
  const [progress, setProgress] = useState<{ name: string; percent: number } | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const minutes = timerMinutes(timer);
  const busy = progress !== null;
  const ready = tab === "upload" ? queue.length > 0 : text.length > 0;

  function addFiles(files: File[]) {
    const tooBig = files.filter((file) => file.size > MAX_BYTES);
    if (tooBig.length) {
      toast.add({
        type: "error",
        title: "Files can be up to 64 MB",
        description: `Skipped ${tooBig.map((file) => file.name).join(", ")}.`,
      });
    }
    setQueue((current) => [...current, ...files.filter((file) => file.size <= MAX_BYTES)]);
  }

  function drop(event: DragEvent) {
    event.preventDefault();
    setDragging(false);
    if (!busy) addFiles([...event.dataTransfer.files]);
  }

  async function send(file: File, timerValue: string) {
    setProgress({ name: file.name, percent: 0 });
    try {
      onUploaded(await uploadFile(file, timerValue, (percent) => setProgress({ name: file.name, percent })));
      return true;
    } catch (error) {
      toast.add({ type: "error", title: `Could not save ${file.name}`, description: errorMessage(error) });
      return false;
    }
  }

  async function submit() {
    if (!minutes) return;
    if (tab === "upload") {
      let saved = 0;
      for (const file of queue) {
        if (!(await send(file, minutes))) continue; // failed files stay in the queue for a retry
        saved++;
        setQueue((current) => current.filter((queued) => queued !== file));
      }
      if (saved) toast.add({ type: "success", title: saved === 1 ? "File uploaded" : `${saved} files uploaded` });
    } else {
      const file = new File([text], `${name.trim() || "paste"}.${format}`);
      if (file.size > MAX_BYTES) {
        toast.add({ type: "error", title: "Text can be up to 64 MB" });
      } else if (await send(file, minutes)) {
        setText("");
        setName("");
        toast.add({ type: "success", title: "Text saved" });
      }
    }
    setProgress(null);
  }

  return (
    <Card>
      <CardContent className="flex flex-col gap-6">
        <Tabs value={tab} onValueChange={setTab} className="gap-6">
          <TabsList>
            <TabsTrigger value="upload" disabled={busy}>
              Upload
            </TabsTrigger>
            <TabsTrigger value="paste" disabled={busy}>
              Paste
            </TabsTrigger>
          </TabsList>

          <TabsContent value="upload" className="flex flex-col gap-4">
            <Empty
              className={cn("border transition-colors", dragging && "border-ring bg-muted/50")}
              onDragOver={(event) => {
                event.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={drop}
            >
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <Upload01Icon />
                </EmptyMedia>
                <EmptyTitle>Drop files here</EmptyTitle>
                <EmptyDescription>Any type, up to 64 MB each.</EmptyDescription>
              </EmptyHeader>
              <EmptyContent>
                <input
                  ref={fileInput}
                  type="file"
                  aria-label="Files to upload"
                  multiple
                  hidden
                  onChange={(event) => {
                    addFiles([...(event.target.files ?? [])]);
                    event.target.value = ""; // lets the same file be picked again
                  }}
                />
                <Button variant="outline" disabled={busy} onClick={() => fileInput.current?.click()}>
                  Choose files
                </Button>
              </EmptyContent>
            </Empty>

            {queue.length > 0 && (
              <ItemGroup className="gap-2">
                {queue.map((file, index) => (
                  <Item key={index} role="listitem" variant="muted" size="xs">
                    <ItemMedia variant="icon">
                      <HugeiconsIcon icon={File01Icon} strokeWidth={2} />
                    </ItemMedia>
                    <ItemContent className="min-w-0">
                      <ItemTitle className="break-all">{file.name}</ItemTitle>
                      <ItemDescription>{formatSize(file.size)}</ItemDescription>
                    </ItemContent>
                    <ItemActions>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Remove ${file.name}`}
                        disabled={busy}
                        onClick={() => setQueue(queue.filter((queued) => queued !== file))}
                      >
                        <HugeiconsIcon icon={Cancel01Icon} strokeWidth={2} />
                      </Button>
                    </ItemActions>
                  </Item>
                ))}
              </ItemGroup>
            )}
          </TabsContent>

          <TabsContent value="paste">
            <FieldGroup className="gap-4">
              <div className="grid gap-4 sm:grid-cols-[1fr_12rem]">
                <Field>
                  <FieldLabel htmlFor="paste-name">Name</FieldLabel>
                  <Input
                    id="paste-name"
                    placeholder="paste"
                    maxLength={200}
                    disabled={busy}
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="paste-format">Format</FieldLabel>
                  <Select
                    items={PASTE_FORMATS}
                    disabled={busy}
                    value={format}
                    onValueChange={(value) => value && setFormat(value)}
                  >
                    <SelectTrigger id="paste-format">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        {PASTE_FORMATS.map(({ value, label }) => (
                          <SelectItem key={value} value={value}>
                            {label}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </Field>
              </div>
              <Field>
                <FieldLabel htmlFor="paste-text">Content</FieldLabel>
                <Textarea
                  id="paste-text"
                  className="max-h-112 min-h-56 overflow-auto font-mono whitespace-pre"
                  placeholder="Paste text or code"
                  spellCheck={false}
                  disabled={busy}
                  value={text}
                  onChange={(event) => setText(event.target.value)}
                />
                <FieldDescription className="tabular-nums">
                  {text ? text.split("\n").length.toLocaleString("en") : 0} lines
                </FieldDescription>
              </Field>
            </FieldGroup>
          </TabsContent>
        </Tabs>

        <TimerPicker timer={timer} onChange={setTimer} />
      </CardContent>

      <CardFooter className="flex-col items-stretch gap-4">
        {progress && (
          <Progress value={progress.percent}>
            <ProgressLabel className="min-w-0 flex-1 truncate">{progress.name}</ProgressLabel>
            <ProgressValue />
          </Progress>
        )}
        <Button size="lg" disabled={!ready || !minutes || busy} onClick={submit}>
          {busy ? (
            <Spinner data-icon="inline-start" />
          ) : tab === "upload" ? (
            <Upload01Icon data-icon="inline-start" />
          ) : (
            <ClipboardPasteIcon data-icon="inline-start" />
          )}
          {tab === "paste" ? "Save text" : queue.length > 1 ? `Upload ${queue.length} files` : "Upload file"}
        </Button>
      </CardFooter>
    </Card>
  );
}
