plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

fun prop(name: String): String? =
    (System.getenv(name) ?: (project.findProperty(name) as String?))?.takeIf { it.isNotBlank() }

// Číslo verze dodává sestavení na GitHubu (pořadové číslo běhu), takže roste samo.
val kod = prop("KOD_VERZE")?.toInt() ?: 1

android {
    namespace = "cz.papirovakapela.app"
    compileSdk = 35

    defaultConfig {
        applicationId = "cz.papirovakapela.app"
        minSdk = 26
        targetSdk = 35
        versionCode = kod
        versionName = "1.$kod"
        // Odkud se zjišťuje nová verze. Test aktualizace si adresu přepíše.
        val adresa = prop("AKTUALIZACE_URL") ?: "https://github.com/zarybjir/Hudba/releases/latest/download/verze.json"
        buildConfigField("String", "AKTUALIZACE_URL", "\"$adresa\"")
    }
    buildFeatures { buildConfig = true }

    // Podpis: cesta ke klíči a heslo z proměnných prostředí nebo z ~/.gradle/gradle.properties.
    val ksPath = prop("PMT_KEYSTORE")
    val ksPassword = prop("PMT_KEYSTORE_PASSWORD")
    val canSign = ksPath != null && ksPassword != null
    if (canSign) {
        signingConfigs {
            create("release") {
                storeFile = file(ksPath!!)
                storeType = "PKCS12"
                storePassword = ksPassword
                keyAlias = "precti"
                keyPassword = ksPassword
            }
        }
    }
    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
            if (canSign) signingConfig = signingConfigs.getByName("release")
        }
    }
    androidResources { noCompress += listOf("ogg", "woff2") }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }
}

// Záměrně žádné další knihovny: jen čistý Android a WebView.
