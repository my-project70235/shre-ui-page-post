import React, { useState } from 'react';
import { FaHeart, FaRegHeart } from 'react-icons/fa';

const CommentItem = ({ comment, postId }) => {
  const [isLiked, setIsLiked] = useState(comment.isLiked || false);
  const [likeCount, setLikeCount] = useState(comment.likes || 0);
  


  const handleLikeComment = async () => {
    try {
      // Optimistic UI update
      const newIsLiked = !isLiked;
      const newLikeCount = newIsLiked ? likeCount + 1 : Math.max(0, likeCount - 1);
      
      setIsLiked(newIsLiked);
      setLikeCount(newLikeCount);

      // Here you can add API call to like/unlike comment
      // await likeCommentAPI(comment.id, newIsLiked);
      
    } catch (error) {
      // Revert on error
      setIsLiked(isLiked);
      setLikeCount(likeCount);
      console.error('Error liking comment:', error);
    }
  };

  return (
    <div className="mt-2 text-sm">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <span className="font-bold">{comment.username}:</span>{" "}
          <span>{comment.text}</span>
        </div>
        
        <div className="flex items-center ml-2">
          <button
            onClick={handleLikeComment}
            className={`flex items-center space-x-1 transition-colors ${
              isLiked ? 'text-red-500' : 'text-gray-500 hover:text-red-500'
            }`}
            title={isLiked ? 'Unlike' : 'Like'}
          >
            {isLiked ? (
              <FaHeart className="text-red-500" size={12} />
            ) : (
              <FaRegHeart size={12} />
            )}
            {likeCount > 0 && (
              <span className="text-xs ml-1">{likeCount}</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default CommentItem;