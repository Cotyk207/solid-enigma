/**
 * Интеграция с Android-оболочкой (Capacitor).
 * В браузере все вызовы безопасно деградируют до веб-аналогов.
 */

export interface NativeHooks {
  onBack: () => void;
  onPause: () => void;
  onResume: () => void;
}

type Unsub = () => void;

export function initNative(hooks: NativeHooks): Unsub {
  const unsubs: Unsub[] = [];
  let disposed = false;

  // 1. Аппаратная «Назад» из нативного MainActivity (см. window 'ln-back').
  const onNativeBack = () => hooks.onBack();
  window.addEventListener('ln-back', onNativeBack);
  unsubs.push(() => window.removeEventListener('ln-back', onNativeBack));

  // 2. Клавиатура (эмулятор, настольный браузер) — та же пауза на Escape.
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') hooks.onBack();
  };
  window.addEventListener('keydown', onKey);
  unsubs.push(() => window.removeEventListener('keydown', onKey));

  // 3. Кнопка «назад» браузера не должна выбрасывать из игры.
  try {
    if (!window.history.state?.ln) {
      window.history.pushState({ ln: true }, '');
    }
    const onPop = () => {
      window.history.pushState({ ln: true }, '');
      hooks.onBack();
    };
    window.addEventListener('popstate', onPop);
    unsubs.push(() => window.removeEventListener('popstate', onPop));
  } catch {
    /* приватный режим и т.п. */
  }

  // 4. Capacitor App: жизненный цикл и (на части прошивок) backButton.
  void (async () => {
    try {
      const mod = await import('@capacitor/app');
      if (disposed) return;
      const back = await mod.App.addListener('backButton', () => hooks.onBack());
      unsubs.push(() => void back.remove());
      const pause = await mod.App.addListener('pause', () => hooks.onPause());
      unsubs.push(() => void pause.remove());
      const resume = await mod.App.addListener('resume', () => hooks.onResume());
      unsubs.push(() => void resume.remove());
    } catch {
      /* работаем в браузере или плагин недоступен */
    }

    // 5. Портретная ориентация и вид системных панелей.
    try {
      const so = await import('@capacitor/screen-orientation');
      if (disposed) return;
      await so.ScreenOrientation.lock({ orientation: 'portrait' });
    } catch {
      /* ориентация уже зафиксирована в манифесте */
    }

    try {
      const sb = await import('@capacitor/status-bar');
      if (disposed) return;
      // Светлые иконки на тёмном фоне игры.
      await sb.StatusBar.setStyle({ style: sb.Style.Dark });
      await sb.StatusBar.setOverlaysWebView({ overlay: false });
    } catch {
      /* нет плагина — не критично */
    }
  })();

  return () => {
    disposed = true;
    unsubs.forEach((u) => u());
  };
}
