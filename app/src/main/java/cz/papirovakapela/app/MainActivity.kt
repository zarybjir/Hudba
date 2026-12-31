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
import android.os.CancellationSignal
import android.os.ParcelFileDescriptor
import android.print.PageRange
import android.print.PrintAttributes
import android.print.PrintDocumentAdapter
import android.print.PrintDocumentInfo
import android.print.PrintManager
import android.provider.OpenableColumns
import android.os.VibrationEffect
import android.os.Vibrator
import android.speech.tts.TextToSpeech
import android.util.Base64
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
import java.io.File
import java.io.IOException
import java.util.Locale
import kotlin.concurrent.thread
import org.json.JSONObject

/** Jediná obrazovka: WebView s hrou z assets a most k telefonu. */
class MainActivity : Activity() {
    private lateinit var web: WebView
    private lateinit var updater: Updater
    private val cekaMikrofon = mutableListOf<PermissionRequest>()
    /** Instalace aplikaci ukončí, proto nesmí přijít při nahrávání, před rozpoznáním čerstvé nahrávky, při výběru souboru ani při tisku. */
    private val tiseInstaluj = Runnable {
        val cerstva = System.currentTimeMillis() - Nahravac.soubor(this).lastModified() < 30 * 60_000L
        if (!Nahravac.bezi && !cerstva && !vybira && !tiskne) updater.instalujTise()
    }
    private var vybira = false
    private var tiskne = false
    private var cekaNahravani = false
    private var ukladanyText: String? = null
    private var ukladanePdf: ByteArray? = null
    private val vybrany by lazy { File(cacheDir, "vybrany") }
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
        // Dlouhý stisk slouží jen k vkládání textu do polí.
        web.setOnLongClickListener { web.hitTestResult.type != WebView.HitTestResult.EDIT_TEXT_TYPE }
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

    override fun onResume() { super.onResume(); tiskne = false; web.onResume(); updater.zkontroluj(false) }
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
        if (kod == 2) { cekaNahravani = false; if (smi(Manifest.permission.RECORD_AUDIO)) spustNahravani() else ohlas("naNahravani", "zakazano"); return }
        val zadosti = cekaMikrofon.toList()
        cekaMikrofon.clear()
        val smi = vysledky.firstOrNull() == PackageManager.PERMISSION_GRANTED
        zadosti.forEach { if (smi) it.grant(arrayOf(PermissionRequest.RESOURCE_AUDIO_CAPTURE)) else it.deny() }
    }

    // ── nahrávání písničky ──
    private fun smi(pravo: String) = checkSelfPermission(pravo) == PackageManager.PERMISSION_GRANTED
    private fun ohlas(fce: String, vararg co: String) = runOnUiThread { web.evaluateJavascript("window.$fce&&$fce(${co.joinToString(",") { JSONObject.quote(it) }})", null) }
    private fun spustNahravani() {
        if (Nahravac.bezi) { ohlas("naNahravani", "ok"); return }
        val ok = runCatching { startForegroundService(Intent(this, Nahravac::class.java)) }.isSuccess
        if (!ok) { ohlas("naNahravani", "chyba"); return }
        Nahravac.poStartu = { ohlas("naNahravani", if (it) "ok" else "chyba") }
    }

    // ── výběr a uložení souboru ──
    @Deprecated("Bez knihoven AndroidX jiná cesta není")
    override fun onActivityResult(kod: Int, vysledek: Int, data: Intent?) {
        vybira = false
        val uri = data?.data.takeIf { vysledek == RESULT_OK }
        when (kod) {
            VYBER -> if (uri == null) ohlas("naSoubor", "", "nic") else thread {
                var jmeno = "soubor"
                val stav = runCatching {
                    contentResolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use { if (it.moveToFirst()) jmeno = it.getString(0) ?: jmeno }
                    var celkem = 0L
                    contentResolver.openInputStream(uri)!!.use { z -> vybrany.outputStream().use { cil ->
                        val b = ByteArray(65536)
                        while (true) { val n = z.read(b); if (n < 0) break; celkem += n; if (celkem > MAX_SOUBOR) return@runCatching "velky"; cil.write(b, 0, n) }
                    } }
                    "ok"
                }.getOrDefault("chyba")
                if (stav != "ok") vybrany.delete()
                ohlas("naSoubor", jmeno, stav)
            }
            ULOZENI -> {
                val data = ukladanyText?.toByteArray() ?: ukladanePdf
                ukladanyText = null; ukladanePdf = null
                if (uri == null) ohlas("naUlozeni", "nic") else thread { ohlas("naUlozeni", if (data != null && runCatching { contentResolver.openOutputStream(uri, "wt")!!.use { it.write(data) } }.isSuccess) "ok" else "chyba") }
            }
            else -> super.onActivityResult(kod, vysledek, data)
        }
    }

    // ── tisk ──
    private fun tiskni(jmeno: String, data: ByteArray) {
        val dokument = object : PrintDocumentAdapter() {
            override fun onLayout(stare: PrintAttributes?, nove: PrintAttributes?, zrus: CancellationSignal?, zpet: LayoutResultCallback, extra: Bundle?) {
                if (zrus?.isCanceled == true) { zpet.onLayoutCancelled(); return }
                zpet.onLayoutFinished(PrintDocumentInfo.Builder(jmeno).setContentType(PrintDocumentInfo.CONTENT_TYPE_DOCUMENT).setPageCount(PrintDocumentInfo.PAGE_COUNT_UNKNOWN).build(), stare != nove)
            }
            override fun onWrite(stranky: Array<out PageRange>?, cil: ParcelFileDescriptor, zrus: CancellationSignal?, zpet: WriteResultCallback) {
                runCatching { ParcelFileDescriptor.AutoCloseOutputStream(cil).use { it.write(data) } }
                    .onSuccess { zpet.onWriteFinished(arrayOf(PageRange.ALL_PAGES)) }.onFailure { zpet.onWriteFailed(it.message) }
            }
        }
        val list = PrintAttributes.Builder().setMediaSize(PrintAttributes.MediaSize.ISO_A4).setColorMode(PrintAttributes.COLOR_MODE_COLOR).build()
        (getSystemService(PRINT_SERVICE) as PrintManager).print(jmeno, dokument, list)
        tiskne = true
    }

    // ── soubory hry z assets pod adresou https, aby fungoval mikrofon ──
    private inner class Klient : WebViewClient() {
        override fun shouldInterceptRequest(v: WebView, r: WebResourceRequest): WebResourceResponse? {
            if (r.url.scheme != "https" && r.url.scheme != "http") return null
            val cesta = r.url.path.orEmpty().trimStart('/')
            if (r.url.host != HOSTITEL || cesta.contains("..")) return prazdna()
            // Nahrávka a vybraný soubor se hře předávají stejnou cestou jako její vlastní soubory.
            if (cesta.startsWith("most/")) {
                val f = when (cesta) { "most/nahravka" -> Nahravac.soubor(this@MainActivity); "most/soubor" -> vybrany; else -> null }
                return if (f != null && f.isFile) runCatching { WebResourceResponse("application/octet-stream", null, f.inputStream()) }.getOrElse { prazdna() } else prazdna()
            }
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
        @JavascriptInterface fun nahravej() = runOnUiThread {
            // Oznámení s tlačítkem Zastavit je jen pohodlí: ptá se na ně jednou a nahrává se i bez něj.
            val pamet = getPreferences(MODE_PRIVATE); val chce = mutableListOf<String>()
            if (!smi(Manifest.permission.RECORD_AUDIO)) chce += Manifest.permission.RECORD_AUDIO
            if (Build.VERSION.SDK_INT >= 33 && !smi(Manifest.permission.POST_NOTIFICATIONS) && !pamet.getBoolean("oznameni", false)) { chce += Manifest.permission.POST_NOTIFICATIONS; pamet.edit().putBoolean("oznameni", true).apply() }
            if (chce.isEmpty()) spustNahravani() else if (!cekaNahravani) { cekaNahravani = true; requestPermissions(chce.toTypedArray(), 2) }
        }
        @JavascriptInterface fun dostNahravat() { Nahravac.dost = true }
        @JavascriptInterface fun stavNahravky(): String = JSONObject().put("bezi", Nahravac.bezi).put("s", Nahravac.sekund.toDouble()).put("h", Nahravac.hladina.toDouble()).put("hotova", Nahravac.soubor(this@MainActivity).exists()).toString()
        @JavascriptInterface fun smazNahravku() { if (!Nahravac.bezi) Nahravac.soubor(this@MainActivity).delete() }
        @JavascriptInterface fun otevri(adresa: String) = runOnUiThread { if (adresa.startsWith("https://")) runCatching { startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(adresa)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) } }
        @Suppress("DEPRECATION")
        @JavascriptInterface fun vyberSoubor(druh: String) = runOnUiThread {
            val i = Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*")
            if (druh == "zvuk") i.putExtra(Intent.EXTRA_MIME_TYPES, arrayOf("audio/*", "video/*"))
            runCatching { startActivityForResult(i, VYBER); vybira = true }.onFailure { ohlas("naSoubor", "", "chyba") }
        }
        @JavascriptInterface fun uklidSoubor() { vybrany.delete() }
        @Suppress("DEPRECATION")
        @JavascriptInterface fun ulozSoubor(jmeno: String, text: String) = runOnUiThread {
            ukladanyText = text
            val i = Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("application/json").putExtra(Intent.EXTRA_TITLE, jmeno)
            runCatching { startActivityForResult(i, ULOZENI); vybira = true }.onFailure { ukladanyText = null; ohlas("naUlozeni", "chyba") }
        }
        /** Vystřihovánka v PDF: systémový tisk, nebo uložení do vybraného souboru. */
        @Suppress("DEPRECATION")
        @JavascriptInterface fun pdf(jmeno: String, base64: String, tisk: Boolean) {
            val data = runCatching { Base64.decode(base64, Base64.DEFAULT) }.getOrNull()
            if (data == null) { ohlas("naUlozeni", "chyba"); return }
            runOnUiThread {
                if (tisk) { ohlas("naUlozeni", if (runCatching { tiskni(jmeno, data) }.isSuccess) "ok" else "chyba"); return@runOnUiThread }
                ukladanePdf = data
                val i = Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("application/pdf").putExtra(Intent.EXTRA_TITLE, jmeno)
                runCatching { startActivityForResult(i, ULOZENI); vybira = true }.onFailure { ukladanePdf = null; ohlas("naUlozeni", "chyba") }
            }
        }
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
        const val VYBER = 11
        const val ULOZENI = 12
        const val MAX_SOUBOR = 250_000_000L
        const val DOMOV = "https://$HOSTITEL"
        val TYPY = mapOf("html" to "text/html", "js" to "text/javascript", "css" to "text/css", "json" to "application/json", "ogg" to "audio/ogg", "woff2" to "font/woff2", "webp" to "image/webp", "txt" to "text/plain")
    }
}
