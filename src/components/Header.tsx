import React from 'react';
import {
  Zap,
  SlidersHorizontal,
  Sparkles,
  Printer,
  Sun,
  Moon,
  MessageCircle,
  LayoutGrid,
  AirVent,
  Refrigerator,
  Shirt,
  Flame,
  Lightbulb,
} from 'lucide-react';
import { CountryProfile } from '../types';

interface HeaderProps {
  country: CountryProfile;
  activeTab: 'assistant' | 'all' | 'ac' | 'fridge' | 'washer' | 'gas' | 'tips';
  onTabChange: (tab: 'assistant' | 'all' | 'ac' | 'fridge' | 'washer' | 'gas' | 'tips') => void;
  onOpenCountryModal: () => void;
  onOpenPrintModal: () => void;
  ecoModeActive: boolean;
  onToggleEcoMode: () => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
}

const NAV_ITEMS: {
  id: HeaderProps['activeTab'];
  label: string;
  mobileLabel?: string;
  icon: React.ElementType;
}[] = [
  { id: 'assistant', label: 'المساعد التفاعلي', icon: MessageCircle },
  { id: 'all', label: 'كل الأجهزة', icon: LayoutGrid },
  { id: 'ac', label: 'المكيف', icon: AirVent },
  { id: 'fridge', label: 'الثلاجة', icon: Refrigerator },
  { id: 'washer', label: 'الغسالة', icon: Shirt },
  { id: 'gas', label: 'الغاز', icon: Flame },
  { id: 'tips', label: 'النصائح', mobileLabel: 'نصائح التوفير', icon: Lightbulb },
];

export const Header: React.FC<HeaderProps> = ({
  country,
  activeTab,
  onTabChange,
  onOpenCountryModal,
  onOpenPrintModal,
  ecoModeActive,
  onToggleEcoMode,
  theme,
  onToggleTheme,
}) => {
  return (
    <header className="sticky top-0 z-40 bg-white/95 dark:bg-slate-950/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 shadow-2xs dark:shadow-none">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-2 sm:gap-4">
          
          {/* Zone 1: Wordmark brand */}
          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 to-amber-500 flex items-center justify-center text-slate-950 shadow-sm shadow-amber-500/20">
              <Zap className="w-5 h-5 fill-current" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-lg font-bold tracking-tight text-slate-900 dark:text-white font-sans whitespace-nowrap shrink-0">
                KahrabaCalc
              </span>
              <span className="hidden 2xl:inline-block text-xs text-amber-600 dark:text-amber-400 font-medium whitespace-nowrap">
                حاسبة الكهرباء
              </span>
            </div>
          </div>

          {/* Zone 2: Navigation views */}
          <nav className="hidden xl:flex items-center gap-1 bg-slate-100 dark:bg-slate-900 p-1 rounded-xl border border-slate-200 dark:border-slate-800 shrink-0">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => onTabChange(item.id)}
                  className={`px-2.5 py-1.5 text-xs rounded-lg transition-all whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
                    isActive
                      ? 'bg-amber-500 text-slate-950 font-bold shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-white/70 dark:hover:bg-slate-800/70 font-medium'
                  }`}
                >
                  <Icon
                    className={`w-3.5 h-3.5 shrink-0 stroke-[1.75] ${
                      isActive ? 'text-slate-950' : 'opacity-75'
                    }`}
                    aria-hidden="true"
                  />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Country selector & Actions */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Eco Mode Toggle */}
            <button
              onClick={onToggleEcoMode}
              aria-label="تفعيل أو تعطيل محاكي وضع التوفير الذكي"
              aria-pressed={ecoModeActive}
              className={`px-2.5 sm:px-3 py-1.5 text-xs font-medium rounded-lg border transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                ecoModeActive
                  ? 'bg-emerald-50 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-500/40 shadow-2xs'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:text-slate-900 dark:hover:text-slate-200 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
              title="تفعيل محاكاة وضع التوفير الذكي (مكيف على 24°C وغسيل اقتصادي)"
            >
              <Sparkles className={`w-3.5 h-3.5 ${ecoModeActive ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400 dark:text-slate-500'}`} />
              <span className="hidden 2xl:inline">محاكي التوفير</span>
              <span className={`text-[10px] px-1.5 py-0.5 rounded font-bold ${
                ecoModeActive
                  ? 'bg-emerald-600 dark:bg-emerald-400 text-white dark:text-slate-950'
                  : 'text-slate-500 dark:text-slate-400'
              }`}>
                {ecoModeActive ? 'مفعّل' : 'معطّل'}
              </span>
            </button>

            {/* Country Selector */}
            <button
              onClick={onOpenCountryModal}
              aria-label={`تغيير البلد الحالي (${country.nameEn}) وضبط إعدادات العداد`}
              className="px-2.5 sm:px-3 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/80 transition-all flex items-center gap-1.5 sm:gap-2 whitespace-nowrap shrink-0"
            >
              <span className="text-base leading-none">{country.flag}</span>
              <span className="font-semibold">{country.currencySymbol}</span>
              <span className="hidden 2xl:inline text-slate-500 dark:text-slate-400">· {country.nameEn.split(' ')[0]}</span>
              <SlidersHorizontal className="w-3 h-3 text-slate-500 dark:text-slate-400 mr-0.5" />
            </button>

            {/* Print / Export Report */}
            <button
              onClick={onOpenPrintModal}
              aria-label="طباعة أو تصدير تقرير الاستهلاك كـ PDF"
              className="p-2 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors shrink-0"
              title="طباعة أو تصدير تقرير الاستهلاك"
            >
              <Printer className="w-4 h-4" />
            </button>

            {/* Dark / Light Mode Toggle Button */}
            <button
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'التبديل إلى الوضع الفاتح (Light Mode)' : 'التبديل إلى الوضع الداكن (Dark Mode)'}
              aria-pressed={theme === 'light'}
              className="p-2 text-slate-600 dark:text-slate-400 hover:text-amber-600 dark:hover:text-amber-400 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-all flex items-center justify-center shrink-0 group"
              title={theme === 'dark' ? 'التبديل إلى الوضع الفاتح (Light Mode)' : 'التبديل إلى الوضع الداكن (Dark Mode)'}
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-400 transition-transform group-hover:rotate-45" />
              ) : (
                <Moon className="w-4 h-4 text-slate-700 transition-transform group-hover:-rotate-12" />
              )}
            </button>
          </div>

        </div>

        {/* Sub-Navigation Bar for Mobile, Tablets & standard viewports (< 1280px) */}
        <div className="flex xl:hidden overflow-x-auto py-2 gap-1.5 scrollbar-none border-t border-slate-200 dark:border-slate-800/80 text-xs">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onTabChange(item.id)}
                className={`px-3 py-1.5 rounded-lg whitespace-nowrap shrink-0 transition-colors inline-flex items-center gap-1.5 ${
                  isActive
                    ? 'bg-amber-500 text-slate-950 font-bold'
                    : 'text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Icon
                  className={`w-3.5 h-3.5 shrink-0 stroke-[1.75] ${
                    isActive ? 'text-slate-950' : 'opacity-75'
                  }`}
                  aria-hidden="true"
                />
                <span>{item.mobileLabel || item.label}</span>
              </button>
            );
          })}
        </div>

      </div>
    </header>
  );
};
