import os, re
def p(c, d): return f'<path android:fillColor="{c}" android:pathData="{d}"/>'
def rond(r): return f'M{54-r},54a{r},{r} 0,1 0,{2*r} 0a{r},{r} 0,1 0,{-2*r} 0z'
cases = ''.join(f'M{x*27},{y*27}h27v27h-27z' for x in range(4) for y in range(4) if (x+y) % 2)
s = '<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="108dp" android:height="108dp" android:viewportWidth="108" android:viewportHeight="108">'
s += p('#f0d9b5', 'M0,0h108v108h-108z') + p('#8b5a2b', cases) + p('#111111', rond(32)) + p('#c62828', rond(28))
s += p('#ffd54f', 'M40,66L36,42L47,52L54,38L61,52L72,42L68,66z') + '</vector>'
res = 'android/app/src/main/res/drawable'
os.makedirs(res, exist_ok=True)
open(res + '/dame.xml', 'w').write(s)
m = 'android/app/src/main/AndroidManifest.xml'
t = open(m).read()
t = re.sub(r'android:(icon|roundIcon)="[^"]*"', r'android:\1="@drawable/dame"', t)
open(m, 'w').write(t)
