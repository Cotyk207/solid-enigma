export default function Footer({ year }: { year: number }) {
  return (
    <footer className="relative z-10 border-t border-white/10 px-4 pb-32 pt-12 text-center">
      <div className="font-display text-3xl">
        <span className="text-gold inline-block">С любовью и теплом</span> <span className="inline-block">❄️</span>
      </div>
      <p className="mx-auto mt-3 max-w-xl text-sky-100/70">
        Пусть {year} год принесёт вам и вашим близким счастье, здоровье и настоящие чудеса!
      </p>
      <p className="mx-auto mt-4 max-w-xl text-xs leading-relaxed text-white/40">
        Музыка звучит прямо из браузера · Открытка хранится в самой ссылке — без регистрации и серверов
      </p>
    </footer>
  );
}
