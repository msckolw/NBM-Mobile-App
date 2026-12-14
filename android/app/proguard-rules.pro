# Add project specific ProGuard rules here.
# By default, the flags in this file are appended to flags specified
# in /usr/local/Cellar/android-sdk/24.3.3/tools/proguard/proguard-android.txt
# You can edit the include path and order by changing the proguardFiles
# directive in build.gradle.
#
# For more details, see
#   http://developer.android.com/guide/developing/tools/proguard.html

# Add any project specific keep options here:

# PayU: optional Google Pay / Wallet classes
-dontwarn com.google.android.apps.nbu.paisa.inapp.client.api.**

# PayU: legacy Google credentials API
-dontwarn com.google.android.gms.auth.api.credentials.**

# react-native-config reads the app's generated BuildConfig class through
# reflection. Without this rule R8 removes it in release builds, so every
# env value (Google client ID, PayU mode/key, API URL) silently becomes empty.
-keep class com.nobiasnews.BuildConfig { *; }
