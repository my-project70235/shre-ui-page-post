import React, { useRef, useState } from "react";

const PickFile = ({ onFileSelect }) => {
  const fileInputRef = useRef(null);
  const [selectedFile, setSelectedFile] = useState(null);

  const handleIconClick = () => {
    fileInputRef.current.click();
  };

  const handleFileChange = (event) => {
    const file = event.target.files[0];
    if (file) {
      setSelectedFile(file);
      if (onFileSelect) {
        onFileSelect(file);
      }
    }
  };

  return (
    <div style={{ display: "flex", alignItems: "center" }}>
      <button
        type="button"
        onClick={handleIconClick}
        style={{ background: "none", border: "none", cursor: "pointer" }}
        aria-label="Attach file"
      >
        {/* Paper clip icon (SVG) */}
        <svg width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
          <path d="M21.44 11.05l-8.49 8.49a5 5 0 01-7.07-7.07l9.19-9.19a3 3 0 014.24 4.24l-9.2 9.19a1 1 0 01-1.41-1.41l8.49-8.49" />
        </svg>
      </button>
      <input
        type="file"
        accept="image/*,image/gif"
        ref={fileInputRef}
        style={{ display: "none" }}
        onChange={handleFileChange}
      />
      {selectedFile && (
        <span style={{ marginLeft: "8px", fontSize: "0.9em" }}>{selectedFile.name}</span>
      )}
    </div>
  );
};

export default PickFile; 