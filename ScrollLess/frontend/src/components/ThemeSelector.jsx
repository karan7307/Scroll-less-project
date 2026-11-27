import React from "react";
import { Monitor, Moon, Sun } from "lucide-react";

const themeIcons = {
  system: Monitor,
  light: Sun,
  dark: Moon
};

export function ThemeSelector({ value, onChange }) {
  const Icon = themeIcons[value] || Monitor;

  return (
    <label className="theme-selector">
      <Icon size={15} aria-hidden="true" />
      <select
        aria-label="Color theme"
        title="Choose color theme"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        <option value="system">System</option>
        <option value="light">Light</option>
        <option value="dark">Dark</option>
      </select>
    </label>
  );
}
