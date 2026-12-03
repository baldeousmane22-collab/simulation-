package fr.formation.analysevibratoire;

import android.content.Context;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Lecture rapide de l'accéléromètre (SENSOR_DELAY_FASTEST) : bien plus
 * d'échantillons par seconde que l'événement « devicemotion » du navigateur
 * (souvent limité à 60 Hz). Les valeurs sont mises en mémoire et lues
 * régulièrement par la page (méthode read).
 */
@CapacitorPlugin(name = "Vibro")
public class VibroPlugin extends Plugin implements SensorEventListener {
    private static final int MAX = 20000;
    private final Object lock = new Object();
    private final double[] bt = new double[MAX];
    private final float[] bx = new float[MAX], by = new float[MAX], bz = new float[MAX];
    private int count = 0;
    private SensorManager sm;
    private Sensor acc;
    private boolean running = false;

    @PluginMethod
    public void start(PluginCall call) {
        sm = (SensorManager) getContext().getSystemService(Context.SENSOR_SERVICE);
        acc = sm != null ? sm.getDefaultSensor(Sensor.TYPE_ACCELEROMETER) : null;
        if (acc == null) { call.reject("Accéléromètre absent"); return; }
        synchronized (lock) { count = 0; }
        running = sm.registerListener(this, acc, SensorManager.SENSOR_DELAY_FASTEST);
        if (!running) { call.reject("Accéléromètre indisponible"); return; }
        JSObject r = new JSObject();
        r.put("nom", acc.getName());
        r.put("minDelayUs", acc.getMinDelay());
        call.resolve(r);
    }

    @PluginMethod
    public void stop(PluginCall call) {
        if (sm != null) sm.unregisterListener(this);
        running = false;
        call.resolve();
    }

    @PluginMethod
    public void read(PluginCall call) {
        JSArray t = new JSArray(), x = new JSArray(), y = new JSArray(), z = new JSArray();
        synchronized (lock) {
            for (int i = 0; i < count; i++) {
                try { t.put(bt[i]); x.put((double) bx[i]); y.put((double) by[i]); z.put((double) bz[i]); } catch (Exception ignored) { }
            }
            count = 0;
        }
        JSObject r = new JSObject();
        r.put("t", t); r.put("x", x); r.put("y", y); r.put("z", z);
        call.resolve(r);
    }

    @Override
    public void onSensorChanged(SensorEvent e) {
        synchronized (lock) {
            if (count >= MAX) count = 0; // la page ne lit plus : on repart à zéro
            bt[count] = e.timestamp / 1.0e6; // ms
            bx[count] = e.values[0]; by[count] = e.values[1]; bz[count] = e.values[2];
            count++;
        }
    }

    @Override
    public void onAccuracyChanged(Sensor s, int a) { }

    @Override
    protected void handleOnPause() { if (running && sm != null) sm.unregisterListener(this); }

    @Override
    protected void handleOnResume() { if (running && sm != null && acc != null) sm.registerListener(this, acc, SensorManager.SENSOR_DELAY_FASTEST); }

    @Override
    protected void handleOnDestroy() { if (sm != null) sm.unregisterListener(this); }
}
