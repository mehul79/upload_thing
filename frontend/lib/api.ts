import { useSyncExternalStore } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5173";
const STORAGE_KEY = "upload-thing-password";

export const MAX_BYTES = 64 * 1024 * 1024;

export type StoredFile = {
  id: string;
  name: string;
  size: number;
  created_at: number;
  expires_at: number | null;
};

const listeners = new Set<() => void>();

export function setPassword(password: string | null) {
  if (password) sessionStorage.setItem(STORAGE_KEY, password);
  else sessionStorage.removeItem(STORAGE_KEY);
  listeners.forEach((listener) => listener());
}

/** undefined while server rendering, null when locked. */
export function usePassword() {
  return useSyncExternalStore<string | null | undefined>(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => sessionStorage.getItem(STORAGE_KEY),
    () => undefined,
  );
}

// Encoded because headers cannot carry every character.
const passwordHeader = (password = sessionStorage.getItem(STORAGE_KEY) ?? "") => encodeURIComponent(password);

async function request(path: string, init?: RequestInit, password?: string) {
  const res = await fetch(API_URL + path, {
    ...init,
    headers: { "X-Password": passwordHeader(password) },
  }).catch(() => {
    throw new Error("Could not reach the server.");
  });
  if (res.ok) return res;
  if (res.status === 401) setPassword(null);
  const body = await res.json().catch(() => null);
  throw new Error(body?.error ?? `Request failed (${res.status}).`);
}

export async function unlock(password: string) {
  await request("/files", undefined, password);
  setPassword(password);
}

export async function listFiles(): Promise<StoredFile[]> {
  return (await request("/files")).json();
}

export async function getContent(id: string) {
  return (await request(`/files/${id}/content`)).blob();
}

export async function deleteFile(id: string) {
  await request(`/files/${id}`, { method: "DELETE" });
}

// XMLHttpRequest because fetch cannot report upload progress.
export function uploadFile(file: File, minutes: string, onProgress: (percent: number) => void) {
  return new Promise<StoredFile>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${API_URL}/files?${new URLSearchParams({ name: file.name, minutes })}`);
    xhr.setRequestHeader("X-Password", passwordHeader());
    xhr.setRequestHeader("Content-Type", "application/octet-stream");
    xhr.responseType = "json";
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress((event.loaded / event.total) * 100);
    };
    xhr.onerror = () => reject(new Error("Could not reach the server."));
    xhr.onload = () => {
      if (xhr.status === 201) return resolve(xhr.response);
      if (xhr.status === 401) setPassword(null);
      reject(new Error(xhr.response?.error ?? `Upload failed (${xhr.status}).`));
    };
    xhr.send(file);
  });
}

export async function downloadFile(file: StoredFile) {
  const url = URL.createObjectURL(await getContent(file.id));
  const link = document.createElement("a");
  link.href = url;
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export const errorMessage = (error: unknown) =>
  error instanceof Error ? error.message : "Something went wrong.";
