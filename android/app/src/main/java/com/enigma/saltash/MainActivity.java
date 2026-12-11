package com.enigma.saltash;

import android.os.Bundle;
import android.view.WindowManager;

import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;

import com.getcapacitor.BridgeActivity;

/**
 * Единственная Activity игры.
 *
 * Здесь только то, что нельзя сделать из веб-слоя:
 *  — иммерсивный полноэкранный режим (без панелей поверх текста);
 *  — фиксация портретной ориентации (продублирована в манифесте);
 *  — ничего не блокирует жизненный цикл: состояние игры хранится в localStorage
 *    и переживает сворачивание или убийство процесса из многозадачности.
 */
public class MainActivity extends BridgeActivity {

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        // Экран не гаснет, пока игрок читает длинную сцену.
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);

        // Рисуем под системными панелями и прячем их — «кинорежим».
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        WindowInsetsControllerCompat controller =
                WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        controller.hide(WindowInsetsCompat.Type.systemBars());
        controller.setSystemBarsBehavior(
                WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
    }

    @Override
    public void onBackPressed() {
        // Кнопка «Назад» не закрывает игру: отдаём событие веб-слою через Bridge,
        // он открывает паузу. Если мост ещё не готов — просто игнорируем.
        if (getBridge() != null && getBridge().getWebView() != null) {
            getBridge().getWebView().evaluateJavascript(
                    "window.dispatchEvent(new CustomEvent('ln-back'))", null);
        }
    }
}
