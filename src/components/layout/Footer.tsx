import React from 'react';
import { useTranslation } from 'react-i18next';
import { ShieldCheck, Sparkles, PhoneCall, MapPin } from 'lucide-react';

interface FooterProps {
  onSelectTab: (tab: string) => void;
}

export const Footer: React.FC<FooterProps> = ({ onSelectTab }) => {
  const { t } = useTranslation();

  return (
    <footer className="mt-16 bg-white dark:bg-[#151D18] border-t border-[#E2E6E2] dark:border-[#233027] text-xs text-[#5C6E63] dark:text-[#95A69B]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 pb-8 border-b border-[#E2E6E2] dark:border-[#233027]">
          {/* Brand Col */}
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg bg-white dark:bg-[#EDF2EE] p-1 flex items-center justify-center border border-[#DCE2DC] shadow-matte-sm">
                <img
                  src="/images/kisan_connect_emblem_trans.png"
                  alt="KISAN CONNECT"
                  className="w-full h-full object-contain"
                />
              </div>
              <span className="font-bold text-sm tracking-tight text-[#19261E] dark:text-[#E5ECE7]">
                {t('appName')}
              </span>
            </div>
            <p className="text-xs leading-relaxed text-[#5C6E63] dark:text-[#95A69B]">
              {t('footer.description')}
            </p>
          </div>

          {/* Quick Machinery Links */}
          <div className="space-y-3">
            <h4 className="font-semibold text-xs text-[#19261E] dark:text-[#E5ECE7] uppercase tracking-wider">
              {t('footer.categoriesTitle')}
            </h4>
            <ul className="space-y-2">
              <li>
                <button
                  onClick={() => onSelectTab('explore')}
                  className="hover:text-[#19261E] dark:hover:text-[#E5ECE7] transition-colors"
                >
                  {t('footer.tractorsLink')}
                </button>
              </li>
              <li>
                <button
                  onClick={() => onSelectTab('explore')}
                  className="hover:text-[#19261E] dark:hover:text-[#E5ECE7] transition-colors"
                >
                  {t('footer.harvestersLink')}
                </button>
              </li>
              <li>
                <button
                  onClick={() => onSelectTab('explore')}
                  className="hover:text-[#19261E] dark:hover:text-[#E5ECE7] transition-colors"
                >
                  {t('footer.dronesLink')}
                </button>
              </li>
              <li>
                <button
                  onClick={() => onSelectTab('map')}
                  className="hover:text-[#19261E] dark:hover:text-[#E5ECE7] transition-colors flex items-center gap-1"
                >
                  <MapPin className="w-3 h-3 text-[#1E3A2F] dark:text-[#88C49E]" />
                  <span>{t('footer.gpsMapLink')}</span>
                </button>
              </li>
            </ul>
          </div>

          {/* Regional Hubs */}
          <div className="space-y-3">
            <h4 className="font-semibold text-xs text-[#19261E] dark:text-[#E5ECE7] uppercase tracking-wider">
              {t('footer.hubsTitle')}
            </h4>
            <div className="space-y-1.5 text-xs text-[#5C6E63] dark:text-[#95A69B]">
              <div>{t('footer.hub1')}</div>
              <div>{t('footer.hub2')}</div>
              <div>{t('footer.hub3')}</div>
              <div>{t('footer.hub4')}</div>
            </div>
          </div>

          {/* Verification & Help */}
          <div className="space-y-3">
            <h4 className="font-semibold text-xs text-[#19261E] dark:text-[#E5ECE7] uppercase tracking-wider">
              {t('footer.trustTitle')}
            </h4>
            <div className="space-y-2 text-xs">
              <div className="flex items-center gap-2 text-[#19261E] dark:text-[#E5ECE7]">
                <ShieldCheck className="w-4 h-4 text-[#235834] dark:text-[#88C49E] shrink-0" />
                <span>{t('footer.trust1')}</span>
              </div>
              <div className="flex items-center gap-2 text-[#19261E] dark:text-[#E5ECE7]">
                <Sparkles className="w-4 h-4 text-[#B8762E] shrink-0" />
                <span>{t('footer.trust2')}</span>
              </div>
              <div className="flex items-center gap-2 text-[#19261E] dark:text-[#E5ECE7]">
                <PhoneCall className="w-4 h-4 text-[#5C6E63] dark:text-[#95A69B] shrink-0" />
                <span>{t('footer.trust3')}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <div>{t('footer.rights', { year: new Date().getFullYear() })}</div>
          <div className="flex items-center gap-3">
            <span>{t('footer.offlineEnabled')}</span>
            <span>·</span>
            <span>{t('footer.builtFor')}</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
