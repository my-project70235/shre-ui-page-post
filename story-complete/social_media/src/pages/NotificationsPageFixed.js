import React, { useState, useEffect } from 'react';

function convertBufferIdToString(id) {
  if (id && typeof id === 'object' && id.type === 'Buffer' && Array.isArray(id.data)) {
    return Buffer.from(id.data).toString('hex');
  }
  return id;
}

// Helper function to ensure ID is properly formatted
function ensureStringId(id) {
  if (!id) return null;
  const converted = convertBufferIdToString(id);
  return converted;
}

import { useQuery, useMutation, useLazyQuery } from '@apollo/client';
import { FaArrowLeft, FaHeart, FaComment, FaUserPlus, FaImage, FaTrash, FaReply, FaPaperPlane } from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';
import { GetTokenFromCookie } from '../components/getToken/GetToken';
import { useNotifications } from '../context/NotificationContext';
import { 
  GET_USER_NOTIFICATIONS, 
  MARK_NOTIFICATIONS_AS_READ, 
  DELETE_NOTIFICATION,
  LIKE_COMMENT,
  LIKE_REPLY,
  REPLY_TO_COMMENT,
  GET_COMMENT_DETAILS
} from '../graphql/mutations';

const NotificationsPageFixed = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [replyTexts, setReplyTexts] = useState({});
  const [showReplyInput, setShowReplyInput] = useState({});
  const [expandedComments, setExpandedComments] = useState({});
  const [commentDetails, setCommentDetails] = useState({});
  const [loadingActions, setLoadingActions] = useState({});
  
  // Use try-catch for context
  let markAsRead, refreshUnreadCount;
  try {
    const notificationContext = useNotifications();
    markAsRead = notificationContext.markAsRead;
    refreshUnreadCount = notificationContext.refreshUnreadCount;
  } catch (error) {
    console.error('Notification context error:', error);
    markAsRead = () => {};
    refreshUnreadCount = () => {};
  }

  useEffect(() => {
    try {
      const decodedUser = GetTokenFromCookie();
      console.log('Decoded user from token:', decodedUser);
      if (decodedUser) {
        decodedUser.id = convertBufferIdToString(decodedUser.id);
      }
      setUser(decodedUser);
    } catch (error) {
      console.error('Error getting user token:', error);
    }
  }, []);

  const { data: notificationsData, loading, error, refetch } = useQuery(GET_USER_NOTIFICATIONS, {
    variables: { userId: ensureStringId(user?.id) },
    skip: !user?.id,
    pollInterval: 30000,
    errorPolicy: 'all',
    onError: (error) => {
      console.error('Error fetching notifications:', error);
    },
  });

  const [markNotificationsAsRead] = useMutation(MARK_NOTIFICATIONS_AS_READ);
  const [deleteNotification] = useMutation(DELETE_NOTIFICATION);
  const [likeComment] = useMutation(LIKE_COMMENT);
  const [likeReply] = useMutation(LIKE_REPLY);
  const [replyToComment] = useMutation(REPLY_TO_COMMENT);
  const [getCommentDetails] = useLazyQuery(GET_COMMENT_DETAILS);

  // Mark notifications as read
  useEffect(() => {
    const markReadAndRefresh = async () => {
      if (user?.id && notificationsData?.getUserNotifications) {
        try {
          await markNotificationsAsRead({
            variables: { userId: ensureStringId(user.id) }
          });
          await refetch();
          markAsRead();
        } catch (error) {
          console.error('Error marking notifications as read:', error);
        }
      }
    };
    markReadAndRefresh();
  }, [user?.id, notificationsData, markNotificationsAsRead, markAsRead, refetch]);

  // Auto-fetch comment details for comment notifications
  useEffect(() => {
    const fetchCommentDetails = async () => {
      if (notificationsData?.getUserNotifications) {
        const commentNotifications = notificationsData.getUserNotifications.filter(
          notification => notification.type === 'comment' && 
          notification.commentId && 
          notification.post?.id &&
          !commentDetails[notification.id]
        );

        for (const notification of commentNotifications) {
          try {
            const postIdStr = ensureStringId(notification.post.id);
            const commentIdStr = ensureStringId(notification.commentId);
            
            console.log('Fetching comment details:', { postIdStr, commentIdStr });

            const { data } = await getCommentDetails({
              variables: {
                postId: postIdStr,
                commentId: commentIdStr
              }
            });
            
            if (data?.getCommentDetails) {
              setCommentDetails(prev => ({
                ...prev,
                [notification.id]: data.getCommentDetails
              }));
            }
          } catch (error) {
            console.error('Error fetching comment details for notification:', notification.id, error);
          }
        }
      }
    };

    fetchCommentDetails();
  }, [notificationsData, getCommentDetails]);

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

  const handleLikeComment = async (postId, commentId) => {
    if (!user?.id || !postId || !commentId) {
      console.error('Missing required data for liking comment');
      return;
    }

    const actionKey = `like-comment-${commentId}`;
    setLoadingActions(prev => ({ ...prev, [actionKey]: true }));
    
    try {
      const userIdStr = ensureStringId(user.id);
      const postIdStr = ensureStringId(postId);
      const commentIdStr = ensureStringId(commentId);

      console.log('Liking comment:', { userIdStr, postIdStr, commentIdStr });

      await likeComment({
        variables: {
          userId: userIdStr,
          postId: postIdStr,
          commentId: commentIdStr
        }
      });
      
      // Refresh comment details
      const { data } = await getCommentDetails({
        variables: { 
          postId: postIdStr, 
          commentId: commentIdStr 
        }
      });
      
      if (data?.getCommentDetails) {
        // Update comment details for all notifications with this comment
        const notifications = notificationsData?.getUserNotifications || [];
        notifications.forEach(notification => {
          if (notification.commentId === commentId) {
            setCommentDetails(prev => ({
              ...prev,
              [notification.id]: data.getCommentDetails
            }));
          }
        });
      }
      
      await refetch();
    } catch (error) {
      console.error('Error liking comment:', error);
      alert('Failed to like comment. Please try again.');
    } finally {
      setLoadingActions(prev => ({ ...prev, [actionKey]: false }));
    }
  };

  const handleReplySubmit = async (postId, commentId) => {
    const replyKey = `${postId}-${commentId}`;
    const replyText = replyTexts[replyKey];
    
    if (!replyText?.trim() || !user?.id || !postId || !commentId) {
      return;
    }

    const actionKey = `reply-${replyKey}`;
    setLoadingActions(prev => ({ ...prev, [actionKey]: true }));

    try {
      const userIdStr = ensureStringId(user.id);
      const postIdStr = ensureStringId(postId);
      const commentIdStr = ensureStringId(commentId);

      console.log('Replying to comment:', { userIdStr, postIdStr, commentIdStr, text: replyText.trim() });

      await replyToComment({
        variables: {
          userId: userIdStr,
          postId: postIdStr,
          commentId: commentIdStr,
          text: replyText.trim()
        }
      });
      
      // Clear reply input
      setReplyTexts(prev => ({ ...prev, [replyKey]: '' }));
      setShowReplyInput(prev => ({ ...prev, [replyKey]: false }));
      
      // Refresh comment details
      const { data } = await getCommentDetails({
        variables: { 
          postId: postIdStr, 
          commentId: commentIdStr 
        }
      });
      
      if (data?.getCommentDetails) {
        // Update comment details for all notifications with this comment
        const notifications = notificationsData?.getUserNotifications || [];
        notifications.forEach(notification => {
          if (notification.commentId === commentId) {
            setCommentDetails(prev => ({
              ...prev,
              [notification.id]: data.getCommentDetails
            }));
          }
        });
      }
      
      await refetch();
    } catch (error) {
      console.error('Error replying to comment:', error);
      alert('Failed to reply to comment. Please try again.');
    } finally {
      setLoadingActions(prev => ({ ...prev, [actionKey]: false }));
    }
  };

  const handleLikeReply = async (postId, commentId, replyId) => {
    if (!user?.id || !postId || !commentId || !replyId) {
      return;
    }

    const actionKey = `like-reply-${replyId}`;
    setLoadingActions(prev => ({ ...prev, [actionKey]: true }));
    
    try {
      const userIdStr = ensureStringId(user.id);
      const postIdStr = ensureStringId(postId);
      const commentIdStr = ensureStringId(commentId);
      const replyIdStr = ensureStringId(replyId);

      await likeReply({
        variables: {
          userId: userIdStr,
          postId: postIdStr,
          commentId: commentIdStr,
          replyId: replyIdStr
        }
      });
      
      // Refresh comment details
      const { data } = await getCommentDetails({
        variables: { 
          postId: postIdStr, 
          commentId: commentIdStr 
        }
      });
      
      if (data?.getCommentDetails) {
        // Update comment details for all notifications with this comment
        const notifications = notificationsData?.getUserNotifications || [];
        notifications.forEach(notification => {
          if (notification.commentId === commentId) {
            setCommentDetails(prev => ({
              ...prev,
              [notification.id]: data.getCommentDetails
            }));
          }
        });
      }
      
      await refetch();
    } catch (error) {
      console.error('Error liking reply:', error);
      alert('Failed to like reply. Please try again.');
    } finally {
      setLoadingActions(prev => ({ ...prev, [actionKey]: false }));
    }
  };

  const toggleReplyInput = (postId, commentId) => {
    const replyKey = `${postId}-${commentId}`;
    setShowReplyInput(prev => {
      const newState = { ...prev, [replyKey]: !prev[replyKey] };
      
      if (newState[replyKey]) {
        setTimeout(() => {
          const inputElement = document.querySelector(`input[data-reply-key="${replyKey}"]`);
          if (inputElement) {
            inputElement.focus();
          }
        }, 100);
      }
      
      return newState;
    });
  };

  const toggleExpandComment = async (notification) => {
    const notificationId = notification.id;
    const isExpanding = !expandedComments[notificationId];
    
    setExpandedComments(prev => ({ ...prev, [notificationId]: isExpanding }));
    
    if (isExpanding && notification.commentId && notification.post?.id && !commentDetails[notificationId]) {
      try {
        const { data } = await getCommentDetails({
          variables: {
            postId: ensureStringId(notification.post.id),
            commentId: ensureStringId(notification.commentId)
          }
        });
        
        if (data?.getCommentDetails) {
          setCommentDetails(prev => ({
            ...prev,
            [notificationId]: data.getCommentDetails
          }));
        }
      } catch (error) {
        console.error('Error fetching comment details:', error);
      }
    }
  };

  const getNotificationIcon = (type) => {
    switch (type) {
      case 'follow':
        return <FaUserPlus className="text-blue-500" />;
      case 'like':
        return <FaHeart className="text-red-500" />;
      case 'comment':
        return <FaComment className="text-green-500" />;
      case 'post':
        return <FaImage className="text-purple-500" />;
      default:
        return <FaHeart className="text-gray-500" />;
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
                className={`bg-white rounded-lg p-4 shadow-sm border transition-all duration-200 hover:shadow-md cursor-pointer ${
                  !notification.isRead ? 'border-l-4 border-l-purple-500 bg-purple-50' : 'border-gray-200'
                }`}
                onClick={() => handleNotificationClick(notification)}
              >
                <div className="flex items-start space-x-3">
                  {/* Profile Image */}
                  <div className="relative">
                    {notification.sender.profileImage ? (
                      <img
                        src={notification.sender.profileImage}
                        alt={notification.sender.name}
                        className="w-12 h-12 rounded-full object-cover"
                      />
                    ) : (
                      <div className="w-12 h-12 bg-gray-300 rounded-full flex items-center justify-center">
                        <span className="text-gray-600 font-semibold">
                          {notification.sender.name?.charAt(0)?.toUpperCase()}
                        </span>
                      </div>
                    )}
                    
                    {/* Notification Type Icon */}
                    <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-white rounded-full flex items-center justify-center shadow-md">
                      {getNotificationIcon(notification.type)}
                    </div>
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <p className="text-sm text-gray-900">
                          <span className="font-semibold">{notification.sender.name}</span>
                          <span className="ml-1">{notification.message.replace(notification.sender.name, '').trim()}</span>
                        </p>
                        <p className="text-xs text-gray-500 mt-1">
                          {formatTimeAgo(notification.createdAt)}
                        </p>

                        {/* Show interaction buttons only for comment notifications */}
                        {notification.type === 'comment' && notification.commentId && notification.post?.id && (
                          <div className="mt-2 flex items-center space-x-4">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleLikeComment(notification.post.id, notification.commentId);
                              }}
                              disabled={loadingActions[`like-comment-${notification.commentId}`]}
                              className={`flex items-center space-x-1 transition-colors ${
                                loadingActions[`like-comment-${notification.commentId}`] 
                                  ? 'text-gray-400 cursor-not-allowed' 
                                  : commentDetails[notification.id]?.likes?.some(like => like.user.id === user?.id)
                                    ? 'text-red-500'
                                    : 'text-gray-500 hover:text-red-500'
                              }`}
                            >
                              <FaHeart className="text-xs" />
                              <span className="text-xs">
                                {loadingActions[`like-comment-${notification.commentId}`] ? 'Liking...' : 'Like'}
                                {commentDetails[notification.id]?.likes?.length > 0 && 
                                  ` (${commentDetails[notification.id].likes.length})`
                                }
                              </span>
                            </button>
                            
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleReplyInput(notification.post.id, notification.commentId);
                              }}
                              className="flex items-center space-x-1 text-gray-500 hover:text-blue-500 transition-colors"
                            >
                              <FaReply className="text-xs" />
                              <span className="text-xs">Reply</span>
                              {commentDetails[notification.id]?.replies?.length > 0 && 
                                ` (${commentDetails[notification.id].replies.length})`
                              }
                            </button>
                          </div>
                        )}

                        {/* Comment Text Display */}
                        {notification.type === 'comment' && (notification.commentText || commentDetails[notification.id]?.text) && (
                          <div className="mt-2 p-2 bg-gray-50 rounded-lg border-l-2 border-gray-300">
                            <p className="text-sm text-gray-700 italic">
                              "{notification.commentText || commentDetails[notification.id]?.text}"
                            </p>
                          </div>
                        )}

                        {/* Reply Input */}
                        {notification.type === 'comment' && showReplyInput[`${notification.post?.id}-${notification.commentId}`] && (
                          <div className="mt-3">
                            <div className="flex space-x-2">
                              <input
                                type="text"
                                placeholder="Write a reply..."
                                value={replyTexts[`${notification.post?.id}-${notification.commentId}`] || ''}
                                data-reply-key={`${notification.post?.id}-${notification.commentId}`}
                                onChange={(e) => {
                                  const key = `${notification.post?.id}-${notification.commentId}`;
                                  setReplyTexts(prev => ({ ...prev, [key]: e.target.value }));
                                }}
                                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                                onKeyPress={(e) => {
                                  if (e.key === 'Enter' && notification.commentId && notification.post?.id) {
                                    handleReplySubmit(notification.post.id, notification.commentId);
                                  }
                                }}
                              />
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (notification.commentId && notification.post?.id) {
                                    handleReplySubmit(notification.post.id, notification.commentId);
                                  }
                                }}
                                disabled={loadingActions[`reply-${notification.post.id}-${notification.commentId}`] || !replyTexts[`${notification.post?.id}-${notification.commentId}`]?.trim()}
                                className={`px-3 py-2 rounded-lg transition-colors ${
                                  loadingActions[`reply-${notification.post.id}-${notification.commentId}`] || !replyTexts[`${notification.post?.id}-${notification.commentId}`]?.trim()
                                    ? 'bg-gray-400 cursor-not-allowed'
                                    : 'bg-purple-600 hover:bg-purple-700'
                                } text-white`}
                              >
                                {loadingActions[`reply-${notification.post.id}-${notification.commentId}`] ? (
                                  <div className="animate-spin w-3 h-3 border border-white border-t-transparent rounded-full"></div>
                                ) : (
                                  <FaPaperPlane className="text-xs" />
                                )}
                              </button>
                            </div>
                          </div>
                        )}

                        {/* Show existing replies if expanded */}
                        {notification.type === 'comment' && commentDetails[notification.id]?.replies?.length > 0 && expandedComments[notification.id] && (
                          <div className="mt-3 space-y-2">
                            <p className="text-xs font-semibold text-gray-600">Replies:</p>
                            {commentDetails[notification.id].replies.map((reply) => (
                              <div key={reply.id} className="bg-gray-50 p-2 rounded-lg border-l-2 border-blue-300">
                                <div className="flex items-start space-x-2">
                                  {reply.user.profileImage ? (
                                    <img
                                      src={reply.user.profileImage}
                                      alt={reply.user.name}
                                      className="w-6 h-6 rounded-full object-cover flex-shrink-0"
                                    />
                                  ) : (
                                    <div className="w-6 h-6 bg-gray-300 rounded-full flex items-center justify-center flex-shrink-0">
                                      <span className="text-xs text-gray-600">
                                        {reply.user.name?.charAt(0)?.toUpperCase()}
                                      </span>
                                    </div>
                                  )}
                                  <div className="flex-1">
                                    <p className="text-xs font-semibold text-gray-800">{reply.user.name}</p>
                                    <p className="text-xs text-gray-700">{reply.text}</p>
                                    <div className="flex items-center space-x-2 mt-1">
                                      <button
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleLikeReply(notification.post.id, notification.commentId, reply.id);
                                        }}
                                        disabled={loadingActions[`like-reply-${reply.id}`]}
                                        className={`text-xs transition-colors ${
                                          loadingActions[`like-reply-${reply.id}`]
                                            ? 'text-gray-400 cursor-not-allowed'
                                            : reply.likes?.some(like => like.user.id === user?.id)
                                              ? 'text-red-500'
                                              : 'text-gray-500 hover:text-red-500'
                                        }`}
                                      >
                                        <FaHeart className="inline mr-1" />
                                        {loadingActions[`like-reply-${reply.id}`] ? 'Liking...' : (reply.likes?.length > 0 && reply.likes.length)}
                                      </button>
                                      <span className="text-xs text-gray-400">
                                        {formatTimeAgo(reply.repliedAt)}
                                      </span>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Toggle to show/hide replies */}
                        {notification.type === 'comment' && commentDetails[notification.id]?.replies?.length > 0 && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleExpandComment(notification);
                            }}
                            className="mt-2 text-xs text-blue-500 hover:text-blue-700 transition-colors"
                          >
                            {expandedComments[notification.id] ? 'Hide replies' : `Show ${commentDetails[notification.id].replies.length} replies`}
                          </button>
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

export default NotificationsPageFixed;