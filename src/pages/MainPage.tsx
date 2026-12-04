import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Eye, Send } from 'lucide-react';
import type { CardData, RecipientId, SendMode, ThemeId } from '../types';
import { getRecipient } from '../data/recipients';
import { fillYear, getHolidayInfo } from '../lib/holiday';
import { launchFireworks } from '../lib/fireworks';
import { toast } from '../lib/toast';
import Hero from '../components/Hero';
import SectionTitle from '../components/SectionTitle';
import RecipientGrid from '../components/RecipientGrid';
import MessageEditor, { MAX_LEN } from '../components/MessageEditor';
import DesignPicker from '../components/DesignPicker';
import PostCard from '../components/PostCard';
import SendPanel from '../components/SendPanel';
import Predictions from '../components/Predictions';
import Footer from '../components/Footer';
import CardPage from './CardPage';

function readFrom() {
  try {
    return localStorage.getItem('ny-from') ?? '';
  } catch {
    return '';
  }
}

export default function MainPage() {
  const [info, setInfo] = useState(() => getHolidayInfo());
  const [recipientId, setRecipientId] = useState<RecipientId>('mom');
  const recipient = getRecipient(recipientId);
  const [toName, setToName] = useState(recipient.defaultName);
  const [fromName, setFromName] = useState(readFrom);
  const [tplIndex, setTplIndex] = useState(0);
  const [message, setMessage] = useState(() => fillYear(recipient.templates[0], info.greetingYear));
  const [theme, setTheme] = useState<ThemeId>(recipient.theme);
  const [sticker, setSticker] = useState(recipient.sticker);
  const [song, setSong] = useState(0);
  const [mode, setMode] = useState<SendMode>('card');
  const [preview, setPreview] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const recipientsRef = useRef<HTMLElement>(null);
  const editorRef = useRef<HTMLElement>(null);
  const sendRef = useRef<HTMLElement>(null);

  useEffect(() => {
    try {
      localStorage.setItem('ny-from', fromName);
    } catch {
      /* ignore */
    }
  }, [fromName]);

  const scrollTo = (el: HTMLElement | null) => el?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  const selectRecipient = (id: RecipientId, target: 'editor' | 'none' = 'editor') => {
    const r = getRecipient(id);
    setRecipientId(id);
    setToName(r.defaultName);
    setTplIndex(0);
    setMessage(fillYear(r.templates[0], info.greetingYear));
    setTheme(r.theme);
    setSticker(r.sticker);
    if (target === 'editor') window.setTimeout(() => scrollTo(editorRef.current), 60);
  };

  const applyTemplate = (i: number) => {
    const n = recipient.templates.length;
    const idx = ((i % n) + n) % n;
    setTplIndex(idx);
    setMessage(fillYear(recipient.templates[idx], info.greetingYear));
  };

  const card: CardData = useMemo(
    () => ({
      to: toName.trim(),
      from: fromName.trim(),
      message: message.trim(),
      theme,
      sticker,
      song,
      recipient: recipientId,
    }),
    [toName, fromName, message, theme, sticker, song, recipientId],
  );

  const title = info.isNewYearPeriod ? `С Новым ${info.greetingYear} годом! 🎄` : 'С наступающим Новым годом! 🎄';

  const onEmpty = () => {
    toast('✍️ Сначала напишите текст поздравления');
    scrollTo(editorRef.current);
    window.setTimeout(() => textareaRef.current?.focus(), 500);
  };

  const addPrediction = (p: string) => {
    const you = recipient.formal ? 'вас' : 'тебя';
    setMessage((m) => ((m.trim() ? `${m.trim()}\n\n` : '') + `P.S. Моё новогоднее предсказание для ${you}: ${p}`).slice(0, MAX_LEN));
    toast('🔮 Предсказание добавлено в поздравление');
    scrollTo(editorRef.current);
  };

  const onNewYear = useCallback(() => {
    launchFireworks(18);
    setInfo(getHolidayInfo());
    toast('🎉 С Новым годом! Ура-а-а!');
  }, []);

  const whom = recipient.id === 'other' ? 'поздравление' : recipient.label.toLowerCase();

  return (
    <>
      <Hero
        info={info}
        onQuick={(id) => selectRecipient(id)}
        onAll={() => scrollTo(recipientsRef.current)}
        onNewYear={onNewYear}
      />

      <main className="relative mx-auto max-w-6xl space-y-24 px-4 pb-12 sm:space-y-28">
        <section ref={recipientsRef} className="scroll-mt-6">
          <SectionTitle
            step="Шаг 1"
            title="Кого поздравим?"
            subtitle="Выберите получателя — мы подберём тёплые слова, а вы сможете изменить их как угодно"
          />
          <RecipientGrid selected={recipientId} onSelect={(id) => selectRecipient(id)} />
        </section>

        <section ref={editorRef} className="scroll-mt-6">
          <SectionTitle
            step="Шаг 2"
            title="Напишите поздравление"
            subtitle="Возьмите готовый текст в стихах или прозе — или напишите своё, от всего сердца"
          />
          <div className="grid gap-6 lg:grid-cols-[1.12fr_.88fr]">
            <div className="space-y-6">
              <MessageEditor
                recipient={recipient}
                year={info.greetingYear}
                toName={toName}
                onToName={setToName}
                fromName={fromName}
                onFromName={setFromName}
                message={message}
                onMessage={setMessage}
                tplIndex={tplIndex}
                onTemplate={applyTemplate}
                textareaRef={textareaRef}
              />
              <DesignPicker
                theme={theme}
                onTheme={setTheme}
                sticker={sticker}
                onSticker={setSticker}
                song={song}
                onSong={setSong}
                zodiacEmoji={info.zodiac.emoji}
              />
            </div>

            <div className="lg:sticky lg:top-6 lg:self-start">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-black uppercase tracking-[0.22em] text-sky-200/70">👀 Предпросмотр</span>
                <span className="text-xs font-bold text-white/45">обновляется сразу</span>
              </div>
              <PostCard data={card} info={info} compact />
              <div className="mt-4 grid grid-cols-2 gap-3">
                <button
                  onClick={() => setPreview(true)}
                  className="glass inline-flex items-center justify-center gap-2 rounded-2xl px-3 py-3.5 font-extrabold transition hover:bg-white/15"
                >
                  <Eye className="size-5" /> Как получатель
                </button>
                <button
                  onClick={() => scrollTo(sendRef.current)}
                  className="btn-gold inline-flex items-center justify-center gap-2 rounded-2xl px-3 py-3.5 font-black transition hover:scale-[1.02]"
                >
                  <Send className="size-5" /> Отправить
                </button>
              </div>
            </div>
          </div>
        </section>

        <section ref={sendRef} className="scroll-mt-6">
          <SectionTitle
            step="Шаг 3"
            title={`Отправить ${whom}`}
            emoji="💌"
            subtitle="Выберите мессенджер — сообщение уже будет готово, останется только выбрать чат и нажать «Отправить»"
          />
          <SendPanel
            card={card}
            recipient={recipient}
            title={title}
            mode={mode}
            onMode={setMode}
            onEmpty={onEmpty}
            onSwitchRecipient={(id) => selectRecipient(id)}
          />
        </section>

        <section className="scroll-mt-6">
          <SectionTitle
            step="Бонус"
            title="Новогоднее предсказание"
            subtitle="Встряхните волшебный шар — пусть он подскажет, что принесёт новый год"
          />
          <Predictions year={info.greetingYear} onAdd={addPrediction} />
        </section>
      </main>

      <Footer year={info.greetingYear} />

      {preview && <CardPage key={JSON.stringify(card)} data={card} preview onClose={() => setPreview(false)} />}
    </>
  );
}
