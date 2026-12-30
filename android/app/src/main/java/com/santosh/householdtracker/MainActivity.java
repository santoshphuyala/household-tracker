package com.santosh.householdtracker;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.os.Build;
import android.os.Bundle;
import android.view.WindowManager;

import androidx.core.view.WindowInsetsControllerCompat;

import com.getcapacitor.BridgeActivity;

/**
 * Main activity for the Household Tracker app.
 *
 * Sets up the native notification channel used for reminders (so they appear
 * on the lockscreen) and configures the status bar so the web content starts
 * cleanly below the status bar / notch — the top edge is never overlapped.
 */
public class MainActivity extends BridgeActivity {

    private static final String CHANNEL_ID = "household_reminders";
    private static final String CHANNEL_NAME = "Household reminders";
    private static final String CHANNEL_DESC =
            "Reminders for bills, chores and scheduled expenses. Shown on the lockscreen.";

    // colorPrimaryDark (#0f4d40) — the brand-green status bar colour.
    private static final int STATUS_BAR_COLOR = 0xFF0f4d40;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        createNotificationChannel();
        applyWindowConfiguration();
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

    /**
     * Keep the top edge clean on notched devices.
     *
     * FLAG_LAYOUT_NO_LIMITS lets the web content draw under the status bar and the
     * notch, which disturbs the top edge. Removing it lets the system lay the content
     * out below the status bar, so the notch never overlaps the content. The status bar
     * is painted in the brand green with light (white) icons for visibility.
     */
    private void applyWindowConfiguration() {
        // Remove the flag that lets content bleed under the notch / status bar.
        getWindow().clearFlags(WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS);

        // Paint the status bar in the brand green.
        getWindow().setStatusBarColor(STATUS_BAR_COLOR);

        // Light (white) status-bar icons so they remain visible on the dark green bar.
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            new WindowInsetsControllerCompat(getWindow(), getWindow().getDecorView())
                .setAppearanceLightStatusBars(false);
        }
    }
}
