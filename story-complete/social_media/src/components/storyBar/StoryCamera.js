import React, { useRef, useState, useEffect } from 'react';
import { useMutation } from '@apollo/client';
import { FaMagic, FaFont, FaMusic, FaSmile, FaPlus, FaPalette, FaLink, FaHashtag, FaUser, FaQuestion, FaPoll, FaSearch, FaMapMarkerAlt, FaUserCircle, FaCheckCircle, FaAngry } from 'react-icons/fa';
import { UPLOAD_STORY } from '../../graphql/mutations';
import DraggableEmoji from '../DraggableEmoji';
import DraggableText from '../DraggableText';
import { v4 as uuidv4 } from 'uuid';

const STORY_WIDTH = 360;
const STORY_HEIGHT = 640;

const filters = [
  { name: 'None', css: '' },
  { name: 'Bright', css: 'brightness(1.2) saturate(1.2)' },
  { name: 'B&W', css: 'grayscale(1)' },
  { name: 'Sepia', css: 'sepia(1)' },
  { name: 'Cool', css: 'contrast(1.1) hue-rotate(180deg)' },
  { name: 'Warm', css: 'contrast(1.1) hue-rotate(-20deg)' },
];

// Restore dummySongs and showSongList
const dummySongs = [
  { title: 'Song 1', artist: 'Artist A' },
  { title: 'Song 2', artist: 'Artist B' },
  { title: 'Song 3', artist: 'Artist C' },
];

const textStyles = [
  { color: 'white', fontWeight: 800, fontStyle: 'normal', fontFamily: 'Arial, sans-serif' },
  { color: '#ffeb3b', fontWeight: 800, fontStyle: 'italic', fontFamily: 'Comic Sans MS, cursive, sans-serif' },
  { color: '#00e676', fontWeight: 800, fontStyle: 'normal', fontFamily: 'Courier New, monospace' },
  { color: '#ff1744', fontWeight: 800, fontStyle: 'normal', fontFamily: 'Impact, Charcoal, sans-serif' },
];

// Instagram-style color palette
const INSTAGRAM_COLORS = [
  '#fff', '#ff0050', '#fffd37', '#00f2ea', '#00ff6a', '#fd3a69', '#a259ff', '#fa7e1e', '#feda75',
];

const TEXT_STYLE_PRESETS = {
  modern: {
    label: 'Modern',
    fontWeight: 'bold',
    fontStyle: 'normal',
    fontSize: 32,
    fontFamily: 'Arial, sans-serif',
    textTransform: 'none',
    background: 'rgba(0,0,0,0.7)',
    color: '#fff',
    textAlign: 'center',
    boxShadow: '0 2px 12px rgba(0,0,0,0.5)',
  },
  classic: {
    label: 'Classic',
    fontWeight: 'normal',
    fontStyle: 'italic',
    fontSize: 28,
    fontFamily: 'Times New Roman, serif',
    textTransform: 'none',
    background: 'rgba(255,255,255,0.7)',
    color: '#222',
    textAlign: 'left',
    boxShadow: 'none',
  },
  poster: {
    label: 'Poster',
    fontWeight: '900',
    fontStyle: 'normal',
    fontSize: 36,
    fontFamily: 'Impact, Charcoal, sans-serif',
    textTransform: 'uppercase',
    background: 'linear-gradient(90deg,#ff0050,#fffd37,#00f2ea,#00ff6a)',
    color: '#fff',
    textAlign: 'center',
    boxShadow: '0 4px 24px rgba(0,0,0,0.3)',
  },
  typewriter: {
    label: 'Typewriter',
    fontWeight: 'normal',
    fontStyle: 'normal',
    fontSize: 22,
    fontFamily: 'Courier New, monospace',
    textTransform: 'none',
    background: 'rgba(255,255,255,0.5)',
    color: '#111',
    textAlign: 'left',
    boxShadow: 'none',
  },
};

const StoryCamera = ({ onClose, onUpload }) => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [capturedImage, setCapturedImage] = useState(null);
  const [storyText, setStoryText] = useState('');
  const textInputRef = useRef(null);
  const [selectedSong, setSelectedSong] = useState(null);
  const [showSongList, setShowSongList] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showFilterPicker, setShowFilterPicker] = useState(false);
  const [selectedFilter, setSelectedFilter] = useState(filters[0]);
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const [emojiPos, setEmojiPos] = useState({ x: 100, y: 100 });
  const storyBoxRef = useRef(null);
  const STORY_BOX_WIDTH = 260; // px, as per w-[260px]
  const STORY_BOX_HEIGHT = 462; // px, as per aspect-[9/16] and w-[260px]
  const EMOJI_SIZE = 36;
  const EMOJI_MARGIN = 8;
  const EMOJI_PER_ROW = Math.floor((STORY_BOX_WIDTH - EMOJI_MARGIN) / (EMOJI_SIZE + EMOJI_MARGIN));
  const [selectedEmoji, setSelectedEmoji] = useState(null);
  const [draggableEmojis, setDraggableEmojis] = useState([]);
  const [textStyleIndex, setTextStyleIndex] = useState(0);
  // Add state to control text input modal
  const [showTextInput, setShowTextInput] = useState(false);
  // Add state for text size
  const [textSize, setTextSize] = useState(32);
  // Add state for emoji size
  const [emojiSize, setEmojiSize] = useState(36);
  const [textStickerPos, setTextStickerPos] = useState({ x: 20, y: 40 });
  const [draggingSticker, setDraggingSticker] = useState(false);
  const dragStickerOffset = useRef({ x: 0, y: 0 });
  // Add state for draggable text position
  const [textPos, setTextPos] = useState({ x: 100, y: 200 });
  // Add state for story text color
  const [storyTextColor, setStoryTextColor] = useState('#fff');
  // Add state for team palette
  const [showTeamPalette, setShowTeamPalette] = useState(false);
  const [textBtnPos, setTextBtnPos] = useState({ x: 20, y: 20 });
  const [draggingTextBtn, setDraggingTextBtn] = useState(false);
  const textBtnOffset = useRef({ x: 0, y: 0 });
  const [textBold, setTextBold] = useState(false);
  const [textItalic, setTextItalic] = useState(false);
  const [textUppercase, setTextUppercase] = useState(false);
  const [textFontSize, setTextFontSize] = useState(20);
  const [textFontFamily, setTextFontFamily] = useState('inherit');
  const [textStylePreset, setTextStylePreset] = useState('modern');
  const [showLinkModal, setShowLinkModal] = useState(false);
  const [storyLink, setStoryLink] = useState('');
  const [showLinkSticker, setShowLinkSticker] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [showKGFModal, setShowKGFModal] = useState(false);
  // Add state to control which modal is open
  const [showStickerModal, setShowStickerModal] = useState(false);
  const [showLinkInputModal, setShowLinkInputModal] = useState(false);
  const [showStoryOptions, setShowStoryOptions] = useState(false);
  const [storyAudience, setStoryAudience] = useState('your-stories'); // 'your-stories' or 'close-friends'

  // KGF 2 songs array (must be inside component)
  const kgf2Songs = [
    { title: 'Toofan', artist: 'Ravi Basrur' },
    { title: 'Sultan', artist: 'Ravi Basrur' },
    { title: 'Rocky Bhai', artist: 'Ravi Basrur' },
    { title: 'Mehabooba', artist: 'Ananya Bhat' },
    { title: 'The Monster Song', artist: 'Adithi Sagar' },
    { title: 'Gagana Nee', artist: 'Ravi Basrur' },
    { title: 'Falak Tu Garaj Tu', artist: 'Ravi Basrur' },
    { title: 'Violence', artist: 'Ravi Basrur' },
  ];

  // Define stickerOptions inside component to access state functions
  const stickerOptions = [
    { label: 'LOCATION', icon: <FaMapMarkerAlt className="text-2xl mb-1" />, color: 'bg-purple-500', onClick: () => { setStoryLink('https://maps.google.com'); setShowLinkSticker(true); setShowLinkModal(false); } },
    { label: '@MENTION', icon: <FaUser className="text-2xl mb-1" />, color: 'bg-orange-500', onClick: () => { setStoryLink('@username'); setShowLinkSticker(true); setShowLinkModal(false); } },
    { label: '#HASHTAG', icon: <FaHashtag className="text-2xl mb-1" />, color: 'bg-pink-500', onClick: () => { setStoryLink('#hashtag'); setShowLinkSticker(true); setShowLinkModal(false); } },
    { label: 'QUESTIONS', icon: <FaQuestion className="text-2xl mb-1" />, color: 'bg-purple-600', onClick: () => { setStoryLink('Ask me anything!'); setShowLinkSticker(true); setShowLinkModal(false); } },
    { label: 'SEARCH', icon: <FaSearch className="text-2xl mb-1" />, color: 'bg-gray-500', onClick: () => { setStoryLink('Search...'); setShowLinkSticker(true); setShowLinkModal(false); } },
    { label: 'AVATAR', icon: <FaUserCircle className="text-2xl mb-1" />, color: 'bg-blue-500', onClick: () => { setStoryLink('Avatar'); setShowLinkSticker(true); setShowLinkModal(false); } },
    { label: 'MUSIC', icon: <FaMusic className="text-2xl mb-1" />, color: 'bg-pink-400', onClick: () => { setShowSongList(true); } },
    { label: 'POLL', icon: <FaPoll className="text-2xl mb-1" />, color: 'bg-white text-gray-800', onClick: () => { setStoryLink('Poll Question?'); setShowLinkSticker(true); setShowLinkModal(false); } },
    { label: 'EMOJI', icon: <span className="text-2xl mb-1">😍</span>, color: 'bg-yellow-400', onClick: () => { setStoryLink('😍'); setShowLinkSticker(true); setShowLinkModal(false); } },
    { label: 'QUIZ', icon: <FaCheckCircle className="text-2xl mb-1" />, color: 'bg-green-500', onClick: () => { setStoryLink('Quiz Time!'); setShowLinkSticker(true); setShowLinkModal(false); } },
    { label: 'ANGRY', icon: <FaAngry className="text-2xl mb-1" />, color: 'bg-red-500', onClick: () => { setStoryLink('😡'); setShowLinkSticker(true); setShowLinkModal(false); } },
    { label: 'LINK', icon: <FaLink className="text-2xl mb-1" />, color: 'bg-blue-600 border-2 border-red-500', onClick: () => { setShowLinkModal(false); const customLink = prompt('Enter your custom link:'); if (customLink) { setStoryLink(customLink); setShowLinkSticker(true); } } },
  ];

  const handleTextBtnMouseDown = (e) => {
    e.stopPropagation();
    setDraggingTextBtn(true);
    textBtnOffset.current = {
      x: e.clientX - textBtnPos.x,
      y: e.clientY - textBtnPos.y,
    };
    document.addEventListener('mousemove', handleTextBtnMouseMove);
    document.addEventListener('mouseup', handleTextBtnMouseUp);
  };

  const handleTextBtnMouseMove = (e) => {
    if (!draggingTextBtn) return;
    setTextBtnPos({
      x: Math.max(0, Math.min(e.clientX - textBtnOffset.current.x, 300 - 40)),
      y: Math.max(0, Math.min(e.clientY - textBtnOffset.current.y, 450 - 40)),
    });
  };

  const handleTextBtnMouseUp = () => {
    setDraggingTextBtn(false);
    document.removeEventListener('mousemove', handleTextBtnMouseMove);
    document.removeEventListener('mouseup', handleTextBtnMouseUp);
  };

  const [uploadStory] = useMutation(UPLOAD_STORY);

  useEffect(() => {
    if (!capturedImage) {
      openCamera();
    } else {
      stopCamera();
    }
    // Cleanup on unmount
    return () => stopCamera();
    // eslint-disable-next-line
  }, [capturedImage]);

  // Clamp the text sticker so it always stays fully inside the story box
  useEffect(() => {
    if (!draggingSticker) return;
    const onMove = e => {
      const stickerWidth = 220; // approx width
      const stickerHeight = 60; // approx height
      const maxX = 260 - stickerWidth; // story box width - sticker width
      const maxY = 462 - stickerHeight; // story box height - sticker height
      setTextStickerPos({
        x: Math.max(0, Math.min(e.clientX - dragStickerOffset.current.x, maxX)),
        y: Math.max(0, Math.min(e.clientY - dragStickerOffset.current.y, maxY)),
      });
    };
    const onUp = () => setDraggingSticker(false);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, [draggingSticker]);

  const openCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { aspectRatio: 9 / 16 } });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      alert('Camera access denied!');
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      videoRef.current.srcObject.getTracks().forEach(track => track.stop());
      videoRef.current.srcObject = null;
    }
  };

  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = STORY_WIDTH;
      canvas.height = STORY_HEIGHT;
      const ctx = canvas.getContext('2d');
      ctx.filter = selectedFilter?.css || 'none';
      ctx.drawImage(video, 0, 0, STORY_WIDTH, STORY_HEIGHT);
      const imageData = canvas.toDataURL('image/png');
      setCapturedImage(imageData);
    }
  };

  const createCompositeImage = async () => {
    if (!capturedImage || !canvasRef.current) return null;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    
    // Set canvas dimensions
    canvas.width = STORY_WIDTH;
    canvas.height = STORY_HEIGHT;

    // Add roundRect method if not available
    if (!ctx.roundRect) {
      ctx.roundRect = function(x, y, width, height, radius) {
        this.beginPath();
        this.moveTo(x + radius, y);
        this.lineTo(x + width - radius, y);
        this.quadraticCurveTo(x + width, y, x + width, y + radius);
        this.lineTo(x + width, y + height - radius);
        this.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
        this.lineTo(x + radius, y + height);
        this.quadraticCurveTo(x, y + height, x, y + height - radius);
        this.lineTo(x, y + radius);
        this.quadraticCurveTo(x, y, x + radius, y);
        this.closePath();
      };
    }

    // Create image from captured data
    const img = new Image();
    img.crossOrigin = 'anonymous';
    
    return new Promise((resolve) => {
      img.onload = () => {
        // Clear canvas
        ctx.clearRect(0, 0, STORY_WIDTH, STORY_HEIGHT);
        
        // Apply filter and draw base image
        ctx.filter = selectedFilter?.css || 'none';
        ctx.drawImage(img, 0, 0, STORY_WIDTH, STORY_HEIGHT);
        
        // Reset filter for overlays
        ctx.filter = 'none';
        
        // Add text overlay if exists
        if (storyText.trim()) {
          ctx.font = 'bold 32px Arial, sans-serif';
          ctx.fillStyle = 'white';
          ctx.strokeStyle = 'black';
          ctx.lineWidth = 3;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          
          // Add text shadow effect
          ctx.shadowColor = 'rgba(0, 0, 0, 0.8)';
          ctx.shadowBlur = 10;
          ctx.shadowOffsetX = 2;
          ctx.shadowOffsetY = 2;
          
          // Draw text in center
          const centerX = STORY_WIDTH / 2;
          const centerY = STORY_HEIGHT / 2;
          ctx.strokeText(storyText, centerX, centerY);
          ctx.fillText(storyText, centerX, centerY);
          
          // Reset shadow
          ctx.shadowColor = 'transparent';
          ctx.shadowBlur = 0;
          ctx.shadowOffsetX = 0;
          ctx.shadowOffsetY = 0;
        }
        
        // Add song overlay if exists
        if (selectedSong) {
          const overlayX = 20;
          const overlayY = STORY_HEIGHT - 60;
          const overlayWidth = 280;
          const overlayHeight = 40;
          
          // Draw semi-transparent background
          ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
          ctx.roundRect(overlayX, overlayY, overlayWidth, overlayHeight, 20);
          ctx.fill();
          
          // Draw music icon (simple note symbol)
          ctx.fillStyle = '#a855f7'; // purple-500
          ctx.font = 'bold 20px Arial';
          ctx.textAlign = 'left';
          ctx.fillText('♪', overlayX + 15, overlayY + 25);
          
          // Draw song title
          ctx.fillStyle = 'white';
          ctx.font = 'bold 16px Arial';
          ctx.fillText(selectedSong.title, overlayX + 40, overlayY + 20);
          
          // Draw artist name
          ctx.fillStyle = '#d1d5db'; // gray-300
          ctx.font = '12px Arial';
          ctx.fillText(selectedSong.artist, overlayX + 40, overlayY + 35);
        }
        
        // Convert canvas to blob
        canvas.toBlob((blob) => {
          if (blob) {
            const file = new File([blob], `story-${Date.now()}.png`, { type: 'image/png' });
            resolve(file);
          } else {
            resolve(null);
          }
        }, 'image/png', 0.9);
      };
      
      img.src = capturedImage;
    });
  };

  const handleUpload = async () => {
    try {
      // Create composite image with all customizations
      const compositeImageFile = await createCompositeImage();
      
      if (!compositeImageFile) {
        alert('Failed to create composite image!');
        return;
      }

      const { data } = await uploadStory({ 
        variables: { image: compositeImageFile } 
      });
      
      if (data?.uploadStory) {
        setUploadSuccess(true);
        if (typeof onUpload === 'function') {
          onUpload({
            id: data.uploadStory.id,
            img: data.uploadStory.storyImage,
            name: data.uploadStory.username || 'Your Story',
            isOwn: true,
            audience: storyAudience
          });
        }
        setTimeout(() => setUploadSuccess(false), 2000);
        setCapturedImage(null);
        setStoryText('');
        setSelectedSong(null);
        setSelectedFilter(filters[0]);
        setStoryAudience('your-stories');
        openCamera();
      } else {
        alert('Upload failed!');
      }
    } catch (err) {
      console.error('Upload error:', err);
      alert('Upload error: ' + (err.message || 'Unknown error'));
    }
  };

  const handleStoryUpload = async () => {
    try {
      // Create composite image with all customizations
      const compositeImageFile = await createCompositeImage();
      
      if (!compositeImageFile) {
        alert('Failed to create composite image!');
        return;
      }

      const { data } = await uploadStory({ 
        variables: { image: compositeImageFile } 
      });
      
      if (data?.uploadStory) {
        setUploadSuccess(true);
        if (typeof onUpload === 'function') {
          onUpload({
            id: data.uploadStory.id,
            img: data.uploadStory.storyImage,
            name: data.uploadStory.username || 'Your Story',
            isOwn: true,
            audience: storyAudience
          });
        }
        setTimeout(() => setUploadSuccess(false), 2000);
        setCapturedImage(null);
        setStoryText('');
        setSelectedSong(null);
        setSelectedFilter(filters[0]);
        setShowStoryOptions(false);
        setStoryAudience('your-stories');
        openCamera();
      } else {
        alert('Upload failed!');
      }
    } catch (err) {
      console.error('Upload error:', err);
      alert('Upload error: ' + (err.message || 'Unknown error'));
    }
  };

  // Handler for emoji drag
  const handleEmojiDrag = (x, y) => {
    const size = 64; // emoji size
    const minX = 0;
    const minY = 0;
    const maxX = STORY_BOX_WIDTH - size;
    const maxY = STORY_BOX_HEIGHT - size;
    setEmojiPos({
      x: Math.max(minX, Math.min(x, maxX)),
      y: Math.max(minY, Math.min(y, maxY)),
    });
  };

  // --- UI for Preview Mode ---
  if (capturedImage) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-90 flex flex-col items-center justify-center z-50">
        <div className="relative flex flex-col items-center mt-24">
          {/* Instagram-style dark buttons above story box - right side */}
          <div className="mb-4 w-full max-w-[300px] flex justify-end gap-3">
            {/* Your Stories Button */}
            <button
              onClick={() => {
                setStoryAudience('your-stories');
                handleUpload();
              }}
              className="flex items-center gap-2 px-4 py-2 bg-gray-800 text-white rounded-full font-medium text-sm"
            >
              <div className="w-4 h-4 border-2 border-white rounded-full"></div>
              Your story
            </button>
            
            {/* Close Friends Button */}
            <button
              onClick={() => {
                setStoryAudience('close-friends');
                handleUpload();
              }}
              className="flex items-center gap-2 px-4 py-2 bg-gray-800 text-white rounded-full font-medium text-sm"
            >
              <div className="w-4 h-4 bg-green-500 rounded-full flex items-center justify-center">
                <span className="text-white text-xs">★</span>
              </div>
              Close Friends
            </button>
            
            {/* Arrow Button */}
            <button className="w-8 h-8 bg-white rounded-full flex items-center justify-center">
              <span className="text-black text-sm">→</span>
            </button>
          </div>
          
          {/* Add a single text input above the story preview box */}
          {showTextInput && (
            <div className="fixed inset-0 flex items-center justify-center z-50 bg-black bg-opacity-40" onClick={() => setShowTextInput(false)}>
              <div className="bg-white rounded-2xl p-6 flex flex-col items-center gap-3 shadow-2xl min-w-[350px] max-w-[90vw]" onClick={(e) => e.stopPropagation()}>
                <h3 className="font-bold text-xl mb-2">Add Text to Story</h3>
                {/* Preset style selector - Instagram style */}
                <div className="flex gap-3 mb-2 overflow-x-auto w-full pb-1 hide-scrollbar">
                  {Object.entries(TEXT_STYLE_PRESETS).map(([key, preset]) => (
                    <button
                      key={key}
                      className={`flex flex-col items-center min-w-[90px] px-2 py-2 rounded-xl border-2 transition-all duration-150 shadow-sm ${textStylePreset === key ? 'border-purple-600 bg-purple-50' : 'border-gray-200 bg-white hover:bg-gray-100'}`}
                      style={{ boxShadow: textStylePreset === key ? '0 2px 12px rgba(128,0,255,0.10)' : preset.boxShadow }}
                      onClick={() => {
                        setTextStylePreset(key);
                        setTextBold(preset.fontWeight === 'bold' || preset.fontWeight === '900');
                        setTextItalic(preset.fontStyle === 'italic');
                        setTextUppercase(preset.textTransform === 'uppercase');
                        setTextFontSize(preset.fontSize);
                        setTextFontFamily(preset.fontFamily);
                        setStoryTextColor(preset.color);
                      }}
                      type="button"
                    >
                      <span
                        className="block w-full text-center rounded-md px-1 py-1 mb-1"
                        style={{
                          fontFamily: preset.fontFamily,
                          fontWeight: preset.fontWeight,
                          fontStyle: preset.fontStyle,
                          fontSize: 18,
                          textTransform: preset.textTransform,
                          background: preset.background,
                          color: preset.color,
                          textAlign: preset.textAlign,
                          boxShadow: preset.boxShadow,
                          borderRadius: 8,
                          minHeight: 28,
                          overflow: 'hidden',
                          whiteSpace: 'nowrap',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {storyText ? (textUppercase ? storyText.toUpperCase() : storyText) : preset.label}
                      </span>
                      <span className="text-xs text-gray-600 font-semibold">{preset.label}</span>
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  value={storyText}
                  onChange={e => setStoryText(e.target.value)}
                  placeholder="Type your story..."
                  className="border rounded-lg px-3 py-2 text-lg w-72 focus:outline-none focus:ring-2 focus:ring-purple-500 shadow-sm"
                  autoFocus
                  onKeyDown={e => { 
                    if (e.key === 'Enter' && storyText.trim()) {
                      setShowTextInput(false);
                    }
                  }}
                />
                {/* Live preview box */}
                <div
                  className="w-full flex justify-center mt-2 mb-1"
                >
                  <div
                    className="transition-all duration-150"
                    style={{
                      minWidth: 120,
                      maxWidth: 260,
                      minHeight: 40,
                      padding: '12px 20px',
                      borderRadius: 16,
                      background: TEXT_STYLE_PRESETS[textStylePreset]?.background,
                      color: storyTextColor,
                      fontWeight: textBold ? 'bold' : 'normal',
                      fontStyle: textItalic ? 'italic' : 'normal',
                      fontSize: textFontSize,
                      fontFamily: textFontFamily,
                      textTransform: textUppercase ? 'uppercase' : 'none',
                      textAlign: TEXT_STYLE_PRESETS[textStylePreset]?.textAlign,
                      boxShadow: TEXT_STYLE_PRESETS[textStylePreset]?.boxShadow,
                      letterSpacing: '1px',
                      lineHeight: 1.3,
                      whiteSpace: 'pre-line',
                      wordBreak: 'break-word',
                      border: '2px solid #eee',
                      margin: '0 auto',
                      overflow: 'hidden',
                    }}
                  >
                    {storyText ? (textUppercase ? storyText.toUpperCase() : storyText) : 'Your text will appear here...'}
                  </div>
                </div>
                {/* Formatting controls (keep as before) */}
                <div className="flex gap-2 mt-2 items-center flex-wrap">
                  <button
                    className={`px-2 py-1 rounded border ${textBold ? 'bg-purple-600 text-white' : 'bg-gray-200 text-gray-800'}`}
                    onClick={() => setTextBold(v => !v)}
                    type="button"
                  >
                    <b>B</b>
                  </button>
                  <button
                    className={`px-2 py-1 rounded border ${textItalic ? 'bg-purple-600 text-white' : 'bg-gray-200 text-gray-800'}`}
                    onClick={() => setTextItalic(v => !v)}
                    type="button"
                  >
                    <i>I</i>
                  </button>
                  <button
                    className={`px-2 py-1 rounded border ${textUppercase ? 'bg-purple-600 text-white' : 'bg-gray-200 text-gray-800'}`}
                    onClick={() => setTextUppercase(v => !v)}
                    type="button"
                  >
                    Aa
                  </button>
                  <span className="ml-2 text-sm">Font size:</span>
                  <button className="px-2 py-1 rounded border bg-gray-200 text-gray-800" onClick={() => setTextFontSize(s => Math.max(12, s - 2))} type="button">-</button>
                  <span className="px-2">{textFontSize}</span>
                  <button className="px-2 py-1 rounded border bg-gray-200 text-gray-800" onClick={() => setTextFontSize(s => Math.min(60, s + 2))} type="button">+</button>
                  <span className="ml-2 text-sm">Font:</span>
                  <select value={textFontFamily} onChange={e => setTextFontFamily(e.target.value)} className="border rounded px-1 py-1 text-sm">
                    <option value="inherit">Default</option>
                    <option value="Arial, sans-serif">Arial</option>
                    <option value="'Comic Sans MS', cursive, sans-serif">Comic Sans</option>
                    <option value="'Courier New', monospace">Courier New</option>
                    <option value="'Impact', Charcoal, sans-serif">Impact</option>
                    <option value="'Times New Roman', serif">Times New Roman</option>
                  </select>
                </div>
                <div className="flex gap-2 mt-3">
                  <button 
                    className="px-4 py-2 bg-purple-600 text-white rounded hover:bg-purple-700" 
                    onClick={() => {
                      if (storyText.trim()) {
                        setShowTextInput(false);
                      }
                    }}
                  >
                    Add Text
                  </button>
                  <button 
                    className="px-4 py-2 bg-gray-300 text-gray-700 rounded hover:bg-gray-400" 
                    onClick={() => setShowTextInput(false)}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          )}
          {/* Only show draggable emoji if user picked one */}
          {/* Wrap the entire story UI inside a single parent div (the story box) */}
          <div
            ref={storyBoxRef}
            style={{
              position: 'relative',
              width: 300,
              height: 450,
              background: 'transparent',
              borderRadius: 24,
              boxShadow: '0 4px 32px rgba(0,0,0,0.2)',
              border: '4px solid #fff',
              overflow: 'hidden',
              margin: '0 auto',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
            onMouseDown={e => {
              // Only move text if text exists
              if (!storyText) return;
              e.preventDefault();
              const rect = e.currentTarget.getBoundingClientRect();
              const x = e.clientX - rect.left - 60; // 60 = half text width approx
              const y = e.clientY - rect.top - 20;  // 20 = half text height approx
              setTextPos({
                x: Math.max(0, Math.min(x, 300 - 120)),
                y: Math.max(0, Math.min(y, 450 - 60)),
              });
            }}
          >
            {/* Controls bar, image, sticker, emoji, overlays — sab isi div ke andar */}
            {/* Top bar options - INSIDE image box */}
            <div className="absolute top-4 left-0 w-full flex items-center justify-center gap-3 z-50 pointer-events-auto">
              <button className="bg-black bg-opacity-60 rounded-full p-2 text-white hover:bg-opacity-80 transition-all cursor-pointer" title="Filter" onClick={() => setShowFilterPicker(true)}><FaMagic size={18} /></button>
              <button className="bg-black bg-opacity-60 rounded-full p-2 text-white hover:bg-opacity-80 transition-all cursor-pointer" title="Text" onClick={() => setShowTextInput(true)}><FaFont size={18} /></button>
              <button className="bg-black bg-opacity-60 rounded-full p-2 text-white hover:bg-opacity-80 transition-all cursor-pointer" title="Music" onClick={() => setShowSongList(true)}><FaMusic size={18} /></button>
              <button className="bg-black bg-opacity-60 rounded-full p-2 text-white hover:bg-opacity-80 transition-all cursor-pointer" title="Team" onClick={() => setShowTeamPalette((v) => !v)}><FaPalette size={18} /></button>
              <button className="bg-black bg-opacity-60 rounded-full p-2 text-white hover:bg-opacity-80 transition-all cursor-pointer" title="Sticker" onClick={() => setShowEmojiPicker(true)}><FaSmile size={18} /></button>
              <button className="bg-black bg-opacity-60 rounded-full p-2 text-white hover:bg-opacity-80 transition-all cursor-pointer" title="Link" onClick={() => setShowStickerModal(true)}><FaLink size={18} /></button>
              {showTeamPalette && (
                <div
                  style={{
                    position: 'absolute',
                    top: 50,
                    left: '50%',
                    transform: 'translateX(-50%)',
                    zIndex: 100,
                    display: 'flex',
                    gap: 6,
                    background: 'rgba(0,0,0,0.7)',
                    borderRadius: 12,
                    padding: '6px 10px',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.18)',
                    alignItems: 'center',
                  }}
                  onClick={e => e.stopPropagation()}
                >
                  {INSTAGRAM_COLORS.map((c) => (
                    <div
                      key={c}
                      onClick={() => {
                        setStoryTextColor(c);
                        setShowTeamPalette(false);
                      }}
                      style={{
                        width: 22,
                        height: 22,
                        borderRadius: '50%',
                        background: c,
                        border: storyTextColor === c ? '2px solid #fff' : '2px solid transparent',
                        cursor: 'pointer',
                        boxShadow: '0 1px 4px rgba(0,0,0,0.18)',
                        transition: 'border 0.2s',
                      }}
                    />
                  ))}
                </div>
              )}
            </div>
            {/* Preview image with filter, text, and song overlay */}
            <img
              src={capturedImage}
              alt="Captured"
              className="w-full h-full object-contain rounded-2xl mx-auto block pointer-events-none"
              style={{ filter: selectedFilter?.css || 'none' }}
            />
            {/* Song overlay (bottom left, inside image) */}
            {selectedSong && (
              <div className="absolute left-4 bottom-4 bg-black bg-opacity-60 rounded-full px-4 py-2 flex items-center gap-2 z-20">
                <FaMusic className="text-purple-400" />
                <span className="text-white font-semibold text-base">{selectedSong.title}</span>
                <span className="text-xs text-gray-200 ml-2">{selectedSong.artist}</span>
              </div>
            )}


            {/* Draggable text overlay */}
            {storyText && (
              <DraggableText
                text={textUppercase ? storyText.toUpperCase() : storyText}
                position={textPos}
                setPosition={setTextPos}
                color={storyTextColor}
                fontWeight={textBold ? 'bold' : 'normal'}
                fontStyle={textItalic ? 'italic' : 'normal'}
                fontSize={textFontSize}
                fontFamily={textFontFamily}
                background={TEXT_STYLE_PRESETS[textStylePreset]?.background}
                textAlign={TEXT_STYLE_PRESETS[textStylePreset]?.textAlign}
                boxShadow={TEXT_STYLE_PRESETS[textStylePreset]?.boxShadow}
              />
            )}
          </div>
          {/* Instagram-style dark buttons above story box */}
          <div className="mb-4 w-full max-w-[300px] flex justify-center gap-3">
            {/* Your Stories Button */}
            <button
              onClick={() => {
                setStoryAudience('your-stories');
                handleUpload();
              }}
              className="flex items-center gap-2 px-4 py-2 bg-gray-800 text-white rounded-full font-medium text-sm"
            >
              <div className="w-4 h-4 border-2 border-white rounded-full"></div>
              Your story
            </button>
            
            {/* Close Friends Button */}
            <button
              onClick={() => {
                setStoryAudience('close-friends');
                handleUpload();
              }}
              className="flex items-center gap-2 px-4 py-2 bg-gray-800 text-white rounded-full font-medium text-sm"
            >
              <div className="w-4 h-4 bg-green-500 rounded-full flex items-center justify-center">
                <span className="text-white text-xs">★</span>
              </div>
              Close Friends
            </button>
            
            {/* Arrow Button */}
            <button className="w-8 h-8 bg-white rounded-full flex items-center justify-center">
              <span className="text-black text-sm">→</span>
            </button>
          </div>
          
          {/* Retake/Close buttons below image */}
          <div className="flex flex-col gap-2 w-full items-center mt-4">
            <button onClick={() => { setCapturedImage(null); openCamera(); }} className="px-4 py-2 bg-purple-600 text-white rounded-full font-bold shadow text-base w-28">Retake</button>
            <button onClick={onClose} className="px-4 py-2 bg-gray-300 text-gray-800 rounded-full font-bold shadow text-base w-28">Close</button>
          </div>
          {/* Success message below buttons */}
          {uploadSuccess && (
            <div className="mt-2 text-green-600 font-bold text-center animate-pulse">Upload successfully!</div>
          )}
        </div>
        {/* Modals for Filter, Song, Emoji pickers */}
        {showFilterPicker && (
          <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 flex flex-col gap-2 items-center">
              <h3 className="font-bold mb-2">Choose a filter</h3>
              <div className="flex gap-2">
                {filters.map(f => (
                  <button
                    key={f.name}
                    className={`px-3 py-1 rounded-full border ${selectedFilter.name === f.name ? 'bg-purple-500 text-white' : 'bg-gray-100 text-gray-800'}`}
                    onClick={() => { setSelectedFilter(f); setShowFilterPicker(false); }}
                  >
                    {f.name}
                  </button>
                ))}
              </div>
              <button className="mt-4 px-4 py-2 bg-gray-300 rounded" onClick={() => setShowFilterPicker(false)}>Close</button>
            </div>
          </div>
        )}
        {showSongList && (
          <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 flex flex-col gap-2 items-center">
              <h3 className="font-bold mb-2">Pick a song</h3>
              {dummySongs.map(song => (
                <button
                  key={song.title}
                  className="px-4 py-2 rounded bg-purple-100 text-purple-800 w-full text-left"
                  onClick={() => { setSelectedSong(song); setShowSongList(false); }}
                >
                  {song.title} <span className="text-xs text-gray-500 ml-2">{song.artist}</span>
                </button>
              ))}
              <button className="mt-4 px-4 py-2 bg-gray-300 rounded" onClick={() => setShowSongList(false)}>Close</button>
            </div>
          </div>
        )}
        {/* Link Sticker on story preview - Instagram style */}
        {showStickerModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-40" onClick={() => setShowStickerModal(false)}>
            <div className="relative z-10 w-[300px] h-[450px] bg-white rounded-2xl shadow-2xl flex flex-col overflow-hidden" onClick={e => e.stopPropagation()}>
              {/* Top Bar with Search */}
              <div className="flex items-center justify-between p-4 pb-2">
                <button 
                  onClick={() => setShowStickerModal(false)}
                  className="text-gray-700 text-xl font-bold w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100"
                >
                  ✕
                </button>
                <div className="flex-1 mx-3">
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="Q Search"
                      value={searchText}
                      onChange={e => setSearchText(e.target.value)}
                      className="w-full bg-gray-100 text-gray-700 placeholder-gray-400 rounded-full px-4 py-2.5 text-center text-sm font-medium"
                    />
                    <span className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 text-sm">🔍</span>
                  </div>
                </div>
                <div className="w-8"></div>
              </div>
              
              {/* Sticker Grid */}
              <div className="flex-1 px-4 pb-4 overflow-y-auto">
                <div className="grid grid-cols-3 gap-2.5">
                  {(searchText
                    ? stickerOptions.filter(opt => opt.label.toLowerCase().includes(searchText.toLowerCase()))
                    : stickerOptions
                  ).map(opt => (
                    <button
                      key={opt.label}
                      className={`${
                        opt.label === 'LINK' 
                          ? 'bg-blue-600 border-2 border-red-500' 
                          : opt.label === 'POLL'
                          ? 'bg-white border border-gray-200 text-gray-800'
                          : opt.color
                      } rounded-2xl p-3 flex flex-col items-center justify-center text-white font-bold text-xs shadow-sm hover:scale-105 transition-transform min-h-[80px] ${
                        opt.label === 'POLL' ? 'text-gray-800' : ''
                      }`}
                      onClick={() => {
                        if (opt.label === 'LINK') {
                          setShowStickerModal(false);
                          setShowLinkInputModal(true);
                        } else {
                          opt.onClick();
                          setShowStickerModal(false);
                        }
                      }}
                    >
                      <div className="text-lg mb-1">
                        {opt.icon}
                      </div>
                      <span className="text-center leading-tight">{opt.label}</span>
                    </button>
                  ))}
                </div>
                
                {/* Bottom Additional Elements */}
                <div className="mt-4 flex items-center justify-center space-x-3">
                  <div className="bg-purple-500 rounded-full p-2 text-white text-xs font-bold">
                    LET'S GET VACCINATED
                  </div>
                  <span className="text-2xl">🛹</span>
                  <span className="text-2xl">🔥</span>
                </div>
              </div>
              
              {/* Bottom Time */}
              <div className="px-4 pb-3 text-center text-gray-400 text-xs opacity-70">
                10 29
              </div>
            </div>
          </div>
        )}
        {showLinkInputModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-40" onClick={() => setShowLinkInputModal(false)}>
            <div className="relative z-10 w-[280px] h-auto bg-white rounded-2xl shadow-2xl flex flex-col items-center p-4" onClick={e => e.stopPropagation()}>
              <h3 className="font-bold text-lg mb-3 text-gray-800">Add a Link</h3>
              <input
                type="text"
                value={storyLink}
                onChange={e => setStoryLink(e.target.value)}
                placeholder="Paste your link..."
                className="border-2 border-gray-200 rounded-full px-4 py-2.5 text-base w-full max-w-[240px] focus:outline-none focus:ring-2 focus:ring-purple-400 shadow-sm mb-3 text-center"
                autoFocus
              />
              <button
                className="w-full max-w-[240px] py-2.5 rounded-full font-bold text-base text-white bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 shadow-lg hover:scale-105 transition-all mb-2"
                onClick={() => {
                  if (storyLink.trim()) {
                    setShowLinkSticker(true);
                    setShowLinkInputModal(false);
                  }
                }}
              >
                Add Link
              </button>
              <button
                className="w-full max-w-[240px] py-2 rounded-full font-bold text-sm text-gray-700 bg-gray-200 hover:bg-gray-300 transition-all"
                onClick={() => setShowLinkInputModal(false)}
              >
                Cancel
              </button>
            </div>
          </div>
        )}
        {showEmojiPicker && (
          <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 flex flex-col gap-2 items-center">
              <h3 className="font-bold mb-2">Pick an emoji</h3>
              <div className="flex gap-2 text-2xl">
                {["😀","😂","😍","😎","🥳","😭","😡","👍","🔥","💯"].map((emoji, idx) => (
                  <button key={emoji} onClick={() => {
                    setStoryText(prev => prev + emoji);
                    setShowEmojiPicker(false);
                  }}>{emoji}</button>
                ))}
              </div>
              <button className="mt-4 px-4 py-2 bg-gray-300 rounded" onClick={() => setShowEmojiPicker(false)}>Close</button>
            </div>
          </div>
        )}
        

        
        <canvas ref={canvasRef} style={{ display: 'none' }} />
      </div>
    );
  }

  // --- UI for Camera Mode ---
  return (
    <div className="fixed inset-0 bg-black bg-opacity-90 flex items-center justify-center z-50">
      <div className="relative flex flex-col items-center justify-center mt-24">
        <div className="relative aspect-[9/16] w-[320px] max-w-xs bg-white rounded-2xl shadow-2xl border-4 border-white mx-auto flex items-center justify-center">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            className="w-full h-full object-contain rounded-2xl"
            style={{ background: '#222', filter: selectedFilter?.css || 'none' }}
          />
          {/* Top soft gradient overlay */}
          <div className="absolute top-0 left-0 w-full" style={{height: 60, background: 'linear-gradient(180deg, rgba(0,0,0,0.7) 70%, rgba(0,0,0,0.05) 100%)', zIndex:2, pointerEvents:'none'}} />
          {/* Bottom soft gradient overlay */}
          <div className="absolute bottom-0 left-0 w-full" style={{height: 80, background: 'linear-gradient(0deg, rgba(0,0,0,0.7) 70%, rgba(0,0,0,0.05) 100%)', zIndex:2, pointerEvents:'none'}} />
          {/* Centered capture button at bottom */}
          <div className="absolute bottom-6 left-0 w-full flex justify-center z-20">
            <button
              onClick={capturePhoto}
              className="w-16 h-16 bg-white rounded-full border-4 border-purple-500 flex items-center justify-center shadow-lg hover:scale-105 active:scale-95 transition-transform"
              aria-label="Capture photo"
            >
              <div className="w-10 h-10 bg-purple-500 rounded-full" />
            </button>
          </div>
        </div>
      </div>
      <canvas ref={canvasRef} style={{ display: 'none' }} />
    </div>
  );
};

export default StoryCamera;
