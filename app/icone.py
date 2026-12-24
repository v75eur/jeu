import os, re
def p(c, d): return f'<path android:fillColor="{c}" android:pathData="{d}"/>'
def rond(r): return f'M{54-r},54a{r},{r} 0,1 0,{2*r} 0a{r},{r} 0,1 0,{-2*r} 0z'
s = '<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="108dp" android:height="108dp" android:viewportWidth="108" android:viewportHeight="108">'
s += p('#3b2a6d', 'M0,0h108v108h-108z') + p('#8e0f1f', rond(32)) + p('#e53950', rond(27))
s += p('#ffd76a', 'M40,66L36,42L47,52L54,38L61,52L72,42L68,66z') + '</vector>'
main = 'android/app/src/main/'
os.makedirs(main + 'res/drawable', exist_ok=True)
open(main + 'res/drawable/dame.xml', 'w').write(s)
m = main + 'AndroidManifest.xml'
t = open(m).read()
t = re.sub(r'android:(icon|roundIcon)="[^"]*"', r'android:\1="@drawable/dame"', t)
t = t.replace('android:name=".MainActivity"', 'android:name=".MainActivity" android:screenOrientation="portrait"')
t = t.replace('</manifest>', '<uses-permission android:name="android.permission.VIBRATE"/></manifest>')
open(m, 'w').write(t)
open(main + 'java/com/v75eur/jeu/MainActivity.java', 'w').write('''package com.v75eur.jeu;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;
public class MainActivity extends BridgeActivity {
  @Override public void onWindowFocusChanged(boolean f) {
    super.onWindowFocusChanged(f);
    WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
    WindowInsetsControllerCompat c = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
    c.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
    c.hide(WindowInsetsCompat.Type.systemBars());
  }
}
''')
