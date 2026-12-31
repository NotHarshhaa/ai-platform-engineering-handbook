package com.prodevopsguytech.aihandbook;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;
import java.io.IOException;
import java.io.InputStream;
import java.util.Collections;
import java.util.Locale;

/** Shows the built website, which is packed in the APK under assets/site. */
public class MainActivity extends Activity {
    // A domain Google reserves for pages served from inside an app. Reading progress
    // is stored per domain, so changing this would reset it for everyone.
    private static final String HOST = "appassets.androidplatform.net";
    private static final String LIVE_HOST = "ai-platform-handbook.prodevopsguytech.com";
    private static final String HOME = "https://" + HOST + "/";

    // Tells the app which theme the page uses, now and whenever it changes
    private static final String WATCH_THEME =
        "(() => { const root = document.documentElement; if (root.appWatched) return; root.appWatched = true;"
            + "const send = () => HandbookApp.setDark(root.dataset.theme !== 'light');"
            + "new MutationObserver(send).observe(root, { attributeFilter: ['data-theme'] }); send(); })()";
    // Back closes whatever is open on the page first
    private static final String CLOSE_OPEN =
        "(() => { const dialog = document.querySelector('dialog[open]'); if (dialog) { dialog.close(); return true; }"
            + "const menu = document.querySelector('[data-menu][aria-expanded=true], starlight-menu-button button[aria-expanded=true]');"
            + "if (menu) { menu.click(); return true; } return false; })()";

    private FrameLayout root;
    private WebView web;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        root = new FrameLayout(this);
        web = new WebView(this);
        root.addView(web, new FrameLayout.LayoutParams(-1, -1));
        setContentView(root);

        // Android 15 and newer draw apps behind the system bars
        if (Build.VERSION.SDK_INT >= 35) {
            root.setOnApplyWindowInsetsListener((view, insets) -> {
                Insets space = insets.getInsets(
                    WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                view.setPadding(space.left, space.top, space.right, space.bottom);
                return WindowInsets.CONSUMED;
            });
        }

        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true); // progress, bookmarks and settings
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        web.addJavascriptInterface(new Bridge(), "HandbookApp");
        web.setWebViewClient(new Client());

        boolean dark = getPreferences(MODE_PRIVATE).getBoolean("dark", getColor(R.color.page) != 0xfff2f2f2);
        applyTheme(dark);
        if (state == null || web.restoreState(state) == null) web.loadUrl(HOME);
    }

    @Override
    protected void onSaveInstanceState(Bundle state) {
        super.onSaveInstanceState(state);
        web.saveState(state);
    }

    @Override
    protected void onDestroy() {
        root.removeView(web);
        web.destroy();
        super.onDestroy();
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        web.evaluateJavascript(CLOSE_OPEN, closed -> {
            if ("true".equals(closed)) return;
            if (web.canGoBack()) web.goBack();
            else finish();
        });
    }

    @SuppressWarnings("deprecation")
    private void applyTheme(boolean dark) {
        int color = Color.parseColor(dark ? "#0d0d1f" : "#f2f2f2");
        root.setBackgroundColor(color);
        web.setBackgroundColor(color);
        getWindow().setStatusBarColor(color);
        getWindow().setNavigationBarColor(color);
        if (Build.VERSION.SDK_INT >= 30) {
            int light = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
                | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
            getWindow().getInsetsController().setSystemBarsAppearance(dark ? 0 : light, light);
        } else {
            getWindow().getDecorView().setSystemUiVisibility(
                dark ? 0 : View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
        }
    }

    private class Bridge {
        @JavascriptInterface
        public void setDark(boolean dark) {
            runOnUiThread(() -> {
                getPreferences(MODE_PRIVATE).edit().putBoolean("dark", dark).apply();
                applyTheme(dark);
            });
        }
    }

    private class Client extends WebViewClient {
        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            Uri url = request.getUrl();
            if (HOST.equals(url.getHost())) return false;
            if (LIVE_HOST.equals(url.getHost())) {
                view.loadUrl(url.buildUpon().scheme("https").authority(HOST).build().toString());
                return true;
            }
            try {
                startActivity(new Intent(Intent.ACTION_VIEW, url).addCategory(Intent.CATEGORY_BROWSABLE));
            } catch (ActivityNotFoundException e) {
                Toast.makeText(MainActivity.this, "No app can open this link", Toast.LENGTH_SHORT).show();
            }
            return true;
        }

        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            Uri url = request.getUrl();
            if (!HOST.equals(url.getHost())) return null;
            String path = url.getPath() == null ? "/" : url.getPath();
            if (path.endsWith("/")) path += "index.html";
            else if (!path.substring(path.lastIndexOf('/')).contains(".")) path += "/index.html";
            InputStream file = open(path);
            if (file != null) return response(path, 200, "OK", file);
            return response("/404.html", 404, "Not Found", open("/404.html"));
        }

        private InputStream open(String path) {
            try {
                return getAssets().open("site" + path);
            } catch (IOException e) {
                return null;
            }
        }

        private WebResourceResponse response(String path, int status, String reason, InputStream body) {
            String type = mimeType(path);
            boolean text = type.startsWith("text/") || type.endsWith("json");
            return new WebResourceResponse(type, text ? "utf-8" : null, status, reason,
                Collections.singletonMap("Cache-Control", "no-cache"), body);
        }

        @Override
        public void onPageCommitVisible(WebView view, String url) {
            view.evaluateJavascript(WATCH_THEME, null);
        }

        @Override
        public void onPageFinished(WebView view, String url) {
            view.evaluateJavascript(WATCH_THEME, null);
        }

        @Override
        public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
            recreate(); // Android stopped the page to free memory
            return true;
        }
    }

    private static String mimeType(String path) {
        switch (path.substring(path.lastIndexOf('.') + 1).toLowerCase(Locale.ROOT)) {
            case "html": return "text/html";
            case "css": return "text/css";
            case "js": return "text/javascript";
            case "json": return "application/json";
            case "md": case "txt": return "text/plain";
            case "svg": return "image/svg+xml";
            case "png": return "image/png";
            case "webp": return "image/webp";
            case "jpg": case "jpeg": return "image/jpeg";
            case "ico": return "image/x-icon";
            case "woff2": return "font/woff2";
            case "wasm": return "application/wasm";
            default: return "application/octet-stream";
        }
    }
}
