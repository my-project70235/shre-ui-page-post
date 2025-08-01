import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useLazyQuery } from '@apollo/client';
import { FaArrowLeft, FaHeart, FaComment, FaUserPlus, FaImage, FaTrash, FaReply, FaPaperPlane } from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';
import { GetTokenFromCookie } from '../components/getToken/GetToken';
import { useNotifications } from '../context/NotificationContext';
import NotificationDebug from '../components/debug/NotificationDebug';
import { 
  GET_USER_NOTIFICATIONS, 
  GET_USER_NOTIFICATIONS_SAFE,
  MARK_NOTIFICATIONS_AS_READ, 
  DELETE_NOTIFICATION,
  LIKE_COMMENT,
  LIKE_POST,
  LIKE_REPLY,
  REPLY_TO_COMMENT,
  DELETE_REPLY,
  COMMENT_POST,
  GET_COMMENT_DETAILS,
  GET_COMMENT_DETAILS_SAFE
} from '../graphql/mutations';

function convertBufferIdToString(id) {
  if (id && typeof id === 'object' && id.type === 'Buffer' && Array.isArray(id.data)) {
    return Buffer.from(id.data).toString('hex');
  }
  return id;
}

function ensureStringId(id) {
  if (!id) return null;
  if (typeof id === 'string') return id;
  return convertBufferIdToString(id);
}

// Component to display replies - extracted to avoid hooks rules issues
const RepliesSection = ({ commentKey, comment, repliesFromState, useSafeQuery, user, handleDeleteReply, handleLikeReply, loadingActions }) => {
  // Use the most up-to-date replies data
  const displayReplies = repliesFromState.length > 0 ? repliesFromState : (comment.replies || []);
  
  if (process.env.NODE_ENV === 'development') {
    console.log(`[RepliesSection] Rendering replies for ${commentKey}:`, {
      fromRepliesState: repliesFromState,
      fromCommentState: comment.replies,
      finalDisplayReplies: displayReplies,
      commentObject: comment
    });
  }
  
  // Check if we have valid reply data
  if (!Array.isArray(displayReplies) || displayReplies.length === 0) {
    if (process.env.NODE_ENV === 'development') {
      console.log(`[RepliesSection] No replies to display for ${commentKey}`);
    }
    return null;
  }
  
  // Validate reply objects
  const validReplies = displayReplies.filter(reply => 
    reply && typeof reply === 'object' && reply.text && reply.user
  );
  
  if (validReplies.length === 0) {
    console.log(`[RepliesSection] No valid replies found for ${commentKey}`, displayReplies);
    return null;
  }
  
  console.log(`[RepliesSection] Displaying ${validReplies.length} valid replies for ${commentKey}`)
  
  return (
    <div className="space-y-1">
      <p className="text-xs text-gray-500 font-medium">
        {displayReplies.length} {displayReplies.length === 1 ? 'reply' : 'replies'}:
      </p>
      {displayReplies.slice(0, 3).map((reply, index) => {
        // Extract postId and commentId from commentKey
        const [postId, commentId] = commentKey.split('-');
        const isOwnReply = user && reply.user && reply.user.id === user.id;
        
        return (
          <div key={reply.id || index} className="bg-gray-100 p-2 rounded text-xs ml-4 relative group">
            <div className="flex justify-between items-start">
              <div className="flex-1">
                <span className="font-semibold text-gray-700">
                  {useSafeQuery
                    ? (reply.user?.username || 'Anonymous')
                    : (reply.user?.name || reply.user?.username || 'Anonymous')
                  }:
                </span>
                <span className="ml-1 text-gray-600">{reply.text}</span>
                {reply.likes && reply.likes.length > 0 && (
                  <div className="flex items-center space-x-1 mt-1">
                    <FaHeart className="text-red-400 text-xs" />
                    <span className="text-gray-500">{reply.likes.length}</span>
                  </div>
                )}
              </div>
              
              {/* Reply Heart Like Button - Toggle */}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  if (!loadingActions[`like-reply-${reply.id}`]) {
                    handleLikeReply(postId, commentId, reply.id);
                  }
                }}
                disabled={loadingActions[`like-reply-${reply.id}`]}
                className={`ml-1 p-1 rounded-full transition-all duration-200 ${
                  loadingActions[`like-reply-${reply.id}`]
                    ? 'cursor-not-allowed opacity-50'
                    : reply.likes?.some(like => 
                        ensureStringId(like.user?.id || like.user?._id) === ensureStringId(user?.id)
                      )
                    ? 'bg-red-50 hover:bg-red-100 cursor-pointer shadow-sm'
                    : 'hover:bg-gray-100 cursor-pointer'
                }`}
                title={reply.likes?.some(like => 
                  ensureStringId(like.user.id || like.user._id) === ensureStringId(user?.id)
                ) ? "Unlike reply" : "Like reply"}
              >
                {loadingActions[`like-reply-${reply.id}`] ? (
                  <div className="animate-spin w-2 h-2 border border-gray-400 border-t-transparent rounded-full"></div>
                ) : (
                  <FaHeart className={`text-sm transition-all duration-300 ${
                    reply.likes?.some(like => 
                      ensureStringId(like.user.id || like.user._id) === ensureStringId(user?.id)
                    ) 
                      ? 'text-red-500 scale-110 drop-shadow-lg animate-pulse' 
                      : 'text-gray-400 hover:text-red-400 hover:scale-105'
                  }`} />
                )}
              </button>
              
              {/* Delete button - only show for own replies */}
              {isOwnReply && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteReply(postId, commentId, reply.id, `reply-${reply.id}`);
                  }}
                  disabled={loadingActions[`delete-reply-${reply.id}`]}
                  className={`ml-2 p-1 rounded-full transition-all duration-200 opacity-0 group-hover:opacity-100 ${
                    loadingActions[`delete-reply-${reply.id}`]
                      ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                      : 'text-gray-400 hover:text-red-500 hover:bg-red-50'
                  }`}
                  title="Delete reply"
                >
                  {loadingActions[`delete-reply-${reply.id}`] ? (
                    <div className="animate-spin w-3 h-3 border border-gray-400 border-t-transparent rounded-full"></div>
                  ) : (
                    <FaTrash className="text-xs" />
                  )}
                </button>
              )}
            </div>
          </div>
        );
      })}
      {displayReplies.length > 3 && (
        <p className="text-xs text-gray-400 ml-4">
          +{displayReplies.length - 3} more replies
        </p>
      )}
    </div>
  );
};

const NotificationsPage = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [replyTexts, setReplyTexts] = useState({});
  const [showReplyInput, setShowReplyInput] = useState({});
  const [loadingActions, setLoadingActions] = useState({});
  const [commentDetails, setCommentDetails] = useState({});
  const [commentReplies, setCommentReplies] = useState({});
  const [successMessages, setSuccessMessages] = useState({});
  const [errorMessages, setErrorMessages] = useState({});
  const [forceUpdate, setForceUpdate] = useState(0); // For forcing component re-render
  
  // Context
  let markAsRead, refreshUnreadCount;
  try {
    const notificationContext = useNotifications();
    markAsRead = notificationContext.markAsRead;
    refreshUnreadCount = notificationContext.refreshUnreadCount;
  } catch (error) {
    markAsRead = () => {};
    refreshUnreadCount = () => {};
  }

  useEffect(() => {
    try {
      const decodedUser = GetTokenFromCookie();
      if (decodedUser) {
        decodedUser.id = convertBufferIdToString(decodedUser.id);
      }
      setUser(decodedUser);
      console.log('User set in NotificationsPage:', decodedUser);
    } catch (error) {
      console.error('Error getting user token:', error);
    }
  }, []);

  const [useSafeQuery, setUseSafeQuery] = useState(true); // Start with safe query by default
  const [useSafeCommentQuery, setUseSafeCommentQuery] = useState(true); // Start with safe query by default
  
  const { data: notificationsData, loading, error, refetch } = useQuery(
    GET_USER_NOTIFICATIONS_SAFE, // Always use safe query
    {
      variables: { userId: ensureStringId(user?.id) },
      skip: !user?.id,
      errorPolicy: 'all',
      fetchPolicy: 'network-only',
      onError: (error) => {
        console.error('Error fetching notifications:', error);
      },
    }
  );

  const [markNotificationsAsRead] = useMutation(MARK_NOTIFICATIONS_AS_READ);
  const [deleteNotification] = useMutation(DELETE_NOTIFICATION);
  const [likeComment] = useMutation(LIKE_COMMENT);
  const [likePost] = useMutation(LIKE_POST);
  const [likeReply] = useMutation(LIKE_REPLY);
  const [replyToComment] = useMutation(REPLY_TO_COMMENT);
  const [deleteReply] = useMutation(DELETE_REPLY);
  const [commentPost] = useMutation(COMMENT_POST);
  const [getCommentDetails] = useLazyQuery(GET_COMMENT_DETAILS);
  const [getCommentDetailsSafe] = useLazyQuery(GET_COMMENT_DETAILS_SAFE);

  // Utility functions for messages
  const showSuccessMessage = (key, message) => {
    // Clear any existing error message for the same key
    setErrorMessages(prev => ({ ...prev, [key]: null }));
    setSuccessMessages(prev => ({ ...prev, [key]: message }));
    setTimeout(() => {
      setSuccessMessages(prev => ({ ...prev, [key]: null }));
    }, 3000);
  };

  const showErrorMessage = (key, message) => {
    // Clear any existing success message for the same key
    setSuccessMessages(prev => ({ ...prev, [key]: null }));
    setErrorMessages(prev => ({ ...prev, [key]: message }));
    setTimeout(() => {
      setErrorMessages(prev => ({ ...prev, [key]: null }));
    }, 5000);
  };

  // Function to fetch comment details
  const fetchCommentDetails = async (postId, commentId) => {
    // Skip if commentId is null or undefined
    if (!commentId || !postId) {
      console.log('Skipping comment details fetch - missing commentId or postId:', { postId, commentId });
      return;
    }

    // Ensure we have string IDs
    const postIdStr = ensureStringId(postId);
    const commentIdStr = ensureStringId(commentId);
    const commentKey = `${postIdStr}-${commentIdStr}`;

    try {
      console.log('Fetching comment details for:', { postIdStr, commentIdStr, useSafeCommentQuery });
      
      const queryFunction = useSafeCommentQuery ? getCommentDetailsSafe : getCommentDetails;
      const { data } = await queryFunction({
        variables: {
          postId: postIdStr,
          commentId: commentIdStr
        },
        errorPolicy: 'all',
        fetchPolicy: 'network-only' // Force fetch from server, not cache
      });
      
      console.log('Comment details response from server:', data);
      
      if (data?.getCommentDetails) {
        console.log('Setting comment details with key:', commentKey);
        console.log('Comment details data:', data.getCommentDetails);
        console.log('Comment replies from server:', data.getCommentDetails.replies);
        
        // Validate replies data
        if (data.getCommentDetails.replies) {
          if (Array.isArray(data.getCommentDetails.replies)) {
            console.log(`Found ${data.getCommentDetails.replies.length} replies for comment ${commentKey}`);
            
            // Check if replies have the expected structure
            const validReplies = data.getCommentDetails.replies.filter(reply => 
              reply && typeof reply === 'object' && reply.text && reply.user
            );
            
            console.log(`${validReplies.length} of ${data.getCommentDetails.replies.length} replies are valid`);
          } else {
            console.error('Replies is not an array:', data.getCommentDetails.replies);
          }
        } else {
          console.log('No replies found in comment data');
        }
        
        // Update comment details
        setCommentDetails(prev => {
          const newState = {
            ...prev,
            [commentKey]: data.getCommentDetails
          };
          console.log('New commentDetails state:', newState);
          return newState;
        });
        
        // Store replies separately for easy access
        const replies = data.getCommentDetails.replies || [];
        console.log('Setting replies:', replies);
        
        setCommentReplies(prev => {
          const newState = {
            ...prev,
            [commentKey]: replies
          };
          console.log('New commentReplies state:', newState);
          return newState;
        });
        
        // Force component re-render to show updated replies immediately
        setCommentDetails(prev => ({...prev}));
        
        return data.getCommentDetails;
      } else {
        console.log('No comment details returned from server');
        return null;
      }
    } catch (error) {
      console.error('Error fetching comment details:', error);
      
      // If the error is about null names, switch to safe query
      if (error.message && error.message.includes('Cannot return null for non-nullable field User.name')) {
        console.log('Switching to safe comment query due to null name fields');
        setUseSafeCommentQuery(true);
        
        // Retry with safe query
        try {
          const { data } = await getCommentDetailsSafe({
            variables: {
              postId: postIdStr,
              commentId: commentIdStr
            },
            errorPolicy: 'all',
            fetchPolicy: 'network-only' // Force fetch from server, not cache
          });
          
          if (data?.getCommentDetails) {
            console.log('Setting comment details with safe query:', commentKey);
            
            // Update comment details
            setCommentDetails(prev => {
              const newState = {
                ...prev,
                [commentKey]: data.getCommentDetails
              };
              console.log('New commentDetails state (safe query):', newState);
              return newState;
            });
            
            // Store replies separately
            const replies = data.getCommentDetails.replies || [];
            
            setCommentReplies(prev => {
              const newState = {
                ...prev,
                [commentKey]: replies
              };
              console.log('New commentReplies state (safe query):', newState);
              return newState;
            });
            
            return data.getCommentDetails;
          }
        } catch (safeError) {
          console.error('Error with safe comment query:', safeError);
        }
      }
      return null;
    }
  };

  // Retry query when switching to safe mode
  useEffect(() => {
    if (useSafeQuery) {
      refetch();
    }
  }, [useSafeQuery, refetch]);
  
  // Auto-refresh comment details every 10 seconds for real-time updates
  useEffect(() => {
    if (!user?.id || !notificationsData?.getUserNotifications) return;

    const interval = setInterval(async () => {
      console.log('Auto-refreshing comment details for real-time updates');
      
      // Get all comment notifications that need refreshing
      const commentNotifications = notificationsData.getUserNotifications.filter(
        notification => (notification.type === 'comment' || notification.type === 'comment_like') && 
        notification.commentId && notification.post?.id
      );

      // Refresh comment details for each notification
      for (const notification of commentNotifications) {
        const commentKey = `${notification.post.id}-${notification.commentId}`;
        if (commentDetails[commentKey]) {
          await fetchCommentDetails(notification.post.id, notification.commentId);
        }
      }
    }, 10000); // Refresh every 10 seconds

    return () => clearInterval(interval);
  }, [user?.id, notificationsData, commentDetails]);

  // Debug: Track changes to commentReplies state
  useEffect(() => {
    console.log('commentReplies state changed:', commentReplies);
    // Check if we have any replies
    const hasReplies = Object.values(commentReplies).some(replies => replies && replies.length > 0);
    console.log('Has replies:', hasReplies);
  }, [commentReplies]);

  // Mark notifications as read
  useEffect(() => {
    const markReadAndRefresh = async () => {
      if (user?.id && notificationsData?.getUserNotifications) {
        try {
          await markNotificationsAsRead({
            variables: { userId: ensureStringId(user.id) }
          });
          markAsRead();
          // Also refresh the unread count to update the red dot immediately
          setTimeout(() => {
            refreshUnreadCount();
          }, 500);
        } catch (error) {
          console.error('Error marking notifications as read:', error);
        }
      }
    };
    markReadAndRefresh();
  }, [user?.id, notificationsData, markNotificationsAsRead, markAsRead, refreshUnreadCount]);

  // Cleanup: Refresh unread count when component unmounts
  useEffect(() => {
    return () => {
      // When leaving notifications page, refresh unread count to ensure consistency
      setTimeout(() => {
        refreshUnreadCount();
      }, 500);
    };
  }, [refreshUnreadCount]);

  // Fetch comment details for notifications with commentId
  useEffect(() => {
    if (notificationsData?.getUserNotifications) {
      const notifications = notificationsData.getUserNotifications;
      const commentNotifications = notifications.filter(n => n.commentId && n.post?.id);
      
      console.log('Notifications with commentId details:', commentNotifications);
      console.log('Current commentDetails state:', commentDetails);
      console.log('Current commentReplies state:', commentReplies);
      
      // Process all comment notifications that need details fetched
      const fetchAllCommentDetails = async () => {
        for (const notification of commentNotifications) {
          const postId = ensureStringId(notification.post.id);
          const commentId = ensureStringId(notification.commentId);
          const commentKey = `${postId}-${commentId}`;
          
          console.log(`Processing reply notification for comment: ${commentKey}`);
          
          // Only fetch if we don't already have the details or if they're empty
          if (!commentDetails[commentKey] || 
              !commentReplies[commentKey] || 
              commentReplies[commentKey].length === 0) {
            console.log(`Fetching details for comment: ${commentKey}`);
            await fetchCommentDetails(postId, commentId);
          } else {
            console.log(`Already have details for comment: ${commentKey}:`, {
              comment: commentDetails[commentKey],
              replies: commentReplies[commentKey]
            });
          }
        }
        
        // After all fetches, log the final state
        console.log('Final commentDetails state after fetches:', commentDetails);
        console.log('Final commentReplies state after fetches:', commentReplies);
      };
      
      fetchAllCommentDetails();
      
      // For direct comment notifications (commentId is null), we can still show the comment text
      // but we won't be able to show replies unless we have the actual comment ID
      const directCommentNotifications = notifications.filter(
        n => n.type === 'comment' && !n.commentId && n.post?.id && n.commentText
      );
      
      if (directCommentNotifications.length > 0) {
        console.log(`Found ${directCommentNotifications.length} direct comment notifications without commentId`);
      }
    }
  }, [notificationsData]);

  const handleDeleteNotification = async (notificationId) => {
    try {
      await deleteNotification({
        variables: { notificationId: ensureStringId(notificationId) }
      });
      refetch();
      refreshUnreadCount();
    } catch (error) {
      console.error('Error deleting notification:', error);
    }
  };

  const handleLikeComment = async (postId, commentId, notificationId) => {
    if (process.env.NODE_ENV === 'development') {
      console.log('handleLikeComment called with:', { postId, commentId, notificationId, userId: user?.id });
    }
    
    if (!user?.id || !postId || !commentId) {
      console.error('Missing required data for liking comment:', { userId: user?.id, postId, commentId });
      const errorKey = `like-comment-${notificationId}`;
      showErrorMessage(errorKey, 'Unable to like comment: Missing required information');
      return;
    }

    const actionKey = `like-comment-${notificationId}`;
    setLoadingActions(prev => ({ ...prev, [actionKey]: true }));
    
    // Check if user has already liked this comment and store previous state
    const userIdStr = ensureStringId(user.id);
    const postIdStr = ensureStringId(postId);
    const commentIdStr = ensureStringId(commentId);
    const commentKey = `${postIdStr}-${commentIdStr}`;
    const currentComment = commentDetails[commentKey];
    const userHasLiked = currentComment?.likes?.some(like => 
      ensureStringId(like.user.id || like.user._id) === userIdStr
    );
    
    // Store previous state for error recovery
    const previousComment = currentComment ? { ...currentComment } : null;
    
    try {
      console.log('🔍 LIKE COMMENT DEBUG:', {
        userIdStr,
        postIdStr, 
        commentIdStr,
        userHasLiked,
        currentLikes: currentComment?.likes?.length || 0,
        likesArray: currentComment?.likes?.map(like => ({
          userId: like.user?.id || like.user?._id,
          isCurrentUser: ensureStringId(like.user?.id || like.user?._id) === userIdStr
        })) || []
      });
      
      // OPTIMISTIC UPDATE for immediate UI feedback
      if (currentComment) {
        const updatedComment = { ...currentComment };
        if (userHasLiked) {
          // Remove like
          updatedComment.likes = updatedComment.likes.filter(like => 
            ensureStringId(like.user?.id || like.user?._id) !== userIdStr
          );
        } else {
          // Add like
          updatedComment.likes = [
            ...updatedComment.likes,
            {
              user: { id: user.id, name: user.name, username: user.username, profileImage: user.profileImage },
              likedAt: new Date().toISOString()
            }
          ];
        }
        setCommentDetails(prev => ({ ...prev, [commentKey]: updatedComment }));
        console.log('⚡ Optimistic update applied - UI should update immediately');
      }

      const result = await likeComment({
        variables: {
          userId: userIdStr,
          postId: postIdStr,
          commentId: commentIdStr
        }
      });
      
      console.log('🎯 LIKE COMMENT SERVER RESPONSE:', {
        success: !!result.data?.LikeComment,
        serverLikes: result.data?.LikeComment?.likes?.length || 0
      });
      
      if (result.data?.LikeComment) {
        // Show success message
        const successKey = `like-comment-${notificationId}`;
        const hasLiked = result.data.LikeComment.likes?.some(like => 
          ensureStringId(like.user.id || like.user._id) === userIdStr
        );
        showSuccessMessage(successKey, hasLiked ? 'Comment liked!' : 'Comment unliked!');
      }
      
      // CRITICAL: Refetch comment details to get accurate server state - SAME AS REPLY
      console.log('🔄 Refetching comment details after comment like...');
      await fetchCommentDetails(postIdStr, commentIdStr);
      console.log('✅ Comment details refreshed with latest server data');
      
      // Force component re-render to ensure UI updates
      setForceUpdate(prev => prev + 1);
      
    } catch (error) {
      console.error('❌ Error liking comment:', error);
      
      // On error, don't need to revert since we didn't do optimistic update
      console.log('❌ Comment like failed, no state changes to revert');
      
      const errorKey = `like-comment-${notificationId}`;
      showErrorMessage(errorKey, 'Failed to like comment. Please try again.');
    } finally {
      setLoadingActions(prev => ({ ...prev, [actionKey]: false }));
    }
  };

  const handleLikePost = async (postId, notificationId) => {
    console.log('handleLikePost called with:', { postId, notificationId, userId: user?.id });
    
    if (!user?.id || !postId) {
      console.error('Missing required data for liking post:', { userId: user?.id, postId });
      const errorKey = `like-post-${notificationId}`;
      showErrorMessage(errorKey, 'Unable to like post: Missing required information');
      return;
    }

    const actionKey = `like-post-${notificationId}`;
    setLoadingActions(prev => ({ ...prev, [actionKey]: true }));
    
    try {
      const userIdStr = ensureStringId(user.id);
      const postIdStr = ensureStringId(postId);

      console.log('Sending like post mutation with:', { userIdStr, postIdStr });

      const result = await likePost({
        variables: {
          userId: userIdStr,
          postId: postIdStr
        }
      });
      
      console.log('Like post result:', result);
      
      if (result.data?.LikePost) {
        // Check if user liked or unliked the post
        const hasLiked = result.data.LikePost.likes?.some(like => like.user.id === userIdStr);
        
        // Show success message
        const successKey = `like-post-${notificationId}`;
        showSuccessMessage(successKey, hasLiked ? 'Post liked!' : 'Post unliked!');
      }
      
      // Refetch notifications to update the UI
      await refetch();
      console.log('Notifications refetched successfully');
    } catch (error) {
      console.error('Error liking post:', error);
      console.error('Error details:', error.message, error.graphQLErrors, error.networkError);
      const errorKey = `like-post-${notificationId}`;
      showErrorMessage(errorKey, 'Failed to like post. Please try again.');
    } finally {
      setLoadingActions(prev => ({ ...prev, [actionKey]: false }));
    }
  };

  const handleReplySubmit = async (postId, commentId, notificationId) => {
    // Use consistent key format for replies
    const replyKey = `${notificationId}-${postId}-${commentId}`;
    const commentKey = `${postId}-${commentId}`; // This is the key used for commentDetails and commentReplies
    const replyText = replyTexts[replyKey];
    
    console.log('handleReplySubmit called with:', { postId, commentId, notificationId, replyText, userId: user?.id });
    console.log('Current commentDetails state before reply:', commentDetails);
    console.log('Current commentReplies state before reply:', commentReplies);
    
    if (!replyText?.trim() || !user?.id || !postId || !commentId) {
      console.error('Missing required data for reply:', { replyText: replyText?.trim(), userId: user?.id, postId, commentId });
      const errorKey = `reply-${replyKey}`;
      showErrorMessage(errorKey, 'Unable to send reply: Missing required information');
      return;
    }

    const actionKey = `reply-${replyKey}`;
    setLoadingActions(prev => ({ ...prev, [actionKey]: true }));

    try {
      const userIdStr = ensureStringId(user.id);
      const postIdStr = ensureStringId(postId);
      const commentIdStr = ensureStringId(commentId);

      console.log('Sending reply mutation with:', { userIdStr, postIdStr, commentIdStr, text: replyText.trim() });

      console.log('About to send reply mutation with these variables:', {
        userId: userIdStr,
        postId: postIdStr,
        commentId: commentIdStr,
        text: replyText.trim()
      });
      
      const result = await replyToComment({
        variables: {
          userId: userIdStr,
          postId: postIdStr,
          commentId: commentIdStr,
          text: replyText.trim()
        }
      });
      
      console.log('Reply result from server:', result);
      console.log('Reply data structure:', result.data?.ReplyToComment);
      
      // Update comment details with the new reply
      if (result.data?.ReplyToComment) {
        console.log('Updating comment details after reply with key:', commentKey);
        console.log('ReplyToComment response type:', typeof result.data.ReplyToComment);
        console.log('Is ReplyToComment an array?', Array.isArray(result.data.ReplyToComment));
        
        // ReplyToComment returns an array of all comments, we need to find the one we replied to
        const updatedComment = Array.isArray(result.data.ReplyToComment) 
          ? result.data.ReplyToComment.find(comment => comment.id === commentIdStr)
          : result.data.ReplyToComment;
        
        if (updatedComment) {
          console.log('Found updated comment:', updatedComment);
          console.log('Updated comment replies:', updatedComment.replies);
          
          if (updatedComment.replies) {
            console.log(`Found ${updatedComment.replies.length} replies in the updated comment`);
            
            // Check if the new reply is in the replies array
            const newReplyText = replyText.trim();
            const foundNewReply = updatedComment.replies.some(reply => 
              reply.text === newReplyText && reply.user.id === userIdStr
            );
            
            console.log('New reply found in response?', foundNewReply);
          } else {
            console.error('No replies array in updated comment');
          }
          
          // Update comment details with the complete updated comment data
          setCommentDetails(prev => ({
            ...prev,
            [commentKey]: updatedComment
          }));
          
          // Update replies with the latest replies from server
          if (updatedComment.replies) {
            console.log('Updating replies:', updatedComment.replies);
            setCommentReplies(prev => ({
              ...prev,
              [commentKey]: updatedComment.replies
            }));
          }
          
          // After updating state, log the new state to verify
          setTimeout(() => {
            console.log('Updated commentDetails state:', commentDetails);
            console.log('Updated commentReplies state:', commentReplies);
            
            // Force a re-render by making a small state update
            setCommentReplies(prev => ({...prev}));
          }, 100);
          
          // Clear reply input and hide input field
          setReplyTexts(prev => ({ ...prev, [replyKey]: '' }));
          setShowReplyInput(prev => ({ ...prev, [replyKey]: false }));
          
          // Show success message
          const successKey = `reply-${replyKey}`;
          showSuccessMessage(successKey, 'Reply sent successfully!');
          
          // Refresh unread count after successful action
          setTimeout(() => {
            refreshUnreadCount();
          }, 1000);
          
          // Fetch the comment details again to ensure we have the latest data
          console.log('Fetching fresh comment details after reply');
          
          // Add a slight delay to ensure the server has processed the reply
          setTimeout(async () => {
            const freshComment = await fetchCommentDetails(postIdStr, commentIdStr);
            console.log('Fresh comment details after reply:', freshComment);
            
            if (freshComment && freshComment.replies) {
              console.log(`Fresh comment has ${freshComment.replies.length} replies`);
              
              // Force update the UI
              setCommentReplies(prev => {
                const newState = {
                  ...prev,
                  [commentKey]: freshComment.replies
                };
                console.log('Forced update of commentReplies state:', newState);
                return newState;
              });
            }
          }, 500);
          
          console.log('Reply successfully processed and UI updated');
        } else {
          console.error('Could not find the updated comment in the response');
          // Fetch the comment details again as a fallback
          console.log('Fetching fresh comment details as fallback (comment not found)');
          
          setTimeout(async () => {
            const freshComment = await fetchCommentDetails(postIdStr, commentIdStr);
            console.log('Fresh comment details from fallback:', freshComment);
            
            if (freshComment && freshComment.replies) {
              console.log(`Fresh comment has ${freshComment.replies.length} replies`);
              
              // Force update the UI
              setCommentReplies(prev => {
                const newState = {
                  ...prev,
                  [commentKey]: freshComment.replies
                };
                console.log('Forced update of commentReplies state from fallback:', newState);
                return newState;
              });
            }
          }, 500);
        }
      } else {
        console.error('No reply data received from server');
        const errorKey = `reply-${replyKey}`;
        showErrorMessage(errorKey, 'Reply was sent but UI update failed. Please refresh.');
        
        // Fetch the comment details again as a fallback
        console.log('Fetching fresh comment details as fallback (no reply data)');
        
        setTimeout(async () => {
          const freshComment = await fetchCommentDetails(postIdStr, commentIdStr);
          console.log('Fresh comment details from fallback (no reply data):', freshComment);
          
          if (freshComment && freshComment.replies) {
            console.log(`Fresh comment has ${freshComment.replies.length} replies`);
            
            // Force update the UI
            setCommentReplies(prev => {
              const newState = {
                ...prev,
                [commentKey]: freshComment.replies
              };
              console.log('Forced update of commentReplies state from fallback:', newState);
              return newState;
            });
          }
        }, 500);
      }
    } catch (error) {
      console.error('Error replying to comment:', error);
      console.error('Error details:', error.message, error.graphQLErrors, error.networkError);
      const errorKey = `reply-${replyKey}`;
      showErrorMessage(errorKey, 'Failed to reply to comment. Please try again.');
    } finally {
      setLoadingActions(prev => ({ ...prev, [actionKey]: false }));
    }
  };

  const handleCommentSubmit = async (postId, notificationId) => {
    const commentKey = `${notificationId}-${postId}`;
    const commentText = replyTexts[commentKey];
    
    console.log('handleCommentSubmit called with:', { postId, notificationId, commentText, userId: user?.id });
    
    if (!commentText?.trim() || !user?.id || !postId) {
      console.error('Missing required data for comment:', { commentText: commentText?.trim(), userId: user?.id, postId });
      const errorKey = `comment-${commentKey}`;
      showErrorMessage(errorKey, 'Unable to send comment: Missing required information');
      return;
    }

    const actionKey = `comment-${commentKey}`;
    setLoadingActions(prev => ({ ...prev, [actionKey]: true }));

    try {
      const userIdStr = ensureStringId(user.id);
      const postIdStr = ensureStringId(postId);

      console.log('Sending comment mutation with:', { userIdStr, postIdStr, text: commentText.trim() });

      const result = await commentPost({
        variables: {
          userId: userIdStr,
          postId: postIdStr,
          text: commentText.trim()
        }
      });
      
      console.log('Comment result:', result);
      
      if (result.data?.CommentPost) {
        // Show success message
        const successKey = `comment-${commentKey}`;
        showSuccessMessage(successKey, 'Comment posted successfully!');
      }
      
      // Clear comment input
      setReplyTexts(prev => ({ ...prev, [commentKey]: '' }));
      setShowReplyInput(prev => ({ ...prev, [commentKey]: false }));
      
      // Just refetch notifications to update the UI
      await refetch();
      console.log('Notifications refetched after comment');
    } catch (error) {
      console.error('Error commenting on post:', error);
      console.error('Error details:', error.message, error.graphQLErrors, error.networkError);
      const errorKey = `comment-${commentKey}`;
      showErrorMessage(errorKey, 'Failed to comment on post. Please try again.');
    } finally {
      setLoadingActions(prev => ({ ...prev, [actionKey]: false }));
    }
  };

  const handleLikeReply = async (postId, commentId, replyId) => {
    if (process.env.NODE_ENV === 'development') {
      console.log('handleLikeReply called with:', { postId, commentId, replyId, userId: user?.id });
    }
    
    if (!user?.id || !postId || !commentId || !replyId) {
      console.error('Missing required data for liking reply:', { userId: user?.id, postId, commentId, replyId });
      const errorKey = `like-reply-${replyId}`;
      showErrorMessage(errorKey, 'Unable to like reply: Missing required information');
      return;
    }

    const actionKey = `like-reply-${replyId}`;
    setLoadingActions(prev => ({ ...prev, [actionKey]: true }));
    
    // Check if user has already liked this reply and store previous state
    const userIdStr = ensureStringId(user.id);
    const postIdStr = ensureStringId(postId);
    const commentIdStr = ensureStringId(commentId);
    const replyIdStr = ensureStringId(replyId);
    const commentKey = `${postIdStr}-${commentIdStr}`;
    const currentComment = commentDetails[commentKey];
    const currentReply = currentComment?.replies?.find(r => ensureStringId(r.id) === replyIdStr);
    const userHasLiked = currentReply?.likes?.some(like => 
      ensureStringId(like.user.id || like.user._id) === userIdStr
    );
    
    // Store previous state for error recovery
    const previousComment = currentComment ? { ...currentComment } : null;
    
    try {
      // NO OPTIMISTIC UPDATE - Wait for server response to avoid conflicts

      console.log('🔍 LIKE REPLY DEBUG:', {
        userIdStr,
        postIdStr,
        commentIdStr,
        replyIdStr,
        userHasLiked,
        currentReplyLikes: currentReply?.likes?.length || 0,
        replyLikesArray: currentReply?.likes?.map(like => ({
          userId: like.user?.id || like.user?._id,
          isCurrentUser: ensureStringId(like.user?.id || like.user?._id) === userIdStr
        })) || []
      });

      // OPTIMISTIC UPDATE for immediate UI feedback
      if (currentReply) {
        const updatedReplies = { ...commentReplies };
        if (!updatedReplies[commentKey]) updatedReplies[commentKey] = [];
        
        const replyIndex = updatedReplies[commentKey].findIndex(r => 
          ensureStringId(r.id) === replyIdStr
        );
        
        if (replyIndex !== -1) {
          const updatedReply = { ...updatedReplies[commentKey][replyIndex] };
          if (userHasLiked) {
            // Remove like
            updatedReply.likes = updatedReply.likes.filter(like => 
              ensureStringId(like.user?.id || like.user?._id) !== userIdStr
            );
          } else {
            // Add like
            updatedReply.likes = [
              ...updatedReply.likes,
              {
                user: { id: user.id, name: user.name, username: user.username, profileImage: user.profileImage },
                likedAt: new Date().toISOString()
              }
            ];
          }
          updatedReplies[commentKey][replyIndex] = updatedReply;
          setCommentReplies(updatedReplies);
          console.log('⚡ Reply optimistic update applied - UI should update immediately');
        }
      }

      const result = await likeReply({
        variables: {
          userId: userIdStr,
          postId: postIdStr,
          commentId: commentIdStr,
          replyId: replyIdStr
        }
      });
      
      console.log('🎯 LIKE REPLY SERVER RESPONSE:', {
        success: !!result.data?.LikeReply,
        responseMessage: result.data?.LikeReply
      });
      
      if (result.data?.LikeReply) {
        // Show success message
        const successKey = `like-reply-${replyId}`;
        const isLiked = result.data.LikeReply === 'Reply Liked';
        showSuccessMessage(successKey, isLiked ? 'Reply liked!' : 'Reply unliked!');
      }
      
      // CRITICAL: Refetch comment details to get accurate server state - NO RACE CONDITIONS
      console.log('🔄 Refetching comment details after reply like...');
      await fetchCommentDetails(postIdStr, commentIdStr);
      console.log('✅ Comment details refreshed with latest server data');
      
      // Force component re-render to ensure UI updates
      setForceUpdate(prev => prev + 1);
    } catch (error) {
      console.error('❌ Error liking reply:', error);
      
      // On error, don't need to revert since we didn't do optimistic update
      console.log('❌ Reply like failed, no state changes to revert');
      
      const errorKey = `like-reply-${replyId}`;
      showErrorMessage(errorKey, 'Failed to like reply. Please try again.');
    } finally {
      setLoadingActions(prev => ({ ...prev, [actionKey]: false }));
    }
  };

  const handleDeleteReply = async (postId, commentId, replyId, notificationId) => {
    console.log('handleDeleteReply called with:', { postId, commentId, replyId, notificationId, userId: user?.id });
    
    if (!user?.id || !postId || !commentId || !replyId) {
      console.error('Missing required data for deleting reply:', { userId: user?.id, postId, commentId, replyId });
      const errorKey = `delete-reply-${replyId}`;
      showErrorMessage(errorKey, 'Unable to delete reply: Missing required information');
      return;
    }

    const actionKey = `delete-reply-${replyId}`;
    setLoadingActions(prev => ({ ...prev, [actionKey]: true }));
    
    try {
      const userIdStr = ensureStringId(user.id);
      const postIdStr = ensureStringId(postId);
      const commentIdStr = ensureStringId(commentId);
      const replyIdStr = ensureStringId(replyId);

      console.log('Sending delete reply mutation with:', { userIdStr, postIdStr, commentIdStr, replyIdStr });

      const result = await deleteReply({
        variables: {
          userId: userIdStr,
          postId: postIdStr,
          commentId: commentIdStr,
          replyId: replyIdStr
        }
      });
      
      console.log('Delete reply result:', result);
      
      if (result.data?.DeleteReply) {
        // Show success message
        const successKey = `delete-reply-${replyId}`;
        showSuccessMessage(successKey, 'Reply deleted successfully!');
        
        // Update comment details with the server response
        const commentKey = `${postIdStr}-${commentIdStr}`;
        const updatedComment = result.data.DeleteReply.find(c => c.id === commentIdStr);
        
        if (updatedComment) {
          setCommentDetails(prev => ({
            ...prev,
            [commentKey]: updatedComment
          }));
          
          // Update replies separately
          setCommentReplies(prev => ({
            ...prev,
            [commentKey]: updatedComment.replies || []
          }));
        }
      }
      
      // Refetch comment details to ensure UI is updated
      await fetchCommentDetails(postIdStr, commentIdStr);
      console.log('Comment details refetched after reply deletion');
    } catch (error) {
      console.error('Error deleting reply:', error);
      console.error('Error details:', error.message, error.graphQLErrors, error.networkError);
      const errorKey = `delete-reply-${replyId}`;
      showErrorMessage(errorKey, 'Failed to delete reply. Please try again.');
    } finally {
      setLoadingActions(prev => ({ ...prev, [actionKey]: false }));
    }
  };

  const toggleReplyInput = (postId, commentId, notificationId) => {
    if (!postId || !notificationId) {
      console.error('Missing required data for toggle reply input:', { postId, commentId, notificationId });
      return;
    }
    // If commentId exists, it's a reply to comment, otherwise it's a comment on post
    const replyKey = commentId ? `${notificationId}-${postId}-${commentId}` : `${notificationId}-${postId}`;
    setShowReplyInput(prev => ({ ...prev, [replyKey]: !prev[replyKey] }));
  };

  const getNotificationIcon = (type) => {
    console.log('Getting notification icon for type:', type);
    
    switch (type) {
      case 'follow':
        return (
          <div 
            className="w-8 h-8 rounded-full flex items-center justify-center shadow-lg border-2 border-white"
            style={{
              background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)'
            }}
          >
            <FaUserPlus className="text-white text-sm" style={{ filter: 'drop-shadow(0 1px 1px rgba(0,0,0,0.3))' }} />
          </div>
        );
      case 'like':
        return (
          <div 
            className="w-8 h-8 rounded-full flex items-center justify-center shadow-lg border-2 border-white"
            style={{
              background: 'linear-gradient(135deg, #ef4444 0%, #ec4899 100%)'
            }}
          >
            <FaHeart className="text-white text-sm" style={{ filter: 'drop-shadow(0 1px 1px rgba(0,0,0,0.3))' }} />
          </div>
        );
      case 'comment_like':
        return (
          <div 
            className="w-8 h-8 rounded-full flex items-center justify-center shadow-lg border-2 border-white"
            style={{
              background: 'linear-gradient(135deg, #f97316 0%, #ef4444 100%)'
            }}
          >
            <FaHeart className="text-white text-sm" style={{ filter: 'drop-shadow(0 1px 1px rgba(0,0,0,0.3))' }} />
          </div>
        );
      case 'comment':
        return (
          <div 
            className="w-8 h-8 rounded-full flex items-center justify-center shadow-lg border-2 border-white"
            style={{
              background: 'linear-gradient(135deg, #22c55e 0%, #10b981 100%)'
            }}
          >
            <FaComment className="text-white text-sm" style={{ filter: 'drop-shadow(0 1px 1px rgba(0,0,0,0.3))' }} />
          </div>
        );
      case 'post':
        return (
          <div 
            className="w-8 h-8 rounded-full flex items-center justify-center shadow-lg border-2 border-white"
            style={{
              background: 'linear-gradient(135deg, #a855f7 0%, #6366f1 100%)'
            }}
          >
            <FaImage className="text-white text-sm" style={{ filter: 'drop-shadow(0 1px 1px rgba(0,0,0,0.3))' }} />
          </div>
        );
      default:
        return (
          <div 
            className="w-8 h-8 rounded-full flex items-center justify-center shadow-lg border-2 border-white"
            style={{
              background: 'linear-gradient(135deg, #9ca3af 0%, #6b7280 100%)'
            }}
          >
            <FaHeart className="text-white text-sm" style={{ filter: 'drop-shadow(0 1px 1px rgba(0,0,0,0.3))' }} />
          </div>
        );
    }
  };

  const formatTimeAgo = (dateString) => {
    const now = new Date();
    const notificationDate = new Date(dateString);
    const diffInSeconds = Math.floor((now - notificationDate) / 1000);

    if (diffInSeconds < 60) return 'Just now';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h`;
    if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)}d`;
    return `${Math.floor(diffInSeconds / 604800)}w`;
  };

  const getSenderDisplayName = (sender) => {
    // In safe query mode, we only have username, not name
    if (useSafeQuery) {
      return sender.username || 'Unknown User';
    }
    return sender.name || sender.username || 'Unknown User';
  };

  const getSenderInitial = (sender) => {
    const name = getSenderDisplayName(sender);
    return name.charAt(0).toUpperCase();
  };

  const handleNotificationClick = (notification) => {
    if (notification.type === 'follow') {
      navigate(`/profile/${notification.sender.id}`);
    } else if (notification.post) {
      navigate('/');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 pt-16">
        <div className="max-w-2xl mx-auto p-4">
          <div className="animate-pulse space-y-4">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="bg-white rounded-lg p-4 shadow-sm">
                <div className="flex items-center space-x-3">
                  <div className="w-12 h-12 bg-gray-300 rounded-full"></div>
                  <div className="flex-1">
                    <div className="h-4 bg-gray-300 rounded w-3/4 mb-2"></div>
                    <div className="h-3 bg-gray-300 rounded w-1/2"></div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 pt-16 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-500 mb-4">Error loading notifications: {error.message}</p>
          <button 
            onClick={() => refetch()}
            className="bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  const notifications = notificationsData?.getUserNotifications || [];
  
  console.log('Notifications data:', notifications);
  console.log('Using safe query:', useSafeQuery);
  console.log('GraphQL Error:', error);
  console.log('Loading state:', loading);
  console.log('Notifications length:', notifications.length);
  console.log('Notifications with commentId details:', notifications.map(n => ({
    id: n.id,
    type: n.type,
    commentId: n.commentId,
    postId: n.post?.id,
    hasValidData: !!(n.commentId && n.post?.id)
  })));
  console.log('Current commentDetails state:', commentDetails);
  console.log('Current commentReplies state:', commentReplies);

  return (
    <div className="min-h-screen bg-gray-50 pt-16">
      {/* Header */}
      <div className="bg-white shadow-sm border-b sticky top-16 z-10">
        <div className="max-w-2xl mx-auto px-4 py-3">
          <div className="flex items-center space-x-4">
            <button
              onClick={() => navigate(-1)}
              className="p-2 hover:bg-gray-100 rounded-full transition-colors"
            >
              <FaArrowLeft className="text-xl text-gray-700" />
            </button>
            <h1 className="text-xl font-bold text-gray-900">Notifications</h1>
          </div>
        </div>
      </div>



      {/* Success and Error Messages */}
      <div className="max-w-2xl mx-auto px-4 pt-2">
        {Object.entries(successMessages).map(([key, message]) => 
          message && (
            <div key={key} className="mb-2 p-3 bg-green-100 border border-green-400 text-green-700 rounded-lg flex items-center justify-between">
              <span className="text-sm">{message}</span>
              <button 
                onClick={() => setSuccessMessages(prev => ({ ...prev, [key]: null }))}
                className="text-green-500 hover:text-green-700 ml-2"
              >
                ×
              </button>
            </div>
          )
        )}
        {Object.entries(errorMessages).map(([key, message]) => 
          message && (
            <div key={key} className="mb-2 p-3 bg-red-100 border border-red-400 text-red-700 rounded-lg flex items-center justify-between">
              <span className="text-sm">{message}</span>
              <button 
                onClick={() => setErrorMessages(prev => ({ ...prev, [key]: null }))}
                className="text-red-500 hover:text-red-700 ml-2"
              >
                ×
              </button>
            </div>
          )
        )}
      </div>

      {/* Notifications List */}
      <div className="max-w-2xl mx-auto p-4">
        {notifications.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-24 h-24 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-4">
              <FaHeart className="text-4xl text-gray-400" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">No notifications yet</h3>
            <p className="text-gray-500">When someone follows you or interacts with your posts, you'll see it here.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {notifications.map((notification) => (
              <div
                key={notification.id}
                className={`bg-white rounded-lg p-4 shadow-sm border transition-all duration-200 hover:shadow-md ${
                  !notification.isRead ? 'border-l-4 border-l-purple-500 bg-purple-50' : 'border-gray-200'
                }`}
              >
                <div className="flex items-start space-x-3">
                  {/* Profile Image */}
                  <div className="relative">
                    {notification.sender.profileImage ? (
                      <img
                        src={notification.sender.profileImage}
                        alt={getSenderDisplayName(notification.sender)}
                        className="w-12 h-12 rounded-full object-cover"
                      />
                    ) : (
                      <div className="w-12 h-12 bg-gray-300 rounded-full flex items-center justify-center">
                        <span className="text-gray-600 font-semibold">
                          {getSenderInitial(notification.sender)}
                        </span>
                      </div>
                    )}
                    
                    {/* Notification Type Icon */}
                    <div className="absolute -bottom-1 -right-1">
                      {getNotificationIcon(notification.type)}
                    </div>
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <p className="text-sm text-gray-900">
                          <span className="font-semibold">{getSenderDisplayName(notification.sender)}</span>
                          <span className="ml-1">{notification.message.replace(notification.sender.name || notification.sender.username || '', '').trim()}</span>
                        </p>
                        <p className="text-xs text-gray-500 mt-1">
                          {formatTimeAgo(notification.createdAt)}
                        </p>



                        {/* Show interaction buttons for comment and comment_like notifications */}
                        {(notification.type === 'comment' || notification.type === 'comment_like') && notification.post?.id && (
                          <div className="mt-3 flex items-center space-x-4">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();

                                
                                // Handle different notification types - Instagram style
                                if ((notification.type === 'comment' || notification.type === 'comment_like') && notification.commentId && notification.commentId !== null && notification.commentId !== 'null') {
                                  // This is a comment/comment_like notification with commentId - like the specific comment
                                  console.log('Calling handleLikeComment for comment notification');
                                  handleLikeComment(notification.post.id, notification.commentId, notification.id);
                                } else if (notification.type === 'comment' || notification.type === 'comment_like') {
                                  // This is a comment notification without commentId - show error
                                  console.log('Comment notification without commentId - cannot like');
                                  const errorKey = `like-comment-${notification.id}`;
                                  showErrorMessage(errorKey, 'Comment ID not found. Please refresh and try again.');
                                } else {
                                  // This is a post notification, like the post
                                  console.log('Calling handleLikePost for post notification');
                                  handleLikePost(notification.post.id, notification.id);
                                }
                              }}
                              disabled={loadingActions[`like-comment-${notification.id}`] || loadingActions[`like-post-${notification.id}`]}
                              className={`flex items-center space-x-1 px-3 py-1 rounded-full text-sm transition-all duration-200 ${
                                loadingActions[`like-comment-${notification.id}`] || loadingActions[`like-post-${notification.id}`]
                                  ? 'bg-gray-200 text-gray-400 cursor-not-allowed' 
                                  : (() => {
                                      // Check if user has already liked this comment
                                      if (notification.commentId && notification.commentId !== null && notification.post?.id) {
                                        const commentKey = `${notification.post.id}-${notification.commentId}`;
                                        const comment = commentDetails[commentKey];
                                        const hasLiked = comment?.likes?.some(like => 
                                          ensureStringId(like.user.id || like.user._id) === ensureStringId(user?.id)
                                        );
                                        return hasLiked 
                                          ? 'bg-red-100 text-red-600 border border-red-200 shadow-sm' 
                                          : 'bg-gray-100 text-gray-600 hover:bg-red-100 hover:text-red-600 hover:shadow-sm';
                                      }
                                      return 'bg-gray-100 text-gray-600 hover:bg-red-100 hover:text-red-600 hover:shadow-sm';
                                    })()
                              }`}
                            >
                              <FaHeart className={`text-xs ${
                                (() => {
                                  if (notification.commentId && notification.commentId !== null && notification.post?.id) {
                                    const commentKey = `${notification.post.id}-${notification.commentId}`;
                                    const comment = commentDetails[commentKey];
                                    const hasLiked = comment?.likes?.some(like => 
                                      ensureStringId(like.user.id || like.user._id) === ensureStringId(user?.id)
                                    );
                                    return hasLiked ? 'text-red-500' : '';
                                  }
                                  return '';
                                })()
                              }`} />
                              <span>
                                {(() => {
                                  if (loadingActions[`like-comment-${notification.id}`] || loadingActions[`like-post-${notification.id}`]) {
                                    // Check current like status to show appropriate loading text
                                    if (notification.commentId && notification.commentId !== null) {
                                      const commentKey = `${notification.post.id}-${notification.commentId}`;
                                      const comment = commentDetails[commentKey];
                                      const hasLiked = comment?.likes?.some(like => like.user.id === user?.id);
                                      return hasLiked ? 'Unliking...' : 'Liking...';
                                    }
                                    return 'Processing...';
                                  }
                                  
                                  // Determine button text - Toggle Like/Unlike
                                  if ((notification.type === 'comment' || notification.type === 'comment_like') && notification.commentId && notification.commentId !== null && notification.commentId !== 'null') {
                                    // Comment notification with commentId - will like/unlike the comment
                                    const commentKey = `${notification.post.id}-${notification.commentId}`;
                                    const comment = commentDetails[commentKey];
                                    const likeCount = comment?.likes?.length || 0;
                                    const hasLiked = comment?.likes?.some(like => like.user.id === user?.id);
                                    const actionText = hasLiked ? 'Unlike' : 'Like';
                                    return `${actionText} Comment${likeCount > 0 ? ` (${likeCount})` : ''}`;
                                  } else if (notification.type === 'comment' || notification.type === 'comment_like') {
                                    // Comment notification without commentId
                                    return 'Like Comment';
                                  } else {
                                    // Post notification - will like the post
                                    return 'Like Post';
                                  }
                                })()}
                              </span>
                            </button>
                            
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                console.log('Reply button clicked for notification:', notification.id);
                                toggleReplyInput(notification.post.id, notification.commentId, notification.id);
                              }}
                              className="flex items-center space-x-1 px-3 py-1 rounded-full text-sm bg-gray-100 text-gray-600 hover:bg-blue-100 hover:text-blue-600 transition-all duration-200 hover:shadow-sm"
                            >
                              <FaReply className="text-xs" />
                              <span>
                                {notification.commentId && notification.commentId !== null ? 'Reply' : 'Comment'}
                                {(() => {
                                  if (notification.commentId && notification.commentId !== null && notification.post?.id) {
                                    const commentKey = `${notification.post.id}-${notification.commentId}`;
                                    const comment = commentDetails[commentKey];
                                    const replies = commentReplies[commentKey] || [];
                                    // Use the most up-to-date reply count
                                    const replyCount = comment?.replies?.length || replies.length || 0;
                                    return replyCount > 0 ? ` (${replyCount})` : '';
                                  }
                                  return '';
                                })()}
                              </span>
                            </button>
                          </div>
                        )}

                        {/* Comment Text Display */}
                        {(notification.type === 'comment' || notification.type === 'comment_like') && notification.commentText && (
                          <div className="mt-2 p-2 bg-gray-50 rounded-lg border-l-2 border-gray-300">
                            <p className="text-sm text-gray-700 italic">
                              "{notification.commentText}"
                            </p>
                          </div>
                        )}

                        {/* Comment Details (Like count and replies) - For comment and comment_like notifications */}
                        {(notification.type === 'comment' || notification.type === 'comment_like') && notification.commentId && notification.commentId !== null && notification.post?.id && (
                          (() => {
                            const commentKey = `${notification.post.id}-${notification.commentId}`;
                            const comment = commentDetails[commentKey];
                            const replies = commentReplies[commentKey] || [];
                            
                            console.log(`Comment details for ${commentKey}:`, { 
                              comment, 
                              replies, 
                              commentRepliesLength: comment?.replies?.length || 0,
                              separateRepliesLength: replies.length 
                            });
                            
                            return comment && (
                              <div className="mt-2 space-y-2">
                                {/* Original Comment */}
                                <div className="bg-blue-50 p-2 rounded-lg border-l-2 border-blue-300">
                                  <div className="flex justify-between items-start">
                                    <div className="flex-1">
                                      <p className="text-sm text-gray-700">
                                        <span className="font-semibold">
                                          {(useSafeQuery || useSafeCommentQuery) 
                                            ? (comment.user?.username || 'Anonymous')
                                            : (comment.user?.name || comment.user?.username || 'Anonymous')
                                          }:
                                        </span>
                                        <span className="ml-1">{comment.text}</span>
                                      </p>
                                      
                                      {/* Like count */}
                                      {comment.likes && comment.likes.length > 0 && (
                                        <div className="flex items-center space-x-1 text-xs text-gray-500 mt-1">
                                          <FaHeart className="text-red-500" />
                                          <span>{comment.likes.length} {comment.likes.length === 1 ? 'like' : 'likes'}</span>
                                        </div>
                                      )}
                                    </div>
                                    
                                    {/* Heart Like Button - Toggle */}
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        if (!loadingActions[`like-comment-${notification.id}`]) {
                                          handleLikeComment(notification.post.id, notification.commentId, notification.id);
                                        }
                                      }}
                                      disabled={loadingActions[`like-comment-${notification.id}`]}
                                      className={`ml-2 p-2 rounded-full transition-all duration-200 ${
                                        loadingActions[`like-comment-${notification.id}`]
                                          ? 'cursor-not-allowed opacity-50'
                                          : comment.likes?.some(like => 
                                              ensureStringId(like.user?.id || like.user?._id) === ensureStringId(user?.id)
                                            )
                                          ? 'bg-red-50 hover:bg-red-100 cursor-pointer shadow-sm'
                                          : 'hover:bg-gray-100 cursor-pointer'
                                      }`}
                                      title={comment.likes?.some(like => 
                                        ensureStringId(like.user.id || like.user._id) === ensureStringId(user?.id)
                                      ) ? "Unlike comment" : "Like comment"}
                                    >
                                      {loadingActions[`like-comment-${notification.id}`] ? (
                                        <div className="animate-spin w-3 h-3 border border-gray-400 border-t-transparent rounded-full"></div>
                                      ) : (
                                        <FaHeart className={`text-lg transition-all duration-300 ${
                                          comment.likes?.some(like => 
                                            ensureStringId(like.user.id || like.user._id) === ensureStringId(user?.id)
                                          ) 
                                            ? 'text-red-500 scale-110 drop-shadow-lg animate-pulse' 
                                            : 'text-gray-400 hover:text-red-400 hover:scale-105'
                                        }`} />
                                      )}
                                    </button>
                                  </div>
                                </div>
                                
                                {/* Replies Section */}
                                <RepliesSection 
                                  commentKey={commentKey}
                                  comment={comment}
                                  repliesFromState={replies}
                                  useSafeQuery={useSafeQuery || useSafeCommentQuery}
                                  user={user}
                                  handleDeleteReply={handleDeleteReply}
                                  handleLikeReply={handleLikeReply}
                                  loadingActions={loadingActions}
                                />
                              </div>
                            );
                          })()
                        )}

                        {/* For direct comments (commentId is null), show a note */}
                        {(notification.type === 'comment' || notification.type === 'comment_like') && (!notification.commentId || notification.commentId === null) && (
                          <div className="mt-2 p-2 bg-yellow-50 rounded-lg border-l-2 border-yellow-300">
                            <p className="text-xs text-gray-600">
                              💡 This is a direct comment. To see replies, someone needs to reply to this comment first.
                            </p>
                          </div>
                        )}

                        {/* Reply/Comment Input */}
                        {(notification.type === 'comment' || notification.type === 'comment_like') && notification.post?.id && (
                          (notification.commentId && notification.commentId !== null && showReplyInput[`${notification.id}-${notification.post.id}-${notification.commentId}`]) ||
                          ((!notification.commentId || notification.commentId === null) && showReplyInput[`${notification.id}-${notification.post.id}`])
                        ) && (
                          <div className="mt-3">
                            <div className="flex space-x-2">
                              <input
                                type="text"
                                placeholder={notification.commentId && notification.commentId !== null ? "Write a reply..." : "Write a comment..."}
                                value={
                                  notification.commentId && notification.commentId !== null
                                    ? replyTexts[`${notification.id}-${notification.post.id}-${notification.commentId}`] || ''
                                    : replyTexts[`${notification.id}-${notification.post.id}`] || ''
                                }
                                onChange={(e) => {
                                  const key = notification.commentId && notification.commentId !== null
                                    ? `${notification.id}-${notification.post.id}-${notification.commentId}`
                                    : `${notification.id}-${notification.post.id}`;
                                  setReplyTexts(prev => ({ ...prev, [key]: e.target.value }));
                                }}
                                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all duration-200"
                                onKeyPress={(e) => {
                                  if (e.key === 'Enter' && !e.shiftKey) {
                                    e.preventDefault();
                                    if (notification.commentId && notification.commentId !== null) {
                                      handleReplySubmit(notification.post.id, notification.commentId, notification.id);
                                    } else {
                                      handleCommentSubmit(notification.post.id, notification.id);
                                    }
                                  }
                                }}
                              />
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (notification.commentId && notification.commentId !== null) {
                                    handleReplySubmit(notification.post.id, notification.commentId, notification.id);
                                  } else {
                                    handleCommentSubmit(notification.post.id, notification.id);
                                  }
                                }}
                                disabled={
                                  notification.commentId && notification.commentId !== null
                                    ? (loadingActions[`reply-${notification.id}-${notification.post.id}-${notification.commentId}`] || !replyTexts[`${notification.id}-${notification.post.id}-${notification.commentId}`]?.trim())
                                    : (loadingActions[`comment-${notification.id}-${notification.post.id}`] || !replyTexts[`${notification.id}-${notification.post.id}`]?.trim())
                                }
                                className={`px-3 py-2 rounded-lg transition-all duration-200 ${
                                  (notification.commentId && notification.commentId !== null
                                    ? (loadingActions[`reply-${notification.id}-${notification.post.id}-${notification.commentId}`] || !replyTexts[`${notification.id}-${notification.post.id}-${notification.commentId}`]?.trim())
                                    : (loadingActions[`comment-${notification.id}-${notification.post.id}`] || !replyTexts[`${notification.id}-${notification.post.id}`]?.trim())
                                  ) ? 'bg-gray-400 cursor-not-allowed' : 'bg-purple-600 hover:bg-purple-700 hover:shadow-md'
                                } text-white`}
                              >
                                {(notification.commentId && notification.commentId !== null
                                  ? loadingActions[`reply-${notification.id}-${notification.post.id}-${notification.commentId}`]
                                  : loadingActions[`comment-${notification.id}-${notification.post.id}`]
                                ) ? (
                                  <div className="animate-spin w-3 h-3 border border-white border-t-transparent rounded-full"></div>
                                ) : (
                                  <FaPaperPlane className="text-xs" />
                                )}
                              </button>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Post Thumbnail */}
                      {notification.post && (notification.post.imageUrl || notification.post.videoUrl) && (
                        <div className="ml-3 flex-shrink-0">
                          <img
                            src={notification.post.imageUrl || notification.post.videoUrl}
                            alt="Post"
                            className="w-12 h-12 rounded-lg object-cover"
                          />
                        </div>
                      )}

                      {/* Delete Button */}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteNotification(notification.id);
                        }}
                        className="ml-2 p-1 text-gray-400 hover:text-red-500 transition-colors"
                      >
                        <FaTrash className="text-sm" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default NotificationsPage;