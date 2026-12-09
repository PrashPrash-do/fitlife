package com.prashanth.fitlife;

import android.content.Context;
import android.content.SharedPreferences;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.os.SystemClock;
import org.json.JSONArray;
import org.json.JSONObject;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;

/** Reads the phone's built-in step counter and keeps a short history of readings on the device. */
final class StepStore {
    private static final String PREFS = "profit_steps";
    private static final String KEY = "snaps";
    private static final long KEEP_MS = 4L * 24 * 60 * 60 * 1000;

    private StepStore() {}

    static boolean available(Context c) {
        SensorManager sm = (SensorManager) c.getSystemService(Context.SENSOR_SERVICE);
        return sm != null && sm.getDefaultSensor(Sensor.TYPE_STEP_COUNTER) != null;
    }

    /** One reading of the total steps since the phone last restarted, or -1 if it cannot be read. */
    static float readOnce(Context c) {
        SensorManager sm = (SensorManager) c.getSystemService(Context.SENSOR_SERVICE);
        if (sm == null) return -1;
        Sensor sensor = sm.getDefaultSensor(Sensor.TYPE_STEP_COUNTER);
        if (sensor == null) return -1;
        final float[] out = { -1 };
        final CountDownLatch latch = new CountDownLatch(1);
        SensorEventListener listener = new SensorEventListener() {
            @Override public void onSensorChanged(SensorEvent e) {
                if (e.values != null && e.values.length > 0) {
                    out[0] = e.values[0];
                    latch.countDown();
                }
            }
            @Override public void onAccuracyChanged(Sensor s, int accuracy) {}
        };
        if (!sm.registerListener(listener, sensor, SensorManager.SENSOR_DELAY_NORMAL)) return -1;
        try {
            latch.await(6, TimeUnit.SECONDS);
        } catch (InterruptedException ie) {
            Thread.currentThread().interrupt();
        }
        sm.unregisterListener(listener);
        return out[0];
    }

    static synchronized void save(Context c, float steps) {
        try {
            SharedPreferences p = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
            JSONArray old = new JSONArray(p.getString(KEY, "[]"));
            long now = System.currentTimeMillis();
            JSONArray next = new JSONArray();
            for (int i = 0; i < old.length(); i++) {
                JSONObject o = old.getJSONObject(i);
                if (now - o.getLong("t") <= KEEP_MS) next.put(o);
            }
            if (next.length() > 0) {
                JSONObject last = next.getJSONObject(next.length() - 1);
                if (now - last.getLong("t") < 60_000) return;
            }
            JSONObject o = new JSONObject();
            o.put("t", now);
            o.put("c", (double) steps);
            o.put("b", now - SystemClock.elapsedRealtime());
            next.put(o);
            p.edit().putString(KEY, next.toString()).apply();
        } catch (Exception ignored) {
            // History is best effort.
        }
    }

    static String load(Context c) {
        return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(KEY, "[]");
    }
}
