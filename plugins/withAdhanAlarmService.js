const fs = require('fs');
const path = require('path');
const {
  withAndroidManifest,
  withDangerousMod,
  withMainApplication,
} = require('expo/config-plugins');

const DEFAULT_PACKAGE = 'com.ibrahimkhalil.salah';

const REQUIRED_PERMISSIONS = [
  'android.permission.FOREGROUND_SERVICE',
  'android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK',
  'android.permission.WAKE_LOCK',
  'android.permission.USE_FULL_SCREEN_INTENT',
  'android.permission.RECEIVE_BOOT_COMPLETED',
  'android.permission.SCHEDULE_EXACT_ALARM',
  'android.permission.USE_EXACT_ALARM',
  'android.permission.POST_NOTIFICATIONS',
  'android.permission.VIBRATE',
  'android.permission.ACCESS_NOTIFICATION_POLICY',
];

function ensureUsesPermission(manifest, permissionName) {
  if (!manifest['uses-permission']) {
    manifest['uses-permission'] = [];
  }
  const exists = manifest['uses-permission'].some(
    (item) => item?.$?.['android:name'] === permissionName
  );
  if (!exists) {
    manifest['uses-permission'].push({
      $: { 'android:name': permissionName },
    });
  }
}

function upsertByName(list, entry) {
  const name = entry.$['android:name'];
  const idx = list.findIndex((item) => item?.$?.['android:name'] === name);
  if (idx >= 0) {
    list[idx] = entry;
  } else {
    list.push(entry);
  }
}

function buildKotlinFiles(basePkg) {
  const adhanPkg = `${basePkg}.adhan`;

  const prayerTimeCalculator = `package ${adhanPkg}

import org.json.JSONObject
import java.util.Calendar
import java.util.TimeZone
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.acos
import kotlin.math.asin
import kotlin.math.atan
import kotlin.math.atan2
import kotlin.math.ceil
import kotlin.math.cos
import kotlin.math.floor
import kotlin.math.roundToLong
import kotlin.math.sin
import kotlin.math.tan

data class PrayerAdjustmentSpec(
  val mode: String = "auto",
  val offsetMinutes: Int = 0,
  val fixedHour: Int = 0,
  val fixedMinute: Int = 0
)

data class AdhanScheduleConfig(
  val latitude: Double,
  val longitude: Double,
  val city: String,
  val calculationMethod: String,
  val madhab: String,
  val muezzinId: String,
  val overrideSilent: Boolean,
  val fajrFadeIn: Boolean = true,
  val autoSilentEnabled: Boolean = false,
  val autoSilentDelayMin: Int = 10,
  val autoSilentDurationMin: Int = 20,
  val prayerAlerts: Map<String, String>,
  val prayerAdjustments: Map<String, PrayerAdjustmentSpec>
) {
  companion object {
    val FARD_KEYS = listOf("fajr", "dhuhr", "asr", "maghrib", "isha")

    fun fromJson(json: String): AdhanScheduleConfig {
      val obj = JSONObject(json)
      val alertsObj = obj.optJSONObject("prayerAlerts")
      val alertsMap = mutableMapOf<String, String>()
      for (k in FARD_KEYS) {
        alertsMap[k] = alertsObj?.optString(k, "adhan") ?: "adhan"
      }

      val adjObj = obj.optJSONObject("prayerAdjustments")
      val adjMap = mutableMapOf<String, PrayerAdjustmentSpec>()
      for (k in FARD_KEYS) {
        val item = adjObj?.optJSONObject(k)
        adjMap[k] = if (item != null) {
          PrayerAdjustmentSpec(
            mode = item.optString("mode", "auto"),
            offsetMinutes = item.optInt("offsetMinutes", 0),
            fixedHour = item.optInt("fixedHour", 0),
            fixedMinute = item.optInt("fixedMinute", 0)
          )
        } else {
          PrayerAdjustmentSpec()
        }
      }

      return AdhanScheduleConfig(
        latitude = obj.optDouble("latitude", 23.8103),
        longitude = obj.optDouble("longitude", 90.4125),
        city = obj.optString("city", ""),
        calculationMethod = obj.optString("calculationMethod", "Karachi"),
        madhab = obj.optString("madhab", "hanafi"),
        muezzinId = obj.optString("muezzinId", "makkah"),
        overrideSilent = obj.optBoolean("overrideSilent", true),
        fajrFadeIn = obj.optBoolean("fajrFadeIn", true),
        autoSilentEnabled = obj.optBoolean("autoSilentEnabled", false),
        autoSilentDelayMin = obj.optInt("autoSilentDelayMin", 10).coerceIn(1, 60),
        autoSilentDurationMin = obj.optInt("autoSilentDurationMin", 20).coerceIn(5, 120),
        prayerAlerts = alertsMap,
        prayerAdjustments = adjMap
      )
    }
  }
}

/**
 * Pure Kotlin astronomical prayer time calculator matching the adhan library
 * for all 11 calculation methods and Hanafi / Shafi'i Asr schools.
 * Enables infinite self-chaining Adhan alarms without ever needing to reopen the app.
 */
object PrayerTimeCalculator {
  private data class MethodParams(
    val fajrAngle: Double,
    val ishaAngle: Double,
    val ishaIntervalMin: Int = 0,
    val maghribAngle: Double? = null,
    val dhuhrAdjMin: Int = 0,
    val asrAdjMin: Int = 0,
    val maghribAdjMin: Int = 0,
    val roundUp: Boolean = false
  )

  private fun paramsFor(method: String): MethodParams {
    return when (method) {
      "Karachi" -> MethodParams(18.0, 18.0, dhuhrAdjMin = 1)
      "Egyptian" -> MethodParams(19.5, 17.5, dhuhrAdjMin = 1)
      "UmmAlQura" -> MethodParams(18.5, 0.0, ishaIntervalMin = 90)
      "Dubai" -> MethodParams(18.2, 18.2, dhuhrAdjMin = 3, asrAdjMin = 3, maghribAdjMin = 3)
      "NorthAmerica" -> MethodParams(15.0, 15.0, dhuhrAdjMin = 1)
      "Kuwait" -> MethodParams(18.0, 17.5)
      "Qatar" -> MethodParams(18.0, 0.0, ishaIntervalMin = 90)
      "Singapore" -> MethodParams(20.0, 18.0, dhuhrAdjMin = 1, roundUp = true)
      "Tehran" -> MethodParams(17.7, 14.0, maghribAngle = 4.5)
      "Turkey" -> MethodParams(18.0, 17.0, dhuhrAdjMin = 5, asrAdjMin = 4, maghribAdjMin = 7)
      "MuslimWorldLeague" -> MethodParams(18.0, 17.0, dhuhrAdjMin = 1)
      else -> MethodParams(18.0, 17.0, dhuhrAdjMin = 1)
    }
  }

  private fun degToRad(deg: Double): Double = deg * PI / 180.0
  private fun sinDeg(deg: Double): Double = sin(degToRad(deg))
  private fun cosDeg(deg: Double): Double = cos(degToRad(deg))
  private fun tanDeg(deg: Double): Double = tan(degToRad(deg))

  private fun normalizeDeg(angle: Double): Double {
    var a = angle % 360.0
    if (a < 0.0) a += 360.0
    return a
  }

  private fun normalizeHours(hours: Double): Double {
    var h = hours % 24.0
    if (h < 0.0) h += 24.0
    return h
  }

  private fun julianDayAtUtcMidnight(year: Int, month1Based: Int, day: Int): Double {
    val y = if (month1Based <= 2) year - 1 else year
    val m = if (month1Based <= 2) month1Based + 12 else month1Based
    val a = floor(y / 100.0)
    val b = 2.0 - a + floor(a / 4.0)
    return floor(365.25 * (y + 4716)) + floor(30.6001 * (m + 1)) + day + b - 1524.5
  }

  private data class SolarCoords(val declDeg: Double, val eqTimeHours: Double)

  private fun solarCoords(jd: Double): SolarCoords {
    val d = jd - 2451545.0
    val g = normalizeDeg(357.529 + 0.98560028 * d)
    val q = normalizeDeg(280.459 + 0.98564736 * d)
    val l = normalizeDeg(q + 1.915 * sinDeg(g) + 0.020 * sinDeg(2.0 * g))
    val e = 23.439 - 0.00000036 * d
    val raHours = normalizeHours(atan2(cosDeg(e) * sinDeg(l), cosDeg(l)) * 180.0 / PI / 15.0)
    val declDeg = asin(sinDeg(e) * sinDeg(l)) * 180.0 / PI
    var eqTime = q / 15.0 - raHours
    while (eqTime > 12.0) eqTime -= 24.0
    while (eqTime < -12.0) eqTime += 24.0
    return SolarCoords(declDeg, eqTime)
  }

  private fun hourAngleHours(latDeg: Double, declDeg: Double, altDeg: Double): Double? {
    val denom = cosDeg(latDeg) * cosDeg(declDeg)
    if (abs(denom) < 1e-10) return null
    val cosH = (sinDeg(altDeg) - sinDeg(latDeg) * sinDeg(declDeg)) / denom
    if (cosH < -1.0 || cosH > 1.0) return null
    return acos(cosH) * 180.0 / PI / 15.0
  }

  private fun computeTransitUtc(jd0: Double, approxUtcHours: Double, lonDeg: Double): Double {
    val sc = solarCoords(jd0 + approxUtcHours / 24.0)
    return 12.0 - sc.eqTimeHours - lonDeg / 15.0
  }

  private fun computeAngleTimeUtc(
    jd0: Double,
    approxUtcHours: Double,
    latDeg: Double,
    lonDeg: Double,
    altDeg: Double,
    afterTransit: Boolean
  ): Double? {
    val sc = solarCoords(jd0 + approxUtcHours / 24.0)
    val transit = 12.0 - sc.eqTimeHours - lonDeg / 15.0
    val h = hourAngleHours(latDeg, sc.declDeg, altDeg) ?: return null
    return if (afterTransit) transit + h else transit - h
  }

  private fun roundToMinuteMs(ms: Long, roundUp: Boolean): Long {
    return if (roundUp) {
      ceil(ms / 60_000.0).toLong() * 60_000L
    } else {
      (ms / 60_000.0).roundToLong() * 60_000L
    }
  }

  private fun applyAdjustment(
    baseMs: Long,
    year: Int,
    month1Based: Int,
    day: Int,
    adj: PrayerAdjustmentSpec?
  ): Long {
    if (adj == null || adj.mode == "auto") return baseMs
    if (adj.mode == "offset") {
      val clamped = adj.offsetMinutes.coerceIn(-60, 90)
      return baseMs + clamped * 60_000L
    }
    if (adj.mode == "fixed") {
      val cal = Calendar.getInstance()
      cal.set(Calendar.YEAR, year)
      cal.set(Calendar.MONTH, month1Based - 1)
      cal.set(Calendar.DAY_OF_MONTH, day)
      cal.set(Calendar.HOUR_OF_DAY, adj.fixedHour.coerceIn(0, 23))
      cal.set(Calendar.MINUTE, adj.fixedMinute.coerceIn(0, 59))
      cal.set(Calendar.SECOND, 0)
      cal.set(Calendar.MILLISECOND, 0)
      return cal.timeInMillis
    }
    return baseMs
  }

  /**
   * Returns epoch ms for fajr, dhuhr, asr, maghrib, isha on the given local calendar date.
   */
  fun computeForDate(
    year: Int,
    month1Based: Int,
    day: Int,
    config: AdhanScheduleConfig
  ): Map<String, Long> {
    val lat = config.latitude
    val lon = config.longitude
    val p = paramsFor(config.calculationMethod)
    val shadowFactor = if (config.madhab == "hanafi") 2.0 else 1.0

    val jd0 = julianDayAtUtcMidnight(year, month1Based, day)
    val approxNoon = 12.0 - lon / 15.0

    // Two-pass refinement for sub-minute accuracy across all latitudes & seasons
    var transit = computeTransitUtc(jd0, approxNoon, lon)
    transit = computeTransitUtc(jd0, transit, lon)

    val sunsetAlt = -0.8333
    val sunriseApprox = computeAngleTimeUtc(jd0, transit - 6.0, lat, lon, sunsetAlt, false) ?: (transit - 6.0)
    val sunsetApprox = computeAngleTimeUtc(jd0, transit + 6.0, lat, lon, sunsetAlt, true) ?: (transit + 6.0)
    val sunrise = computeAngleTimeUtc(jd0, sunriseApprox, lat, lon, sunsetAlt, false) ?: sunriseApprox
    val sunset = computeAngleTimeUtc(jd0, sunsetApprox, lat, lon, sunsetAlt, true) ?: sunsetApprox

    val nightDuration = ((sunrise + 24.0) - sunset).coerceAtLeast(1.0)

    val safeFajr = sunrise - 0.5 * nightDuration
    var fajr = computeAngleTimeUtc(jd0, sunrise - 1.5, lat, lon, -p.fajrAngle, false)
    if (fajr != null) {
      fajr = computeAngleTimeUtc(jd0, fajr, lat, lon, -p.fajrAngle, false) ?: fajr
    }
    if (fajr == null || safeFajr > fajr) {
      fajr = safeFajr
    }

    val maghribAlt = p.maghribAngle?.let { -it } ?: sunsetAlt
    val maghrib = computeAngleTimeUtc(jd0, sunset, lat, lon, maghribAlt, true) ?: sunset

    val asrSc1 = solarCoords(jd0 + (transit + 3.0) / 24.0)
    val asrAlt1 = atan(1.0 / (shadowFactor + tanDeg(abs(lat - asrSc1.declDeg)))) * 180.0 / PI
    val asrApprox = computeAngleTimeUtc(jd0, transit + 3.0, lat, lon, asrAlt1, true) ?: (transit + 3.5)
    val asrSc2 = solarCoords(jd0 + asrApprox / 24.0)
    val asrAlt2 = atan(1.0 / (shadowFactor + tanDeg(abs(lat - asrSc2.declDeg)))) * 180.0 / PI
    val asr = computeAngleTimeUtc(jd0, asrApprox, lat, lon, asrAlt2, true) ?: asrApprox

    val safeIsha = sunset + 0.5 * nightDuration
    val isha = if (p.ishaIntervalMin > 0) {
      maghrib + p.ishaIntervalMin / 60.0
    } else {
      val i1 = computeAngleTimeUtc(jd0, sunset + 1.5, lat, lon, -p.ishaAngle, true)
      val refined = if (i1 != null) {
        computeAngleTimeUtc(jd0, i1, lat, lon, -p.ishaAngle, true) ?: i1
      } else {
        null
      }
      if (refined == null || safeIsha < refined) safeIsha else refined
    }

    val utcCal = Calendar.getInstance(TimeZone.getTimeZone("UTC"))
    utcCal.set(Calendar.YEAR, year)
    utcCal.set(Calendar.MONTH, month1Based - 1)
    utcCal.set(Calendar.DAY_OF_MONTH, day)
    utcCal.set(Calendar.HOUR_OF_DAY, 0)
    utcCal.set(Calendar.MINUTE, 0)
    utcCal.set(Calendar.SECOND, 0)
    utcCal.set(Calendar.MILLISECOND, 0)
    val utcMidnightMs = utcCal.timeInMillis

    fun toMs(utcHours: Double, methodAdjMin: Int, key: String): Long {
      val rawMs = utcMidnightMs + ((utcHours * 3600.0 + methodAdjMin * 60.0) * 1000.0).toLong()
      val rounded = roundToMinuteMs(rawMs, p.roundUp)
      return applyAdjustment(rounded, year, month1Based, day, config.prayerAdjustments[key])
    }

    return mapOf(
      "fajr" to toMs(fajr, 0, "fajr"),
      "dhuhr" to toMs(transit, p.dhuhrAdjMin, "dhuhr"),
      "asr" to toMs(asr, p.asrAdjMin, "asr"),
      "maghrib" to toMs(maghrib, p.maghribAdjMin, "maghrib"),
      "isha" to toMs(isha, 0, "isha")
    )
  }
}
`;

  const adhanAlarmStore = `package ${adhanPkg}

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import org.json.JSONArray
import org.json.JSONObject
import java.util.Calendar

data class ScheduledAdhanAlarm(
  val id: Int,
  val triggerAtMs: Long,
  val prayerKey: String,
  val prayerLabel: String,
  val prayerArabic: String,
  val muezzinId: String,
  val city: String,
  val body: String,
  val overrideSilent: Boolean
) {
  fun toJson(): JSONObject = JSONObject().apply {
    put("id", id)
    put("triggerAtMs", triggerAtMs)
    put("prayerKey", prayerKey)
    put("prayerLabel", prayerLabel)
    put("prayerArabic", prayerArabic)
    put("muezzinId", muezzinId)
    put("city", city)
    put("body", body)
    put("overrideSilent", overrideSilent)
  }

  companion object {
    fun fromJson(obj: JSONObject, defaultOverrideSilent: Boolean = true): ScheduledAdhanAlarm {
      return ScheduledAdhanAlarm(
        id = obj.optInt("id", 0),
        triggerAtMs = obj.optLong("triggerAtMs", 0L),
        prayerKey = obj.optString("prayerKey", "fajr"),
        prayerLabel = obj.optString("prayerLabel", "Salah"),
        prayerArabic = obj.optString("prayerArabic", "الصلاة"),
        muezzinId = obj.optString("muezzinId", "makkah"),
        city = obj.optString("city", ""),
        body = obj.optString("body", "Hayya ‘alas-Salah — Come to prayer."),
        overrideSilent = obj.optBoolean("overrideSilent", defaultOverrideSilent)
      )
    }
  }
}

object AdhanAlarmStore {
  private const val PREFS_NAME = "salah_adhan_alarms_v1"
  private const val KEY_ALARMS = "alarms_json"
  const val KEY_OVERRIDE_SILENT = "override_silent"
  private const val KEY_CONFIG_JSON = "schedule_config_json"
  private const val KEY_LAST_TRIGGER_LOG = "last_trigger_log"
  const val KEY_PREV_RINGER_MODE = "prev_ringer_mode"
  const val KEY_AUTO_SILENT_ACTIVE = "auto_silent_active"
  const val KEY_AUTO_SILENT_END_MS = "auto_silent_end_ms"
  const val KEY_SAVED_ALARM_VOL = "saved_alarm_vol"

  private const val ROLLING_ID_START = 2000
  private const val ROLLING_ID_END = 2020
  private const val SILENT_START_ID_BASE = 2100
  private const val SILENT_START_ID_END = 2115
  private const val SILENT_END_ID_BASE = 2200
  private const val SILENT_END_ID_END = 2215
  private const val SILENT_ACTIVE_END_ID = 2299
  private const val WIDGET_REFRESH_ID_BASE = 2300
  private const val WIDGET_REFRESH_ID_END = 2315
  const val CHAIN_REQUEST_CODE = 2099
  const val TEST_REQUEST_CODE = 99101

  const val ACTION_TRIGGER_ADHAN = "${adhanPkg}.ACTION_TRIGGER_ADHAN"
  const val ACTION_RESCHEDULE_CHAIN = "${adhanPkg}.ACTION_RESCHEDULE_CHAIN"
  const val ACTION_AUTO_SILENT_START = "${adhanPkg}.ACTION_AUTO_SILENT_START"
  const val ACTION_AUTO_SILENT_END = "${adhanPkg}.ACTION_AUTO_SILENT_END"
  const val ACTION_STOP_ADHAN_BROADCAST = "${adhanPkg}.ACTION_STOP_ADHAN_BROADCAST"
  const val ACTION_REFRESH_WIDGET = "${adhanPkg}.ACTION_REFRESH_WIDGET"

  const val EXTRA_ALARM_ID = "alarmId"
  const val EXTRA_PRAYER_KEY = "prayerKey"
  const val EXTRA_PRAYER_LABEL = "prayerLabel"
  const val EXTRA_PRAYER_ARABIC = "prayerArabic"
  const val EXTRA_MUEZZIN_ID = "muezzinId"
  const val EXTRA_CITY = "city"
  const val EXTRA_BODY = "body"
  const val EXTRA_OVERRIDE_SILENT = "overrideSilent"
  const val EXTRA_FAJR_FADE_IN = "fajrFadeIn"
  const val EXTRA_IS_TEST = "isTest"
  const val EXTRA_SILENT_DURATION_MIN = "silentDurationMin"

  fun getSavedConfig(context: Context): AdhanScheduleConfig? {
    val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
    val raw = prefs.getString(KEY_CONFIG_JSON, null) ?: return null
    return try {
      AdhanScheduleConfig.fromJson(raw)
    } catch (_: Exception) {
      null
    }
  }

  fun recordTriggerLog(context: Context, message: String) {
    try {
      val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
      prefs.edit().putString(KEY_LAST_TRIGGER_LOG, "\${System.currentTimeMillis()}|$message").apply()
    } catch (_: Exception) {
    }
  }

  fun getLastTriggerLog(context: Context): String {
    return try {
      val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
      prefs.getString(KEY_LAST_TRIGGER_LOG, "") ?: ""
    } catch (_: Exception) {
      ""
    }
  }

  private val PRAYER_LABELS = mapOf(
    "fajr" to ("Fajr" to "الفجر"),
    "dhuhr" to ("Dhuhr" to "الظهر"),
    "asr" to ("Asr" to "العصر"),
    "maghrib" to ("Maghrib" to "المغرب"),
    "isha" to ("Isha" to "العشاء")
  )

  private val PRAYER_BODIES = mapOf(
    "fajr" to "As-salatu khayrun minan-nawm — Prayer is better than sleep.",
    "dhuhr" to "Hayya ‘alas-Salah — Come to prayer.",
    "asr" to "Hayya ‘alal-Falah — Come to success.",
    "maghrib" to "Allahu Akbar — Time to pray Maghrib.",
    "isha" to "Allahu Akbar — Time to pray Isha."
  )

  fun canScheduleExactAlarms(context: Context): Boolean {
    val am = context.getSystemService(Context.ALARM_SERVICE) as? AlarmManager ?: return false
    return Build.VERSION.SDK_INT < Build.VERSION_CODES.S || am.canScheduleExactAlarms()
  }

  private fun buildAlarmPendingIntent(
    context: Context,
    alarm: ScheduledAdhanAlarm,
    isTest: Boolean,
    fajrFadeIn: Boolean = true
  ): PendingIntent {
    val intent = Intent(context, AdhanAlarmReceiver::class.java).apply {
      action = ACTION_TRIGGER_ADHAN
      putExtra(EXTRA_ALARM_ID, alarm.id)
      putExtra(EXTRA_PRAYER_KEY, alarm.prayerKey)
      putExtra(EXTRA_PRAYER_LABEL, alarm.prayerLabel)
      putExtra(EXTRA_PRAYER_ARABIC, alarm.prayerArabic)
      putExtra(EXTRA_MUEZZIN_ID, alarm.muezzinId)
      putExtra(EXTRA_CITY, alarm.city)
      putExtra(EXTRA_BODY, alarm.body)
      putExtra(EXTRA_OVERRIDE_SILENT, alarm.overrideSilent)
      putExtra(EXTRA_FAJR_FADE_IN, fajrFadeIn)
      putExtra(EXTRA_IS_TEST, isTest)
    }
    return PendingIntent.getBroadcast(
      context,
      alarm.id,
      intent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )
  }

  private fun buildShowPendingIntent(context: Context, requestCode: Int): PendingIntent {
    val launchIntent = context.packageManager.getLaunchIntentForPackage(context.packageName)
      ?: Intent(context, AdhanAlertActivity::class.java)
    launchIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
    return PendingIntent.getActivity(
      context,
      requestCode + 50000,
      launchIntent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )
  }

  private fun cancelRequestCode(context: Context, requestCode: Int, actionName: String = ACTION_TRIGGER_ADHAN) {
    val am = context.getSystemService(Context.ALARM_SERVICE) as? AlarmManager ?: return
    val intent = Intent(context, AdhanAlarmReceiver::class.java).apply {
      action = actionName
    }
    val pi = PendingIntent.getBroadcast(
      context,
      requestCode,
      intent,
      PendingIntent.FLAG_NO_CREATE or PendingIntent.FLAG_IMMUTABLE
    )
    if (pi != null) {
      am.cancel(pi)
      pi.cancel()
    }
  }

  private fun registerAlarm(
    context: Context,
    alarm: ScheduledAdhanAlarm,
    isTest: Boolean,
    fajrFadeIn: Boolean = true
  ): Boolean {
    val am = context.getSystemService(Context.ALARM_SERVICE) as? AlarmManager ?: return false
    val triggerAt = alarm.triggerAtMs
    if (triggerAt <= System.currentTimeMillis() + 500L) return false

    val alarmPi = buildAlarmPendingIntent(context, alarm, isTest, fajrFadeIn)
    val showPi = buildShowPendingIntent(context, alarm.id)
    val exactAllowed = canScheduleExactAlarms(context)

    return try {
      if (exactAllowed) {
        val info = AlarmManager.AlarmClockInfo(triggerAt, showPi)
        am.setAlarmClock(info, alarmPi)
      } else {
        am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAt, alarmPi)
      }
      true
    } catch (_: SecurityException) {
      try {
        am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAt, alarmPi)
        true
      } catch (_: Exception) {
        false
      }
    } catch (_: Exception) {
      false
    }
  }

  private fun scheduleSimpleReceiverAlarm(
    context: Context,
    requestCode: Int,
    actionName: String,
    triggerAtMs: Long,
    silentDurationMin: Int? = null
  ) {
    val am = context.getSystemService(Context.ALARM_SERVICE) as? AlarmManager ?: return
    if (triggerAtMs <= System.currentTimeMillis() + 1000L) return
    val intent = Intent(context, AdhanAlarmReceiver::class.java).apply {
      action = actionName
      if (silentDurationMin != null) {
        putExtra(EXTRA_SILENT_DURATION_MIN, silentDurationMin)
      }
    }
    val pi = PendingIntent.getBroadcast(
      context,
      requestCode,
      intent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )
    try {
      if (canScheduleExactAlarms(context)) {
        am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMs, pi)
      } else {
        am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMs, pi)
      }
    } catch (_: Exception) {
      try {
        am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMs, pi)
      } catch (_: Exception) {
      }
    }
  }

  /**
   * Registers a silent daily 00:05 AM safety-net alarm so the infinite chain always keeps running
   * even if all prayers are disabled for a day or an alarm is skipped.
   */
  private fun scheduleDailyChainAlarm(context: Context) {
    val am = context.getSystemService(Context.ALARM_SERVICE) as? AlarmManager ?: return
    cancelRequestCode(context, CHAIN_REQUEST_CODE, ACTION_RESCHEDULE_CHAIN)

    val cal = Calendar.getInstance()
    cal.add(Calendar.DAY_OF_YEAR, 1)
    cal.set(Calendar.HOUR_OF_DAY, 0)
    cal.set(Calendar.MINUTE, 5)
    cal.set(Calendar.SECOND, 0)
    cal.set(Calendar.MILLISECOND, 0)

    val intent = Intent(context, AdhanAlarmReceiver::class.java).apply {
      action = ACTION_RESCHEDULE_CHAIN
    }
    val pi = PendingIntent.getBroadcast(
      context,
      CHAIN_REQUEST_CODE,
      intent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )

    try {
      am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, cal.timeInMillis, pi)
    } catch (_: Exception) {
    }
  }

  /**
   * Persists calculation configuration and schedules the rolling window infinitely.
   */
  fun saveConfigAndSchedule(context: Context, configJson: String): Int {
    val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
    prefs.edit().putString(KEY_CONFIG_JSON, configJson).apply()
    return scheduleUpcomingFromConfig(context)
  }

  /**
   * Computes fresh prayer times for today + next 2 days directly in Kotlin, registers every
   * upcoming 'adhan' prayer as an exact AlarmClock, and sets the daily 00:05 AM chain alarm.
   * This runs forever without ever reopening the app.
   */
  fun scheduleUpcomingFromConfig(context: Context): Int {
    val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
    val rawConfig = prefs.getString(KEY_CONFIG_JSON, null) ?: return 0

    val config = try {
      AdhanScheduleConfig.fromJson(rawConfig)
    } catch (_: Exception) {
      return 0
    }

    // Cancel old rolling slots, auto-silent slots, widget refresh slots, and any legacy static alarms
    for (id in ROLLING_ID_START..ROLLING_ID_END) {
      cancelRequestCode(context, id)
    }
    for (id in SILENT_START_ID_BASE..SILENT_START_ID_END) {
      cancelRequestCode(context, id, ACTION_AUTO_SILENT_START)
    }
    for (id in SILENT_END_ID_BASE..SILENT_END_ID_END) {
      cancelRequestCode(context, id, ACTION_AUTO_SILENT_END)
    }
    for (id in WIDGET_REFRESH_ID_BASE..WIDGET_REFRESH_ID_END) {
      cancelRequestCode(context, id, ACTION_REFRESH_WIDGET)
    }
    clearLegacyAlarms(context)

    val nowMs = System.currentTimeMillis()
    // Preserve any in-progress cross-midnight auto-silent restore alarm unless disabled or expired
    val isSilentActive = prefs.getBoolean(KEY_AUTO_SILENT_ACTIVE, false)
    if (isSilentActive) {
      val savedEndMs = prefs.getLong(KEY_AUTO_SILENT_END_MS, 0L)
      if (!config.autoSilentEnabled || savedEndMs <= nowMs + 1000L) {
        cancelRequestCode(context, SILENT_ACTIVE_END_ID, ACTION_AUTO_SILENT_END)
        applyAutoSilentEnd(context)
      } else {
        scheduleSimpleReceiverAlarm(context, SILENT_ACTIVE_END_ID, ACTION_AUTO_SILENT_END, savedEndMs)
      }
    } else if (!config.autoSilentEnabled) {
      cancelRequestCode(context, SILENT_ACTIVE_END_ID, ACTION_AUTO_SILENT_END)
    }

    var count = 0
    var slotId = ROLLING_ID_START
    var silentStartId = SILENT_START_ID_BASE
    var silentEndId = SILENT_END_ID_BASE
    var widgetRefreshId = WIDGET_REFRESH_ID_BASE

    for (dayOffset in 0..2) {
      val cal = Calendar.getInstance()
      cal.add(Calendar.DAY_OF_YEAR, dayOffset)
      val year = cal.get(Calendar.YEAR)
      val month1Based = cal.get(Calendar.MONTH) + 1
      val day = cal.get(Calendar.DAY_OF_MONTH)
      val isFriday = cal.get(Calendar.DAY_OF_WEEK) == Calendar.FRIDAY

      val times = PrayerTimeCalculator.computeForDate(year, month1Based, day, config)
      for (prayerKey in AdhanScheduleConfig.FARD_KEYS) {
        val alertMode = config.prayerAlerts[prayerKey] ?: "adhan"
        val triggerAt = times[prayerKey] ?: continue

        if (alertMode == "adhan" && triggerAt > nowMs + 1000L && slotId <= ROLLING_ID_END) {
          val (label, arabic) = if (isFriday && prayerKey == "dhuhr") {
            "Jumu‘ah" to "الجمعة"
          } else {
            PRAYER_LABELS[prayerKey] ?: ("Salah" to "الصلاة")
          }
          val body = PRAYER_BODIES[prayerKey] ?: "Hayya ‘alas-Salah — Come to prayer."

          val alarm = ScheduledAdhanAlarm(
            id = slotId++,
            triggerAtMs = triggerAt,
            prayerKey = prayerKey,
            prayerLabel = label,
            prayerArabic = arabic,
            muezzinId = config.muezzinId,
            city = config.city,
            body = body,
            overrideSilent = config.overrideSilent
          )
          if (registerAlarm(context, alarm, false, config.fajrFadeIn)) {
            count++
          }
        } else if (dayOffset <= 1 && triggerAt > nowMs + 1000L && widgetRefreshId <= WIDGET_REFRESH_ID_END) {
          scheduleSimpleReceiverAlarm(
            context,
            widgetRefreshId++,
            ACTION_REFRESH_WIDGET,
            triggerAt + 2000L
          )
        }

        // Schedule Masjid Auto-Silent window when enabled in Settings
        if (config.autoSilentEnabled && alertMode != "silent") {
          val silentStartMs = triggerAt + config.autoSilentDelayMin * 60_000L
          val silentEndMs = silentStartMs + config.autoSilentDurationMin * 60_000L
          if (silentStartMs > nowMs + 1000L && silentStartId <= SILENT_START_ID_END) {
            scheduleSimpleReceiverAlarm(
              context,
              silentStartId++,
              ACTION_AUTO_SILENT_START,
              silentStartMs,
              config.autoSilentDurationMin
            )
          }
          if (silentEndMs > nowMs + 1000L && silentEndId <= SILENT_END_ID_END) {
            scheduleSimpleReceiverAlarm(context, silentEndId++, ACTION_AUTO_SILENT_END, silentEndMs)
          }
        }
      }
    }

    // Always re-arm the silent 00:05 AM chain refresher and refresh Android Home Screen Widgets
    scheduleDailyChainAlarm(context)
    try {
      SalahPrayerWidgetProvider.updateAllWidgets(context)
    } catch (_: Exception) {
    }
    return count
  }

  private fun clearLegacyAlarms(context: Context) {
    val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
    val oldJson = prefs.getString(KEY_ALARMS, null) ?: return
    try {
      val oldArr = JSONArray(oldJson)
      for (i in 0 until oldArr.length()) {
        val id = oldArr.optJSONObject(i)?.optInt("id", -1) ?: -1
        if (id >= 0) {
          cancelRequestCode(context, id)
        }
      }
    } catch (_: Exception) {
    }
    prefs.edit().remove(KEY_ALARMS).apply()
  }

  fun parseAlarmsJson(alarmsJson: String, defaultOverrideSilent: Boolean): List<ScheduledAdhanAlarm> {
    val result = mutableListOf<ScheduledAdhanAlarm>()
    val arr = JSONArray(alarmsJson)
    for (i in 0 until arr.length()) {
      val obj = arr.optJSONObject(i) ?: continue
      val alarm = ScheduledAdhanAlarm.fromJson(obj, defaultOverrideSilent)
      if (alarm.triggerAtMs > 0L) {
        result.add(alarm)
      }
    }
    return result
  }

  fun scheduleAll(context: Context, alarms: List<ScheduledAdhanAlarm>, overrideSilent: Boolean): Int {
    clearLegacyAlarms(context)
    val futureArr = JSONArray()
    var count = 0
    val now = System.currentTimeMillis()
    for (alarm in alarms) {
      if (alarm.triggerAtMs <= now + 1000L) continue
      val normalized = alarm.copy(overrideSilent = overrideSilent)
      if (registerAlarm(context, normalized, false)) {
        futureArr.put(normalized.toJson())
        count++
      }
    }
    val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
    prefs.edit()
      .putString(KEY_ALARMS, futureArr.toString())
      .putBoolean(KEY_OVERRIDE_SILENT, overrideSilent)
      .apply()
    return count
  }

  fun scheduleOneShotTest(context: Context, alarm: ScheduledAdhanAlarm): Boolean {
    cancelRequestCode(context, TEST_REQUEST_CODE)
    val testAlarm = alarm.copy(id = TEST_REQUEST_CODE)
    return registerAlarm(context, testAlarm, true, false)
  }

  fun reschedulePersisted(context: Context): Int {
    val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
    if (!prefs.getString(KEY_CONFIG_JSON, null).isNullOrEmpty()) {
      return scheduleUpcomingFromConfig(context)
    }
    val raw = prefs.getString(KEY_ALARMS, null) ?: return 0
    val overrideSilent = prefs.getBoolean(KEY_OVERRIDE_SILENT, true)
    return try {
      val list = parseAlarmsJson(raw, overrideSilent)
      scheduleAll(context, list, overrideSilent)
    } catch (_: Exception) {
      0
    }
  }

  fun cancelAll(context: Context) {
    for (id in ROLLING_ID_START..ROLLING_ID_END) {
      cancelRequestCode(context, id)
    }
    for (id in SILENT_START_ID_BASE..SILENT_START_ID_END) {
      cancelRequestCode(context, id, ACTION_AUTO_SILENT_START)
    }
    for (id in SILENT_END_ID_BASE..SILENT_END_ID_END) {
      cancelRequestCode(context, id, ACTION_AUTO_SILENT_END)
    }
    for (id in WIDGET_REFRESH_ID_BASE..WIDGET_REFRESH_ID_END) {
      cancelRequestCode(context, id, ACTION_REFRESH_WIDGET)
    }
    cancelRequestCode(context, SILENT_ACTIVE_END_ID, ACTION_AUTO_SILENT_END)
    clearLegacyAlarms(context)
    cancelRequestCode(context, CHAIN_REQUEST_CODE, ACTION_RESCHEDULE_CHAIN)
    cancelRequestCode(context, TEST_REQUEST_CODE)
    applyAutoSilentEnd(context)
    val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
    prefs.edit().remove(KEY_CONFIG_JSON).remove(KEY_ALARMS).apply()
  }

  fun restoreOrphanedAlarmVolume(context: Context) {
    val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
    val saved = prefs.getInt(KEY_SAVED_ALARM_VOL, -1)
    if (saved < 0) return
    try {
      val am = context.getSystemService(Context.AUDIO_SERVICE) as? android.media.AudioManager
      am?.setStreamVolume(android.media.AudioManager.STREAM_ALARM, saved, 0)
    } catch (_: Exception) {
    } finally {
      prefs.edit().remove(KEY_SAVED_ALARM_VOL).apply()
    }
  }

  fun saveAlarmVolumeBackup(context: Context, volume: Int) {
    try {
      val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
      if (prefs.getInt(KEY_SAVED_ALARM_VOL, -1) < 0) {
        prefs.edit().putInt(KEY_SAVED_ALARM_VOL, volume).apply()
      }
    } catch (_: Exception) {
    }
  }

  fun applyAutoSilentStart(context: Context, durationMin: Int = 20) {
    val am = context.getSystemService(Context.AUDIO_SERVICE) as? android.media.AudioManager ?: return
    val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
    val current = am.ringerMode
    if (current == android.media.AudioManager.RINGER_MODE_NORMAL) {
      try {
        am.ringerMode = android.media.AudioManager.RINGER_MODE_VIBRATE
        val endMs = System.currentTimeMillis() + durationMin.coerceIn(5, 120) * 60_000L
        prefs.edit()
          .putInt(KEY_PREV_RINGER_MODE, current)
          .putBoolean(KEY_AUTO_SILENT_ACTIVE, true)
          .putLong(KEY_AUTO_SILENT_END_MS, endMs)
          .apply()
        scheduleSimpleReceiverAlarm(context, SILENT_ACTIVE_END_ID, ACTION_AUTO_SILENT_END, endMs)
      } catch (_: SecurityException) {
      } catch (_: Exception) {
      }
    }
  }

  fun applyAutoSilentEnd(context: Context) {
    val am = context.getSystemService(Context.AUDIO_SERVICE) as? android.media.AudioManager ?: return
    val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
    if (!prefs.getBoolean(KEY_AUTO_SILENT_ACTIVE, false)) return
    val prev = prefs.getInt(KEY_PREV_RINGER_MODE, android.media.AudioManager.RINGER_MODE_NORMAL)
    try {
      am.ringerMode = prev
    } catch (_: SecurityException) {
    } catch (_: Exception) {
    } finally {
      cancelRequestCode(context, SILENT_ACTIVE_END_ID, ACTION_AUTO_SILENT_END)
      prefs.edit()
        .putBoolean(KEY_AUTO_SILENT_ACTIVE, false)
        .remove(KEY_AUTO_SILENT_END_MS)
        .apply()
    }
  }
}
`;

  const adhanAlarmReceiver = `package ${adhanPkg}

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.PowerManager
import androidx.core.content.ContextCompat

class AdhanAlarmReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    // Handle notification Stop Adhan button reliably even when service is not in foreground
    if (intent.action == AdhanAlarmStore.ACTION_STOP_ADHAN_BROADCAST) {
      try {
        context.stopService(Intent(context, AdhanPlaybackService::class.java))
      } catch (_: Exception) {
      }
      try {
        val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as? android.app.NotificationManager
        nm?.cancel(AdhanPlaybackService.NOTIFICATION_ID)
      } catch (_: Exception) {
      }
      try {
        context.sendBroadcast(Intent(AdhanPlaybackService.ACTION_ADHAN_STOPPED).setPackage(context.packageName))
      } catch (_: Exception) {
      }
      AdhanAlarmStore.restoreOrphanedAlarmVolume(context)
      return
    }
    if (intent.action == AdhanAlarmStore.ACTION_REFRESH_WIDGET) {
      try {
        SalahPrayerWidgetProvider.updateAllWidgets(context)
      } catch (_: Exception) {
      }
      return
    }
    // Silent daily chain refresher — computes fresh prayer times forever with no sound
    if (intent.action == AdhanAlarmStore.ACTION_RESCHEDULE_CHAIN) {
      AdhanAlarmStore.scheduleUpcomingFromConfig(context)
      return
    }
    if (intent.action == AdhanAlarmStore.ACTION_AUTO_SILENT_START) {
      val durationMin = intent.getIntExtra(AdhanAlarmStore.EXTRA_SILENT_DURATION_MIN, 20)
      AdhanAlarmStore.applyAutoSilentStart(context, durationMin)
      return
    }
    if (intent.action == AdhanAlarmStore.ACTION_AUTO_SILENT_END) {
      AdhanAlarmStore.applyAutoSilentEnd(context)
      return
    }

    val isTest = intent.getBooleanExtra(AdhanAlarmStore.EXTRA_IS_TEST, false)
    val prayerKey = intent.getStringExtra(AdhanAlarmStore.EXTRA_PRAYER_KEY) ?: "fajr"
    val prayerLabel = intent.getStringExtra(AdhanAlarmStore.EXTRA_PRAYER_LABEL) ?: "Salah"
    val prayerArabic = intent.getStringExtra(AdhanAlarmStore.EXTRA_PRAYER_ARABIC) ?: "الصلاة"
    val city = intent.getStringExtra(AdhanAlarmStore.EXTRA_CITY) ?: ""
    val body = intent.getStringExtra(AdhanAlarmStore.EXTRA_BODY) ?: "Hayya ‘alas-Salah — Come to prayer."
    val overrideSilent = intent.getBooleanExtra(AdhanAlarmStore.EXTRA_OVERRIDE_SILENT, true)
    AdhanAlarmStore.recordTriggerLog(context, "rx:$prayerKey:test=$isTest")
    val pm = context.getSystemService(Context.POWER_SERVICE) as? PowerManager
    val wakeLock = pm?.newWakeLock(
      PowerManager.PARTIAL_WAKE_LOCK,
      "salah:AdhanReceiverWakeLock"
    )
    try {
      wakeLock?.setReferenceCounted(false)
      wakeLock?.acquire(10_000L)
    } catch (_: Exception) {
    }

    val serviceIntent = Intent(context, AdhanPlaybackService::class.java).apply {
      action = AdhanPlaybackService.ACTION_PLAY
      putExtra(AdhanAlarmStore.EXTRA_PRAYER_KEY, prayerKey)
      putExtra(AdhanAlarmStore.EXTRA_PRAYER_LABEL, prayerLabel)
      putExtra(AdhanAlarmStore.EXTRA_PRAYER_ARABIC, prayerArabic)
      putExtra(
        AdhanAlarmStore.EXTRA_MUEZZIN_ID,
        intent.getStringExtra(AdhanAlarmStore.EXTRA_MUEZZIN_ID) ?: "makkah"
      )
      putExtra(AdhanAlarmStore.EXTRA_CITY, city)
      putExtra(AdhanAlarmStore.EXTRA_BODY, body)
      putExtra(AdhanAlarmStore.EXTRA_OVERRIDE_SILENT, overrideSilent)
      putExtra(
        AdhanAlarmStore.EXTRA_FAJR_FADE_IN,
        intent.getBooleanExtra(AdhanAlarmStore.EXTRA_FAJR_FADE_IN, true)
      )
      putExtra(AdhanAlarmStore.EXTRA_IS_TEST, isTest)
    }

    try {
      ContextCompat.startForegroundService(context, serviceIntent)
    } catch (e: Exception) {
      AdhanAlarmStore.recordTriggerLog(context, "fgs_err:\${e.javaClass.simpleName}")
      AdhanPlaybackService.postSoundingFallbackNotification(
        context,
        prayerLabel,
        prayerArabic,
        intent.getStringExtra(AdhanAlarmStore.EXTRA_MUEZZIN_ID) ?: "makkah",
        city,
        body
      )
    } finally {
      try {
        if (wakeLock?.isHeld == true) {
          wakeLock.release()
        }
      } catch (_: Exception) {
      }
    }

    // Self-chain immediately after every real prayer alarm so the next days are always ready forever
    if (!isTest) {
      try {
        AdhanAlarmStore.scheduleUpcomingFromConfig(context)
      } catch (_: Exception) {
      }
    }
  }
}
`;

  const adhanBootReceiver = `package ${adhanPkg}

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

class AdhanBootReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    val action = intent.action ?: return
    if (
      action == Intent.ACTION_BOOT_COMPLETED ||
      action == Intent.ACTION_MY_PACKAGE_REPLACED ||
      action == Intent.ACTION_TIME_CHANGED ||
      action == Intent.ACTION_TIMEZONE_CHANGED ||
      action == Intent.ACTION_DATE_CHANGED ||
      action == "android.app.action.SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED"
    ) {
      AdhanAlarmStore.restoreOrphanedAlarmVolume(context)
      AdhanAlarmStore.reschedulePersisted(context)
    }
  }
}
`;

  const adhanPlaybackService = `package ${adhanPkg}

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.media.AudioAttributes
import android.media.AudioFocusRequest
import android.media.AudioManager
import android.media.MediaPlayer
import android.media.RingtoneManager
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.PowerManager
import android.os.VibrationAttributes
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import androidx.core.app.NotificationCompat
import androidx.core.app.ServiceCompat

class AdhanPlaybackService : Service() {
  companion object {
    const val ACTION_PLAY = "${adhanPkg}.ACTION_PLAY_ADHAN"
    const val ACTION_STOP = "${adhanPkg}.ACTION_STOP_ADHAN"
    const val ACTION_ADHAN_STOPPED = "${adhanPkg}.ACTION_ADHAN_STOPPED"
    const val CHANNEL_ID = "salah-adhan-playback-v2"
    const val FALLBACK_CHANNEL_ID = "salah-adhan-fallback-v1"
    private const val LEGACY_CHANNEL_ID = "salah-adhan-playback-v1"
    const val NOTIFICATION_ID = 4401

    private const val MAX_PLAYBACK_MS = 4 * 60 * 1000L
    private const val VIBRATE_ONLY_DISMISS_MS = 20_000L

    @Volatile
    var isPlaying: Boolean = false
      private set

    @Volatile
    var isActive: Boolean = false
      private set

    fun resolveRawRes(context: Context, muezzinId: String): Pair<Int, String> {
      val normalized = when (muezzinId) {
        "madinah" -> "madinah"
        "alaqsa" -> "alaqsa"
        "alafasy" -> "alafasy"
        else -> "makkah"
      }
      val candidates = listOf(
        "adhan_$normalized",
        "assets_sounds_adhan_$normalized",
        "adhan_makkah",
        "assets_sounds_adhan_makkah"
      )
      for (name in candidates) {
        val id = context.resources.getIdentifier(name, "raw", context.packageName)
        if (id != 0) {
          return id to name
        }
      }
      return 0 to "none"
    }

    fun postSoundingFallbackNotification(
      context: Context,
      prayerLabel: String,
      prayerArabic: String,
      muezzinId: String,
      city: String,
      body: String
    ) {
      try {
        val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager ?: return
        val normalized = when (muezzinId) {
          "madinah" -> "madinah"
          "alaqsa" -> "alaqsa"
          "alafasy" -> "alafasy"
          else -> "makkah"
        }
        var targetChannelId = "adhan-$normalized-v2"
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
          val existing = nm.getNotificationChannel(targetChannelId)
          if (existing == null) {
            targetChannelId = FALLBACK_CHANNEL_ID
            if (nm.getNotificationChannel(FALLBACK_CHANNEL_ID) == null) {
              val (resId, _) = resolveRawRes(context, normalized)
              val soundUri = if (resId != 0) {
                android.net.Uri.parse("android.resource://\${context.packageName}/$resId")
              } else {
                RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM)
                  ?: RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION)
              }
              val attrs = AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_ALARM)
                .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                .build()
              val ch = NotificationChannel(
                FALLBACK_CHANNEL_ID,
                "Adhan Fallback Alerts",
                NotificationManager.IMPORTANCE_HIGH
              ).apply {
                description = "Backup sounding Adhan alerts if foreground playback is blocked."
                setBypassDnd(true)
                enableVibration(true)
                vibrationPattern = longArrayOf(0L, 300L, 200L, 300L)
                lockscreenVisibility = Notification.VISIBILITY_PUBLIC
                if (soundUri != null) {
                  setSound(soundUri, attrs)
                }
              }
              nm.createNotificationChannel(ch)
            }
          }
        }

        val alertIntent = Intent(context, AdhanAlertActivity::class.java).apply {
          addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP)
          putExtra(AdhanAlarmStore.EXTRA_PRAYER_LABEL, prayerLabel)
          putExtra(AdhanAlarmStore.EXTRA_PRAYER_ARABIC, prayerArabic)
          putExtra(AdhanAlarmStore.EXTRA_CITY, city)
          putExtra(AdhanAlarmStore.EXTRA_BODY, body)
          putExtra(AdhanAlarmStore.EXTRA_OVERRIDE_SILENT, true)
        }
        val alertPi = PendingIntent.getActivity(
          context,
          NOTIFICATION_ID + 10,
          alertIntent,
          PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        val launchIntent = (context.packageManager.getLaunchIntentForPackage(context.packageName) ?: alertIntent).apply {
          addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
        }
        val launchPi = PendingIntent.getActivity(
          context,
          NOTIFICATION_ID + 11,
          launchIntent,
          PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        val smallIcon = if (context.applicationInfo.icon != 0) {
          context.applicationInfo.icon
        } else {
          android.R.drawable.ic_lock_idle_alarm
        }
        val fallbackNotif = NotificationCompat.Builder(context, targetChannelId)
          .setSmallIcon(smallIcon)
          .setColor(0xFF064E3B.toInt())
          .setContentTitle("Time for $prayerLabel ($prayerArabic)")
          .setContentText(if (city.isNotEmpty()) "$city • $body" else body)
          .setCategory(NotificationCompat.CATEGORY_ALARM)
          .setPriority(NotificationCompat.PRIORITY_MAX)
          .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
          .setAutoCancel(true)
          .setContentIntent(launchPi)
          .setFullScreenIntent(alertPi, true)
          .build()
        nm.notify(NOTIFICATION_ID, fallbackNotif)
      } catch (_: Exception) {
      }
    }
  }

  private var mediaPlayer: MediaPlayer? = null
  private var wakeLock: PowerManager.WakeLock? = null
  private var audioManager: AudioManager? = null
  private var focusRequest: AudioFocusRequest? = null
  private var savedAlarmVolume: Int? = null
  private val handler = Handler(Looper.getMainLooper())
  private var autoStopRunnable: Runnable? = null
  private var fadeRunnable: Runnable? = null

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    val action = intent?.action ?: ACTION_PLAY
    if (action == ACTION_STOP) {
      stopPlayback()
      stopForegroundCompat()
      stopSelf()
      return START_NOT_STICKY
    }

    val prayerKey = intent?.getStringExtra(AdhanAlarmStore.EXTRA_PRAYER_KEY) ?: "fajr"
    val prayerLabel = intent?.getStringExtra(AdhanAlarmStore.EXTRA_PRAYER_LABEL) ?: "Salah"
    val prayerArabic = intent?.getStringExtra(AdhanAlarmStore.EXTRA_PRAYER_ARABIC) ?: "الصلاة"
    val muezzinId = intent?.getStringExtra(AdhanAlarmStore.EXTRA_MUEZZIN_ID) ?: "makkah"
    val city = intent?.getStringExtra(AdhanAlarmStore.EXTRA_CITY) ?: ""
    val body = intent?.getStringExtra(AdhanAlarmStore.EXTRA_BODY) ?: "Hayya ‘alas-Salah — Come to prayer."
    val overrideSilent = intent?.getBooleanExtra(AdhanAlarmStore.EXTRA_OVERRIDE_SILENT, true) ?: true
    val fajrFadeIn = intent?.getBooleanExtra(AdhanAlarmStore.EXTRA_FAJR_FADE_IN, true) ?: true
    val isTest = intent?.getBooleanExtra(AdhanAlarmStore.EXTRA_IS_TEST, false) ?: false

    audioManager = getSystemService(Context.AUDIO_SERVICE) as? AudioManager
    val ringerMode = audioManager?.ringerMode ?: AudioManager.RINGER_MODE_NORMAL
    val shouldVibrateOnly = !overrideSilent && ringerMode != AudioManager.RINGER_MODE_NORMAL

    ensurePlaybackChannel()
    val alertIntent = buildAlertIntent(prayerLabel, prayerArabic, city, body, overrideSilent)
    val notification = buildNotification(prayerLabel, prayerArabic, city, body, alertIntent, !shouldVibrateOnly)
    isActive = !shouldVibrateOnly
    try {
      startForegroundCompat(notification)
    } catch (e: Exception) {
      isActive = false
      AdhanAlarmStore.recordTriggerLog(this, "sf_err:\${e.javaClass.simpleName}")
      postSoundingFallbackNotification(this, prayerLabel, prayerArabic, muezzinId, city, body)
      stopSelf()
      return START_NOT_STICKY
    }

    acquireWakeLock()
    stopPlayback(resetActive = false)
    clearAutoStop()
    AdhanAlarmStore.restoreOrphanedAlarmVolume(this)

    if (shouldVibrateOnly) {
      isPlaying = false
      isActive = false
      if (ringerMode == AudioManager.RINGER_MODE_VIBRATE) {
        triggerVibration(false)
      }
      scheduleAutoStop(VIBRATE_ONLY_DISMISS_MS)
    } else {
      val km = getSystemService(Context.KEYGUARD_SERVICE) as? android.app.KeyguardManager
      val pm = getSystemService(Context.POWER_SERVICE) as? PowerManager
      val screenLockedOrOff = (km?.isKeyguardLocked == true) || (pm?.isInteractive == false)
      triggerVibration(true)
      val shouldFadeIn = prayerKey == "fajr" && fajrFadeIn
      val started = startAdhanAudio(muezzinId, overrideSilent, shouldFadeIn)
      if (!started) {
        isActive = false
        scheduleAutoStop(VIBRATE_ONLY_DISMISS_MS)
      } else {
        if (screenLockedOrOff || isTest) {
          try {
            startActivity(alertIntent)
          } catch (_: Exception) {
          }
        }
        scheduleAutoStop(MAX_PLAYBACK_MS)
      }
    }

    return START_NOT_STICKY
  }

  private fun ensurePlaybackChannel() {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
    val nm = getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager ?: return
    try {
      nm.deleteNotificationChannel(LEGACY_CHANNEL_ID)
    } catch (_: Exception) {
    }
    val existing = nm.getNotificationChannel(CHANNEL_ID)
    if (existing != null) return

    val channel = NotificationChannel(
      CHANNEL_ID,
      "Adhan Alarm Playback",
      NotificationManager.IMPORTANCE_HIGH
    ).apply {
      description = "Loud full-screen Adhan alarm playback with Stop control."
      setSound(null, null)
      setBypassDnd(true)
      enableVibration(true)
      vibrationPattern = longArrayOf(0L, 300L, 200L, 300L)
      lockscreenVisibility = Notification.VISIBILITY_PUBLIC
    }
    nm.createNotificationChannel(channel)
  }

  private fun buildAlertIntent(
    prayerLabel: String,
    prayerArabic: String,
    city: String,
    body: String,
    overrideSilent: Boolean
  ): Intent {
    return Intent(this, AdhanAlertActivity::class.java).apply {
      addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP)
      putExtra(AdhanAlarmStore.EXTRA_PRAYER_LABEL, prayerLabel)
      putExtra(AdhanAlarmStore.EXTRA_PRAYER_ARABIC, prayerArabic)
      putExtra(AdhanAlarmStore.EXTRA_CITY, city)
      putExtra(AdhanAlarmStore.EXTRA_BODY, body)
      putExtra(AdhanAlarmStore.EXTRA_OVERRIDE_SILENT, overrideSilent)
    }
  }

  private fun buildNotification(
    prayerLabel: String,
    prayerArabic: String,
    city: String,
    body: String,
    alertIntent: Intent,
    useFullScreen: Boolean
  ): Notification {
    val alertPi = PendingIntent.getActivity(
      this,
      NOTIFICATION_ID,
      alertIntent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )

    val stopIntent = Intent(this, AdhanAlarmReceiver::class.java).apply {
      action = AdhanAlarmStore.ACTION_STOP_ADHAN_BROADCAST
    }
    val stopPi = PendingIntent.getBroadcast(
      this,
      NOTIFICATION_ID + 1,
      stopIntent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )

    val smallIcon = if (applicationInfo.icon != 0) {
      applicationInfo.icon
    } else {
      android.R.drawable.ic_lock_idle_alarm
    }

    val contentLine = if (city.isNotEmpty()) "$city • $body" else body

    val contentPi = if (useFullScreen) {
      alertPi
    } else {
      val launchIntent = (packageManager.getLaunchIntentForPackage(packageName) ?: alertIntent).apply {
        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
      }
      PendingIntent.getActivity(
        this,
        NOTIFICATION_ID + 2,
        launchIntent,
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
      )
    }

    val builder = NotificationCompat.Builder(this, CHANNEL_ID)
      .setSmallIcon(smallIcon)
      .setColor(0xFF064E3B.toInt())
      .setContentTitle("Time for $prayerLabel ($prayerArabic)")
      .setContentText(contentLine)
      .setCategory(if (useFullScreen) NotificationCompat.CATEGORY_ALARM else NotificationCompat.CATEGORY_REMINDER)
      .setPriority(NotificationCompat.PRIORITY_MAX)
      .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
      .setOngoing(useFullScreen)
      .setAutoCancel(!useFullScreen)
      .setContentIntent(contentPi)
      .addAction(0, "Stop Adhan", stopPi)
    if (useFullScreen) {
      builder.setFullScreenIntent(alertPi, true)
    }
    return builder.build()
  }

  private fun startForegroundCompat(notification: Notification) {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
      ServiceCompat.startForeground(
        this,
        NOTIFICATION_ID,
        notification,
        ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK
      )
    } else {
      startForeground(NOTIFICATION_ID, notification)
    }
  }

  private fun stopForegroundCompat() {
    ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE)
  }

  private fun acquireWakeLock() {
    try {
      if (wakeLock?.isHeld == true) return
      val pm = getSystemService(Context.POWER_SERVICE) as? PowerManager ?: return
      wakeLock = pm.newWakeLock(
        PowerManager.PARTIAL_WAKE_LOCK,
        "salah:AdhanPlaybackWakeLock"
      ).apply {
        setReferenceCounted(false)
        acquire(5 * 60 * 1000L)
      }
    } catch (_: Exception) {
    }
  }

  private fun releaseWakeLock() {
    try {
      if (wakeLock?.isHeld == true) {
        wakeLock?.release()
      }
    } catch (_: Exception) {
    } finally {
      wakeLock = null
    }
  }

  private val audioFocusListener = AudioManager.OnAudioFocusChangeListener { focusChange ->
    if (
      focusChange == AudioManager.AUDIOFOCUS_LOSS ||
      focusChange == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT
    ) {
      stopSelf()
    }
  }

  private fun requestAlarmAudioFocus(useAlarmUsage: Boolean) {
    val am = audioManager ?: return
    val attrs = AudioAttributes.Builder()
      .setUsage(if (useAlarmUsage) AudioAttributes.USAGE_ALARM else AudioAttributes.USAGE_NOTIFICATION)
      .setContentType(if (useAlarmUsage) AudioAttributes.CONTENT_TYPE_MUSIC else AudioAttributes.CONTENT_TYPE_SONIFICATION)
      .build()

    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      val req = AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT)
        .setAudioAttributes(attrs)
        .setAcceptsDelayedFocusGain(false)
        .setOnAudioFocusChangeListener(audioFocusListener)
        .build()
      focusRequest = req
      try {
        am.requestAudioFocus(req)
      } catch (_: Exception) {
      }
    } else {
      @Suppress("DEPRECATION")
      am.requestAudioFocus(
        audioFocusListener,
        if (useAlarmUsage) AudioManager.STREAM_ALARM else AudioManager.STREAM_NOTIFICATION,
        AudioManager.AUDIOFOCUS_GAIN_TRANSIENT
      )
    }
  }

  private fun abandonAlarmAudioFocus() {
    val am = audioManager ?: return
    try {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        focusRequest?.let { am.abandonAudioFocusRequest(it) }
      } else {
        @Suppress("DEPRECATION")
        am.abandonAudioFocus(audioFocusListener)
      }
    } catch (_: Exception) {
    } finally {
      focusRequest = null
    }
  }

  private fun boostAlarmVolumeIfLow(overrideSilent: Boolean) {
    if (!overrideSilent) return
    val am = audioManager ?: return
    try {
      val current = am.getStreamVolume(AudioManager.STREAM_ALARM)
      val maxVol = am.getStreamMaxVolume(AudioManager.STREAM_ALARM)
      val target = (maxVol * 0.8f).toInt().coerceAtLeast(1)
      if (current < target) {
        savedAlarmVolume = current
        AdhanAlarmStore.saveAlarmVolumeBackup(this, current)
        am.setStreamVolume(AudioManager.STREAM_ALARM, target, 0)
      }
    } catch (_: Exception) {
    }
  }

  private fun restoreAlarmVolume() {
    val prev = savedAlarmVolume
    savedAlarmVolume = null
    if (prev != null) {
      try {
        audioManager?.setStreamVolume(AudioManager.STREAM_ALARM, prev, 0)
      } catch (_: Exception) {
      }
      try {
        getSharedPreferences("salah_adhan_alarms_v1", Context.MODE_PRIVATE)
          .edit()
          .remove(AdhanAlarmStore.KEY_SAVED_ALARM_VOL)
          .apply()
      } catch (_: Exception) {
      }
    } else {
      AdhanAlarmStore.restoreOrphanedAlarmVolume(this)
    }
  }

  private fun startAdhanAudio(
    muezzinId: String,
    overrideSilent: Boolean,
    gentleFadeIn: Boolean
  ): Boolean {
    val (resId, resName) = resolveRawRes(this, muezzinId)

    requestAlarmAudioFocus(overrideSilent)
    boostAlarmVolumeIfLow(overrideSilent)

    return try {
      val attrs = AudioAttributes.Builder()
        .setUsage(if (overrideSilent) AudioAttributes.USAGE_ALARM else AudioAttributes.USAGE_NOTIFICATION)
        .setContentType(if (overrideSilent) AudioAttributes.CONTENT_TYPE_MUSIC else AudioAttributes.CONTENT_TYPE_SONIFICATION)
        .build()

      val player = MediaPlayer()
      player.setAudioAttributes(attrs)
      val resolvedLabel = if (resId != 0) {
        val afd = resources.openRawResourceFd(resId)
        try {
          player.setDataSource(afd.fileDescriptor, afd.startOffset, afd.length)
        } finally {
          afd.close()
        }
        resName
      } else {
        val fallbackUri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM)
          ?: RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION)
        if (fallbackUri == null) {
          player.release()
          AdhanAlarmStore.recordTriggerLog(this, "audio_err:no_source")
          return false
        }
        player.setDataSource(this, fallbackUri)
        "system_alarm"
      }
      player.isLooping = false
      player.setOnCompletionListener {
        stopSelf()
      }
      player.setOnErrorListener { _, _, _ ->
        stopSelf()
        true
      }
      player.prepare()
      if (gentleFadeIn) {
        player.setVolume(0.15f, 0.15f)
      } else {
        player.setVolume(1.0f, 1.0f)
      }
      player.start()
      mediaPlayer = player
      isPlaying = true
      AdhanAlarmStore.recordTriggerLog(
        this,
        "play:$resolvedLabel:fade=$gentleFadeIn:override=$overrideSilent"
      )
      if (gentleFadeIn) {
        startGentleFadeIn(player)
      }
      true
    } catch (e: Exception) {
      AdhanAlarmStore.recordTriggerLog(this, "audio_err:\${e.javaClass.simpleName}")
      stopPlayback()
      false
    }
  }

  private fun startGentleFadeIn(player: MediaPlayer) {
    clearFadeIn()
    var step = 0
    val totalSteps = 30 // 15 seconds total (30 * 500ms)
    val runnable = object : Runnable {
      override fun run() {
        val currentPlayer = mediaPlayer
        if (currentPlayer !== player || !isPlaying) return
        step++
        val vol = (0.15f + (0.85f * step / totalSteps)).coerceAtMost(1.0f)
        try {
          player.setVolume(vol, vol)
        } catch (_: Exception) {
          return
        }
        if (step < totalSteps) {
          handler.postDelayed(this, 500L)
        } else {
          fadeRunnable = null
        }
      }
    }
    fadeRunnable = runnable
    handler.postDelayed(runnable, 500L)
  }

  private fun clearFadeIn() {
    fadeRunnable?.let { handler.removeCallbacks(it) }
    fadeRunnable = null
  }

  private fun triggerVibration(useAlarmUsage: Boolean) {
    try {
      val pattern = longArrayOf(0L, 400L, 250L, 400L)
      val vibrator: Vibrator? = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
        val vm = getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as? VibratorManager
        vm?.defaultVibrator
      } else {
        @Suppress("DEPRECATION")
        getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
      }
      if (vibrator == null || !vibrator.hasVibrator()) return
      if (useAlarmUsage && Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
        val attrs = VibrationAttributes.Builder()
          .setUsage(VibrationAttributes.USAGE_ALARM)
          .build()
        vibrator.vibrate(VibrationEffect.createWaveform(pattern, -1), attrs)
      } else if (useAlarmUsage && Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        val attrs = AudioAttributes.Builder()
          .setUsage(AudioAttributes.USAGE_ALARM)
          .build()
        @Suppress("DEPRECATION")
        vibrator.vibrate(VibrationEffect.createWaveform(pattern, -1), attrs)
      } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        vibrator.vibrate(VibrationEffect.createWaveform(pattern, -1))
      } else {
        @Suppress("DEPRECATION")
        vibrator.vibrate(pattern, -1)
      }
    } catch (_: Exception) {
    }
  }

  private fun scheduleAutoStop(delayMs: Long) {
    clearAutoStop()
    val r = Runnable {
      stopSelf()
    }
    autoStopRunnable = r
    handler.postDelayed(r, delayMs)
  }

  private fun clearAutoStop() {
    autoStopRunnable?.let { handler.removeCallbacks(it) }
    autoStopRunnable = null
  }

  private fun stopPlayback(resetActive: Boolean = true) {
    clearAutoStop()
    clearFadeIn()
    try {
      mediaPlayer?.let { p ->
        if (p.isPlaying) {
          p.stop()
        }
        p.release()
      }
    } catch (_: Exception) {
    } finally {
      mediaPlayer = null
    }
    isPlaying = false
    if (resetActive) {
      isActive = false
    }
    abandonAlarmAudioFocus()
    restoreAlarmVolume()
  }

  override fun onDestroy() {
    stopPlayback()
    releaseWakeLock()
    try {
      val nm = getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager
      nm?.cancel(NOTIFICATION_ID)
    } catch (_: Exception) {
    }
    try {
      sendBroadcast(Intent(ACTION_ADHAN_STOPPED).setPackage(packageName))
    } catch (_: Exception) {
    }
    super.onDestroy()
  }
}
`;

  const adhanAlertActivity = `package ${adhanPkg}

import android.app.Activity
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Build
import android.os.Bundle
import android.util.TypedValue
import android.view.Gravity
import android.view.WindowManager
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView
import androidx.core.content.ContextCompat

class AdhanAlertActivity : Activity() {
  private var arabicTextView: TextView? = null
  private var titleTextView: TextView? = null
  private var subtitleTextView: TextView? = null
  private var screenWakeLock: android.os.PowerManager.WakeLock? = null

  private val stopReceiver = object : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
      if (!isFinishing && !isDestroyed) {
        finish()
      }
    }
  }

  private fun dp(value: Int): Int {
    return TypedValue.applyDimension(
      TypedValue.COMPLEX_UNIT_DIP,
      value.toFloat(),
      resources.displayMetrics
    ).toInt()
  }

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)

    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
      setShowWhenLocked(true)
      setTurnScreenOn(true)
    } else {
      @Suppress("DEPRECATION")
      window.addFlags(
        WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or
          WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON or
          WindowManager.LayoutParams.FLAG_DISMISS_KEYGUARD
      )
    }
    window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)

    try {
      val pm = getSystemService(Context.POWER_SERVICE) as? android.os.PowerManager
      @Suppress("DEPRECATION")
      screenWakeLock = pm?.newWakeLock(
        android.os.PowerManager.SCREEN_BRIGHT_WAKE_LOCK or
          android.os.PowerManager.ACQUIRE_CAUSES_WAKEUP or
          android.os.PowerManager.ON_AFTER_RELEASE,
        "salah:AdhanScreenWakeLock"
      )?.apply {
        setReferenceCounted(false)
        acquire(5_000L)
      }
    } catch (_: Exception) {
    }

    val root = LinearLayout(this).apply {
      orientation = LinearLayout.VERTICAL
      gravity = Gravity.CENTER
      setBackgroundColor(Color.parseColor("#043528"))
      setPadding(dp(28), dp(48), dp(28), dp(48))
    }

    val eyebrow = TextView(this).apply {
      text = "SALAH • ADHAN ALARM"
      setTextColor(Color.parseColor("#F2D67B"))
      setTextSize(TypedValue.COMPLEX_UNIT_SP, 12f)
      typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
      letterSpacing = 0.16f
      gravity = Gravity.CENTER
    }
    root.addView(eyebrow, LinearLayout.LayoutParams(
      LinearLayout.LayoutParams.MATCH_PARENT,
      LinearLayout.LayoutParams.WRAP_CONTENT
    ).apply { bottomMargin = dp(20) })

    val arabicView = TextView(this).apply {
      setTextColor(Color.parseColor("#F2D67B"))
      setTextSize(TypedValue.COMPLEX_UNIT_SP, 40f)
      typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
      gravity = Gravity.CENTER
    }
    arabicTextView = arabicView
    root.addView(arabicView, LinearLayout.LayoutParams(
      LinearLayout.LayoutParams.MATCH_PARENT,
      LinearLayout.LayoutParams.WRAP_CONTENT
    ).apply { bottomMargin = dp(8) })

    val titleView = TextView(this).apply {
      setTextColor(Color.parseColor("#FAF6EE"))
      setTextSize(TypedValue.COMPLEX_UNIT_SP, 30f)
      typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
      gravity = Gravity.CENTER
    }
    titleTextView = titleView
    root.addView(titleView, LinearLayout.LayoutParams(
      LinearLayout.LayoutParams.MATCH_PARENT,
      LinearLayout.LayoutParams.WRAP_CONTENT
    ).apply { bottomMargin = dp(10) })

    val subtitleView = TextView(this).apply {
      setTextColor(Color.parseColor("#D6EFE6"))
      setTextSize(TypedValue.COMPLEX_UNIT_SP, 14f)
      gravity = Gravity.CENTER
    }
    subtitleTextView = subtitleView
    root.addView(subtitleView, LinearLayout.LayoutParams(
      LinearLayout.LayoutParams.MATCH_PARENT,
      LinearLayout.LayoutParams.WRAP_CONTENT
    ).apply { bottomMargin = dp(20) })

    bindIntentData(intent)

    // Dua After Adhan card (আজানের পরের মাসনুন দোয়া)
    val duaBg = GradientDrawable().apply {
      shape = GradientDrawable.RECTANGLE
      cornerRadius = dp(16).toFloat()
      setColor(Color.parseColor("#0A4737"))
      setStroke(dp(1), Color.parseColor("#4DE5C158"))
    }
    val duaCard = LinearLayout(this).apply {
      orientation = LinearLayout.VERTICAL
      background = duaBg
      setPadding(dp(16), dp(14), dp(16), dp(14))
    }
    val duaHeading = TextView(this).apply {
      text = "DUA AFTER ADHAN • আজানের দোয়া"
      setTextColor(Color.parseColor("#F2D67B"))
      setTextSize(TypedValue.COMPLEX_UNIT_SP, 10.5f)
      typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
      letterSpacing = 0.08f
      gravity = Gravity.CENTER
    }
    duaCard.addView(duaHeading, LinearLayout.LayoutParams(
      LinearLayout.LayoutParams.MATCH_PARENT,
      LinearLayout.LayoutParams.WRAP_CONTENT
    ).apply { bottomMargin = dp(8) })

    val duaAr = TextView(this).apply {
      text = "اللَّهُمَّ رَبَّ هَٰذِهِ الدَّعْوَةِ التَّامَّةِ وَالصَّلَاةِ الْقَائِمَةِ، آتِ مُحَمَّدًا الْوَسِيلَةَ وَالْفَضِيلَةَ، وَابْعَثْهُ مَقَامًا مَحْمُودًا الَّذِي وَعَدْتَهُ"
      setTextColor(Color.parseColor("#FAF6EE"))
      setTextSize(TypedValue.COMPLEX_UNIT_SP, 17f)
      gravity = Gravity.CENTER
      setLineSpacing(0f, 1.35f)
    }
    duaCard.addView(duaAr, LinearLayout.LayoutParams(
      LinearLayout.LayoutParams.MATCH_PARENT,
      LinearLayout.LayoutParams.WRAP_CONTENT
    ).apply { bottomMargin = dp(8) })

    val duaEn = TextView(this).apply {
      text = "O Allah, Lord of this perfect call and established prayer, grant Muhammad the Wasilah and excellence, and raise him to the praised station You promised him."
      setTextColor(Color.parseColor("#D6EFE6"))
      setTextSize(TypedValue.COMPLEX_UNIT_SP, 11.5f)
      gravity = Gravity.CENTER
    }
    duaCard.addView(duaEn, LinearLayout.LayoutParams(
      LinearLayout.LayoutParams.MATCH_PARENT,
      LinearLayout.LayoutParams.WRAP_CONTENT
    ).apply { bottomMargin = dp(6) })

    val duaBn = TextView(this).apply {
      text = "হে আল্লাহ! এই পরিপূর্ণ আহ্বান ও প্রতিষ্ঠিত নামাজের প্রভু, হযরত মুহাম্মদ (ﷺ)-কে ওসীলা ও শ্রেষ্ঠত্ব দান করুন এবং তাঁকে প্রশংসিত স্থানে অধিষ্ঠিত করুন যার প্রতিশ্রুতি আপনি তাঁকে দিয়েছেন।"
      setTextColor(Color.parseColor("#F2D67B"))
      setTextSize(TypedValue.COMPLEX_UNIT_SP, 11.5f)
      gravity = Gravity.CENTER
    }
    duaCard.addView(duaBn, LinearLayout.LayoutParams(
      LinearLayout.LayoutParams.MATCH_PARENT,
      LinearLayout.LayoutParams.WRAP_CONTENT
    ))

    root.addView(duaCard, LinearLayout.LayoutParams(
      LinearLayout.LayoutParams.MATCH_PARENT,
      LinearLayout.LayoutParams.WRAP_CONTENT
    ).apply { bottomMargin = dp(24) })

    val stopBg = GradientDrawable().apply {
      shape = GradientDrawable.RECTANGLE
      cornerRadius = dp(999).toFloat()
      setColor(Color.parseColor("#E5C158"))
    }
    val stopBtn = Button(this).apply {
      text = "Stop Adhan"
      isAllCaps = false
      setTextColor(Color.parseColor("#043528"))
      setTextSize(TypedValue.COMPLEX_UNIT_SP, 17f)
      typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
      background = stopBg
      setPadding(dp(24), dp(14), dp(24), dp(14))
      setOnClickListener {
        sendStopIntent()
        finish()
      }
    }
    root.addView(stopBtn, LinearLayout.LayoutParams(
      LinearLayout.LayoutParams.MATCH_PARENT,
      LinearLayout.LayoutParams.WRAP_CONTENT
    ).apply { bottomMargin = dp(14) })

    val openBg = GradientDrawable().apply {
      shape = GradientDrawable.RECTANGLE
      cornerRadius = dp(999).toFloat()
      setColor(Color.TRANSPARENT)
      setStroke(dp(1), Color.parseColor("#E5C158"))
    }
    val openBtn = Button(this).apply {
      text = "Open Salah"
      isAllCaps = false
      setTextColor(Color.parseColor("#FAF6EE"))
      setTextSize(TypedValue.COMPLEX_UNIT_SP, 15f)
      typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
      background = openBg
      setPadding(dp(24), dp(12), dp(24), dp(12))
      setOnClickListener {
        sendStopIntent()
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
          try {
            val km = getSystemService(Context.KEYGUARD_SERVICE) as? android.app.KeyguardManager
            km?.requestDismissKeyguard(this@AdhanAlertActivity, null)
          } catch (_: Exception) {
          }
        }
        val launchIntent = packageManager.getLaunchIntentForPackage(packageName)
        if (launchIntent != null) {
          launchIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
          startActivity(launchIntent)
        }
        finish()
      }
    }
    root.addView(openBtn, LinearLayout.LayoutParams(
      LinearLayout.LayoutParams.MATCH_PARENT,
      LinearLayout.LayoutParams.WRAP_CONTENT
    ))

    val baseH = dp(28)
    val baseV = dp(48)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
      root.setOnApplyWindowInsetsListener { v, insets ->
        val bars = insets.getInsets(android.view.WindowInsets.Type.systemBars() or android.view.WindowInsets.Type.displayCutout())
        v.setPadding(baseH + bars.left, maxOf(baseV, bars.top + dp(16)), baseH + bars.right, maxOf(baseV, bars.bottom + dp(16)))
        insets
      }
    }

    val scroll = android.widget.ScrollView(this).apply {
      isFillViewport = true
      setBackgroundColor(Color.parseColor("#043528"))
      addView(root)
    }
    setContentView(scroll)

    ContextCompat.registerReceiver(
      this,
      stopReceiver,
      IntentFilter(AdhanPlaybackService.ACTION_ADHAN_STOPPED),
      ContextCompat.RECEIVER_NOT_EXPORTED
    )
  }

  private fun bindIntentData(targetIntent: Intent?) {
    val prayerLabel = targetIntent?.getStringExtra(AdhanAlarmStore.EXTRA_PRAYER_LABEL) ?: "Salah"
    val prayerArabic = targetIntent?.getStringExtra(AdhanAlarmStore.EXTRA_PRAYER_ARABIC) ?: "الصلاة"
    val city = targetIntent?.getStringExtra(AdhanAlarmStore.EXTRA_CITY) ?: ""
    val body = targetIntent?.getStringExtra(AdhanAlarmStore.EXTRA_BODY) ?: "Hayya ‘alas-Salah — Come to prayer."
    arabicTextView?.text = prayerArabic
    titleTextView?.text = "Time for $prayerLabel"
    subtitleTextView?.text = if (city.isNotEmpty()) "$city • $body" else body
  }

  override fun onResume() {
    super.onResume()
    if (!AdhanPlaybackService.isPlaying && !AdhanPlaybackService.isActive && !isFinishing) {
      finish()
    }
  }

  @Suppress("DEPRECATION")
  override fun onBackPressed() {
    sendStopIntent()
    super.onBackPressed()
  }

  override fun onNewIntent(intent: Intent) {
    super.onNewIntent(intent)
    setIntent(intent)
    bindIntentData(intent)
  }

  private fun sendStopIntent() {
    try {
      val stopIntent = Intent(this, AdhanPlaybackService::class.java).apply {
        action = AdhanPlaybackService.ACTION_STOP
      }
      startService(stopIntent)
    } catch (_: Exception) {
    }
  }

  override fun onDestroy() {
    try {
      if (screenWakeLock?.isHeld == true) {
        screenWakeLock?.release()
      }
    } catch (_: Exception) {
    } finally {
      screenWakeLock = null
    }
    try {
      unregisterReceiver(stopReceiver)
    } catch (_: Exception) {
    }
    super.onDestroy()
  }
}
`;

  const adhanAlarmModule = `package ${adhanPkg}

import android.content.Intent
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

class AdhanAlarmModule(
  reactContext: ReactApplicationContext
) : ReactContextBaseJavaModule(reactContext) {

  companion object {
    const val NAME = "AdhanAlarmModule"
  }

  override fun getName(): String = NAME

  @ReactMethod
  fun syncScheduleConfig(configJson: String, promise: Promise) {
    try {
      val count = AdhanAlarmStore.saveConfigAndSchedule(reactApplicationContext, configJson)
      promise.resolve(count)
    } catch (e: Exception) {
      promise.reject("ADHAN_CONFIG_ERROR", e.message ?: "Failed to sync schedule config", e)
    }
  }

  @ReactMethod
  fun scheduleAlarms(alarmsJson: String, overrideSilent: Boolean, promise: Promise) {
    try {
      val alarms = AdhanAlarmStore.parseAlarmsJson(alarmsJson, overrideSilent)
      val count = AdhanAlarmStore.scheduleAll(reactApplicationContext, alarms, overrideSilent)
      promise.resolve(count)
    } catch (e: Exception) {
      promise.reject("ADHAN_SCHEDULE_ERROR", e.message ?: "Failed to schedule alarms", e)
    }
  }

  @ReactMethod
  fun scheduleTestAlarm(
    muezzinId: String,
    prayerLabel: String,
    prayerArabic: String,
    city: String,
    delaySeconds: Int,
    overrideSilent: Boolean,
    promise: Promise
  ) {
    try {
      val delayMs = delaySeconds.coerceAtLeast(2).toLong() * 1000L
      val alarm = ScheduledAdhanAlarm(
        id = AdhanAlarmStore.TEST_REQUEST_CODE,
        triggerAtMs = System.currentTimeMillis() + delayMs,
        prayerKey = "test",
        prayerLabel = prayerLabel,
        prayerArabic = prayerArabic,
        muezzinId = muezzinId,
        city = city,
        body = "Test loud Adhan alarm • Hayya ‘alas-Salah",
        overrideSilent = overrideSilent
      )
      val ok = AdhanAlarmStore.scheduleOneShotTest(reactApplicationContext, alarm)
      promise.resolve(ok)
    } catch (e: Exception) {
      promise.reject("ADHAN_TEST_ERROR", e.message ?: "Failed to schedule test alarm", e)
    }
  }

  @ReactMethod
  fun stopAdhan(promise: Promise) {
    try {
      val stopIntent = Intent(reactApplicationContext, AdhanPlaybackService::class.java).apply {
        action = AdhanPlaybackService.ACTION_STOP
      }
      reactApplicationContext.stopService(stopIntent)
      promise.resolve(true)
    } catch (e: Exception) {
      promise.resolve(false)
    }
  }

  @ReactMethod
  fun isAdhanPlaying(promise: Promise) {
    promise.resolve(AdhanPlaybackService.isPlaying)
  }

  @ReactMethod
  fun canScheduleExactAlarms(promise: Promise) {
    promise.resolve(AdhanAlarmStore.canScheduleExactAlarms(reactApplicationContext))
  }

  @ReactMethod
  fun cancelAllAlarms(promise: Promise) {
    try {
      AdhanAlarmStore.cancelAll(reactApplicationContext)
      promise.resolve(true)
    } catch (e: Exception) {
      promise.reject("ADHAN_CANCEL_ERROR", e.message ?: "Failed to cancel alarms", e)
    }
  }

  @ReactMethod
  fun hasDndPolicyAccess(promise: Promise) {
    try {
      if (android.os.Build.VERSION.SDK_INT < android.os.Build.VERSION_CODES.M) {
        promise.resolve(true)
        return
      }
      val nm = reactApplicationContext.getSystemService(
        android.content.Context.NOTIFICATION_SERVICE
      ) as? android.app.NotificationManager
      promise.resolve(nm?.isNotificationPolicyAccessGranted ?: false)
    } catch (_: Exception) {
      promise.resolve(false)
    }
  }

  @ReactMethod
  fun openDndPolicySettings(promise: Promise) {
    try {
      val intent = Intent(android.provider.Settings.ACTION_NOTIFICATION_POLICY_ACCESS_SETTINGS).apply {
        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      }
      reactApplicationContext.startActivity(intent)
      promise.resolve(true)
    } catch (_: Exception) {
      promise.resolve(false)
    }
  }

  @ReactMethod
  fun canUseFullScreenIntent(promise: Promise) {
    try {
      if (android.os.Build.VERSION.SDK_INT < android.os.Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
        promise.resolve(true)
        return
      }
      val nm = reactApplicationContext.getSystemService(
        android.content.Context.NOTIFICATION_SERVICE
      ) as? android.app.NotificationManager
      promise.resolve(nm?.canUseFullScreenIntent() ?: false)
    } catch (_: Exception) {
      promise.resolve(false)
    }
  }

  @ReactMethod
  fun openFullScreenIntentSettings(promise: Promise) {
    try {
      val pkgUri = android.net.Uri.parse("package:\${reactApplicationContext.packageName}")
      val intent = if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
        Intent(android.provider.Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT, pkgUri)
      } else {
        Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS, pkgUri)
      }.apply {
        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      }
      reactApplicationContext.startActivity(intent)
      promise.resolve(true)
    } catch (_: Exception) {
      try {
        val fallback = Intent(
          android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
          android.net.Uri.parse("package:\${reactApplicationContext.packageName}")
        ).apply {
          addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        reactApplicationContext.startActivity(fallback)
        promise.resolve(true)
      } catch (_: Exception) {
        promise.resolve(false)
      }
    }
  }

  @ReactMethod
  fun getDiagnostics(promise: Promise) {
    try {
      val muezzin = AdhanAlarmStore.getSavedConfig(reactApplicationContext)?.muezzinId ?: "makkah"
      val (resId, resName) = AdhanPlaybackService.resolveRawRes(reactApplicationContext, muezzin)
      val nm = reactApplicationContext.getSystemService(
        android.content.Context.NOTIFICATION_SERVICE
      ) as? android.app.NotificationManager
      val fullScreenAllowed = if (android.os.Build.VERSION.SDK_INT < android.os.Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
        true
      } else {
        nm?.canUseFullScreenIntent() ?: false
      }
      val dndAllowed = if (android.os.Build.VERSION.SDK_INT < android.os.Build.VERSION_CODES.M) {
        true
      } else {
        nm?.isNotificationPolicyAccessGranted ?: false
      }
      val notificationsEnabled = if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.N) {
        nm?.areNotificationsEnabled() ?: true
      } else {
        true
      }
      val isTotalSilenceDnd = if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.M) {
        nm?.currentInterruptionFilter == android.app.NotificationManager.INTERRUPTION_FILTER_NONE
      } else {
        false
      }
      val obj = org.json.JSONObject().apply {
        put("rawAudioFound", resId != 0)
        put("rawResName", resName)
        put("exactAlarmsAllowed", AdhanAlarmStore.canScheduleExactAlarms(reactApplicationContext))
        put("fullScreenIntentAllowed", fullScreenAllowed)
        put("dndAllowed", dndAllowed)
        put("notificationsEnabled", notificationsEnabled)
        put("isTotalSilenceDnd", isTotalSilenceDnd)
        put("lastTriggerLog", AdhanAlarmStore.getLastTriggerLog(reactApplicationContext))
      }
      promise.resolve(obj.toString())
    } catch (e: Exception) {
      promise.reject("ADHAN_DIAG_ERROR", e.message ?: "Failed to read diagnostics", e)
    }
  }

  @ReactMethod
  fun refreshWidgets(promise: Promise) {
    try {
      SalahPrayerWidgetProvider.updateAllWidgets(reactApplicationContext)
      promise.resolve(true)
    } catch (_: Exception) {
      promise.resolve(false)
    }
  }
}
`;

  const adhanAlarmPackage = `package ${adhanPkg}

import com.facebook.react.BaseReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.module.model.ReactModuleInfo
import com.facebook.react.module.model.ReactModuleInfoProvider

class AdhanAlarmPackage : BaseReactPackage() {
  override fun getModule(name: String, reactContext: ReactApplicationContext): NativeModule? {
    return if (name == AdhanAlarmModule.NAME) {
      AdhanAlarmModule(reactContext)
    } else {
      null
    }
  }

  override fun getReactModuleInfoProvider(): ReactModuleInfoProvider {
    return ReactModuleInfoProvider {
      mapOf(
        AdhanAlarmModule.NAME to ReactModuleInfo(
          AdhanAlarmModule.NAME,
          AdhanAlarmModule::class.java.name,
          false,
          false,
          false,
          false
        )
      )
    }
  }
}
`;

  const salahPrayerWidgetProvider = `package ${adhanPkg}

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.widget.RemoteViews
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale

class SalahPrayerWidgetProvider : AppWidgetProvider() {
  override fun onUpdate(
    context: Context,
    appWidgetManager: AppWidgetManager,
    appWidgetIds: IntArray
  ) {
    for (widgetId in appWidgetIds) {
      updateWidget(context, appWidgetManager, widgetId)
    }
  }

  companion object {
    fun updateAllWidgets(context: Context) {
      val mgr = AppWidgetManager.getInstance(context)
      val component = ComponentName(context, SalahPrayerWidgetProvider::class.java)
      val ids = mgr.getAppWidgetIds(component)
      for (id in ids) {
        updateWidget(context, mgr, id)
      }
    }

    private fun resId(context: Context, name: String, defType: String): Int {
      return context.resources.getIdentifier(name, defType, context.packageName)
    }

    private fun updateWidget(
      context: Context,
      appWidgetManager: AppWidgetManager,
      appWidgetId: Int
    ) {
      val layoutId = resId(context, "salah_prayer_widget", "layout")
      if (layoutId == 0) return

      val views = RemoteViews(context.packageName, layoutId)
      val config = AdhanAlarmStore.getSavedConfig(context)
        ?: AdhanScheduleConfig(
          latitude = 23.8103,
          longitude = 90.4125,
          city = "Dhaka",
          calculationMethod = "Karachi",
          madhab = "hanafi",
          muezzinId = "makkah",
          overrideSilent = true,
          prayerAlerts = mapOf(),
          prayerAdjustments = mapOf()
        )

      val now = Calendar.getInstance()
      val year = now.get(Calendar.YEAR)
      val month1 = now.get(Calendar.MONTH) + 1
      val day = now.get(Calendar.DAY_OF_MONTH)
      val isFriday = now.get(Calendar.DAY_OF_WEEK) == Calendar.FRIDAY

      val todayTimes = PrayerTimeCalculator.computeForDate(year, month1, day, config)
      val tomorrow = Calendar.getInstance().apply { add(Calendar.DAY_OF_YEAR, 1) }
      val tomorrowTimes = PrayerTimeCalculator.computeForDate(
        tomorrow.get(Calendar.YEAR),
        tomorrow.get(Calendar.MONTH) + 1,
        tomorrow.get(Calendar.DAY_OF_MONTH),
        config
      )

      val timeFmt = SimpleDateFormat("h:mm", Locale.getDefault())
      val timeAmPmFmt = SimpleDateFormat("h:mm a", Locale.getDefault())
      val nowMs = System.currentTimeMillis()

      val keys = listOf("fajr", "dhuhr", "asr", "maghrib", "isha")
      val labels = mapOf(
        "fajr" to "Fajr",
        "dhuhr" to if (isFriday) "Jumu‘ah" else "Dhuhr",
        "asr" to "Asr",
        "maghrib" to "Maghrib",
        "isha" to "Isha"
      )

      var nextKey = "fajr"
      var nextMs = tomorrowTimes["fajr"] ?: nowMs
      for (k in keys) {
        val ms = todayTimes[k] ?: continue
        if (ms > nowMs) {
          nextKey = k
          nextMs = ms
          break
        }
      }

      val cityId = resId(context, "widget_city", "id")
      val nextLabelId = resId(context, "widget_next_label", "id")
      val nextTimeId = resId(context, "widget_next_time", "id")
      if (cityId != 0) views.setTextViewText(cityId, config.city.ifEmpty { "Local" })
      if (nextLabelId != 0) views.setTextViewText(nextLabelId, "Next: \${labels[nextKey]}")
      if (nextTimeId != 0) views.setTextViewText(nextTimeId, timeAmPmFmt.format(Date(nextMs)))

      val gold = Color.parseColor("#F2D67B")
      val light = Color.parseColor("#FAF6EE")
      val muted = Color.parseColor("#B9DDD0")

      for (k in keys) {
        val lblId = resId(context, "widget_label_$k", "id")
        val tmId = resId(context, "widget_time_$k", "id")
        val ms = todayTimes[k]
        val isNext = k == nextKey && (todayTimes[k] ?: 0L) > nowMs
        if (lblId != 0) {
          views.setTextViewText(lblId, labels[k])
          views.setTextColor(lblId, if (isNext) gold else muted)
        }
        if (tmId != 0 && ms != null) {
          views.setTextViewText(tmId, timeFmt.format(Date(ms)))
          views.setTextColor(tmId, if (isNext) gold else light)
        }
      }

      val rootId = resId(context, "widget_root", "id")
      val launchIntent = context.packageManager.getLaunchIntentForPackage(context.packageName)
      if (rootId != 0 && launchIntent != null) {
        launchIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
        val pi = PendingIntent.getActivity(
          context,
          77001,
          launchIntent,
          PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        views.setOnClickPendingIntent(rootId, pi)
      }

      appWidgetManager.updateAppWidget(appWidgetId, views)
    }
  }
}
`;

  return {
    'PrayerTimeCalculator.kt': prayerTimeCalculator,
    'AdhanAlarmStore.kt': adhanAlarmStore,
    'AdhanAlarmReceiver.kt': adhanAlarmReceiver,
    'AdhanBootReceiver.kt': adhanBootReceiver,
    'AdhanPlaybackService.kt': adhanPlaybackService,
    'AdhanAlertActivity.kt': adhanAlertActivity,
    'AdhanAlarmModule.kt': adhanAlarmModule,
    'AdhanAlarmPackage.kt': adhanAlarmPackage,
    'SalahPrayerWidgetProvider.kt': salahPrayerWidgetProvider,
  };
}

function patchMainApplication(contents, basePkg) {
  let out = contents;
  const importLine = `import ${basePkg}.adhan.AdhanAlarmPackage`;
  if (!out.includes(importLine)) {
    const pkgMatch = out.match(/^package\s+.+$/m);
    if (pkgMatch) {
      const idx = pkgMatch.index + pkgMatch[0].length;
      out = `${out.slice(0, idx)}\n\n${importLine}${out.slice(idx)}`;
    } else {
      out = `${importLine}\n${out}`;
    }
  }

  if (!out.includes('add(AdhanAlarmPackage())')) {
    const applyPattern = /PackageList\(this\)\.packages\.apply\s*\{/;
    if (applyPattern.test(out)) {
      out = out.replace(applyPattern, (match) => `${match}\n          add(AdhanAlarmPackage())`);
    } else {
      const fallbackPattern = /PackageList\(this\)\.packages/;
      if (fallbackPattern.test(out)) {
        out = out.replace(
          fallbackPattern,
          'PackageList(this).packages.apply { add(AdhanAlarmPackage()) }'
        );
      }
    }
  }

  return out;
}

function applyAdhanManifest(androidManifest) {
  const manifest = androidManifest.manifest;
  for (const perm of REQUIRED_PERMISSIONS) {
    ensureUsesPermission(manifest, perm);
  }

  const app = manifest.application?.[0];
  if (!app) return androidManifest;

  if (!app.service) app.service = [];
  upsertByName(app.service, {
    $: {
      'android:name': '.adhan.AdhanPlaybackService',
      'android:exported': 'false',
      'android:foregroundServiceType': 'mediaPlayback',
    },
  });

  if (!app.receiver) app.receiver = [];
  upsertByName(app.receiver, {
    $: {
      'android:name': '.adhan.AdhanAlarmReceiver',
      'android:exported': 'false',
    },
  });
  upsertByName(app.receiver, {
    $: {
      'android:name': '.adhan.AdhanBootReceiver',
      'android:exported': 'true',
    },
    'intent-filter': [
      {
        action: [
          { $: { 'android:name': 'android.intent.action.BOOT_COMPLETED' } },
          { $: { 'android:name': 'android.intent.action.MY_PACKAGE_REPLACED' } },
          { $: { 'android:name': 'android.intent.action.TIME_SET' } },
          { $: { 'android:name': 'android.intent.action.TIMEZONE_CHANGED' } },
          { $: { 'android:name': 'android.intent.action.DATE_CHANGED' } },
          { $: { 'android:name': 'android.app.action.SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED' } },
        ],
      },
    ],
  });
  upsertByName(app.receiver, {
    $: {
      'android:name': '.adhan.SalahPrayerWidgetProvider',
      'android:exported': 'true',
      'android:label': 'Salah Prayer Times',
    },
    'intent-filter': [
      {
        action: [
          { $: { 'android:name': 'android.appwidget.action.APPWIDGET_UPDATE' } },
        ],
      },
    ],
    'meta-data': [
      {
        $: {
          'android:name': 'android.appwidget.provider',
          'android:resource': '@xml/salah_prayer_widget_info',
        },
      },
    ],
  });

  if (!app.activity) app.activity = [];
  upsertByName(app.activity, {
    $: {
      'android:name': '.adhan.AdhanAlertActivity',
      'android:exported': 'false',
      'android:launchMode': 'singleInstance',
      'android:taskAffinity': '',
      'android:showWhenLocked': 'true',
      'android:turnScreenOn': 'true',
      'android:excludeFromRecents': 'true',
      'android:theme': '@android:style/Theme.DeviceDefault.NoActionBar',
    },
  });

  return androidManifest;
}

function writeAdhanNativeFiles(platformProjectRoot, basePkg) {
  const pkgPath = basePkg.replace(/\./g, path.sep);
  const targetDir = path.join(platformProjectRoot, 'app', 'src', 'main', 'java', pkgPath, 'adhan');
  fs.mkdirSync(targetDir, { recursive: true });

  const files = buildKotlinFiles(basePkg);
  for (const [filename, content] of Object.entries(files)) {
    fs.writeFileSync(path.join(targetDir, filename), content, 'utf8');
  }

  // Write Android Home Screen Widget XML resources (Emerald & Gold)
  const resRoot = path.join(platformProjectRoot, 'app', 'src', 'main', 'res');
  const drawableDir = path.join(resRoot, 'drawable');
  const layoutDir = path.join(resRoot, 'layout');
  const xmlDir = path.join(resRoot, 'xml');
  fs.mkdirSync(drawableDir, { recursive: true });
  fs.mkdirSync(layoutDir, { recursive: true });
  fs.mkdirSync(xmlDir, { recursive: true });

  const widgetBgXml = `<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
  <gradient
    android:angle="135"
    android:startColor="#043528"
    android:endColor="#075742"
    android:type="linear" />
  <corners android:radius="18dp" />
  <stroke android:width="1dp" android:color="#66E5C158" />
</shape>
`;

  const widgetLayoutXml = `<?xml version="1.0" encoding="utf-8"?>
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
  android:id="@+id/widget_root"
  android:layout_width="match_parent"
  android:layout_height="match_parent"
  android:background="@drawable/salah_widget_bg"
  android:orientation="vertical"
  android:padding="14dp">

  <LinearLayout
    android:layout_width="match_parent"
    android:layout_height="wrap_content"
    android:gravity="center_vertical"
    android:orientation="horizontal">
    <TextView
      android:layout_width="0dp"
      android:layout_height="wrap_content"
      android:layout_weight="1"
      android:text="SALAH"
      android:textColor="#F2D67B"
      android:textSize="11sp"
      android:textStyle="bold" />
    <TextView
      android:id="@+id/widget_city"
      android:layout_width="wrap_content"
      android:layout_height="wrap_content"
      android:text="Dhaka"
      android:textColor="#D6EFE6"
      android:textSize="11sp" />
  </LinearLayout>

  <LinearLayout
    android:layout_width="match_parent"
    android:layout_height="wrap_content"
    android:layout_marginTop="4dp"
    android:gravity="center_vertical"
    android:orientation="horizontal">
    <TextView
      android:id="@+id/widget_next_label"
      android:layout_width="0dp"
      android:layout_height="wrap_content"
      android:layout_weight="1"
      android:text="Next: Fajr"
      android:textColor="#FAF6EE"
      android:textSize="17sp"
      android:textStyle="bold" />
    <TextView
      android:id="@+id/widget_next_time"
      android:layout_width="wrap_content"
      android:layout_height="wrap_content"
      android:text="5:18 AM"
      android:textColor="#F2D67B"
      android:textSize="16sp"
      android:textStyle="bold" />
  </LinearLayout>

  <View
    android:layout_width="match_parent"
    android:layout_height="1dp"
    android:layout_marginTop="8dp"
    android:layout_marginBottom="8dp"
    android:background="#33F2D67B" />

  <LinearLayout
    android:layout_width="match_parent"
    android:layout_height="wrap_content"
    android:orientation="horizontal">

    <LinearLayout android:layout_width="0dp" android:layout_height="wrap_content" android:layout_weight="1" android:gravity="center" android:orientation="vertical">
      <TextView android:id="@+id/widget_label_fajr" android:layout_width="wrap_content" android:layout_height="wrap_content" android:text="Fajr" android:textColor="#B9DDD0" android:textSize="10sp" android:textStyle="bold" />
      <TextView android:id="@+id/widget_time_fajr" android:layout_width="wrap_content" android:layout_height="wrap_content" android:text="--:--" android:textColor="#FAF6EE" android:textSize="11sp" android:textStyle="bold" />
    </LinearLayout>

    <LinearLayout android:layout_width="0dp" android:layout_height="wrap_content" android:layout_weight="1" android:gravity="center" android:orientation="vertical">
      <TextView android:id="@+id/widget_label_dhuhr" android:layout_width="wrap_content" android:layout_height="wrap_content" android:text="Dhuhr" android:textColor="#B9DDD0" android:textSize="10sp" android:textStyle="bold" />
      <TextView android:id="@+id/widget_time_dhuhr" android:layout_width="wrap_content" android:layout_height="wrap_content" android:text="--:--" android:textColor="#FAF6EE" android:textSize="11sp" android:textStyle="bold" />
    </LinearLayout>

    <LinearLayout android:layout_width="0dp" android:layout_height="wrap_content" android:layout_weight="1" android:gravity="center" android:orientation="vertical">
      <TextView android:id="@+id/widget_label_asr" android:layout_width="wrap_content" android:layout_height="wrap_content" android:text="Asr" android:textColor="#B9DDD0" android:textSize="10sp" android:textStyle="bold" />
      <TextView android:id="@+id/widget_time_asr" android:layout_width="wrap_content" android:layout_height="wrap_content" android:text="--:--" android:textColor="#FAF6EE" android:textSize="11sp" android:textStyle="bold" />
    </LinearLayout>

    <LinearLayout android:layout_width="0dp" android:layout_height="wrap_content" android:layout_weight="1" android:gravity="center" android:orientation="vertical">
      <TextView android:id="@+id/widget_label_maghrib" android:layout_width="wrap_content" android:layout_height="wrap_content" android:text="Maghrib" android:textColor="#B9DDD0" android:textSize="10sp" android:textStyle="bold" />
      <TextView android:id="@+id/widget_time_maghrib" android:layout_width="wrap_content" android:layout_height="wrap_content" android:text="--:--" android:textColor="#FAF6EE" android:textSize="11sp" android:textStyle="bold" />
    </LinearLayout>

    <LinearLayout android:layout_width="0dp" android:layout_height="wrap_content" android:layout_weight="1" android:gravity="center" android:orientation="vertical">
      <TextView android:id="@+id/widget_label_isha" android:layout_width="wrap_content" android:layout_height="wrap_content" android:text="Isha" android:textColor="#B9DDD0" android:textSize="10sp" android:textStyle="bold" />
      <TextView android:id="@+id/widget_time_isha" android:layout_width="wrap_content" android:layout_height="wrap_content" android:text="--:--" android:textColor="#FAF6EE" android:textSize="11sp" android:textStyle="bold" />
    </LinearLayout>
  </LinearLayout>
</LinearLayout>
`;

  const widgetInfoXml = `<?xml version="1.0" encoding="utf-8"?>
<appwidget-provider xmlns:android="http://schemas.android.com/apk/res/android"
  android:initialLayout="@layout/salah_prayer_widget"
  android:minHeight="104dp"
  android:minWidth="250dp"
  android:resizeMode="horizontal|vertical"
  android:updatePeriodMillis="1800000"
  android:widgetCategory="home_screen" />
`;

  fs.writeFileSync(path.join(drawableDir, 'salah_widget_bg.xml'), widgetBgXml, 'utf8');
  fs.writeFileSync(path.join(layoutDir, 'salah_prayer_widget.xml'), widgetLayoutXml, 'utf8');
  fs.writeFileSync(path.join(xmlDir, 'salah_prayer_widget_info.xml'), widgetInfoXml, 'utf8');

  // Keep raw Adhan MP3 files & widget XML resources from being removed by R8 shrinkResources
  const rawDir = path.join(resRoot, 'raw');
  fs.mkdirSync(rawDir, { recursive: true });
  const keepXml = `<?xml version="1.0" encoding="utf-8"?>
<resources xmlns:tools="http://schemas.android.com/tools"
  tools:keep="@raw/adhan_*,@raw/assets_sounds_adhan_*,@layout/salah_prayer_widget,@drawable/salah_widget_bg,@xml/salah_prayer_widget_info" />
`;
  fs.writeFileSync(path.join(rawDir, 'keep.xml'), keepXml, 'utf8');

  const proguardPath = path.join(platformProjectRoot, 'app', 'proguard-rules.pro');
  const keepRule = `-keep class ${basePkg}.adhan.** { *; }`;
  if (fs.existsSync(proguardPath)) {
    const existing = fs.readFileSync(proguardPath, 'utf8');
    if (!existing.includes(keepRule)) {
      fs.writeFileSync(
        proguardPath,
        `${existing.trimEnd()}\n\n# Keep native Salah Adhan Alarm Service & ReactModule\n${keepRule}\n`,
        'utf8'
      );
    }
  } else {
    fs.mkdirSync(path.dirname(proguardPath), { recursive: true });
    fs.writeFileSync(
      proguardPath,
      `# Keep native Salah Adhan Alarm Service & ReactModule\n${keepRule}\n`,
      'utf8'
    );
  }
}

const withAdhanAlarmService = (config) => {
  const basePkg = config.android?.package || DEFAULT_PACKAGE;

  config = withAndroidManifest(config, (cfg) => {
    cfg.modResults = applyAdhanManifest(cfg.modResults);
    return cfg;
  });

  config = withMainApplication(config, (cfg) => {
    cfg.modResults.contents = patchMainApplication(cfg.modResults.contents, basePkg);
    return cfg;
  });

  config = withDangerousMod(config, [
    'android',
    async (cfg) => {
      writeAdhanNativeFiles(cfg.modRequest.platformProjectRoot, basePkg);
      return cfg;
    },
  ]);

  return config;
};

withAdhanAlarmService._internal = {
  REQUIRED_PERMISSIONS,
  applyAdhanManifest,
  buildKotlinFiles,
  patchMainApplication,
  writeAdhanNativeFiles,
};

module.exports = withAdhanAlarmService;
