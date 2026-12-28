package cz.papirovakapela.app

import android.annotation.SuppressLint
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.graphics.drawable.Icon
import android.media.AudioFormat
import android.media.AudioRecord
import android.media.MediaRecorder
import android.os.Build
import android.os.IBinder
import java.io.File
import java.io.RandomAccessFile
import java.nio.ByteBuffer
import java.nio.ByteOrder
import kotlin.concurrent.thread
import kotlin.math.abs

/**
 * Nahrává písničku mikrofonem do dočasného souboru WAV. Služba v popředí běží dál i po přepnutí
 * do aplikace, ve které hraje video. Soubor zůstává v zařízení a hra ho po rozpoznání smaže.
 */
class Nahravac : Service() {
    override fun onBind(i: Intent?): IBinder? = null

    override fun onStartCommand(i: Intent?, priznaky: Int, id: Int): Int {
        if (i?.action == ZASTAV) { dost = true; if (!bezi) stopSelf(); return START_NOT_STICKY }
        val vPopredi = runCatching {
            if (Build.VERSION.SDK_INT >= 30) startForeground(1, oznameni(), ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE) else startForeground(1, oznameni())
        }.isSuccess
        if (bezi) return START_NOT_STICKY
        if (!vPopredi) { ohlas(false); stopSelf(); return START_NOT_STICKY }
        bezi = true; dost = false; sekund = 0f; hladina = 0f
        thread(name = "nahravani") {
            runCatching { nahravej() }.onFailure { ohlas(false) }
            bezi = false; hladina = 0f
            stopForeground(STOP_FOREGROUND_REMOVE); stopSelf()
        }
        return START_NOT_STICKY
    }

    @SuppressLint("MissingPermission")
    private fun nahravej() {
        val min = AudioRecord.getMinBufferSize(SR, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT).coerceAtLeast(4096)
        // Zdroj bez úprav zvuku: potlačení ozvěny by hudbu z reproduktoru tohoto telefonu odstranilo.
        val z = AudioRecord(MediaRecorder.AudioSource.VOICE_RECOGNITION, SR, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT, min * 4)
        val docasny = File(cacheDir, "nahravka.cast")
        try {
            check(z.state == AudioRecord.STATE_INITIALIZED)
            soubor(this).delete()
            z.startRecording(); check(z.recordingState == AudioRecord.RECORDSTATE_RECORDING)
            ohlas(true)
            var vzorku = 0L
            RandomAccessFile(docasny, "rw").use { f ->
                f.setLength(0); f.write(ByteArray(44))
                val b = ShortArray(2048); val bajty = ByteBuffer.allocate(b.size * 2).order(ByteOrder.LITTLE_ENDIAN)
                while (!dost && vzorku < SR * MAX_S) {
                    val n = z.read(b, 0, b.size); if (n <= 0) break
                    bajty.clear(); bajty.asShortBuffer().put(b, 0, n); f.write(bajty.array(), 0, n * 2)
                    var m = 0; for (k in 0 until n) m = maxOf(m, abs(b[k].toInt()))
                    vzorku += n; hladina = m / 32768f; sekund = vzorku.toFloat() / SR
                }
                f.seek(0); f.write(hlavicka((vzorku * 2).toInt()))
            }
            if (vzorku > 0) docasny.renameTo(soubor(this))
        } finally { runCatching { z.stop() }; z.release(); docasny.delete() }
    }

    private fun hlavicka(dat: Int): ByteArray = ByteBuffer.allocate(44).order(ByteOrder.LITTLE_ENDIAN).apply {
        put("RIFF".toByteArray()); putInt(36 + dat); put("WAVEfmt ".toByteArray()); putInt(16); putShort(1); putShort(1)
        putInt(SR); putInt(SR * 2); putShort(2); putShort(16); put("data".toByteArray()); putInt(dat)
    }.array()

    private fun oznameni(): Notification {
        getSystemService(NotificationManager::class.java).createNotificationChannel(NotificationChannel(KANAL, "Nahrávání písničky", NotificationManager.IMPORTANCE_LOW))
        val zpet = PendingIntent.getActivity(this, 1, Intent(this, MainActivity::class.java), PendingIntent.FLAG_IMMUTABLE)
        val stop = PendingIntent.getService(this, 2, Intent(this, Nahravac::class.java).setAction(ZASTAV), PendingIntent.FLAG_IMMUTABLE)
        return Notification.Builder(this, KANAL).setSmallIcon(android.R.drawable.ic_btn_speak_now).setContentTitle("Nahrává se písnička")
            .setContentText("Po skončení se vrátit do hry.").setContentIntent(zpet).setOngoing(true).setUsesChronometer(true)
            .addAction(Notification.Action.Builder(null as Icon?, "Zastavit", stop).build()).build()
    }

    private fun ohlas(ok: Boolean) { poStartu?.invoke(ok); poStartu = null }

    companion object {
        private const val SR = 44100
        private const val MAX_S = 600L
        private const val KANAL = "nahravani"
        private const val ZASTAV = "zastav"
        @Volatile var bezi = false; private set
        @Volatile var dost = false
        @Volatile var sekund = 0f; private set
        @Volatile var hladina = 0f; private set
        @Volatile var poStartu: ((Boolean) -> Unit)? = null
        fun soubor(c: Context) = File(c.cacheDir, "nahravka.wav")
    }
}
