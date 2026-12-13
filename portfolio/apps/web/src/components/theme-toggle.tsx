"use client";

import { useSyncExternalStore } from "react";
import { useTheme } from "next-themes";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@thaipham-coder/ui/components/select";
import {
  THEME_ITEMS,
  ThemeAgentControl,
} from "@/agent/primitives/theme-control";

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();

  // useTheme() trả undefined trước khi mounted: chỉ render Select sau đó
  // để tránh lệch hydration và warning controlled/uncontrolled.
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

  if (!mounted) {
    return null;
  }

  return (
    <ThemeAgentControl value={theme ?? "system"} onValueChange={setTheme}>
      <Select
        items={THEME_ITEMS}
        value={theme ?? "system"}
        onValueChange={(value) => {
          if (value !== null) setTheme(value);
        }}
      >
        <SelectTrigger aria-label="Giao diện">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {THEME_ITEMS.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </ThemeAgentControl>
  );
}
