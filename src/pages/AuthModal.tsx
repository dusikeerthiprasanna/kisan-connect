import React, { useState } from 'react';
import { useStore } from '../services/store';
import { UserRole } from '../types';
import { useTranslation } from 'react-i18next';
import { detectCurrentLocationWithAddress } from '../utils/geo';
import {
  X,
  Phone,
  KeyRound,
  User,
  MapPin,
  CheckCircle2,
  Tractor,
  ShieldCheck,
  Navigation,
  Loader2,
  Languages,
  Sun,
  Moon,
  ChevronDown,
} from 'lucide-react';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  fullScreen?: boolean;
  onAuthSuccess?: (role: UserRole) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  fullScreen = false,
  onAuthSuccess,
}) => {
  const { t, i18n } = useTranslation();
  const { loginWithPhone, setUserLocation, theme, toggleTheme } = useStore();

  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [role, setRole] = useState<UserRole>('farmer');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [village, setVillage] = useState('Vijayawada Rural');
  const [district, setDistrict] = useState('NTR (Vijayawada)');
  const [otp, setOtp] = useState('123456');
  const [error, setError] = useState<string | null>(null);
  const [isDetectingLoc, setIsDetectingLoc] = useState(false);
  const [isLangOpen, setIsLangOpen] = useState(false);

  if (!isOpen) return null;

  const activeLang = i18n.resolvedLanguage || i18n.language || 'en';

  const handleLanguageChange = (lang: string) => {
    i18n.changeLanguage(lang);
    localStorage.setItem('kisan_lang', lang);
    setIsLangOpen(false);
  };

  const getLanguageLabel = () => {
    if (activeLang.startsWith('te')) return 'తెలుగు';
    if (activeLang.startsWith('hi')) return 'हिंदी';
    return 'EN';
  };

  const handleDetectLocation = async () => {
    setError(null);
    setIsDetectingLoc(true);
    try {
      const detected = await detectCurrentLocationWithAddress();
      setVillage(detected.village);
      setDistrict(detected.district);
      setUserLocation(detected);
    } catch (err: any) {
      setError(err?.message || 'Unable to detect GPS location.');
    } finally {
      setIsDetectingLoc(false);
    }
  };

  const handleSendOtp = (e: React.FormEvent) => {
    e.preventDefault();
    const digits = phone.replace(/\D/g, '');
    if (!phone || digits.length < 10) {
      setError(t('auth.invalidPhone'));
      return;
    }
    setError(null);
    setStep('otp');
  };

  const handleVerifyOtp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!otp || otp.trim().length < 4) {
      setError(t('auth.invalidOtp'));
      return;
    }
    const finalName =
      name.trim() || (role === 'farmer' ? 'Ramesh Babu' : 'Venkateswara Rao');
    const success = loginWithPhone(phone, otp, role, finalName, village, district);
    if (success) {
      onAuthSuccess?.(role);
      onClose();
    }
  };

  const handleQuickDemo = (demoRole: UserRole) => {
    const demoName = demoRole === 'farmer' ? 'Ramesh Babu' : 'Venkateswara Rao';
    const demoPhone = demoRole === 'farmer' ? '+91 98480 98765' : '+91 98480 12345';
    const demoVillage = demoRole === 'farmer' ? 'Poranki' : 'Gollapudi';
    const success = loginWithPhone(
      demoPhone,
      '123456',
      demoRole,
      demoName,
      demoVillage,
      'NTR (Vijayawada)'
    );
    if (success) {
      onAuthSuccess?.(demoRole);
      onClose();
    }
  };

  const formCard = (
    <div
      className={`w-full ${
        fullScreen ? 'max-w-lg' : 'max-w-md'
      } bg-white dark:bg-[#171F1A] rounded-xl shadow-matte-lg overflow-hidden border border-[#E2E6E2] dark:border-[#233027]`}
      role="dialog"
      aria-label={t('auth.signInOrRegister')}
    >
      {/* Card Header */}
      {fullScreen ? (
        <div className="p-5 sm:p-6 border-b border-[#E2E6E2] dark:border-[#233027] bg-[#F7F9F7] dark:bg-[#151D18] text-center space-y-2.5">
          <div className="inline-flex items-center justify-center bg-white px-4 py-2 rounded-xl border border-[#E2E6E2] shadow-matte-sm">
            <img
              src="/images/kisan_connect_logo.png"
              alt="KISAN CONNECT"
              className="h-14 sm:h-16 w-auto object-contain"
            />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-[#19261E] dark:text-[#E5ECE7] tracking-tight">
              {t('auth.welcomeTitle')}
            </h1>
            <p className="text-xs text-[#5C6E63] dark:text-[#95A69B] mt-0.5">
              {t('auth.welcomeSubtitle')}
            </p>
          </div>
        </div>
      ) : (
        <div className="p-4 sm:p-5 border-b border-[#E2E6E2] dark:border-[#233027] flex items-center justify-between bg-[#F7F9F7] dark:bg-[#151D18]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-white p-1 border border-[#E2E6E2] flex items-center justify-center shrink-0">
              <img
                src="/images/kisan_connect_emblem_trans.png"
                alt="KISAN CONNECT"
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-bold text-[#19261E] dark:text-[#E5ECE7]">
                {step === 'phone' ? t('auth.signInOrRegister') : t('auth.verifyMobileOtp')}
              </h2>
              <p className="text-xs text-[#5C6E63] dark:text-[#95A69B]">
                {step === 'phone'
                  ? t('auth.enterPhoneAccess')
                  : t('auth.codeSentTo', { phone })}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-[#5C6E63] hover:text-[#19261E] dark:text-[#95A69B] hover:bg-[#F0F2F0] dark:hover:bg-[#1E2922] rounded-md transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      )}

      {/* Form Body */}
      <div className="p-5 sm:p-6 space-y-4">
        {error && (
          <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 rounded-lg text-xs font-medium">
            {error}
          </div>
        )}

        {step === 'phone' ? (
          <form onSubmit={handleSendOtp} className="space-y-4">
            {/* Role Selection */}
            <div>
              <label className="block text-xs font-semibold text-[#19261E] dark:text-[#E5ECE7] uppercase tracking-wider mb-2">
                {t('auth.chooseRoleTitle')}
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setRole('farmer')}
                  className={`p-3 rounded-lg border text-left transition-colors flex flex-col gap-1 ${
                    role === 'farmer'
                      ? 'border-[#1E3A2F] bg-[#EEF5F0] dark:bg-[#1A2E22] text-[#1E3A2F] dark:text-[#A8BEB1] ring-1 ring-[#1E3A2F]'
                      : 'border-[#E2E6E2] dark:border-[#233027] bg-[#F7F9F7] dark:bg-[#151D18] text-[#19261E] dark:text-[#E5ECE7] hover:bg-[#F0F2F0]'
                  }`}
                >
                  <div className="flex items-center gap-1.5 font-semibold text-xs sm:text-sm">
                    <Tractor className="w-4 h-4 shrink-0" />
                    <span>{t('auth.farmerRole')}</span>
                  </div>
                  <div className="text-[11px] text-[#5C6E63] dark:text-[#95A69B]">
                    {t('auth.farmerRoleDesc')}
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setRole('owner')}
                  className={`p-3 rounded-lg border text-left transition-colors flex flex-col gap-1 ${
                    role === 'owner'
                      ? 'border-[#1E3A2F] bg-[#EEF5F0] dark:bg-[#1A2E22] text-[#1E3A2F] dark:text-[#A8BEB1] ring-1 ring-[#1E3A2F]'
                      : 'border-[#E2E6E2] dark:border-[#233027] bg-[#F7F9F7] dark:bg-[#151D18] text-[#19261E] dark:text-[#E5ECE7] hover:bg-[#F0F2F0]'
                  }`}
                >
                  <div className="flex items-center gap-1.5 font-semibold text-xs sm:text-sm">
                    <ShieldCheck className="w-4 h-4 shrink-0" />
                    <span>{t('auth.ownerRole')}</span>
                  </div>
                  <div className="text-[11px] text-[#5C6E63] dark:text-[#95A69B]">
                    {t('auth.ownerRoleDesc')}
                  </div>
                </button>
              </div>
            </div>

            {/* Full Name */}
            <div>
              <label className="block text-xs font-medium text-[#19261E] dark:text-[#E5ECE7] mb-1">
                {t('auth.fullName')}
              </label>
              <div className="relative">
                <User
                  className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#5C6E63]"
                  strokeWidth={1.8}
                />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t('auth.fullNamePlaceholder')}
                  className="w-full pl-9 pr-3 py-2 bg-[#F7F9F7] dark:bg-[#151D18] border border-[#DCE2DC] dark:border-[#27352D] rounded-lg text-xs font-medium text-[#19261E] dark:text-[#E5ECE7] focus:outline-none focus:border-[#1E3A2F]"
                />
              </div>
            </div>

            {/* Phone Number */}
            <div>
              <label className="block text-xs font-medium text-[#19261E] dark:text-[#E5ECE7] mb-1">
                {t('auth.mobileNumber')}
              </label>
              <div className="relative">
                <Phone
                  className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#5C6E63]"
                  strokeWidth={1.8}
                />
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98480 12345"
                  className="w-full pl-9 pr-3 py-2 bg-[#F7F9F7] dark:bg-[#151D18] border border-[#DCE2DC] dark:border-[#27352D] rounded-lg text-xs font-mono font-bold text-[#19261E] dark:text-[#E5ECE7] focus:outline-none focus:border-[#1E3A2F]"
                />
              </div>
            </div>

            {/* Village & District + Current GPS Button */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#19261E] dark:text-[#E5ECE7] flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#5C6E63]" />
                  <span>{t('auth.village')}</span>
                </span>
                <button
                  type="button"
                  onClick={handleDetectLocation}
                  disabled={isDetectingLoc}
                  className="text-[11px] font-semibold text-[#1E3A2F] dark:text-[#88C49E] hover:underline flex items-center gap-1"
                >
                  {isDetectingLoc ? (
                    <>
                      <Loader2 className="w-3 h-3 animate-spin" />
                      <span>{t('location.detecting')}</span>
                    </>
                  ) : (
                    <>
                      <Navigation className="w-3 h-3" />
                      <span>{t('auth.detectMyLocation')}</span>
                    </>
                  )}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="text"
                  required
                  value={village}
                  onChange={(e) => setVillage(e.target.value)}
                  placeholder={t('auth.village')}
                  className="w-full p-2 bg-[#F7F9F7] dark:bg-[#151D18] border border-[#DCE2DC] dark:border-[#27352D] rounded-lg text-xs text-[#19261E] dark:text-[#E5ECE7]"
                />
                <input
                  type="text"
                  required
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  placeholder={t('auth.district')}
                  className="w-full p-2 bg-[#F7F9F7] dark:bg-[#151D18] border border-[#DCE2DC] dark:border-[#27352D] rounded-lg text-xs text-[#19261E] dark:text-[#E5ECE7]"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 bg-[#1E3A2F] hover:bg-[#162E25] text-white rounded-lg text-xs sm:text-sm font-semibold shadow-matte-sm transition-colors"
            >
              {t('auth.sendOtp')}
            </button>

            {/* Quick Demo Sign-in Shortcuts */}
            <div className="pt-3 border-t border-[#E2E6E2] dark:border-[#233027] grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleQuickDemo('farmer')}
                className="py-2 px-3 bg-[#F7F9F7] dark:bg-[#151D18] hover:bg-[#EEF5F0] text-[#1E3A2F] dark:text-[#A8BEB1] border border-[#DCE2DC] dark:border-[#27352D] rounded-lg text-[11px] font-semibold transition-colors"
              >
                {t('auth.quickDemoFarmer')}
              </button>
              <button
                type="button"
                onClick={() => handleQuickDemo('owner')}
                className="py-2 px-3 bg-[#FAF5ED] dark:bg-[#221C13] hover:bg-[#F3E9D8] text-[#785623] dark:text-[#DDB278] border border-[#E6D7BE] dark:border-[#3D301E] rounded-lg text-[11px] font-semibold transition-colors"
              >
                {t('auth.quickDemoOwner')}
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <div className="bg-[#EEF5F0] dark:bg-[#1A2E22] p-3 rounded-lg border border-[#CCE0D2] dark:border-[#2B4B37] text-xs text-[#245835] dark:text-[#88C49E] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{t('auth.demoOtpHint')}</span>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#19261E] dark:text-[#E5ECE7] mb-1">
                {t('auth.otpLabel')}
              </label>
              <div className="relative">
                <KeyRound
                  className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#5C6E63]"
                  strokeWidth={1.8}
                />
                <input
                  type="text"
                  maxLength={6}
                  required
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  placeholder="123456"
                  className="w-full pl-9 pr-3 py-2 bg-[#F7F9F7] dark:bg-[#151D18] border border-[#DCE2DC] dark:border-[#27352D] rounded-lg text-base font-mono font-bold tracking-widest text-center text-[#19261E] dark:text-[#E5ECE7] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setStep('phone')}
                className="w-1/3 py-2.5 bg-[#F0F2F0] dark:bg-[#1C2520] hover:bg-[#E5ECE7] text-[#19261E] dark:text-[#E5ECE7] rounded-lg text-xs font-medium transition-colors"
              >
                {t('auth.back')}
              </button>
              <button
                type="submit"
                className="flex-1 py-2.5 bg-[#1E3A2F] hover:bg-[#162E25] text-white rounded-lg text-xs sm:text-sm font-semibold shadow-matte-sm transition-colors"
              >
                {t('auth.verifyAndEnter')}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );

  if (fullScreen) {
    return (
      <div className="min-h-screen bg-[#F7F9F7] dark:bg-[#101512] text-[#19261E] dark:text-[#E5ECE7] flex flex-col">
        {/* Top bar with emblem, language switcher & theme toggle */}
        <header className="w-full border-b border-[#E2E6E2] dark:border-[#233027] bg-white dark:bg-[#151D18]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-white p-1 border border-[#DCE2DC] flex items-center justify-center">
                <img
                  src="/images/kisan_connect_emblem_trans.png"
                  alt="KISAN CONNECT"
                  className="w-full h-full object-contain"
                />
              </div>
              <span className="text-sm font-bold tracking-tight text-[#19261E] dark:text-[#E5ECE7]">
                {t('appName')}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={toggleTheme}
                className="p-2 text-[#5C6E63] hover:text-[#19261E] dark:text-[#95A69B] dark:hover:text-[#E5ECE7] rounded-md hover:bg-[#F4F6F4] dark:hover:bg-[#1E2922] transition-colors"
                aria-label="Toggle theme"
              >
                {theme === 'dark' ? (
                  <Sun className="w-4 h-4 text-[#D2924A]" />
                ) : (
                  <Moon className="w-4 h-4" />
                )}
              </button>

              <div className="relative">
                <button
                  onClick={() => setIsLangOpen(!isLangOpen)}
                  className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#19261E] dark:text-[#E5ECE7] bg-[#F7F9F7] dark:bg-[#1C2520] border border-[#E2E6E2] dark:border-[#27352D] rounded-md transition-colors"
                  aria-label={t('auth.languageLabel')}
                >
                  <Languages className="w-3.5 h-3.5 text-[#5C6E63]" />
                  <span>{getLanguageLabel()}</span>
                  <ChevronDown className="w-3 h-3 text-[#5C6E63]" />
                </button>
                {isLangOpen && (
                  <div className="absolute right-0 mt-1 w-32 bg-white dark:bg-[#171F1A] rounded-lg shadow-matte-lg border border-[#E2E6E2] dark:border-[#233027] py-1 z-50">
                    {[
                      { code: 'en', label: 'English' },
                      { code: 'te', label: 'తెలుగు' },
                      { code: 'hi', label: 'हिंदी' },
                    ].map((lang) => (
                      <button
                        key={lang.code}
                        onClick={() => handleLanguageChange(lang.code)}
                        className={`w-full text-left px-3 py-1.5 text-xs ${
                          activeLang.startsWith(lang.code)
                            ? 'font-semibold text-[#1E3A2F] dark:text-[#A8BEB1] bg-[#EEF3EE] dark:bg-[#1F2C24]'
                            : 'text-[#19261E] dark:text-[#E5ECE7] hover:bg-[#F4F6F4] dark:hover:bg-[#1E2922]'
                        }`}
                      >
                        {lang.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        <div className="flex-1 flex items-center justify-center p-4 sm:p-6">
          {formCard}
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
      {formCard}
    </div>
  );
};
