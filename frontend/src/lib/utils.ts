import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
}

export function getBandBadge(band: number): { label: string; bg: string; text: string; border: string } {
  if (band >= 8.0) {
    return {
      label: "Very Good User (Band 8.0+)",
      bg: "bg-emerald-50",
      text: "text-emerald-700",
      border: "border-emerald-300",
    };
  }
  if (band >= 7.0) {
    return {
      label: "Good User (Band 7.0 - 7.5)",
      bg: "bg-blue-50",
      text: "text-blue-700",
      border: "border-blue-300",
    };
  }
  if (band >= 6.0) {
    return {
      label: "Competent User (Band 6.0 - 6.5)",
      bg: "bg-amber-50",
      text: "text-amber-800",
      border: "border-amber-300",
    };
  }
  return {
    label: "Modest User (Dưới 6.0)",
    bg: "bg-red-50",
    text: "text-red-700",
    border: "border-red-300",
  };
}
