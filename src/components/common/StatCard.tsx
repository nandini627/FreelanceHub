
import type { LucideIcon } from "lucide-react";

interface StatCardProps {
  title: string;
  value: string | number;
  description: string;
  icon: LucideIcon;
  iconColor: string;
  iconBg: string;
}

export default function StatCard({
  title,
  value,
  description,
  icon: Icon,
  iconColor,
  iconBg,
}: StatCardProps) {
  return (
    <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm">

      {/* Card Header */}
      <div className="flex items-center justify-between">

        <p className="text-sm text-gray-500 font-medium">
          {title}
        </p>

        <div className={`p-2 rounded-lg ${iconBg}`}>
          <Icon size={21} className={iconColor} />
        </div>

      </div>

      {/* Card Value */}
      <h2 className="text-2xl font-bold text-gray-900 mt-4">
        {value}
      </h2>

      {/* Description */}
      <p className="text-xs text-gray-500 mt-2">
        {description}
      </p>

    </div>
  );
}
