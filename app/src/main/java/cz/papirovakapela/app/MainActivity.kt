package cz.papirovakapela.app

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.content.Intent
import android.content.pm.ApplicationInfo
import android.content.pm.PackageManager
import android.graphics.Color
import android.media.AudioManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.VibrationEffect
import android.os.Vibrator
import android.speech.tts.TextToSpeech
import android.view.View
import android.view.WindowInsets
import android.view.WindowInsetsController
import android.view.WindowManager
import android.webkit.JavascriptInterface
import android.webkit.PermissionRequest
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import java.io.IOException
import java.util.Locale

/** Jediná obrazovka: WebView s hrou z assets a most k telefonu. */
class MainActivity : Activity() {
    private lateinit var web: WebView
    private lateinit var updater: Updater
    private val cekaMikrofon = mutableListOf<PermissionRequest>()
    private val tiseInstaluj = Runnable { updater.instalujTise() }
    private var tts: TextToSpeech? = null
    private var ttsHotovo = false

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(stav: Bundle?) {
        super.onCreate(stav)
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        volumeControlStream = AudioManager.STREAM_MUSIC
        if (applicationInfo.flags and ApplicationInfo.FLAG_DEBUGGABLE != 0) WebView.setWebContentsDebuggingEnabled(true)

        web = WebView(this)
        web.setBackgroundColor(Color.rgb(31, 42, 68))
        web.isVerticalScrollBarEnabled = false
        web.isHapticFeedbackEnabled = false
        web.setOnLongClickListener { true }
        with(web.settings) {
            javaScriptEnabled = true
            domStorageEnabled = true
            mediaPlaybackRequiresUserGesture = false
            allowFileAccess = false
            allowContentAccess = false
            textZoom = 100
        }
        web.webViewClient = Klient()
        web.webChromeClient = object : WebChromeClient() {
            override fun onPermissionRequest(zadost: PermissionRequest) = runOnUiThread { mikrofon(zadost) }
        }
        web.addJavascriptInterface(Most(), "Android")
        setContentView(web)
        naCelouObrazovku()

        updater = Updater(this) { stavA, verze ->
            runOnUiThread { web.evaluateJavascript("window.naAktualizaci&&naAktualizaci('$stavA','$verze')", null) }
        }
        web.loadUrl("$DOMOV/index.html")
    }

    override fun onResume() { super.onResume(); web.onResume(); updater.zkontroluj(false) }
    override fun onPause() { web.onPause(); super.onPause() }
    /** Odchod z aplikace je vhodná chvíle na tichou instalaci stažené verze. */
    override fun onStart() { super.onStart(); web.removeCallbacks(tiseInstaluj) }
    /** Chvíle navíc dá WebView čas uložit postup hráče. */
    override fun onStop() { super.onStop(); if (!isChangingConfigurations) web.postDelayed(tiseInstaluj, 4000) }
    override fun onDestroy() { web.removeCallbacks(tiseInstaluj); tts?.shutdown(); web.destroy(); super.onDestroy() }
    override fun onWindowFocusChanged(ma: Boolean) { super.onWindowFocusChanged(ma); if (ma) naCelouObrazovku() }

    @Deprecated("Zpět řídí hra")
    override fun onBackPressed() {
        web.evaluateJavascript("!!(window.zpet&&zpet())") { if (it != "true") moveTaskToBack(true) }
    }

    @Suppress("DEPRECATION")
    private fun naCelouObrazovku() {
        if (Build.VERSION.SDK_INT >= 30) {
            window.setDecorFitsSystemWindows(false)
            window.insetsController?.apply {
                hide(WindowInsets.Type.systemBars())
                systemBarsBehavior = WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
            }
        } else {
            window.decorView.systemUiVisibility = View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY or View.SYSTEM_UI_FLAG_FULLSCREEN or
                View.SYSTEM_UI_FLAG_HIDE_NAVIGATION or View.SYSTEM_UI_FLAG_LAYOUT_STABLE or
                View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN or View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
        }
    }

    // ── mikrofon ──
    private fun mikrofon(zadost: PermissionRequest) {
        val chce = PermissionRequest.RESOURCE_AUDIO_CAPTURE
        if (zadost.origin.host != HOSTITEL || chce !in zadost.resources) { zadost.deny(); return }
        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) { zadost.grant(arrayOf(chce)); return }
        cekaMikrofon += zadost
        if (cekaMikrofon.size == 1) requestPermissions(arrayOf(Manifest.permission.RECORD_AUDIO), 1)
    }
    override fun onRequestPermissionsResult(kod: Int, prava: Array<out String>, vysledky: IntArray) {
        val zadosti = cekaMikrofon.toList()
        cekaMikrofon.clear()
        val smi = vysledky.firstOrNull() == PackageManager.PERMISSION_GRANTED
        zadosti.forEach { if (smi) it.grant(arrayOf(PermissionRequest.RESOURCE_AUDIO_CAPTURE)) else it.deny() }
    }

    // ── soubory hry z assets pod adresou https, aby fungoval mikrofon ──
    private inner class Klient : WebViewClient() {
        override fun shouldInterceptRequest(v: WebView, r: WebResourceRequest): WebResourceResponse? {
            if (r.url.scheme != "https" && r.url.scheme != "http") return null
            val cesta = r.url.path.orEmpty().trimStart('/')
            if (r.url.host != HOSTITEL || cesta.contains("..")) return prazdna()
            return try {
                val typ = TYPY[cesta.substringAfterLast('.')] ?: "application/octet-stream"
                WebResourceResponse(typ, if (typ.startsWith("text")) "utf-8" else null, assets.open("web/$cesta"))
            } catch (_: IOException) { prazdna() }
        }
        private fun prazdna() = WebResourceResponse("text/plain", "utf-8", 404, "Not Found", emptyMap(), "".byteInputStream())
        override fun shouldOverrideUrlLoading(v: WebView, r: WebResourceRequest): Boolean {
            if (r.url.host == HOSTITEL) return false
            if (r.url.scheme == "https") runCatching { startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(r.url.toString()))) }
            return true
        }
        override fun onRenderProcessGone(v: WebView, d: RenderProcessGoneDetail): Boolean { recreate(); return true }
    }

    // ── volání ze hry ──
    @Suppress("unused")
    private inner class Most {
        @JavascriptInterface fun verze(): String = BuildConfig.VERSION_NAME
        @JavascriptInterface fun pripraveno() = updater.ohlas()
        @JavascriptInterface fun zkontroluj() = updater.zkontroluj(true)
        @JavascriptInterface fun instaluj() = updater.instaluj(false)
        @JavascriptInterface fun vibruj(ms: Int) {
            @Suppress("DEPRECATION") val v = getSystemService(VIBRATOR_SERVICE) as Vibrator
            runCatching { v.vibrate(VibrationEffect.createOneShot(ms.coerceIn(1, 200).toLong(), 60)) }
        }
        @JavascriptInterface fun mlc() { tts?.stop() }
        @JavascriptInterface fun rekni(text: String) = runOnUiThread {
            val t = tts
            if (t != null) { if (ttsHotovo) t.speak(text, TextToSpeech.QUEUE_FLUSH, null, "v"); return@runOnUiThread }
            tts = TextToSpeech(this@MainActivity) { stav ->
                if (stav == TextToSpeech.SUCCESS && (tts?.setLanguage(Locale("cs", "CZ")) ?: -1) >= 0) { ttsHotovo = true; tts?.speak(text, TextToSpeech.QUEUE_FLUSH, null, "v") }
            }
        }
    }

    private companion object {
        const val HOSTITEL = "appassets.androidplatform.net"
        const val DOMOV = "https://$HOSTITEL"
        val TYPY = mapOf("html" to "text/html", "js" to "text/javascript", "css" to "text/css", "json" to "application/json", "ogg" to "audio/ogg", "woff2" to "font/woff2", "webp" to "image/webp", "txt" to "text/plain")
    }
}
