import React, { useState, useRef, useEffect } from 'react';

const DraggableText = ({ text, position, setPosition, color, fontWeight = 'bold', fontStyle = 'normal', fontSize = 20, fontFamily = 'inherit', background = 'rgba(0,0,0,0.8)', textAlign = 'center', boxShadow = '0 2px 12px rgba(0,0,0,0.5)' }) => {
  const [isDragging, setIsDragging] = useState(false);
  const dragRef = useRef(null);
  const startPos = useRef({ x: 0, y: 0 });

  const handleMouseDown = (e) => {
    e.preventDefault();
    e.stopPropagation();
    
    setIsDragging(true);
    startPos.current = {
      x: e.clientX - position.x,
      y: e.clientY - position.y
    };
    
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  };

  const handleMouseMove = (e) => {
    if (!isDragging) return;
    
    e.preventDefault();
    
    const newX = e.clientX - startPos.current.x;
    const newY = e.clientY - startPos.current.y;
    
    // Constrain to story box boundaries (300x450)
    const maxX = 300 - 120; // story width - text width
    const maxY = 450 - 60;  // story height - text height
    
    const constrainedX = Math.max(0, Math.min(newX, maxX));
    const constrainedY = Math.max(0, Math.min(newY, maxY));
    
    setPosition({
      x: constrainedX,
      y: constrainedY
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
    document.removeEventListener('mousemove', handleMouseMove);
    document.removeEventListener('mouseup', handleMouseUp);
  };

  useEffect(() => {
    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, []);

  return (
    <div
      ref={dragRef}
      onMouseDown={handleMouseDown}
      style={{
        position: 'absolute',
        left: position.x,
        top: position.y,
        cursor: isDragging ? 'grabbing' : 'grab',
        userSelect: 'none',
        background: background,
        padding: '12px 20px',
        borderRadius: '16px',
        boxShadow: boxShadow,
        fontWeight: fontWeight,
        fontStyle: fontStyle,
        fontSize: fontSize,
        color: color || 'white',
        zIndex: 30,
        minWidth: '120px',
        textAlign: textAlign,
        letterSpacing: '1px',
        lineHeight: '1.3',
        fontFamily: fontFamily,
        whiteSpace: 'pre-line',
        wordBreak: 'break-word',
        maxWidth: '90%',
        border: isDragging ? '2px solid #fff' : 'none',
        transform: isDragging ? 'scale(1.05)' : 'scale(1)',
        transition: 'transform 0.1s ease',
        pointerEvents: 'auto',
        touchAction: 'none',
      }}
    >
      {text}
    </div>
  );
};

export default DraggableText; 