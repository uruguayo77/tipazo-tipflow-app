package com.radar.safety;

import android.os.Bundle;
import android.util.Log;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    private static final String TAG = "RadarMainActivity";
    
    @Override
    public void onCreate(Bundle savedInstanceState) {
        Log.d(TAG, "MainActivity onCreate started");
        super.onCreate(savedInstanceState);
        Log.d(TAG, "MainActivity onCreate completed");
    }
}
