package com.personalai.agent

import android.content.Intent
import android.net.Uri
import android.provider.Settings
import io.flutter.embedding.android.FlutterActivity
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.plugin.common.MethodChannel

class MainActivity : FlutterActivity() {
    private val channelName = "personal_ai_agent/device_control"

    private val knownPackages = mapOf(
        "whatsapp" to "com.whatsapp",
        "হোয়াটসঅ্যাপ" to "com.whatsapp",
        "youtube" to "com.google.android.youtube",
        "ইউটিউব" to "com.google.android.youtube",
        "facebook" to "com.facebook.katana",
        "ফেসবুক" to "com.facebook.katana",
        "instagram" to "com.instagram.android",
        "ইনস্টাগ্রাম" to "com.instagram.android",
        "messenger" to "com.facebook.orca",
        "মেসেঞ্জার" to "com.facebook.orca",
        "telegram" to "org.telegram.messenger",
        "টেলিগ্রাম" to "org.telegram.messenger",
        "imo" to "com.imo.android.imoim",
        "ইমো" to "com.imo.android.imoim",
        "tiktok" to "com.zhiliaoapp.musically",
        "টিকটক" to "com.zhiliaoapp.musically",
        "spotify" to "com.spotify.music",
        "স্পটিফাই" to "com.spotify.music",
        "gmail" to "com.google.android.gm",
        "জিমেইল" to "com.google.android.gm",
        "maps" to "com.google.android.apps.maps",
        "ম্যাপস" to "com.google.android.apps.maps",
        "play store" to "com.android.vending",
        "প্লে স্টোর" to "com.android.vending",
        "chrome" to "com.android.chrome",
        "ক্রোম" to "com.android.chrome",
        "bkash" to "com.bKash.customerapp",
        "বিকাশ" to "com.bKash.customerapp",
        "nagad" to "com.konasl.nagad",
        "নগদ" to "com.konasl.nagad",
        "camera" to "com.android.camera",
        "ক্যামেরা" to "com.android.camera",
        "calculator" to "com.google.android.calculator",
        "ক্যালকুলেটর" to "com.google.android.calculator",
        "clock" to "com.google.android.deskclock",
        "ঘড়ি" to "com.google.android.deskclock"
    )

    override fun configureFlutterEngine(flutterEngine: FlutterEngine) {
        super.configureFlutterEngine(flutterEngine)
        MethodChannel(flutterEngine.dartExecutor.binaryMessenger, channelName).setMethodCallHandler { call, result ->
            when (call.method) {
                "goToMobileHomeScreen" -> {
                    val intent = Intent(Intent.ACTION_MAIN).apply {
                        addCategory(Intent.CATEGORY_HOME)
                        flags = Intent.FLAG_ACTIVITY_NEW_TASK
                    }
                    startActivity(intent)
                    result.success(true)
                }

                "openMobileApp" -> {
                    val appName = call.argument<String>("appName")?.trim().orEmpty()
                    val explicitPkg = call.argument<String>("packageName")?.trim().orEmpty()
                    val launched = launchInstalledApp(appName, explicitPkg)
                    result.success(launched)
                }

                "listInstalledApps" -> {
                    val pm = applicationContext.packageManager
                    val mainIntent = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
                    val resolved = pm.queryIntentActivities(mainIntent, 0)
                    val apps = resolved.mapNotNull { info ->
                        val pkg = info.activityInfo?.packageName ?: return@mapNotNull null
                        val label = info.loadLabel(pm)?.toString() ?: pkg
                        mapOf("name" to label, "packageName" to pkg)
                    }.distinctBy { it["packageName"] }
                    result.success(apps)
                }

                "openAppPermissionsSettings" -> {
                    val intent = Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS).apply {
                        data = Uri.fromParts("package", packageName, null)
                        flags = Intent.FLAG_ACTIVITY_NEW_TASK
                    }
                    startActivity(intent)
                    result.success(true)
                }

                else -> result.notImplemented()
            }
        }
    }

    private fun launchInstalledApp(appName: String, explicitPackage: String): Boolean {
        val pm = applicationContext.packageManager
        val normalized = appName.lowercase()

        if (normalized == "settings" || normalized == "সেটিংস") {
            startActivity(Intent(Settings.ACTION_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
            return true
        }

        val candidatePkg = when {
            explicitPackage.isNotEmpty() -> explicitPackage
            knownPackages.containsKey(normalized) -> knownPackages[normalized]
            else -> knownPackages.entries.firstOrNull { normalized.contains(it.key) }?.value
        }

        if (!candidatePkg.isNullOrEmpty()) {
            val launchIntent = pm.getLaunchIntentForPackage(candidatePkg)
            if (launchIntent != null) {
                launchIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                startActivity(launchIntent)
                return true
            }
        }

        if (normalized.isNotEmpty()) {
            val mainIntent = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
            val activities = pm.queryIntentActivities(mainIntent, 0)
            val matched = activities.firstOrNull { info ->
                val label = info.loadLabel(pm)?.toString()?.lowercase().orEmpty()
                val pkg = info.activityInfo?.packageName?.lowercase().orEmpty()
                label == normalized || label.contains(normalized) || pkg.contains(normalized)
            }
            val pkgName = matched?.activityInfo?.packageName
            if (!pkgName.isNullOrEmpty()) {
                val launchIntent = pm.getLaunchIntentForPackage(pkgName)
                if (launchIntent != null) {
                    launchIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                    startActivity(launchIntent)
                    return true
                }
            }
        }

        return false
    }
}
