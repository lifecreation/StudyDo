import React from 'react';
import { Home, Search, Sparkles, Download } from 'lucide-react';

interface BottomNavProps {
  active: 'home' | 'search' | 'ai' | 'export';
  onHome: () => void;
  onSearch: () => void;
  onAiUpload: () => void;
  onExportAll: () => void;
  exporting?: boolean;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  active,
  onHome,
  onSearch,
  onAiUpload,
  onExportAll,
  exporting,
}) => {
  const items = [
    {
      id: 'home' as const,
      label: 'Home',
      icon: Home,
      onClick: onHome,
      disabled: false,
    },
    {
      id: 'search' as const,
      label: 'Search',
      icon: Search,
      onClick: onSearch,
      disabled: false,
    },
    {
      id: 'ai' as const,
      label: 'Scan',
      icon: Sparkles,
      onClick: onAiUpload,
      disabled: false,
    },
    {
      id: 'export' as const,
      label: exporting ? 'Saving...' : 'Export',
      icon: Download,
      onClick: onExportAll,
      disabled: Boolean(exporting),
    },
  ];

  return (
    <div className="fixed bottom-0 left-1/2 -translate-x-1/2 z-40 w-full max-w-md pointer-events-none">
      <nav className="pointer-events-auto clay-white rounded-t-[28px] px-4 pt-2.5 pb-3 flex items-center justify-around">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = active === item.id;
          return (
            <button
              key={item.id}
              type="button"
              disabled={item.disabled}
              onClick={item.onClick}
              className={`flex flex-col items-center justify-center min-w-[64px] py-2 px-3 rounded-2xl clay-press disabled:opacity-50 ${
                isActive
                  ? 'bg-[#7A9EF8] text-white border-b-2 border-[#181A20] shadow-[0_8px_16px_-4px_rgba(37,99,235,0.35),inset_0_4px_8px_rgba(255,255,255,0.45)]'
                  : 'text-[#181A20] hover:bg-slate-50'
              }`}
            >
              <Icon
                className={`w-5 h-5 ${
                  item.id === 'export' && exporting ? 'animate-bounce text-[#2563EB]' : ''
                }`}
              />
              <span className="text-[11px] font-bold mt-1 leading-none">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
