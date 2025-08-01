import React from 'react';
import { FaHeart, FaComment } from 'react-icons/fa';

const SharedPostMessage = ({ message, isOwnMessage }) => {

  
  const { sharedPost, sender, createdAt } = message;

  if (!sharedPost) {
    console.warn('⚠️ No sharedPost data available:', message);
    return (
      <div className="w-full mb-4">
        <div className={`max-w-sm lg:max-w-md px-4 py-2 rounded-lg ${
          isOwnMessage 
            ? 'bg-blue-50 border border-blue-200 ml-auto' 
            : 'bg-gray-50 border border-gray-200 mr-auto'
        }`}>
          <div className="flex items-center space-x-2 mb-2">
            <div className="w-6 h-6 bg-gray-300 rounded-full"></div>
            <span className="text-sm font-medium">
              {isOwnMessage ? 'You' : sender?.name} shared a post
            </span>
          </div>
          <p className="text-gray-600 text-sm">⚠️ Post content unavailable</p>
          <p className="text-xs mt-1 text-gray-400">
            {new Date(createdAt).toLocaleTimeString()}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full mb-4">
      <div className={`max-w-sm lg:max-w-md ${
        isOwnMessage 
          ? 'bg-purple-50 border-l-4 border-purple-500 ml-auto' 
          : 'bg-gray-50 border-l-4 border-gray-400 mr-auto'
      } rounded-lg overflow-hidden shadow-sm`}>
        
        {/* Header */}
        <div className={`px-4 py-2 border-b border-gray-200 ${isOwnMessage ? 'bg-purple-100' : 'bg-gray-100'}`}>
          <div className="flex items-center space-x-2">
            <img 
              src={sender.profileImage || `https://ui-avatars.com/api/?name=${sender.name}&background=random`}
              alt={sender.name}
              className="w-6 h-6 rounded-full"
            />
            <span className={`text-sm font-medium ${isOwnMessage ? 'text-purple-700' : 'text-gray-700'}`}>
              {isOwnMessage ? 'You' : sender.name} shared a post
            </span>
          </div>
        </div>

        {/* Shared Post Content */}
        <div className="p-4">
          {/* Original Post Author */}
          <div className="flex items-center space-x-2 mb-3">
            <img 
              src={sharedPost.createdBy.profileImage || `https://ui-avatars.com/api/?name=${sharedPost.createdBy.name}&background=random`}
              alt={sharedPost.createdBy.name}
              className="w-8 h-8 rounded-full"
            />
            <div>
              <p className="font-medium text-gray-800">{sharedPost.createdBy.name}</p>
              <p className="text-xs text-gray-500">@{sharedPost.createdBy.username}</p>
            </div>
          </div>

          {/* Post Image/Video */}
          {sharedPost.imageUrl && (
            <img 
              src={sharedPost.imageUrl}
              alt="Shared post"
              className="w-full h-48 object-cover rounded-lg mb-3"
              onError={(e) => {
                console.error('Error loading shared post image:', e);
                e.target.style.display = 'none';
              }}
            />
          )}
          
          {sharedPost.videoUrl && (
            <video 
              src={sharedPost.videoUrl}
              controls
              className="w-full h-48 object-cover rounded-lg mb-3"
              onError={(e) => {
                console.error('Error loading shared post video:', e);
                e.target.style.display = 'none';
              }}
            />
          )}

          {/* Post Caption */}
          {sharedPost.caption && (
            <p className="text-gray-700 mb-3 text-sm leading-relaxed">
              {sharedPost.caption}
            </p>
          )}

          {/* Post Stats */}
          <div className="flex items-center space-x-4 text-gray-500 text-xs">
            <span className="flex items-center space-x-1">
              <FaHeart className="text-red-400" />
              <span>Like</span>
            </span>
            <span className="flex items-center space-x-1">
              <FaComment className="text-blue-400" />
              <span>Comment</span>
            </span>
            <span>
              {new Date(sharedPost.createdAt).toLocaleDateString()}
            </span>
          </div>
        </div>

        {/* Message Timestamp */}
        <div className="px-4 py-2 bg-gray-100 border-t border-gray-200">
          <p className="text-xs text-gray-500 text-right">
            {new Date(createdAt).toLocaleString()}
          </p>
        </div>
      </div>
    </div>
  );
};

export default SharedPostMessage;