package com.santosh.householdtracker;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.os.Build;
import android.os.Bundle;
import android.view.WindowManager;

import com.getcapacitor.BridgeActivity;

/**
 * Main activity for the Household Tracker app.
 *
 * Sets up the native notification channel used for reminders (so they appear
 * on the lockscreen) and configures the status bar to match the app's green
 * branding while letting the web content draw beneath it (the web app honours
 * safe-area insets itself).
 */
public class MainActivity extends BridgeActivity {

    private static final String CHANNEL_ID = "household_reminders";
    private static final String CHANNEL_NAME = "Household reminders";
    private static final String CHANNEL_DESC =
            "Reminders for bills, chores and scheduled expenses. Shown on the lockscreen.";

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        createNotificationChannel();
        applyWindowFlags();
    }

    /** Create the high-importance, lockscreen-visible notification channel. */
    private void createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(
                CHANNEL_ID,
                CHANNEL_NAME,
                NotificationManager.IMPORTANCE_HIGH
            );
            channel.setDescription(CHANNEL_DESC);
            // VISIBILITY_PUBLIC (= 1): notifications for this channel are shown on the
            // lockscreen. Using the raw value avoids referencing the NotificationChannel
            // visibility constant, which is not resolvable at compile time on all SDK levels.
            channel.setLockscreenVisibility(1);
            channel.setShowBadge(true);
            channel.enableVibration(true);
            channel.setVibrationPattern(new long[]{0, 200, 100, 200});

            NotificationManager manager = getSystemService(NotificationManager.class);
            if (manager != null) {
                manager.createNotificationChannel(channel);
            }
        }
    }

    /** Let the web app draw under the status bar for a seamless full-screen look. */
    private void applyWindowFlags() {
        getWindow().setFlags(
            WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS,
            WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS
        );
    }
}
