import { useState, useEffect } from "react";
import { listen } from "@tauri-apps/api/event";
import { invoke } from "@tauri-apps/api/core";

export const useOverlaySettings = () => {
  const [autoAccept, setAutoAccept] = useState(
    localStorage.getItem("auto_accept_enabled") === "true",
  );
  const [isLocked, setIsLocked] = useState(true);
  const [isHotkeyPressed, setIsHotkeyPressed] = useState(false);
  const [widgetPositions, setWidgetPositions] = useState<
    Record<string, { x: number; y: number }>
  >(() => {
    const saved = localStorage.getItem("overlay_widget_positions");
    const defaults = {
      gold: { x: 20, y: 20 },
      timers: { x: 20, y: 150 },
      events: { x: 20, y: 350 },
      matchup: { x: 20, y: 240 },
      recentPlayers: { x: 20, y: 460 },
      allyMonitor: { x: 1200, y: 150 },
    };
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return { ...defaults, ...parsed };
      } catch (e) {
        return defaults;
      }
    }
    return defaults;
  });

  const [widgetSettings, setWidgetSettings] = useState<
    Record<string, { enabled: boolean; showOnHotkey: boolean }>
  >(() => {
    const saved = localStorage.getItem("overlay_widget_settings");
    const defaults = {
      gold: { enabled: true, showOnHotkey: true },
      timers: { enabled: true, showOnHotkey: true },
      events: { enabled: true, showOnHotkey: true },
      matchup: { enabled: true, showOnHotkey: true },
      recentPlayers: { enabled: true, showOnHotkey: true },
      allyMonitor: { enabled: true, showOnHotkey: false },
    };
    if (saved) return { ...defaults, ...JSON.parse(saved) };
    return defaults;
  });

  const updateWidgetPosition = (id: string, x: number, y: number) => {
    setWidgetPositions((prev) => {
      const next = { ...prev, [id]: { x, y } };
      localStorage.setItem("overlay_widget_positions", JSON.stringify(next));
      return next;
    });
  };

  const toggleAutoAccept = async () => {
    const newState = !autoAccept;
    setAutoAccept(newState);
    localStorage.setItem("auto_accept_enabled", String(newState));
    await invoke("toggle_auto_accept", { enabled: newState });
  };

  useEffect(() => {
    invoke("toggle_auto_accept", { enabled: autoAccept });
  }, [autoAccept]); // Added implicit dependency for mount check but better safely

  useEffect(() => {
    let unlistenLockFn: (() => void) | undefined;
    let unlistenHotkeyFn: (() => void) | undefined;
    let unlistenSettingsFn: (() => void) | undefined;
    let isMounted = true;

    const setupListeners = async () => {
      try {
        const u1 = await listen<boolean>("overlay-lock-state", (event) => {
          if (isMounted) setIsLocked(event.payload);
        });
        if (isMounted) unlistenLockFn = u1;
        else u1();

        const u2 = await listen<boolean>("overlay-hotkey-state", (event) => {
          if (isMounted) setIsHotkeyPressed(event.payload);
        });
        if (isMounted) unlistenHotkeyFn = u2;
        else u2();

        const u3 = await listen("settings-updated", () => {
          if (isMounted) {
            const saved = localStorage.getItem("overlay_widget_settings");
            if (saved) {
              const defaults = {
                gold: { enabled: true, showOnHotkey: false },
                timers: { enabled: true, showOnHotkey: false },
                matchup: { enabled: true, showOnHotkey: false },
                recentPlayers: { enabled: true, showOnHotkey: true },
                allyMonitor: { enabled: true, showOnHotkey: false },
              };
              setWidgetSettings({ ...defaults, ...JSON.parse(saved) });
            }
          }
        });
        if (isMounted) unlistenSettingsFn = u3;
        else u3();
      } catch (error) {
        console.error("Failed to setup listeners", error);
      }
    };

    setupListeners();

    return () => {
      isMounted = false;
      if (unlistenLockFn) unlistenLockFn();
      if (unlistenHotkeyFn) unlistenHotkeyFn();
      if (unlistenSettingsFn) unlistenSettingsFn();
    };
  }, []);

  const isWidgetVisible = (id: string, isHotkeyPressed: boolean) => {
      // If unlocked (Edit Mode), show EVERYTHING to allow moving
      if (!isLocked) return true;
  
      const s = widgetSettings[id];
      if (!s) return true; // Default
      if (!s.enabled) return false;
      // Show if: Not set to "Hotkey Only" OR (Set to "Hotkey Only" AND Hotkey is pressed)
      return !s.showOnHotkey || isHotkeyPressed;
    };

  const updateWidgetVisibility = (
    id: string,
    enabled: boolean,
    showOnHotkey: boolean
  ) => {
    setWidgetSettings((prev) => {
      const next = { ...prev, [id]: { enabled, showOnHotkey } };
      localStorage.setItem("overlay_widget_settings", JSON.stringify(next));
      return next;
    });
  };

  return {
    autoAccept,
    toggleAutoAccept,
    isLocked,
    isHotkeyPressed,
    widgetPositions,
    updateWidgetPosition,
    widgetSettings,
    updateWidgetVisibility,
    isWidgetVisible,
  };
};
