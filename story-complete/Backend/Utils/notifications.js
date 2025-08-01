const Notification = require('../Models/Notification');
const User = require('../Models/user');

// Import io from app.js (we'll need to pass it as parameter or use global)
let io = null;

// Function to set io instance (call this from app.js after io is created)
const setIoInstance = (ioInstance) => {
  io = ioInstance;
};

// Create notification helper function
const createNotification = async (recipientId, senderId, type, message, postId = null, commentText = null, commentId = null) => {
  try {
    // Don't create notification if user is notifying themselves
    if (recipientId.toString() === senderId.toString()) {
      return null;
    }

    // Check if similar notification already exists (to avoid duplicates)
    const existingNotification = await Notification.findOne({
      recipient: recipientId,
      sender: senderId,
      type: type,
      post: postId,
      createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } // Within last 24 hours
    });

    if (existingNotification && (type === 'follow' || type === 'like' || type === 'comment_like')) {
      return existingNotification;
    }

    // Create new notification
    const notification = new Notification({
      recipient: recipientId,
      sender: senderId,
      type: type,
      message: message,
      post: postId,
      commentText: commentText,
      commentId: commentId
    });

    await notification.save();

    // Populate notification with sender details for real-time emission
    await notification.populate([
      { 
        path: 'sender', 
        select: 'name username profileImage' 
      },
      { 
        path: 'post', 
        select: 'imageUrl videoUrl caption' 
      }
    ]);

    // Update recipient's unread count
    await User.findByIdAndUpdate(recipientId, {
      $push: { notifications: notification._id },
      $inc: { unreadNotifications: 1 }
    });

    // Emit real-time notification via Socket.io
    if (io) {
      const notificationData = {
        id: notification._id.toString(),
        type: notification.type,
        message: notification.message,
        sender: notification.sender,
        post: notification.post,
        commentText: notification.commentText,
        createdAt: notification.createdAt,
        isRead: false
      };
      
      if (process.env.NODE_ENV === 'development') {
        console.log('🔔 EMITTING NOTIFICATION:', {
          recipientId: recipientId.toString(),
          type: notification.type,
          senderName: notification.sender?.name,
          data: notificationData
        });
      }
      
      io.to(recipientId.toString()).emit('newNotification', notificationData);
      
      if (process.env.NODE_ENV === 'development') {
        console.log('✅ Notification emitted successfully to room:', recipientId.toString());
      }
    } else {
      console.warn('⚠️ Socket.io not available for notification emission');
    }

    return notification;
  } catch (error) {
    console.error('Error creating notification:', error);
    return null;
  }
};

// Notification message generators
const getNotificationMessage = (type, senderName) => {
  switch (type) {
    case 'follow':
      return `${senderName} started following you`;
    case 'like':
      return `${senderName} liked your post`;
    case 'comment_like':
      return `${senderName} liked your comment`;
    case 'comment':
      return `${senderName} commented on your post`;
    case 'post':
      return `${senderName} shared a new post`;
    default:
      return `${senderName} interacted with you`;
  }
};

module.exports = {
  createNotification,
  getNotificationMessage,
  setIoInstance
};