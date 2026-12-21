import java.util.Properties

plugins {
    id("com.android.application")
    // The Flutter Gradle Plugin must be applied after the Android and Kotlin Gradle plugins.
    id("dev.flutter.flutter-gradle-plugin")
}

// Release signing: create android/key.properties (git-ignored) with
// storeFile, storePassword, keyAlias, keyPassword. See ../README.md.
val keystoreProperties = Properties().apply {
    val file = rootProject.file("key.properties")
    if (file.exists()) file.inputStream().use { load(it) }
}

val phonepeSdkVersion: String = run {
    val vendoredPubspec = rootProject.file("../third_party/phonepe_payment_sdk/pubspec.yaml")
    val appPubspec = rootProject.file("../pubspec.yaml")
    val fromVendored = if (vendoredPubspec.exists()) {
        Regex("""^version:\s*([^\s+#]+)""", RegexOption.MULTILINE)
            .find(vendoredPubspec.readText())?.groupValues?.get(1)
    } else null
    val fromApp = if (fromVendored == null && appPubspec.exists()) {
        Regex("""^\s*phonepe_payment_sdk:\s*[\^~>=<]*([^\s#]+)""", RegexOption.MULTILINE)
            .find(appPubspec.readText())?.groupValues?.get(1)
    } else null
    fromVendored ?: fromApp ?: flutter.versionName
}

android {
    namespace = "com.example.phonepe_pg_app"
    compileSdk = flutter.compileSdkVersion
    ndkVersion = flutter.ndkVersion

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    defaultConfig {
        // TODO: Specify your own unique Application ID (https://developer.android.com/studio/build/application-id.html).
        applicationId = "com.example.phonepe_pg_app"
        // You can update the following values to match your application needs.
        // For more information, see: https://flutter.dev/to/review-gradle-config.
        minSdk = flutter.minSdkVersion
        targetSdk = flutter.targetSdkVersion
        // Uses the version code from pubspec.yaml. When using split APKs, 1000 * ABI_VERSION
        // is added automatically by Flutter. (https://developer.android.com/studio/build/configure-apk-splits#configure-APK-versions)
        // You can force using the value of versionCode by specifying the `-P force-version-code-ignoring-abi=true`
        // flag during build.
        versionCode = flutter.versionCode
        versionName = phonepeSdkVersion
        manifestPlaceholders["appLabel"] = "phonepe_flutter_$phonepeSdkVersion"
    }

    signingConfigs {
        if (keystoreProperties.containsKey("storeFile")) {
            create("release") {
                storeFile = file(keystoreProperties.getProperty("storeFile"))
                storePassword = keystoreProperties.getProperty("storePassword")
                keyAlias = keystoreProperties.getProperty("keyAlias")
                keyPassword = keystoreProperties.getProperty("keyPassword")
            }
        }
    }

    buildTypes {
        release {
            // Falls back to debug signing only when key.properties is absent (local `flutter run --release`).
            signingConfig = signingConfigs.findByName("release") ?: signingConfigs.getByName("debug")
        }
    }
}

kotlin {
    compilerOptions {
        jvmTarget = org.jetbrains.kotlin.gradle.dsl.JvmTarget.JVM_17
    }
}

flutter {
    source = "../.."
}
