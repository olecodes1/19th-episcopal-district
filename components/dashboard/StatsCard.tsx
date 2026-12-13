import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

interface StatsCardProps {
  label: string;
  value: number | string;
  icon?: ReactNode;
  color?: "green" | "blue" | "yellow" | "red" | "purple" | "cyan";
  subtitle?: string;
}

const colorMap = {
  green:  { border: "border-green-500",  text: "text-green-600",  icon: "text-green-400"  },
  blue:   { border: "border-blue-500",   text: "text-blue-600",   icon: "text-blue-400"   },
  yellow: { border: "border-yellow-500", text: "text-yellow-600", icon: "text-yellow-400" },
  red:    { border: "border-red-500",    text: "text-red-600",    icon: "text-red-400"    },
  purple: { border: "border-purple-500", text: "text-purple-600", icon: "text-purple-400" },
  cyan:   { border: "border-cyan-500",   text: "text-cyan-600",   icon: "text-cyan-400"   },
};

export default function StatsCard({
  label,
  value,
  icon,
  color = "green",
  subtitle,
}: StatsCardProps) {
  const c = colorMap[color];
  return (
    <div className={cn("stat-card", c.border)}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs text-gray-500">{label}</p>
          <p className={cn("text-3xl font-bold mt-0.5", c.text)}>{value}</p>
          {subtitle && <p className="text-xs text-gray-400 mt-0.5">{subtitle}</p>}
        </div>
        {icon && <span className={cn("opacity-40 mt-1", c.icon)}>{icon}</span>}
      </div>
    </div>
  );
}
