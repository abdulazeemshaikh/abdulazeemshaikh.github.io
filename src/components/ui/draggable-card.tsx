"use client";
import { cn } from "@/lib/utils";
import React, { useRef, useState, useEffect } from "react";
import { motion } from "motion/react";

export const DraggableCardBody = ({
  className,
  style,
  children,
}: {
  key?: React.Key;
  className?: string;
  style?: React.CSSProperties;
  children?: React.ReactNode;
}) => {
  const dragged = useRef(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const [constraints, setConstraints] = useState({
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  });

  useEffect(() => {
    // Keep a wide drag area that updates with the viewport so the cards never
    // hit an invisible wall while being moved around.
    const updateConstraints = () => {
      if (typeof window !== "undefined") {
        setConstraints({
          top: -window.innerHeight * 1.2,
          left: -window.innerWidth * 1.2,
          right: window.innerWidth * 1.2,
          bottom: window.innerHeight * 1.2,
        });
      }
    };

    updateConstraints();
    window.addEventListener("resize", updateConstraints);

    return () => {
      window.removeEventListener("resize", updateConstraints);
    };
  }, []);

  return (
    <motion.div
      ref={cardRef}
      drag
      dragConstraints={constraints}
      dragMomentum={false}
      dragElastic={0.06}
      onDragStart={() => {
        dragged.current = true;
        document.body.style.cursor = "grabbing";
        if (cardRef.current) cardRef.current.style.zIndex = "200";
      }}
      onDragEnd={() => {
        document.body.style.cursor = "default";
        if (cardRef.current) cardRef.current.style.zIndex = "";

        // Let the trailing click event from this gesture pass before
        // re-enabling normal clicks inside the card.
        window.setTimeout(() => {
          dragged.current = false;
        }, 0);
      }}
      onClickCapture={(e) => {
        if (dragged.current) {
          e.preventDefault();
          e.stopPropagation();
        }
      }}
      style={{
        willChange: "transform",
        ...style,
      }}
      className={cn(
        "relative min-h-96 w-80 select-none overflow-hidden rounded-md bg-neutral-100 p-6 shadow-2xl",
        className,
      )}
    >
      {children}
    </motion.div>
  );
};

export const DraggableCardContainer = ({
  className,
  children,
}: {
  className?: string;
  children?: React.ReactNode;
}) => {
  return (
    <div className={cn("relative", className)}>{children}</div>
  );
};
