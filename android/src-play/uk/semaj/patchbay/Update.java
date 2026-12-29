package uk.semaj.patchbay;

import android.app.Activity;
import android.content.pm.PackageManager;
import java.util.function.Consumer;

/** For Google Play: the shop brings new versions, and an app there may not do that itself. So there's nothing in here, and this app can't go online at all. */
class Update {
    static final boolean CAN = false;
    final Activity app;
    Update(Activity a, Consumer<String> tell) { app = a; }
    String mine() { try { return app.getPackageManager().getPackageInfo(app.getPackageName(), 0).versionName; } catch (PackageManager.NameNotFoundException e) { return "0"; } }
    void look() { }
    void start() { }
    void close() { }
}
