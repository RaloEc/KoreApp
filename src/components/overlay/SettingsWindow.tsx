import React, { useState, useEffect, useRef } from "react";
import { invoke } from "@tauri-apps/api/core";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { emit } from "@tauri-apps/api/event";

const WIDGETS = [
  { id: "gold", name: "Diferencia de Oro" },
  { id: "timers", name: "Temporizadores de Jungla" },
  { id: "matchup", name: "Estadísticas de Matchup" },
  { id: "events", name: "Registro de Eventos" },
  { id: "recentPlayers", name: "Jugadores Conocidos" },
  { id: "allyMonitor", name: "Monitor Táctico Aliado" },
];

const getKeyName = (code: number): string => {
  if (code === 9) return "TAB";
  if (code === 16) return "SHIFT";
  if (code === 17) return "CTRL";
  if (code === 18) return "ALT";
  if (code === 32) return "SPACE";
  if (code >= 65 && code <= 90) return String.fromCharCode(code);
  if (code >= 48 && code <= 57) return String.fromCharCode(code);
  return `KEY_${code}`;
};

export const SettingsWindow: React.FC = () => {
  // --- Window Settings ---
  const [sidebarWidth, setSidebarWidth] = useState(() => {
    const saved = localStorage.getItem("overlay_sidebar_width");
    return saved ? parseInt(saved) : 220;
  });
  const [sidebarHeight, setSidebarHeight] = useState(() => {
    const saved = localStorage.getItem("overlay_sidebar_height");
    return saved ? parseInt(saved) : 700;
  });
  const [sidebarOffsetX, setSidebarOffsetX] = useState(() => {
    const saved = localStorage.getItem("overlay_sidebar_offset_x");
    return saved ? parseInt(saved) : 0;
  });
  const [sidebarOffsetY, setSidebarOffsetY] = useState(() => {
    const saved = localStorage.getItem("overlay_sidebar_offset_y");
    return saved ? parseInt(saved) : 0;
  });

  // --- Widget Settings ---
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
    return saved ? { ...defaults, ...JSON.parse(saved) } : defaults;
  });

  // --- Hotkey Settings ---
  const [hotkeys, setHotkeys] = useState<number[]>([9]); // Default Tab
  const [isRecording, setIsRecording] = useState(false);
  const recordingKeys = useRef<Set<number>>(new Set());

  // Load initial hotkeys logic could be here if we saved it in localStorage too,
  // but for now we rely on backend default or what we send.
  // Actually, let's allow saving hotkeys to localStorage to persist across reloads
  // before backend is ready (though backend holds the runtime state).
  useEffect(() => {
    const saved = localStorage.getItem("overlay_hotkey_codes");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setHotkeys(parsed);
          invoke("update_hotkey", { codes: parsed });
        }
      } catch (e) {}
    }
  }, []);

  // Sync Window Config
  useEffect(() => {
    const syncSettings = async () => {
      try {
        await invoke("update_overlay_dimensions", {
          width: sidebarWidth,
          height: sidebarHeight,
        });
        await invoke("update_overlay_offset", {
          x: sidebarOffsetX,
          y: sidebarOffsetY,
        });

        localStorage.setItem("overlay_sidebar_width", sidebarWidth.toString());
        localStorage.setItem(
          "overlay_sidebar_height",
          sidebarHeight.toString(),
        );
        localStorage.setItem(
          "overlay_sidebar_offset_x",
          sidebarOffsetX.toString(),
        );
        localStorage.setItem(
          "overlay_sidebar_offset_y",
          sidebarOffsetY.toString(),
        );
      } catch (error) {
        console.error("Error syncing settings:", error);
      }
    };
    syncSettings();
  }, [sidebarWidth, sidebarHeight, sidebarOffsetX, sidebarOffsetY]);

  // Sync Widget Config
  useEffect(() => {
    localStorage.setItem(
      "overlay_widget_settings",
      JSON.stringify(widgetSettings),
    );
    emit("settings-updated");
  }, [widgetSettings]);

  const handleClose = async () => {
    const win = getCurrentWindow();
    await win.close();
  };

  const toggleWidgetEnabled = (id: string) => {
    setWidgetSettings((prev) => ({
      ...prev,
      [id]: { ...prev[id], enabled: !prev[id].enabled },
    }));
  };

  const toggleWidgetHotkey = (id: string) => {
    setWidgetSettings((prev) => ({
      ...prev,
      [id]: { ...prev[id], showOnHotkey: !prev[id].showOnHotkey },
    }));
  };

  // Hotkey Recording Logic
  useEffect(() => {
    if (!isRecording) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      // Ignore repeats
      if (e.repeat) return;

      recordingKeys.current.add(e.keyCode);
      // Force update to show currently held keys
      setHotkeys(Array.from(recordingKeys.current));
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      e.preventDefault();
      // Stop recording on release
      setIsRecording(false);
      const finalKeys = Array.from(recordingKeys.current);
      if (finalKeys.length > 0) {
        setHotkeys(finalKeys);
        localStorage.setItem("overlay_hotkey_codes", JSON.stringify(finalKeys));
        invoke("update_hotkey", { codes: finalKeys });
      }
      recordingKeys.current.clear();
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, [isRecording]);

  return (
    <div className="h-screen bg-[#0b0b0e] text-white p-4 flex flex-col font-sans select-none border border-white/10">
      <div className="flex items-center justify-between mb-4 border-b border-white/5 pb-2">
        <div className="flex-1 h-full flex items-center" data-tauri-drag-region>
          <h3 className="text-sm font-bold uppercase tracking-widest text-gray-200 pointer-events-none">
            Configuración Overlay
          </h3>
        </div>
        <button
          onClick={handleClose}
          className="text-gray-400 hover:text-white transition-colors ml-2 cursor-pointer z-50"
        >
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
            <path
              fillRule="evenodd"
              d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
              clipRule="evenodd"
            />
          </svg>
        </button>
      </div>

      <div className="space-y-6 overflow-y-auto flex-1 pr-1 custom-scrollbar">
        {/* Atajos */}
        <div className="space-y-2 bg-white/5 p-3 rounded-lg">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-xs uppercase font-bold text-amber-500">
              Tecla de Activación
            </span>
            <div className="h-px bg-white/10 flex-1"></div>
          </div>
          <div className="flex flex-col gap-2">
            <p className="text-[10px] text-gray-400">
              Presione el botón para grabar la combinación de teclas que
              mostrará/ocultará los widgets configurados.
            </p>
            <button
              onClick={() => {
                recordingKeys.current.clear();
                setIsRecording(true);
              }}
              className={`w-full py-3 rounded text-xs font-bold uppercase tracking-widest transition-all ${
                isRecording
                  ? "bg-red-500/20 text-red-400 animate-pulse border border-red-500/50"
                  : "bg-white/10 hover:bg-white/15 text-white border border-transparent"
              }`}
            >
              {isRecording ? (
                "Presione teclas..."
              ) : (
                <div className="flex items-center justify-center gap-2">
                  {hotkeys.map((k) => (
                    <span
                      key={k}
                      className="bg-black/40 px-2 py-1 rounded border border-white/10 text-[10px]"
                    >
                      {getKeyName(k)}
                    </span>
                  ))}
                </div>
              )}
            </button>
          </div>
        </div>

        {/* Widgets */}
        <div className="space-y-2 bg-white/5 p-3 rounded-lg">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-xs uppercase font-bold text-purple-400">
              Widgets Visibles
            </span>
            <div className="h-px bg-white/10 flex-1"></div>
          </div>
          <div className="flex flex-col gap-3">
            {WIDGETS.map((widget) => {
              const settings = widgetSettings[widget.id] || {
                enabled: true,
                showOnHotkey: false,
              };
              return (
                <div
                  key={widget.id}
                  className="flex items-center justify-between p-2 bg-black/20 rounded"
                >
                  <div className="flex flex-col">
                    <span className="text-xs font-semibold text-gray-200">
                      {widget.name}
                    </span>
                    <span className="text-[9px] text-gray-500">
                      {settings.showOnHotkey
                        ? "Visible solo al presionar tecla"
                        : "Siempre visible"}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    {/* Hotkey Toggle Button */}
                    <button
                      onClick={() => toggleWidgetHotkey(widget.id)}
                      className={`p-1.5 rounded transition-colors ${
                        settings.showOnHotkey
                          ? "text-amber-400 bg-amber-500/10 hover:bg-amber-500/20"
                          : "text-gray-600 bg-white/5 hover:bg-white/10"
                      }`}
                      title="Mostrar solo con atajo"
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className="w-3.5 h-3.5"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M18 3a3 3 0 0 0-3 3v12a3 3 0 0 0 3 3 3 3 0 0 0 3-3 3 3 0 0 0-3-3H6a3 3 0 0 0-3 3 3 3 0 0 0 3-3 3 3 0 0 0 3-3V6a3 3 0 0 0-3-3 3 3 0 0 0-3 3 3 3 0 0 0 3 3h12a3 3 0 0 0 3-3 3 3 0 0 0-3-3z"></path>
                      </svg>
                    </button>

                    {/* Enable Toggle Checkbox */}
                    <div
                      onClick={() => toggleWidgetEnabled(widget.id)}
                      className={`w-9 h-5 rounded-full flex items-center p-0.5 cursor-pointer transition-colors ${
                        settings.enabled ? "bg-green-500" : "bg-gray-600"
                      }`}
                    >
                      <div
                        className={`w-4 h-4 bg-white rounded-full shadow-sm transform transition-transform ${
                          settings.enabled ? "translate-x-4" : "translate-x-0"
                        }`}
                      ></div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Posición y Dimensiones (Original) */}
        <div className="space-y-4 bg-white/5 p-3 rounded-lg pt-2 opacity-80 hover:opacity-100 transition-opacity">
          <div
            className="flex items-center justify-between cursor-pointer"
            onClick={() => {
              // Optional collapse logic could go here
            }}
          >
            <span className="text-[10px] uppercase font-bold text-gray-500">
              Opciones Avanzadas (Mover Sidebar)
            </span>
          </div>

          <div>
            <div className="flex justify-between text-[10px] text-gray-400 mb-1">
              <span>Horizontal (X)</span>
              <span className="text-white font-mono">{sidebarOffsetX}px</span>
            </div>
            <input
              type="range"
              min="-500"
              max="1920"
              step="1"
              value={sidebarOffsetX}
              onChange={(e) => setSidebarOffsetX(parseInt(e.target.value))}
              className="w-full h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-gray-500"
            />
          </div>
          <div>
            <div className="flex justify-between text-[10px] text-gray-400 mb-1">
              <span>Vertical (Y)</span>
              <span className="text-white font-mono">{sidebarOffsetY}px</span>
            </div>
            <input
              type="range"
              min="-200"
              max="1080"
              step="1"
              value={sidebarOffsetY}
              onChange={(e) => setSidebarOffsetY(parseInt(e.target.value))}
              className="w-full h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-gray-500"
            />
          </div>
        </div>
      </div>

      <div className="mt-4 pt-4 border-t border-white/5 flex flex-col gap-2">
        <button
          onClick={() => {
            setSidebarOffsetX(0);
            setSidebarOffsetY(0);
            setSidebarWidth(220);
            setSidebarHeight(700);
            setHotkeys([9]);
            invoke("update_hotkey", { codes: [9] });
            const defaults = {
              gold: { enabled: true, showOnHotkey: true },
              timers: { enabled: true, showOnHotkey: true },
              events: { enabled: true, showOnHotkey: true },
              matchup: { enabled: true, showOnHotkey: true },
              recentPlayers: { enabled: true, showOnHotkey: true },
              allyMonitor: { enabled: true, showOnHotkey: false },
            };
            setWidgetSettings(defaults);
          }}
          className="w-full bg-red-500/20 hover:bg-red-500/30 text-red-400 text-[10px] font-bold py-2 rounded transition-colors uppercase tracking-wider"
        >
          Resetear Todo
        </button>
      </div>
    </div>
  );
};
