"use client";

import Image from "next/image";
import { Dashboard } from "@/components/dashboard";
import { LockScreen } from "@/components/lock-screen";
import { usePassword } from "@/lib/api";
import { cn } from "@/lib/utils";
import plane from "@/public/paper-plane.webp";

export default function Home() {
  const password = usePassword();
  return (
    <>
      {/* One backdrop for both screens, so unlocking dims the scene instead of swapping it. */}
      <div
        aria-hidden
        className={cn(
          "fixed inset-0 -z-10 bg-dusk transition-opacity duration-700 ease-out",
          password && "opacity-40",
        )}
      >
        {/* Full height only on wide windows; on squarer ones the wing would cover the headline. */}
        <Image
          src={plane}
          alt=""
          priority
          unoptimized
          className="h-1/2 w-full object-cover object-[82%_50%] [@media(min-width:80rem)_and_(min-aspect-ratio:1.6)]:h-full"
        />
      </div>
      {/* undefined until the browser has loaded */}
      {password === undefined ? null : password ? <Dashboard /> : <LockScreen />}
    </>
  );
}
