import React, { useState } from 'react';

const INSTAGRAM_COLORS = [
  '#fff', '#ff0050', '#fffd37', '#00f2ea', '#00ff6a', '#fd3a69', '#a259ff', '#fa7e1e', '#feda75',
];

const TeamTextColorDemo = () => {
  const [text, setText] = useState('');
  const [textColor, setTextColor] = useState('#fff');
  const [showPalette, setShowPalette] = useState(false);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16, marginTop: 32 }}>
      {/* Displayed text in selected color */}
      <div
        style={{
          minHeight: 40,
          fontWeight: 900,
          fontSize: 28,
          textAlign: 'center',
          background: 'rgba(0,0,0,0.18)',
          borderRadius: 16,
          padding: '12px 20px',
          color: textColor,
          maxWidth: 400,
          overflow: 'hidden',
          wordBreak: 'break-word',
          whiteSpace: 'pre-line',
          boxSizing: 'border-box',
          textShadow: '0 2px 8px rgba(0,0,0,0.25)',
          letterSpacing: 1.2,
        }}
      >
        {text}
      </div>
      {/* Text input */}
      <input
        type="text"
        value={text}
        onChange={e => setText(e.target.value)}
        placeholder="Type your text..."
        style={{
          padding: '10px 16px',
          borderRadius: 8,
          border: '1px solid #ccc',
          fontSize: 18,
          width: 320,
          marginBottom: 8,
        }}
      />
      {/* TeamButton with palette */}
      <div style={{ position: 'relative', display: 'inline-block' }}>
        <button
          onClick={e => {
            e.stopPropagation();
            setShowPalette((v) => !v);
          }}
          style={{
            backgroundColor: '#fff',
            color: textColor,
            border: `2px solid #4CAF50`,
            borderRadius: '6px',
            padding: '10px 24px',
            fontSize: '16px',
            fontWeight: 'bold',
            cursor: 'pointer',
            boxShadow: '0 2px 6px rgba(0,0,0,0.07)',
            transition: 'all 0.2s',
          }}
        >
          Team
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
    </div>
  );
};

export default TeamTextColorDemo; 