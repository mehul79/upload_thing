"use client";

import Image from "next/image";
import { Dashboard } from "@/components/dashboard";
import { LockScreen } from "@/components/lock-screen";
import { usePassword } from "@/lib/api";
import { cn } from "@/lib/utils";
import dandelion from "@/public/dandelion.webp";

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
        {/* On short windows the seeds would drift behind the headline, so they fade out first. */}
        <Image
          src={dandelion}
          alt=""
          priority
          unoptimized
          className="h-1/2 w-full object-cover object-[72%_50%] lg:h-full lg:object-right sm:[@media(max-height:55rem)]:mask-l-from-40% sm:[@media(max-height:55rem)]:mask-l-to-75%"
        />
      </div>
      {/* undefined until the browser has loaded */}
      {password === undefined ? null : password ? <Dashboard /> : <LockScreen />}
    </>
  );
}
