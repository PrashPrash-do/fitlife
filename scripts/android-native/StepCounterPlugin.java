package com.prashanth.fitlife;

import android.Manifest;
import android.os.Build;
import androidx.work.ExistingPeriodicWorkPolicy;
import androidx.work.PeriodicWorkRequest;
import androidx.work.WorkManager;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.util.concurrent.TimeUnit;

/** Counts steps with the phone's own sensor, so no other fitness app is needed. */
@CapacitorPlugin(
    name = "StepCounter",
    permissions = { @Permission(strings = { Manifest.permission.ACTIVITY_RECOGNITION }, alias = "activity") }
)
public class StepCounterPlugin extends Plugin {

    private boolean granted() {
        return Build.VERSION.SDK_INT < 29 || getPermissionState("activity") == PermissionState.GRANTED;
    }

    @PluginMethod
    public void status(PluginCall call) {
        JSObject r = new JSObject();
        r.put("available", StepStore.available(getContext()));
        r.put("granted", granted());
        call.resolve(r);
    }

    @PluginMethod
    public void ask(PluginCall call) {
        if (granted()) {
            status(call);
            return;
        }
        requestPermissionForAlias("activity", call, "askDone");
    }

    @PermissionCallback
    private void askDone(PluginCall call) {
        status(call);
    }

    /** Starts the background job (once) and takes a reading right now. */
    @PluginMethod
    public void start(final PluginCall call) {
        if (!granted()) {
            call.reject("permission");
            return;
        }
        PeriodicWorkRequest req = new PeriodicWorkRequest.Builder(StepWorker.class, 15, TimeUnit.MINUTES).build();
        WorkManager.getInstance(getContext()).enqueueUniquePeriodicWork("profit_steps", ExistingPeriodicWorkPolicy.KEEP, req);
        new Thread(() -> {
            float v = StepStore.readOnce(getContext());
            if (v >= 0) StepStore.save(getContext(), v);
            call.resolve();
        }).start();
    }

    @PluginMethod
    public void history(PluginCall call) {
        try {
            JSObject r = new JSObject();
            r.put("snaps", new JSArray(StepStore.load(getContext())));
            call.resolve(r);
        } catch (Exception e) {
            call.reject("history");
        }
    }
}
