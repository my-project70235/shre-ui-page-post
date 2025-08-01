import React, { useState } from 'react';

const INSTAGRAM_COLORS = [
  '#fff', '#ff0050', '#fffd37', '#00f2ea', '#00ff6a', '#fd3a69', '#a259ff', '#fa7e1e', '#feda75',
];

const TeamButton = ({ label = 'Team', color = '#4CAF50', onClick }) => {
  const [textColor, setTextColor] = useState('#fff');
  const [showPalette, setShowPalette] = useState(false);

  return (
    <div style={{ display: 'inline-block', position: 'relative' }}>
      <button
        onClick={e => {
          e.stopPropagation();
          setShowPalette((v) => !v);
          if (onClick) onClick();
        }}
        style={{
          backgroundColor: '#fff',
          color: textColor,
          border: `2px solid ${color}`,
          borderRadius: '6px',
          padding: '10px 24px',
          fontSize: '16px',
          fontWeight: 'bold',
          cursor: 'pointer',
          boxShadow: '0 2px 6px rgba(0,0,0,0.07)',
          transition: 'all 0.2s',
        }}
      >
        {label}
      </button>
      {showPalette && (
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: '110%',
            transform: 'translateX(-50%)',
            display: 'flex',
            gap: 6,
            background: 'rgba(0,0,0,0.7)',
            borderRadius: 12,
            padding: '6px 10px',
            zIndex: 100,
            boxShadow: '0 2px 8px rgba(0,0,0,0.18)',
            alignItems: 'center',
          }}
          onClick={e => e.stopPropagation()}
        >
          {INSTAGRAM_COLORS.map((c) => (
            <div
              key={c}
              onClick={() => {
                setTextColor(c);
                setShowPalette(false);
              }}
              style={{
                width: 22,
                height: 22,
                borderRadius: '50%',
                background: c,
                border: textColor === c ? '2px solid #fff' : '2px solid transparent',
                cursor: 'pointer',
                boxShadow: '0 1px 4px rgba(0,0,0,0.18)',
                transition: 'border 0.2s',
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default TeamButton; 