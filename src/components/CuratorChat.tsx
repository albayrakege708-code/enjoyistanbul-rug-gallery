import { useEffect, useRef, useState } from 'react';
import type { ChatMessage, CuratorResponse, EscalationLinks, Locale, RugItem } from '../types';
import { tLocale } from '../i18n';

interface Props {
  rug: RugItem;
  locale: Locale;
}

function buildFallbackWhatsApp(rug: RugItem, locale: Locale, question: string): EscalationLinks {
  const label = `${rug.title[locale]} (#${rug.sku}, ${rug.sizeLabel})`;
  const text =
    locale === 'en'
      ? `Hello Hakan Bey, I am viewing ${label}. ${question ? `My question: "${question}"` : 'I would love your advice.'}`
      : `Merhaba Hakan Bey, ${label} halısını inceliyorum. ${question ? `Sorum: "${question}"` : 'Bilginizi rica edebilir miyim?'}`;
  return {
    whatsappUrl: `https://wa.me/905362621799?text=${encodeURIComponent(text)}`,
    emailUrl: `mailto:info@enjoyistanbul.com?subject=${encodeURIComponent(label)}&body=${encodeURIComponent(text)}`,
    summaryText: text,
  };
}

export function CuratorChat({ rug, locale }: Props) {
  const t = tLocale(locale);
  const defaultFollowUps =
    locale === 'en'
      ? [
          'What do the motifs on this piece mean?',
          'Would this suit a bright minimalist room?',
          'How should I care for and clean it?',
        ]
      : [
          'Bu halıdaki motifler ne anlama geliyor?',
          'Aydınlık, minimalist bir odaya uyar mı?',
          'Bakımı ve temizliği nasıl yapılmalı?',
        ];

  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: 'welcome',
      role: 'assistant',
      text: t.curatorGreeting(rug.title[locale], rug.sku),
      followUps: defaultFollowUps,
      escalation: buildFallbackWhatsApp(rug, locale, ''),
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMessages([
      {
        id: `welcome-${rug.id}-${locale}`,
        role: 'assistant',
        text: t.curatorGreeting(rug.title[locale], rug.sku),
        followUps: defaultFollowUps,
        escalation: buildFallbackWhatsApp(rug, locale, ''),
      },
    ]);
    setInput('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rug.id, locale]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, loading]);

  async function sendQuestion(raw: string) {
    const question = raw.trim();
    if (!question || loading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: question,
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/curator', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rugId: rug.id,
          locale,
          message: question,
          history: nextHistory.slice(-6).map((m) => ({ role: m.role, text: m.text })),
        }),
      });
      if (!res.ok) throw new Error('Request failed');
      const data = (await res.json()) as CuratorResponse;
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: data.reply,
          escalation: data.escalation,
          shouldHighlightEscalation: data.shouldHighlightEscalation,
          followUps: data.suggestedFollowUps,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          text:
            locale === 'en'
              ? 'I could not reach the curator archive just now. You can contact Hakan Bey directly below with this piece’s details.'
              : 'Şu an küratör arşivine ulaşılamadı. Aşağıdaki bağlantıyla bu halının koduyla doğrudan Hakan Bey’e ulaşabilirsiniz.',
          escalation: buildFallbackWhatsApp(rug, locale, question),
          shouldHighlightEscalation: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  const lastAssistant = [...messages].reverse().find((m) => m.role === 'assistant');

  return (
    <div className="curator-panel">
      <div className="curator-messages" aria-live="polite">
        {messages.map((msg) => (
          <div key={msg.id}>
            <div className={`chat-bubble ${msg.role}`}>
              {msg.text.replace(/\*\*/g, '')}
            </div>
            {msg.role === 'assistant' && msg.id !== 'welcome' && !msg.id.startsWith('welcome-') && msg.escalation && (
              <div className={`escalation-strip ${msg.shouldHighlightEscalation ? '' : 'is-subtle'}`}>
                <span className="escalation-copy">
                  {t.escalatePrompt} <strong>{t.escalateTitle}</strong>
                </span>
                <div className="escalation-links">
                  <a
                    href={msg.escalation.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="escalate-btn"
                  >
                    {t.escalateWhatsApp} ↗
                  </a>
                  <a href={msg.escalation.emailUrl} className="escalate-btn">
                    {t.escalateEmail}
                  </a>
                </div>
              </div>
            )}
          </div>
        ))}
        {loading && (
          <div className="chat-bubble assistant" style={{ opacity: 0.72 }}>
            {t.curatorThinking}
          </div>
        )}
        <div ref={endRef} />
      </div>

      {lastAssistant?.followUps && lastAssistant.followUps.length > 0 && messages.length <= 2 && (
        <div className="chat-chips">
          {lastAssistant.followUps.map((q) => (
            <button
              key={q}
              type="button"
              className="chat-chip"
              onClick={() => void sendQuestion(q)}
            >
              {q}
            </button>
          ))}
        </div>
      )}

      {messages.length === 1 && lastAssistant?.escalation && (
        <div style={{ padding: '0 1.35rem 0.75rem' }}>
          <div className="escalation-strip is-subtle">
            <span className="escalation-copy">
              {t.escalatePrompt} <strong>{t.escalateTitle}</strong>
            </span>
            <div className="escalation-links">
              <a
                href={lastAssistant.escalation.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="escalate-btn"
              >
                {t.escalateWhatsApp} ↗
              </a>
              <a href={lastAssistant.escalation.emailUrl} className="escalate-btn">
                {t.escalateEmail}
              </a>
            </div>
          </div>
        </div>
      )}

      <form
        className="curator-form"
        onSubmit={(e) => {
          e.preventDefault();
          void sendQuestion(input);
        }}
      >
        <input
          type="text"
          className="curator-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={t.curatorPlaceholder}
          maxLength={600}
          aria-label={t.curatorPlaceholder}
        />
        <button type="submit" className="btn-primary-brass" disabled={loading || !input.trim()}>
          {t.curatorSend}
        </button>
      </form>
    </div>
  );
}
