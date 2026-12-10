"use client";

import { memo, useEffect, useImperativeHandle, useRef, type Ref } from "react";

export type KeyPressVariant = "correct" | "wrong" | "neutral";

export interface VisualKeyboardHandle {
  pressKey: (code: string, variant: KeyPressVariant) => void;
}

interface VisualKeyboardProps {
  ref?: Ref<VisualKeyboardHandle>;
}

interface KeyDef {
  code: string;
  label: string;
  widthClass?: string;
}

const KEYBOARD_ROWS: KeyDef[][] = [
  [
    { code: "Backquote", label: "`" },
    { code: "Digit1", label: "1" },
    { code: "Digit2", label: "2" },
    { code: "Digit3", label: "3" },
    { code: "Digit4", label: "4" },
    { code: "Digit5", label: "5" },
    { code: "Digit6", label: "6" },
    { code: "Digit7", label: "7" },
    { code: "Digit8", label: "8" },
    { code: "Digit9", label: "9" },
    { code: "Digit0", label: "0" },
    { code: "Minus", label: "-" },
    { code: "Equal", label: "=" },
    { code: "Backspace", label: "bksp", widthClass: "w-16 sm:w-20" },
  ],
  [
    { code: "Tab", label: "tab", widthClass: "w-12 sm:w-14" },
    { code: "KeyQ", label: "q" },
    { code: "KeyW", label: "w" },
    { code: "KeyE", label: "e" },
    { code: "KeyR", label: "r" },
    { code: "KeyT", label: "t" },
    { code: "KeyY", label: "y" },
    { code: "KeyU", label: "u" },
    { code: "KeyI", label: "i" },
    { code: "KeyO", label: "o" },
    { code: "KeyP", label: "p" },
    { code: "BracketLeft", label: "[" },
    { code: "BracketRight", label: "]" },
    { code: "Backslash", label: "\\", widthClass: "w-12 sm:w-14" },
  ],
  [
    { code: "CapsLock", label: "caps", widthClass: "w-14 sm:w-16" },
    { code: "KeyA", label: "a" },
    { code: "KeyS", label: "s" },
    { code: "KeyD", label: "d" },
    { code: "KeyF", label: "f" },
    { code: "KeyG", label: "g" },
    { code: "KeyH", label: "h" },
    { code: "KeyJ", label: "j" },
    { code: "KeyK", label: "k" },
    { code: "KeyL", label: "l" },
    { code: "Semicolon", label: ";" },
    { code: "Quote", label: "'" },
    { code: "Enter", label: "enter", widthClass: "w-16 sm:w-20" },
  ],
  [
    { code: "ShiftLeft", label: "shift", widthClass: "w-18 sm:w-22" },
    { code: "KeyZ", label: "z" },
    { code: "KeyX", label: "x" },
    { code: "KeyC", label: "c" },
    { code: "KeyV", label: "v" },
    { code: "KeyB", label: "b" },
    { code: "KeyN", label: "n" },
    { code: "KeyM", label: "m" },
    { code: "Comma", label: "," },
    { code: "Period", label: "." },
    { code: "Slash", label: "/" },
    { code: "ShiftRight", label: "shift", widthClass: "w-18 sm:w-22" },
  ],
  [
    { code: "ControlLeft", label: "ctrl", widthClass: "w-12 sm:w-14" },
    { code: "AltLeft", label: "alt", widthClass: "w-12 sm:w-14" },
    { code: "Space", label: "space", widthClass: "w-48 sm:w-64" },
    { code: "AltRight", label: "alt", widthClass: "w-12 sm:w-14" },
    { code: "ControlRight", label: "ctrl", widthClass: "w-12 sm:w-14" },
  ],
];

const CORRECT_CLASSES = [
  "!opacity-100",
  "!scale-100",
  "!bg-emerald-400/25",
  "!shadow-[0_0_12px_rgba(52,211,153,0.45)]",
];

const WRONG_CLASSES = [
  "!opacity-100",
  "!scale-100",
  "!bg-red-500/30",
  "!shadow-[0_0_12px_rgba(239,68,68,0.5)]",
];

const NEUTRAL_CLASSES = [
  "!opacity-100",
  "!scale-100",
  "!bg-[#e2b714]/25",
  "!shadow-[0_0_12px_rgba(226,183,20,0.45)]",
];

const ALL_ACTIVE_CLASSES = [
  ...CORRECT_CLASSES,
  ...WRONG_CLASSES,
  ...NEUTRAL_CLASSES,
];

const MODIFIER_CODES = new Set([
  "ShiftLeft",
  "ShiftRight",
  "ControlLeft",
  "ControlRight",
  "AltLeft",
  "AltRight",
  "CapsLock",
  "Tab",
  "Enter",
]);

export const VisualKeyboard = memo(function VisualKeyboard({ ref }: VisualKeyboardProps) {
  const dotRefs = useRef<Map<string, HTMLSpanElement>>(new Map());

  useImperativeHandle(
    ref,
    () => ({
      pressKey(code: string, variant: KeyPressVariant) {
        const dot = dotRefs.current.get(code);
        if (!dot) return;
        dot.classList.remove(...ALL_ACTIVE_CLASSES);
        if (variant === "correct") {
          dot.classList.add(...CORRECT_CLASSES);
        } else if (variant === "wrong") {
          dot.classList.add(...WRONG_CLASSES);
        } else {
          dot.classList.add(...NEUTRAL_CLASSES);
        }
      },
    }),
    []
  );

  useEffect(() => {
    const refs = dotRefs.current;

    function handleKeyDown(e: KeyboardEvent) {
      if (!MODIFIER_CODES.has(e.code)) return;
      const dot = refs.get(e.code);
      if (!dot) return;
      dot.classList.remove(...ALL_ACTIVE_CLASSES);
      dot.classList.add(...NEUTRAL_CLASSES);
    }

    function handleKeyUp(e: KeyboardEvent) {
      const dot = refs.get(e.code);
      if (!dot) return;
      dot.classList.remove(...ALL_ACTIVE_CLASSES);
    }

    function handleBlur() {
      for (const dot of refs.values()) {
        dot.classList.remove(...ALL_ACTIVE_CLASSES);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    window.addEventListener("blur", handleBlur);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      window.removeEventListener("blur", handleBlur);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="hidden flex-col items-center gap-1.5 rounded-2xl border border-zinc-800/80 bg-[#2c2e31]/70 p-4 select-none md:flex"
    >
      {KEYBOARD_ROWS.map((row, rIdx) => (
        <div key={rIdx} className="flex items-center justify-center gap-1.5">
          {row.map((keyDef) => (
            <div
              key={keyDef.code}
              className={`relative flex h-9 items-center justify-center overflow-hidden rounded-md border border-zinc-700/70 bg-[#323437] font-mono text-xs font-medium text-[#d1d0c5] ${
                keyDef.widthClass ?? "w-9 sm:w-10"
              }`}
            >
              <span
                ref={(el) => {
                  if (el) {
                    dotRefs.current.set(keyDef.code, el);
                  } else {
                    dotRefs.current.delete(keyDef.code);
                  }
                }}
                className="pointer-events-none absolute h-7 w-7 scale-50 rounded-full opacity-0 transition-all duration-75"
              />
              <span className="relative z-10">{keyDef.label}</span>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
});
