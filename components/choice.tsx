"use client"

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { cn } from "@/lib/utils"

export function Choice<T extends string>({
  value,
  onChange,
  options,
  placeholder = "Choose",
  tone = "paper",
}: {
  value: T | ""
  onChange: (value: T) => void
  options: { value: T; label: string }[]
  placeholder?: string
  tone?: "paper" | "cover"
}) {
  return (
    <Select
      items={options}
      value={value === "" ? null : value}
      onValueChange={(next) => {
        if (typeof next === "string") onChange(next as T)
      }}
    >
      <SelectTrigger
        className={cn(
          "h-10 w-full",
          tone === "cover" &&
            "border-sidebar-border bg-sidebar-accent text-sidebar-foreground hover:bg-sidebar-accent"
        )}
      >
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
