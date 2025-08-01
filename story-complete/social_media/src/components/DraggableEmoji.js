import React, { useRef, useEffect } from "react";

const DraggableEmoji = ({
  emoji = "😀",
  size = 48,
  position = { x: 0, y: 0 },
  setPosition = () => {},
  containerWidth,
  containerHeight,
  onWheel,
}) => {
  const dragging = useRef(false);
  const offset = useRef({ x: 0, y: 0 });

  const onMouseDown = (e) => {
    dragging.current = true;
    offset.current = {
      x: e.clientX - position.x,
      y: e.clientY - position.y,
    };
    document.body.style.userSelect = "none";
  };

  useEffect(() => {
    const onMouseMove = (e) => {
      if (!dragging.current) return;
      let x = e.clientX - offset.current.x;
      let y = e.clientY - offset.current.y;
      // Restrict to container if given
      if (containerWidth && containerHeight) {
        const minX = 0;
        const minY = 0;
        const maxX = containerWidth - size;
        const maxY = containerHeight - size;
        x = Math.max(minX, Math.min(x, maxX));
        y = Math.max(minY, Math.min(y, maxY));
      }
      setPosition(x, y);
    };
    const onMouseUp = () => {
      dragging.current = false;
      document.body.style.userSelect = "";
    };
    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
    return () => {
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
    };
    // eslint-disable-next-line
  }, [setPosition, containerWidth, containerHeight, size, position]);

  // Fallback for missing position
  const safePosition = position && typeof position.x === 'number' && typeof position.y === 'number' ? position : { x: 0, y: 0 };

  return (
    <div
      onMouseDown={onMouseDown}
      onWheel={onWheel}
      style={{
        position: containerWidth && containerHeight ? "absolute" : "fixed",
        left: safePosition.x,
        top: safePosition.y,
        fontSize: size,
        cursor: dragging.current ? "grabbing" : "grab",
        userSelect: "none",
        zIndex: 1000,
      }}
    >
      {emoji}
    </div>
  );
};

export default DraggableEmoji; 