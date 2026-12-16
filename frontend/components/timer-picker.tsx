"use client";

import { Alert02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

const UNITS = [
  { value: "1", label: "minutes" },
  { value: "60", label: "hours" },
  { value: "1440", label: "days" },
];

export type Timer = { choice: string; amount: string; unit: string };
export const DEFAULT_TIMER: Timer = { choice: "10", amount: "1", unit: "60" };

/** The value the API expects, or null while the custom timer is invalid. */
export function timerMinutes({ choice, amount, unit }: Timer) {
  if (choice !== "custom") return choice;
  const minutes = Number(amount) * Number(unit);
  return Number.isInteger(minutes) && minutes >= 1 && minutes <= 43200 ? String(minutes) : null;
}

export function TimerPicker({ timer, onChange }: { timer: Timer; onChange: (timer: Timer) => void }) {
  const invalid = timerMinutes(timer) === null;
  return (
    <div className="flex w-full flex-col gap-4">
      <Field>
        <FieldLabel id="timer-label">Delete after</FieldLabel>
        <ToggleGroup
          aria-labelledby="timer-label"
          variant="outline"
          spacing={0}
          className="w-full"
          value={[timer.choice]}
          onValueChange={([choice]) => choice && onChange({ ...timer, choice })}
        >
          <ToggleGroupItem className="flex-1" value="3">3 min</ToggleGroupItem>
          <ToggleGroupItem className="flex-1" value="10">10 min</ToggleGroupItem>
          <ToggleGroupItem className="flex-1" value="30">30 min</ToggleGroupItem>
          <ToggleGroupItem className="flex-1" value="custom">Custom</ToggleGroupItem>
          <ToggleGroupItem className="flex-1" value="never">Never</ToggleGroupItem>
        </ToggleGroup>
      </Field>

      {timer.choice === "custom" && (
        <Field data-invalid={invalid}>
          <FieldLabel htmlFor="timer-amount" className="sr-only">
            Custom timer
          </FieldLabel>
          <div className="flex gap-2">
            <Input
              id="timer-amount"
              type="number"
              min={1}
              className="flex-1"
              value={timer.amount}
              aria-invalid={invalid}
              onChange={(event) => onChange({ ...timer, amount: event.target.value })}
            />
            <Select items={UNITS} value={timer.unit} onValueChange={(unit) => unit && onChange({ ...timer, unit })}>
              <SelectTrigger aria-label="Timer unit">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {UNITS.map((unit) => (
                    <SelectItem key={unit.value} value={unit.value}>
                      {unit.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>
          {invalid && <FieldError>Choose between 1 minute and 30 days.</FieldError>}
        </Field>
      )}

      {timer.choice === "never" && (
        <Alert variant="warning">
          <HugeiconsIcon icon={Alert02Icon} strokeWidth={2} />
          <AlertTitle>This will not delete itself</AlertTitle>
          <AlertDescription>
            It stays available to everyone with the password until someone deletes it.
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
}
