import React, { useState, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useStore } from '../../services/store';
import { calculateDistanceKm } from '../../utils/geo';
import {
  X,
  Mic,
  MicOff,
  Send,
  Bot,
  User,
  ArrowRight,
  Loader2,
  AlertCircle,
} from 'lucide-react';

interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  suggestedIds?: string[];
  isError?: boolean;
  timestamp: string;
}

interface AskKisanRentProps {
  onSelectEquipment: (id: string) => void;
}

export const AskKisanRent: React.FC<AskKisanRentProps> = ({ onSelectEquipment }) => {
  const { t, i18n } = useTranslation();
  const { equipment, isOnline, userLocation, userRole } = useStore();

  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: 'welcome-1',
      sender: 'assistant',
      text: t('assistant.welcome', { village: userLocation.village || 'Vijayawada' }),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);

  const activeLang = i18n.resolvedLanguage || i18n.language || 'en';

  // Keep the initial welcome greeting in sync when language or location changes
  useEffect(() => {
    setMessages((prev) => {
      if (prev.length === 1 && prev[0].id === 'welcome-1') {
        return [
          {
            ...prev[0],
            text: t('assistant.welcome', { village: userLocation.village || 'Vijayawada' }),
          },
        ];
      }
      return prev;
    });
  }, [activeLang, userLocation.village, t]);

  // Auto-scroll chat to bottom
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen, isLoading]);

  // Setup Web Speech API for voice input
  useEffect(() => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;

      if (activeLang.startsWith('te')) {
        recognition.lang = 'te-IN';
      } else if (activeLang.startsWith('hi')) {
        recognition.lang = 'hi-IN';
      } else {
        recognition.lang = 'en-IN';
      }

      recognition.onstart = () => setIsListening(true);
      recognition.onend = () => setIsListening(false);
      recognition.onerror = () => setIsListening(false);

      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        if (transcript) {
          setInputText(transcript);
        }
      };

      recognitionRef.current = recognition;
    }
  }, [activeLang]);

  const toggleVoiceInput = () => {
    setVoiceError(null);
    if (!recognitionRef.current) {
      setVoiceError(t('assistant.voiceUnsupported'));
      return;
    }
    if (isListening) {
      recognitionRef.current.stop();
    } else {
      try {
        recognitionRef.current.start();
      } catch (err) {
        console.error('Speech recognition error:', err);
      }
    }
  };

  const sendQuery = async (rawQuery: string) => {
    const query = rawQuery.trim();
    if (!query || isLoading) return;

    setVoiceError(null);
    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      sender: 'user',
      text: query,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const historySnapshot = messages
      .filter((m) => m.id !== 'welcome-1' && !m.isError)
      .slice(-10)
      .map((m) => ({ sender: m.sender, text: m.text }));

    setMessages((prev) => [...prev, userMsg]);
    setInputText('');
    setIsLoading(true);

    try {
      if (!isOnline) {
        await new Promise((r) => setTimeout(r, 300));
        setMessages((prev) => [
          ...prev,
          {
            id: `ai-${Date.now()}`,
            sender: 'assistant',
            text: t('assistant.offlineMsg'),
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
        ]);
        return;
      }

      const catalogWithDistance = equipment
        .filter((eq) => eq.isAvailable)
        .map((eq) => ({
          id: eq.id,
          name: eq.name,
          category: eq.category,
          pricePerHour: eq.pricePerHour,
          pricePerDay: eq.pricePerDay,
          specs: eq.specs,
          location: eq.location,
          operatorIncluded: eq.operatorIncluded,
          fuelIncluded: eq.fuelIncluded,
          distanceKm: calculateDistanceKm(
            userLocation.lat,
            userLocation.lng,
            eq.location.lat,
            eq.location.lng
          ),
        }))
        .sort((a, b) => a.distanceKm - b.distanceKm);

      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: query,
          history: historySnapshot,
          language: activeLang.slice(0, 2),
          userLocation,
          userRole,
          equipmentCatalog: catalogWithDistance,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data?.reply) {
        throw new Error(
          data?.error || 'KISAN CONNECT AI is temporarily unavailable. Please try again.'
        );
      }

      const validIds = Array.isArray(data.suggestedIds)
        ? data.suggestedIds.filter((id: string) => equipment.some((eq) => eq.id === id))
        : [];

      const aiMsg: ChatMessage = {
        id: `ai-${Date.now()}`,
        sender: 'assistant',
        text: data.reply,
        suggestedIds: validIds,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, aiMsg]);
    } catch (err: any) {
      console.error('AI chat failed:', err);
      setMessages((prev) => [
        ...prev,
        {
          id: `ai-err-${Date.now()}`,
          sender: 'assistant',
          isError: true,
          text:
            err?.message ||
            'Unable to reach KISAN CONNECT AI right now. Please try again in a moment.',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    await sendQuery(inputText);
  };

  return (
    <>
      {/* Floating Action Button */}
      <div className="fixed bottom-20 md:bottom-6 right-4 md:right-6 z-40">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="bg-[#1E3A2F] hover:bg-[#162E25] text-white px-3.5 py-2.5 rounded-lg shadow-matte-lg border border-[#2B4E3E] transition-colors flex items-center gap-2"
          aria-label={t('assistant.title')}
        >
          <Bot className="w-4 h-4 text-[#D2924A]" strokeWidth={1.8} />
          <span className="text-xs font-semibold tracking-wide">{t('assistant.title')}</span>
        </button>
      </div>

      {/* Floating Chat Modal */}
      {isOpen && (
        <div className="fixed bottom-24 md:bottom-20 right-4 left-4 sm:left-auto sm:right-6 sm:w-96 max-h-[540px] z-50 bg-white dark:bg-[#171F1A] rounded-xl shadow-matte-lg border border-[#E2E6E2] dark:border-[#233027] flex flex-col overflow-hidden animate-in fade-in duration-150">
          {/* Header */}
          <div className="p-3.5 bg-[#1E3A2F] text-white flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-md bg-white/10 flex items-center justify-center text-[#D2924A]">
                <Bot className="w-4 h-4" strokeWidth={1.8} />
              </div>
              <div>
                <h3 className="text-xs font-semibold leading-none">{t('assistant.title')}</h3>
                <span className="text-[10px] text-[#A8BEB1]">{t('assistant.subtitle')}</span>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="p-1 text-white/80 hover:text-white rounded hover:bg-white/10 transition-colors"
              aria-label={t('location.close')}
            >
              <X className="w-4 h-4" strokeWidth={1.8} />
            </button>
          </div>

          {/* Messages Feed */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-[#F7F9F7] dark:bg-[#121614] text-xs">
            {messages.map((m) => {
              const isAssistant = m.sender === 'assistant';
              return (
                <div
                  key={m.id}
                  className={`flex gap-2 ${isAssistant ? 'items-start' : 'items-end justify-end'}`}
                >
                  {isAssistant && (
                    <div
                      className={`w-6 h-6 rounded-md text-white flex items-center justify-center shrink-0 mt-0.5 ${
                        m.isError ? 'bg-rose-600' : 'bg-[#1E3A2F]'
                      }`}
                    >
                      {m.isError ? (
                        <AlertCircle className="w-3.5 h-3.5" strokeWidth={1.8} />
                      ) : (
                        <Bot className="w-3.5 h-3.5" strokeWidth={1.8} />
                      )}
                    </div>
                  )}

                  <div
                    className={`max-w-[85%] rounded-lg p-3 shadow-matte-sm space-y-2 ${
                      m.isError
                        ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200 border border-rose-200 dark:border-rose-800'
                        : isAssistant
                        ? 'bg-white dark:bg-[#1A241F] text-[#19261E] dark:text-[#E5ECE7] border border-[#E2E6E2] dark:border-[#26352C]'
                        : 'bg-[#1E3A2F] text-white'
                    }`}
                  >
                    <p className="whitespace-pre-line leading-relaxed">{m.text}</p>

                    {/* Equipment Suggestions */}
                    {isAssistant && m.suggestedIds && m.suggestedIds.length > 0 && (
                      <div className="pt-2 border-t border-[#E2E6E2] dark:border-[#26352C] space-y-1.5">
                        <span className="text-[10px] font-semibold text-[#5C6E63] dark:text-[#95A69B] uppercase tracking-wider block">
                          {t('assistant.suggested')}
                        </span>
                        {m.suggestedIds.map((id) => {
                          const item = equipment.find((eq) => eq.id === id);
                          if (!item) return null;
                          return (
                            <div
                              key={item.id}
                              className="bg-[#F7F9F7] dark:bg-[#151D18] p-2 rounded-md border border-[#DCE2DC] dark:border-[#27352D] flex items-center justify-between gap-2"
                            >
                              <div className="truncate">
                                <span className="font-semibold text-[#19261E] dark:text-[#E5ECE7] block truncate">
                                  {item.name}
                                </span>
                                <span className="text-[10px] font-mono text-[#1E3A2F] dark:text-[#A8BEB1]">
                                  Rs {item.pricePerHour}
                                  {t('equipmentCard.perHr')} · {item.location.village}
                                </span>
                              </div>
                              <button
                                onClick={() => {
                                  onSelectEquipment(item.id);
                                  setIsOpen(false);
                                }}
                                className="px-2 py-1 bg-[#1E3A2F] text-white text-[10px] font-semibold rounded shrink-0 flex items-center gap-1 shadow-matte-sm"
                              >
                                <span>{t('assistant.view')}</span>
                                <ArrowRight className="w-2.5 h-2.5" />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    <div
                      className={`text-[9px] text-right font-mono ${
                        isAssistant ? 'text-[#87998E]' : 'text-[#A8BEB1]'
                      }`}
                    >
                      {m.timestamp}
                    </div>
                  </div>

                  {!isAssistant && (
                    <div className="w-6 h-6 rounded-md bg-stone-300 dark:bg-stone-700 text-stone-700 dark:text-stone-200 flex items-center justify-center shrink-0 mb-0.5">
                      <User className="w-3.5 h-3.5" strokeWidth={1.8} />
                    </div>
                  )}
                </div>
              );
            })}

            {isLoading && (
              <div className="flex items-center gap-2 text-[#5C6E63] dark:text-[#95A69B] italic text-[11px] bg-white dark:bg-[#171F1A] p-2.5 rounded-lg border border-[#E2E6E2] dark:border-[#233027] w-fit">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#1E3A2F]" />
                <span>{t('assistant.searching')}</span>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {voiceError && (
            <div className="px-3 py-1.5 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 text-[11px] border-t border-rose-200 dark:border-rose-800">
              {voiceError}
            </div>
          )}

          {/* Quick Prompts */}
          <div className="px-3 py-1.5 bg-white dark:bg-[#171F1A] border-t border-[#E2E6E2] dark:border-[#233027] flex gap-1.5 overflow-x-auto no-scrollbar">
            <button
              type="button"
              onClick={() => sendQuery(t('assistant.quick1Prompt'))}
              className="text-[10px] bg-[#F7F9F7] dark:bg-[#151D18] text-[#19261E] dark:text-[#E5ECE7] px-2.5 py-1 rounded border border-[#DCE2DC] dark:border-[#27352D] whitespace-nowrap shrink-0 hover:bg-[#EEF2EE]"
            >
              {t('assistant.quick1')}
            </button>
            <button
              type="button"
              onClick={() => sendQuery(t('assistant.quick2Prompt'))}
              className="text-[10px] bg-[#F7F9F7] dark:bg-[#151D18] text-[#19261E] dark:text-[#E5ECE7] px-2.5 py-1 rounded border border-[#DCE2DC] dark:border-[#27352D] whitespace-nowrap shrink-0 hover:bg-[#EEF2EE]"
            >
              {t('assistant.quick2')}
            </button>
            <button
              type="button"
              onClick={() => sendQuery(t('assistant.quick3Prompt'))}
              className="text-[10px] bg-[#F7F9F7] dark:bg-[#151D18] text-[#19261E] dark:text-[#E5ECE7] px-2.5 py-1 rounded border border-[#DCE2DC] dark:border-[#27352D] whitespace-nowrap shrink-0 hover:bg-[#EEF2EE]"
            >
              {t('assistant.quick3')}
            </button>
          </div>

          {/* Input Form */}
          <form
            onSubmit={handleSendMessage}
            className="p-3 bg-white dark:bg-[#171F1A] border-t border-[#E2E6E2] dark:border-[#233027] flex items-center gap-2"
          >
            <button
              type="button"
              onClick={toggleVoiceInput}
              className={`p-2 rounded-md transition-colors ${
                isListening
                  ? 'bg-rose-500 text-white animate-pulse'
                  : 'bg-[#F7F9F7] dark:bg-[#151D18] text-[#5C6E63] hover:text-[#19261E]'
              }`}
              title="Voice"
            >
              {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>

            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={isListening ? t('assistant.listening') : t('assistant.placeholder')}
              className="flex-1 py-1.5 px-3 bg-[#F7F9F7] dark:bg-[#151D18] border border-[#DCE2DC] dark:border-[#27352D] rounded-md text-xs text-[#19261E] dark:text-[#E5ECE7] focus:outline-none"
            />

            <button
              type="submit"
              disabled={!inputText.trim() || isLoading}
              className="p-2 bg-[#1E3A2F] text-white rounded-md disabled:opacity-40 shadow-matte-sm"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
};
