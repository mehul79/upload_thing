"use client";

import { useRef, type ComponentProps, type ComponentType, type RefAttributes } from "react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

type IconHandle = { startAnimation: () => void; stopAnimation: () => void };

/** Icon-only button that plays its animated icon when any part of the button is hovered. */
export function IconButton({
  icon: Icon,
  label,
  ...props
}: Omit<ComponentProps<typeof Button>, "children"> & {
  icon: ComponentType<RefAttributes<IconHandle>>;
  label: string;
}) {
  const icon = useRef<IconHandle>(null);
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={label}
            onMouseEnter={() => icon.current?.startAnimation()}
            onMouseLeave={() => icon.current?.stopAnimation()}
            {...props}
          />
        }
      >
        <Icon ref={icon} />
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}
