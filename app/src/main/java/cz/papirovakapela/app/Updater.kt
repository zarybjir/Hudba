package cz.papirovakapela.app

import android.app.Activity
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.PackageInstaller
import android.os.Build
import android.util.Log
import org.json.JSONObject
import java.io.File
import java.net.HttpURLConnection
import java.net.URL
import java.security.MessageDigest
import java.util.concurrent.Executors

/**
 * Automatické aktualizace z vydání na GitHubu.
 * Při spuštění (nejvýš jednou za 6 hodin) přečte verze.json, novější APK stáhne a ověří jeho otisk.
 * Na Androidu 12+ se další verze nainstaluje sama po odchodu z aplikace, jakmile ji jednou
 * nainstalovala sama aplikace. Jinak hra ukáže tlačítko a instalaci potvrdí systém.
 * Že APK patří ke stejné aplikaci a stejnému podpisu, kontroluje Android.
 */
class Updater(private val akt: Activity, private val hlas: (stav: String, verze: String) -> Unit) {
    private val pamet = akt.getSharedPreferences("aktualizace", Context.MODE_PRIVATE)
    private val slozka = File(akt.cacheDir, "aktualizace")

    init { posledni = this }

    private fun nastav(s: String) { stav = s; Log.i(ZNACKA, "$s $verze"); posledni?.ohlas() }
    fun ohlas() = hlas(stav, verze.filter { it.isLetterOrDigit() || it == '.' })

    fun zkontroluj(hned: Boolean) {
        val ted = System.currentTimeMillis()
        if (stav == "stahuje" || stav == "hleda") return
        if (!hned && ted - pamet.getLong("kdy", 0) in 0 until ROZESTUP && (apk != null || !File(slozka, "ceka").exists())) return
        stav = "hleda"
        vlakno.execute {
            try {
                nastav("hleda")
                val j = JSONObject(spojeni(BuildConfig.AKTUALIZACE_URL).inputStream.use { String(it.readNBytesSafe(20_000)) })
                pamet.edit().putLong("kdy", ted).apply()
                val kod = j.getInt("kod")
                if (kod <= BuildConfig.VERSION_CODE) { slozka.deleteRecursively(); apk = null; nastav("neni"); return@execute }
                verze = j.getString("nazev")
                val otisk = j.getString("sha256").lowercase()
                slozka.mkdirs()
                val cil = File(slozka, "$kod.apk")
                if (!cil.exists() || otisk(cil) != otisk) { nastav("stahuje"); stahni(j.getString("apk"), cil, otisk) }
                slozka.listFiles()?.filter { it.name != cil.name }?.forEach { it.delete() }
                File(slozka, "ceka").writeText(verze)
                apk = cil
                nastav("pripravena")
            } catch (e: Exception) {
                Log.w(ZNACKA, "kontrola selhala: $e")
                nastav(if (apk != null) "pripravena" else "chyba")
            }
        }
    }

    private fun spojeni(adresa: String): HttpURLConnection {
        val u = URL(adresa)
        require(u.protocol == "https" || BuildConfig.DEBUG) { "jen https" }
        val s = u.openConnection() as HttpURLConnection
        s.connectTimeout = 15_000; s.readTimeout = 30_000; s.useCaches = false
        if (s.responseCode != 200) { s.disconnect(); throw IllegalStateException("odpověď ${s.responseCode}") }
        return s
    }
    private fun java.io.InputStream.readNBytesSafe(max: Int): ByteArray {
        val b = java.io.ByteArrayOutputStream(); val c = ByteArray(4096)
        while (true) { val n = read(c); if (n < 0) break; b.write(c, 0, n); require(b.size() <= max) { "příliš dlouhé" } }
        return b.toByteArray()
    }
    private fun stahni(adresa: String, cil: File, otisk: String) {
        val cast = File(slozka, "stahuje.part")
        spojeni(adresa).inputStream.use { z -> cast.outputStream().use { z.copyTo(it) } }
        if (otisk(cast) != otisk) { cast.delete(); throw SecurityException("otisk nesouhlasí") }
        if (!cast.renameTo(cil)) throw IllegalStateException("soubor nejde uložit")
    }
    private fun otisk(f: File): String {
        val m = MessageDigest.getInstance("SHA-256")
        f.inputStream().use { z -> val b = ByteArray(65536); while (true) { val n = z.read(b); if (n < 0) break; m.update(b, 0, n) } }
        return m.digest().joinToString("") { "%02x".format(it) }
    }

    /** Od Androidu 12 smí aplikace aktualizovat sama sebe bez dotazu. Po neúspěchu už se stejná verze sama nezkouší. */
    fun instalujTise() {
        Log.i(ZNACKA, "odchod z aplikace, stav $stav")
        if (stav != "pripravena" || Build.VERSION.SDK_INT < 31) return
        // Dialog systému po klepnutí na tlačítko pošle hru do pozadí. Rozdělanou instalaci nesmí tichá zrušit.
        if (System.currentTimeMillis() - potvrzujeOd < 10 * 60_000L) return
        if (pamet.getString("nejde", "") != verze) instaluj(true)
    }

    /** Výsledek od systému. Odmítnutí hráčem není chyba, nabídka zůstane. */
    private fun vysledek(s: Int) {
        potvrzujeOd = 0
        if (s == PackageInstaller.STATUS_SUCCESS || s == PackageInstaller.STATUS_FAILURE_ABORTED) return
        pamet.edit().putString("nejde", verze).apply()
        nastav("nejde")
    }

    /** Po klepnutí se ptá dialog systému, který nabídne i otevření. Tichá instalace běží jen mimo hru. */
    fun instaluj(tise: Boolean) {
        val f = apk ?: return
        if (!tise) potvrzujeOd = System.currentTimeMillis()
        vlakno.execute {
            try {
                val pi = akt.packageManager.packageInstaller
                pi.mySessions.forEach { runCatching { pi.abandonSession(it.sessionId) } }
                val p = PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL)
                p.setAppPackageName(akt.packageName)
                p.setSize(f.length())
                if (Build.VERSION.SDK_INT >= 31) p.setRequireUserAction(if (tise) PackageInstaller.SessionParams.USER_ACTION_NOT_REQUIRED else PackageInstaller.SessionParams.USER_ACTION_REQUIRED)
                val id = pi.createSession(p)
                pi.openSession(id).use { s ->
                    s.openWrite("kapela", 0, f.length()).use { v -> f.inputStream().use { it.copyTo(v) }; s.fsync(v) }
                    val i = Intent(akt, InstalacePrijimac::class.java).setPackage(akt.packageName).putExtra(TISE, tise)
                    val pr = if (Build.VERSION.SDK_INT >= 31) PendingIntent.FLAG_MUTABLE else 0
                    s.commit(PendingIntent.getBroadcast(akt, id, i, pr or PendingIntent.FLAG_UPDATE_CURRENT).intentSender)
                }
                Log.i(ZNACKA, "instalace předána systému")
            } catch (e: Exception) { Log.w(ZNACKA, "instalace selhala: $e"); nastav("pripravena") }
        }
    }

    companion object {
        const val ZNACKA = "Aktualizace"
        const val TISE = "tise"
        private const val ROZESTUP = 6 * 3600_000L
        // Android umí obrazovku při startu vytvořit dvakrát. Stav i vlákno jsou proto společné,
        // jinak by se dvě stahování přetahovala o stejný soubor.
        private val vlakno = Executors.newSingleThreadExecutor()
        @Volatile private var stav = "neni"
        @Volatile private var verze = ""
        @Volatile private var apk: File? = null
        @Volatile private var potvrzujeOd = 0L
        @Volatile private var posledni: Updater? = null
        /** Systém tichou instalaci nedovolil. U téže verze už se nezkouší, nabídka zůstane. */
        fun chcePotvrdit() { posledni?.let { it.pamet.edit().putString("nejde", verze).apply() } }
        fun ohlasVysledek(s: Int) { posledni?.vysledek(s) }
    }
}

/** Výsledek instalace. Když je potřeba potvrzení, otevře se dialog systému. */
class InstalacePrijimac : BroadcastReceiver() {
    override fun onReceive(c: Context, i: Intent) {
        val s = i.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE)
        Log.i(Updater.ZNACKA, "stav instalace $s ${i.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE).orEmpty()}")
        if (s != PackageInstaller.STATUS_PENDING_USER_ACTION) { Updater.ohlasVysledek(s); return }
        // Tichá instalace běží mimo hru, dialog by tam vyskočil bez vysvětlení. Zůstane tlačítko ve hře.
        if (i.getBooleanExtra(Updater.TISE, false)) { Updater.chcePotvrdit(); return }
        @Suppress("DEPRECATION") val dialog = i.getParcelableExtra<Intent>(Intent.EXTRA_INTENT) ?: return
        runCatching { c.startActivity(dialog.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }
    }
}
