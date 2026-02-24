import { getCurrentWindow } from "@tauri-apps/api/window";
import { getAllWebviewWindows } from "@tauri-apps/api/webviewWindow";
import { invoke } from "@tauri-apps/api/core";
import { useState, useEffect } from "react";

const appWindow = getCurrentWindow();

export function TitleBar() {
  const [overlayVisible, setOverlayVisible] = useState(true);

  const handleMinimize = async () => {
    await appWindow.minimize();
  };

  const handleClose = async () => {
    await appWindow.close();
  };

  const handleDragStart = async () => {
    await appWindow.startDragging();
  };

  const handleOpenSettings = async () => {
    await invoke("open_settings_window");
  };

  const toggleOverlay = async () => {
    try {
      const windows = getAllWebviewWindows();
      const windowsArray = Array.isArray(windows)
        ? windows
        : Object.values(windows);
      const overlayWindow = windowsArray.find((w) => w.label === "overlay");

      if (overlayWindow) {
        if (overlayVisible) {
          await overlayWindow.hide();
          setOverlayVisible(false);
        } else {
          await overlayWindow.show();
          setOverlayVisible(true);
        }
      }
    } catch (error) {
      console.error("Error toggling overlay:", error);
    }
  };

  // Check initial overlay state
  useEffect(() => {
    const checkOverlay = async () => {
      try {
        const windows = getAllWebviewWindows();
        const windowsArray = Array.isArray(windows)
          ? windows
          : Object.values(windows);
        const overlayWindow = windowsArray.find((w) => w.label === "overlay");

        if (overlayWindow) {
          const visible = await overlayWindow.isVisible();
          setOverlayVisible(visible);
        }
      } catch (error) {
        // Silently fail - overlay might not be created yet
      }
    };
    checkOverlay();
  }, []);

  return (
    <div className="h-12 glass-nav fixed top-0 left-0 right-0 flex items-center justify-between px-4 z-50 select-none">
      {/* Draggable area */}
      <div
        onMouseDown={handleDragStart}
        className="flex items-center gap-3 flex-1 h-full cursor-move"
      >
        <div className="w-6 h-6 bg-linear-to-tr from-blue-500 to-emerald-500 rounded-md flex items-center justify-center shadow-lg pointer-events-none">
          <span className="text-[10px] font-black text-black">K</span>
        </div>
        <span className="text-sm font-bold tracking-tight text-white/90 pointer-events-none">
          KoreApp Sync
        </span>
      </div>

      {/* Window controls */}
      <div className="flex items-center gap-1">
        {/* Settings Button */}
        <button
          onClick={handleOpenSettings}
          className="w-10 h-12 flex items-center justify-center hover:bg-white/5 transition-colors"
          title="Configuración de Overlay"
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="text-gray-300"
          >
            <circle cx="12" cy="12" r="3"></circle>
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
          </svg>
        </button>

        {/* Overlay Toggle */}
        <button
          onClick={toggleOverlay}
          className={`w-10 h-12 flex items-center justify-center transition-all ${
            overlayVisible
              ? "bg-indigo-500/20 hover:bg-indigo-500/30"
              : "hover:bg-white/5"
          }`}
          title={overlayVisible ? "Ocultar Overlay" : "Mostrar Overlay"}
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            {overlayVisible ? (
              // Eye icon (visible)
              <>
                <path
                  d="M8 3C4.5 3 1.73 5.11 1 8c.73 2.89 3.5 5 7 5s6.27-2.11 7-5c-.73-2.89-3.5-5-7-5z"
                  stroke="white"
                  strokeOpacity="0.8"
                  strokeWidth="1.2"
                  fill="none"
                />
                <circle
                  cx="8"
                  cy="8"
                  r="2"
                  stroke="white"
                  strokeOpacity="0.8"
                  strokeWidth="1.2"
                  fill="none"
                />
              </>
            ) : (
              // Eye slash icon (hidden)
              <>
                <path
                  d="M8 3C4.5 3 1.73 5.11 1 8c.73 2.89 3.5 5 7 5s6.27-2.11 7-5c-.73-2.89-3.5-5-7-5z"
                  stroke="white"
                  strokeOpacity="0.4"
                  strokeWidth="1.2"
                  fill="none"
                />
                <line
                  x1="2"
                  y1="2"
                  x2="14"
                  y2="14"
                  stroke="white"
                  strokeOpacity="0.8"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                />
              </>
            )}
          </svg>
        </button>

        <button
          onClick={handleMinimize}
          className="w-10 h-12 flex items-center justify-center hover:bg-white/5 transition-colors"
        >
          <svg
            width="12"
            height="1"
            viewBox="0 0 12 1"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <rect width="12" height="1" fill="white" fillOpacity="0.8" />
          </svg>
        </button>
        <button
          onClick={handleClose}
          className="w-10 h-12 flex items-center justify-center hover:bg-red-500/80 transition-colors group"
        >
          <svg
            width="10"
            height="10"
            viewBox="0 0 10 10"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M1 1L9 9M9 1L1 9"
              stroke="white"
              strokeOpacity="0.8"
              strokeWidth="1.2"
              strokeLinecap="round"
              className="group-hover:stroke-white"
            />
          </svg>
        </button>
      </div>
    </div>
  );
}
