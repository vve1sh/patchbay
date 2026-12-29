package uk.semaj.patchbay;

import android.app.Activity;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageInstaller;
import android.content.pm.PackageManager;
import android.os.Build;
import android.util.Log;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.function.Consumer;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** A newer version, straight from the releases on GitHub. Android itself refuses anything that isn't signed with the same key as this app, and always asks the person first. */
class Update {
    static final boolean CAN = true;
    static final String FEED = "https://api.github.com/repos/vve1sh/patchbay/releases?per_page=30", FILES = "https://github.com/vve1sh/patchbay/releases/download/", KIND = "-android", DONE = "uk.semaj.patchbay.UPDATE";
    static final long BIGGEST = 60_000_000;
    final Activity app; final Consumer<String> tell; final ExecutorService hands = Executors.newSingleThreadExecutor();
    volatile JSONObject fresh; volatile boolean busy;

    Update(Activity a, Consumer<String> t) {
        app = a; tell = t; IntentFilter f = new IntentFilter(DONE);
        if (Build.VERSION.SDK_INT >= 33) a.registerReceiver(answer, f, Context.RECEIVER_NOT_EXPORTED); else a.registerReceiver(answer, f);
    }
    void close() { try { app.unregisterReceiver(answer); } catch (IllegalArgumentException e) { Log.w("Patchbay", "already closed"); } hands.shutdownNow(); }

    String mine() { try { return app.getPackageManager().getPackageInfo(app.getPackageName(), 0).versionName; } catch (PackageManager.NameNotFoundException e) { return "0"; } }
    static int number(String v) { if (!v.matches("\\d{1,3}(\\.\\d{1,2}){1,2}")) return 0; String[] p = v.split("\\."); return Integer.parseInt(p[0]) * 10000 + Integer.parseInt(p[1]) * 100 + (p.length > 2 ? Integer.parseInt(p[2]) : 0); }
    void say(String k, Object... more) { try { JSONObject o = new JSONObject().put("k", k); for (int i = 0; i < more.length; i += 2) o.put((String) more[i], more[i + 1]); String s = o.toString(); app.runOnUiThread(() -> tell.accept(s)); } catch (JSONException e) { Log.w("Patchbay", "no words"); } }
    static HttpURLConnection open(String u) throws IOException { HttpURLConnection c = (HttpURLConnection) new URL(u).openConnection(); c.setConnectTimeout(12000); c.setReadTimeout(20000); c.setRequestProperty("User-Agent", "Patchbay"); if (c.getResponseCode() != 200) throw new IOException("answer " + c.getResponseCode()); return c; }

    void look() {
        if (busy) return;
        hands.execute(() -> {
            try {
                ByteArrayOutputStream b = new ByteArrayOutputStream(); try (InputStream i = open(FEED).getInputStream()) { byte[] q = new byte[16384]; for (int n; (n = i.read(q)) > 0; ) { b.write(q, 0, n); if (b.size() > 4_000_000) throw new IOException("too long"); } }
                JSONArray L = new JSONArray(b.toString("UTF-8")); JSONObject best = null; int top = number(mine());
                for (int i = 0; i < L.length(); i++) {
                    JSONObject r = L.getJSONObject(i); String t = r.optString("tag_name"); if (r.optBoolean("draft") || r.optBoolean("prerelease") || !t.startsWith("v") || !t.endsWith(KIND)) continue;
                    String v = t.substring(1, t.length() - KIND.length()); int n = number(v); if (n <= top) continue; JSONArray A = r.getJSONArray("assets");
                    for (int j = 0; j < A.length(); j++) { JSONObject a = A.getJSONObject(j); String u = a.optString("browser_download_url"); long s = a.optLong("size"); if (u.startsWith(FILES) && u.endsWith(".apk") && s > 0 && s < BIGGEST) { top = n; best = new JSONObject().put("v", v).put("url", u).put("size", s).put("sum", a.optString("digest")).put("what", r.optString("body")); } }
                }
                fresh = best; if (best == null) say("none"); else say("new", "v", best.getString("v"), "size", best.getLong("size"), "what", best.getString("what"));
            } catch (IOException | JSONException | RuntimeException e) { Log.w("Patchbay", "couldn't look for a new version: " + e); say("offline"); }
        });
    }

    void start() {
        JSONObject f = fresh; if (f == null || busy) return; busy = true;
        hands.execute(() -> {
            PackageInstaller in = app.getPackageManager().getPackageInstaller(); int id = -1;
            try {
                long size = f.getLong("size"), got = 0; int last = -1; String sum = f.getString("sum"); MessageDigest d = MessageDigest.getInstance("SHA-256");
                PackageInstaller.SessionParams p = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL); p.setAppPackageName(app.getPackageName()); p.setSize(size); id = in.createSession(p);
                try (PackageInstaller.Session s = in.openSession(id)) {
                    try (InputStream i = open(f.getString("url")).getInputStream(); OutputStream o = s.openWrite("patchbay", 0, size)) {
                        byte[] q = new byte[65536]; for (int n; (n = i.read(q)) > 0; ) { got += n; if (got > size) throw new IOException("longer than it should be"); o.write(q, 0, n); d.update(q, 0, n); int c = (int) (got * 100 / size); if (c > last + 3 || got == size) { last = c; say("got", "part", c); } } s.fsync(o);
                    }
                    StringBuilder h = new StringBuilder("sha256:"); for (byte x : d.digest()) h.append(String.format("%02x", x));
                    if (got != size || sum.startsWith("sha256:") && !sum.equalsIgnoreCase(h.toString())) throw new IOException("not the file it should be");
                    Intent t = new Intent(DONE).setPackage(app.getPackageName()); s.commit(PendingIntent.getBroadcast(app, id, t, PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0)).getIntentSender()); busy = false; say("asking");
                }
            } catch (IOException | JSONException | GeneralSecurityException | RuntimeException e) { Log.w("Patchbay", "update stopped: " + e); if (id >= 0) try { in.abandonSession(id); } catch (RuntimeException x) { Log.w("Patchbay", "nothing to clean up"); } busy = false; say("failed"); }
        });
    }

    final BroadcastReceiver answer = new BroadcastReceiver() {                                                      // what Android says about it
        @SuppressWarnings("deprecation") @Override public void onReceive(Context c, Intent i) {
            int s = i.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE);
            if (s == PackageInstaller.STATUS_PENDING_USER_ACTION) { Intent q = i.getParcelableExtra(Intent.EXTRA_INTENT); if (q != null) try { app.startActivity(q); return; } catch (RuntimeException e) { Log.w("Patchbay", "Android can't ask: " + e); } }
            busy = false; if (s == PackageInstaller.STATUS_SUCCESS) return; Log.w("Patchbay", "update: " + s + " " + i.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE)); say(s == PackageInstaller.STATUS_FAILURE_ABORTED ? "stopped" : "failed");
        }
    };
}
