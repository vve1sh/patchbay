package uk.semaj.patchbay;

import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.util.Log;
import android.view.View;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.ConsoleMessage;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.TextView;
import android.window.OnBackInvokedDispatcher;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;

/** The game in a window of its own. The page comes out of the app itself, and nothing the page asks for ever goes to the internet. Only Update.java does, to GitHub, and in the version for Google Play nothing does. */
public class Desk extends Activity {
    static final String HOST = "appassets.androidplatform.net", HOME = "https://" + HOST + "/index.html";           // Google keeps this address free for pages that live inside an app
    static final String CSP = "default-src 'none'; script-src 'self'; worker-src 'self'; style-src 'self'; style-src-attr 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'";
    static final int SAVE = 1, OPEN = 2, OLDEST = 111;
    static final Map<String, String> TYPES = new HashMap<>();
    static { String[] t = {"html", "text/html", "css", "text/css", "js", "text/javascript", "svg", "image/svg+xml", "png", "image/png", "woff2", "font/woff2", "webmanifest", "application/manifest+json", "txt", "text/plain"}; for (int i = 0; i < t.length; i += 2) TYPES.put(t[i], t[i + 1]); }

    WebView web;
    String keep;
    ValueCallback<Uri[]> picked;
    Update update;

    @Override protected void onCreate(Bundle old) {
        super.onCreate(old); if (Build.VERSION.SDK_INT >= 33) getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::back);
        PackageInfo w = WebView.getCurrentWebViewPackage(); int v = 0;
        try { v = Integer.parseInt(w.versionName.split("\\.")[0]); } catch (RuntimeException e) { Log.w("Patchbay", "WebView version unknown"); }
        if (w == null || v > 0 && v < OLDEST) {
            TextView t = new TextView(this); t.setText("Patchbay needs a newer \"Android System WebView\".\n\nUpdate it in the Play Store, and open Patchbay again."); t.setTextColor(Color.WHITE); t.setTextSize(18); t.setPadding(60, 200, 60, 60); setContentView(t); return;
        }
        web = new WebView(this); web.setBackgroundColor(getColor(R.color.night)); web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        WebSettings s = web.getSettings(); s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setAllowFileAccess(false); s.setAllowContentAccess(false); s.setMediaPlaybackRequiresUserGesture(false); s.setTextZoom(100); s.setSupportZoom(false); s.setBlockNetworkLoads(true);
        update = new Update(this, news -> { if (web != null) web.evaluateJavascript("window.patchbayNews && patchbayNews(" + news + ")", null); });
        web.addJavascriptInterface(new Page(), "PatchbayApp"); web.setWebViewClient(new Files()); web.setWebChromeClient(new Asks());
        FrameLayout f = new FrameLayout(this); f.setBackgroundColor(getColor(R.color.night)); f.addView(web); setContentView(f);
        if (Build.VERSION.SDK_INT >= 30) f.setOnApplyWindowInsetsListener((view, in) -> {                         // the keyboard makes the page smaller instead of covering it
            Insets k = in.getInsets(WindowInsets.Type.ime()); view.setPadding(0, 0, 0, k.bottom); return new WindowInsets.Builder(in).setInsets(WindowInsets.Type.ime(), Insets.NONE).build();
        });
        whole(); web.loadUrl(HOME);
    }

    void whole() {                                                                                                  // the whole screen, also beside the camera
        Window w = getWindow();
        if (Build.VERSION.SDK_INT >= 28) { WindowManager.LayoutParams p = w.getAttributes(); p.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES; w.setAttributes(p); }
        if (Build.VERSION.SDK_INT >= 30) {
            w.setDecorFitsSystemWindows(false); WindowInsetsController c = w.getInsetsController();
            if (c != null) { c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE); c.hide(WindowInsets.Type.systemBars()); }
        } else w.getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }

    @Override public void onWindowFocusChanged(boolean has) { super.onWindowFocusChanged(has); if (has && web != null) whole(); }
    @Override protected void onPause() { super.onPause(); if (web != null) web.onPause(); }                         // the page hears it's hidden, and saves
    @Override protected void onResume() { super.onResume(); if (web != null) web.onResume(); }
    @Override protected void onDestroy() { if (update != null) update.close(); if (web != null) { web.destroy(); web = null; } super.onDestroy(); }
    @Override public void onBackPressed() { back(); }                                                                // Android 12 and older
    void back() { if (web == null) { finish(); return; } web.evaluateJavascript("!!(window.patchbayBack && patchbayBack())", r -> { if (!"true".equals(r)) moveTaskToBack(true); }); }

    class Files extends WebViewClient {
        @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            Uri u = r.getUrl(); String p = u.getPath() == null ? "" : u.getPath().substring(1), end = p.substring(p.lastIndexOf('.') + 1), type = TYPES.get(end);
            Map<String, String> h = new HashMap<>(); h.put("Cache-Control", "no-cache"); h.put("X-Content-Type-Options", "nosniff"); if ("html".equals(end)) h.put("Content-Security-Policy", CSP);
            if (HOST.equals(u.getHost()) && "GET".equals(r.getMethod()) && type != null && !p.contains("..")) try { return new WebResourceResponse(type, type.startsWith("text") ? "utf-8" : null, 200, "OK", h, getAssets().open("site/" + p)); } catch (IOException e) { Log.w("Patchbay", "not in the app: " + p); }
            return new WebResourceResponse("application/json", "utf-8", 404, "Not here", h, new ByteArrayInputStream("null".getBytes(StandardCharsets.UTF_8)));      // there's no server in here, and the game knows what to do without one
        }
        @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {                        // a link goes to the real browser
            Uri u = r.getUrl(); if (HOST.equals(u.getHost())) return false; if ("https".equals(u.getScheme()) && r.hasGesture()) try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (RuntimeException e) { Log.w("Patchbay", "no browser"); } return true;
        }
        @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { recreate(); return true; }       // Android took the page's memory: start it again, the game is saved
    }

    class Asks extends WebChromeClient {
        @Override public boolean onConsoleMessage(ConsoleMessage m) { if (m.messageLevel() == ConsoleMessage.MessageLevel.ERROR) Log.e("Patchbay", m.message() + " " + m.sourceId() + ":" + m.lineNumber()); return true; }
        @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
            if (picked != null) picked.onReceiveValue(null); picked = cb;
            try { startActivityForResult(new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"), OPEN); return true; } catch (RuntimeException e) { picked = null; return false; }
        }
    }

    class Page {                                                                                                    // what the page can ask the app. It can't say where an update comes from
        @JavascriptInterface public boolean samsung() { return "samsung".equalsIgnoreCase(Build.MANUFACTURER); }
        @JavascriptInterface public boolean updates() { return Update.CAN; }
        @JavascriptInterface public String version() { return update.mine(); }
        @JavascriptInterface public void look() { update.look(); }
        @JavascriptInterface public void update() { update.start(); }
        @JavascriptInterface public void save(String name, String text) { runOnUiThread(() -> { keep = text; try { startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("text/plain").putExtra(Intent.EXTRA_TITLE, name), SAVE); } catch (RuntimeException e) { keep = null; Log.w("Patchbay", "nowhere to save to"); } }); }
    }

    @Override protected void onActivityResult(int what, int how, Intent d) {
        Uri u = how == RESULT_OK && d != null ? d.getData() : null;
        if (what == OPEN && picked != null) { picked.onReceiveValue(u == null ? null : new Uri[]{u}); picked = null; }
        if (what == SAVE && keep != null) { if (u != null) try (OutputStream o = getContentResolver().openOutputStream(u, "wt")) { o.write(keep.getBytes(StandardCharsets.UTF_8)); } catch (IOException | RuntimeException e) { Log.w("Patchbay", "could not save the file"); } keep = null; }
    }
}
