"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ButtonHTMLAttributes } from "react";

interface GradientButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children?: React.ReactNode;
  width?: string;
  height?: string;
}

const GradientButton = ({
  children,
  width = "auto",
  height = "48px",
  className = "",
  disabled = false,
  ...props
}: GradientButtonProps) => {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [isListening, setIsListening] = useState(false);
  const [circles, setCircles] = useState<
    Array<{ id: number; x: number; y: number; fadeState: "in" | "out" | null }>
  >([]);
  const lastAddedRef = useRef(0);

  const createCircle = useCallback((x: number, y: number) => {
    setCircles((prev) => [
      ...prev,
      { id: Date.now(), x, y, fadeState: null },
    ]);
  }, []);

  const handlePointerMove = useCallback(
    (event: React.PointerEvent<HTMLButtonElement>) => {
      if (!isListening) return;
      const currentTime = Date.now();
      if (currentTime - lastAddedRef.current > 100) {
        lastAddedRef.current = currentTime;
        const rect = event.currentTarget.getBoundingClientRect();
        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;
        createCircle(x, y);
      }
    },
    [isListening, createCircle],
  );

  const handlePointerEnter = useCallback(() => {
    setIsListening(true);
  }, []);

  const handlePointerLeave = useCallback(() => {
    setIsListening(false);
  }, []);

  useEffect(() => {
    circles.forEach((circle) => {
      if (!circle.fadeState) {
        setTimeout(() => {
          setCircles((prev) =>
            prev.map((c) =>
              c.id === circle.id ? { ...c, fadeState: "in" } : c,
            ),
          );
        }, 0);

        setTimeout(() => {
          setCircles((prev) =>
            prev.map((c) =>
              c.id === circle.id ? { ...c, fadeState: "out" } : c,
            ),
          );
        }, 1000);

        setTimeout(() => {
          setCircles((prev) => prev.filter((c) => c.id !== circle.id));
        }, 2200);
      }
    });
  }, [circles]);

  return (
    <button
      ref={buttonRef}
      disabled={disabled}
      className={`
        relative isolate px-6 rounded-[50px] cursor-pointer
        flex items-center justify-center overflow-hidden
        text-white font-medium text-sm leading-6
        bg-black
        ${disabled ? "opacity-50 cursor-not-allowed" : ""}
        ${className}
      `}
      style={{ minWidth: width, height, backgroundColor: "#000" }}
      onPointerMove={handlePointerMove}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
      {...props}
    >
      {circles.map(({ id, x, y, fadeState }) => (
        <div
          key={id}
          className={`
            absolute w-3 h-3 -translate-x-1/2 -translate-y-1/2 rounded-full
            blur-lg pointer-events-none z-[-1] transition-opacity duration-300
            ${fadeState === "in" ? "opacity-75" : ""}
            ${fadeState === "out" ? "opacity-0 duration-[1.2s]" : ""}
            ${!fadeState ? "opacity-0" : ""}
          `}
          style={{
            left: x,
            top: y,
            background:
              "radial-gradient(circle, rgba(255,255,255,0.8) 0%, rgba(255,255,255,0) 70%)",
          }}
        />
      ))}
      <span className="flex items-center justify-center whitespace-nowrap">
        {children}
      </span>
    </button>
  );
};

export default GradientButton;
