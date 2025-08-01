const bcrypt = require('bcryptjs');
const User = require('../Models/user');
const { sendOtpMail } = require('../Utils/otp');
const { user_token } = require('../Utils/token');
require('dotenv').config();

const { GraphQLUpload } = require('graphql-upload');
const Post = require('../Models/Post');
const Video = require('../Models/Video');
const { uploadToCloudinary } = require('../Utils/cloudinary');
const Notification = require('../Models/Notification');
const { createNotification, getNotificationMessage } = require('../Utils/notifications');

const otpStore = {};

// Auto-clean expired OTPs
setInterval(() => {
  const now = new Date();
  Object.keys(otpStore).forEach(email => {
    if (otpStore[email].expiry < now) delete otpStore[email];
  });
}, 5 * 60 * 1000);

const resolvers = {
  Upload: GraphQLUpload,

  Query: {
    users: async () =>
      await User.find().select('id name username email phone profileImage bio createTime isOnline lastActive'),

      getMe: async (_, args, { user }) => {
        try {
          if (!user) {
            throw new Error('Authentication required');
          }

          const currentUser = await User.findOne({ _id: user.id })
            .populate('posts')
            .populate('followers')
            .populate('following');
          
          return currentUser;
        } catch(error) {
          console.log('Error in getMe:', error);
          throw error;
        }
      
      },
  
   getAllPosts: async (_, { userId }) => {
  try {
    // ✅ Get only posts (not videos from Video schema)
    const posts = await Post.find()
      .sort({ createdAt: -1 })
      .populate("createdBy", "id name username profileImage")
      .populate("likes.user", "id name username profileImage")
      .populate("comments.user", "id name username profileImage")
      .populate("comments.likes.user", "id name username profileImage")
      .populate("comments.replies.user", "id name username profileImage")
      .populate("comments.replies.likes.user", "id name username profileImage");

    // ✅ Add isVideo flag to posts based on whether they have videoUrl
    const postsWithFlag = posts.map(post => ({
      ...post._doc,
      id: post._id,
      isVideo: !!post.videoUrl // true if post has video, false otherwise
    }));

    return postsWithFlag;
  } catch (error) {
    console.error('getAllPosts error:', error);
    throw new Error('Failed to fetch posts');
  }
},

    searchUsers: async (_, { username }) => {
      try {
        const users = await User.find({
          $or: [
            { name: { $regex: username, $options: 'i' } },
            { username: { $regex: username, $options: 'i' } }
          ]
        })
          .select('id name username email phone profileImage bio createTime followers following posts')
          .populate('followers', 'id name')
          .populate('following', 'id name')
          .populate({
            path: 'posts',
            select: 'id caption imageUrl createdAt likes comments',
            populate: [
              {
                path: 'likes.user',
                select: 'id name username profileImage'
              },
              {
                path: 'comments.user',
                select: 'id name username profileImage'
              }
            ]
          })
          .limit(10);

        return users;
      } catch (error) {
        console.error('Search users error:', error);
        throw new Error('Failed to search users');
      }
    },

    getAllUsers: async () => {
      try {
        console.log('🔍 getAllUsers resolver called');
        const users = await User.find({})
          .select('id name username profileImage')
          .limit(50); // Limit for performance
        
        console.log(`✅ Found ${users.length} users in database:`, users.map(u => ({ id: u.id, name: u.name, username: u.username })));
        return users;
      } catch (error) {
        console.error('❌ Get all users error:', error);
        throw new Error('Failed to fetch users');
      }
    },

   

    suggestedUsers: async (_, { userId }) => {
      try {
        const currentUser = await User.findById(userId).populate("following");
        if (!currentUser) throw new Error("User not found");

        const userFollowings = currentUser.following.map(u => u._id.toString());
        const potentialSuggestionsMap = {};

        for (let followedUserId of userFollowings) {
          const followedUser = await User.findById(followedUserId).populate("following");
          if (!followedUser) continue;

          followedUser.following.forEach(targetUser => {
            const id = targetUser._id.toString();
            if (
              id !== userId &&
              !userFollowings.includes(id) &&
              id !== currentUser._id.toString()
            ) {
              potentialSuggestionsMap[id] = (potentialSuggestionsMap[id] || 0) + 1;
            }
          });
        }

        const suggestedUserIdsWithScore = Object.entries(potentialSuggestionsMap)
          .sort((a, b) => b[1] - a[1]) // sort by mutual count
          .map(([id, score]) => ({ id, score }));

        // If suggestions exist
        if (suggestedUserIdsWithScore.length > 0) {
          // Fetch full user data and attach score
          const users = await User.find({
            _id: { $in: suggestedUserIdsWithScore.map(u => u.id) }
          })
          .populate('followers', 'id name')
          .populate('following', 'id name')
          .populate({
            path: 'posts',
            select: 'id caption imageUrl createdAt likes comments',
            populate: [
              {
                path: 'likes.user',
                select: 'id name username profileImage'
              },
              {
                path: 'comments.user',
                select: 'id name username profileImage'
              }
            ]
          });

          // Attach score and id to each user
          const usersWithScore = users.map(user => {
            const scoreObj = suggestedUserIdsWithScore.find(u => u.id === user._id.toString());
            return {
              ...user._doc,
              id: user._id.toString(), // ✅ Required fix
              suggestionScore: scoreObj ? scoreObj.score : 0
            };
          });

          return usersWithScore.sort((a, b) => b.suggestionScore - a.suggestionScore);
        }

        const fallbackUsers = await User.find({
          _id: { $nin: [...userFollowings, currentUser._id] }
        })
        .populate('followers', 'id name')
        .populate('following', 'id name')
        .populate({
          path: 'posts',
          select: 'id caption imageUrl createdAt likes comments',
          populate: [
            {
              path: 'likes.user',
              select: 'id name username profileImage'
            },
            {
              path: 'comments.user',
              select: 'id name username profileImage'
            }
          ]
        })
        .limit(5);
        console.log(fallbackUsers);

        // ✅ Add id here too
        return fallbackUsers.map(u => ({
          ...u._doc,
          id: u._id.toString(),
          suggestionScore: 0
        }));

        
      } catch (err) {
        console.error('suggestedUsers resolver error:', err);
        throw err;
      }
    },

    // Get user notifications
    getUserNotifications: async (_, { userId }) => {
      try {
        const notifications = await Notification.find({ recipient: userId })
          .populate('sender', 'id name username profileImage')
          .populate('post', 'id caption imageUrl videoUrl')
          .sort({ createdAt: -1 })
          .limit(50);

        return notifications.map(notification => {
          const notificationObj = {
            ...notification._doc,
            id: notification._id.toString(),
            recipient: {
              ...notification.recipient,
              id: notification.recipient._id.toString()
            }
          };

          // Convert sender IDs
          if (notification.sender) {
            notificationObj.sender = {
              ...notification.sender._doc,
              id: notification.sender._id.toString()
            };
          }

          // Convert post IDs
          if (notification.post) {
            notificationObj.post = {
              ...notification.post._doc,
              id: notification.post._id.toString()
            };
          }

          // Convert commentId if it exists
          if (notification.commentId) {
            notificationObj.commentId = notification.commentId.toString();
          }

          return notificationObj;
        });
      } catch (error) {
        console.error('getUserNotifications error:', error);
        throw new Error('Failed to fetch notifications');
      }
    },

    // Get unread notifications count
    getUnreadNotificationsCount: async (_, { userId }) => {
      try {
        const user = await User.findById(userId);
        return user ? user.unreadNotifications : 0;
      } catch (error) {
        console.error('getUnreadNotificationsCount error:', error);
        throw new Error('Failed to get unread count');
      }
    },

    // Get comment details with likes and replies
    getCommentDetails: async (_, { postId, commentId }) => {
      try {
        const post = await Post.findById(postId)
          .populate("comments.user", "id name username profileImage")
          .populate("comments.likes.user", "id name username profileImage")
          .populate("comments.replies.user", "id name username profileImage")
          .populate("comments.replies.likes.user", "id name username profileImage");

        if (!post) throw new Error("Post not found");

        const comment = post.comments.id(commentId);
        if (!comment) throw new Error("Comment not found");

        // Convert all IDs to strings
        const commentObj = {
          ...comment._doc,
          id: comment._id.toString(),
          user: {
            ...comment.user._doc,
            id: comment.user._id.toString()
          },
          likes: comment.likes.map(like => ({
            ...like._doc,
            id: like._id.toString(),
            user: {
              ...like.user._doc,
              id: like.user._id.toString()
            }
          })),
          replies: comment.replies.map(reply => ({
            ...reply._doc,
            id: reply._id.toString(),
            user: {
              ...reply.user._doc,
              id: reply.user._id.toString()
            },
            likes: reply.likes.map(replyLike => ({
              ...replyLike._doc,
              id: replyLike._id.toString(),
              user: {
                ...replyLike.user._doc,
                id: replyLike.user._id.toString()
              }
            }))
          }))
        };

        return commentObj;
      } catch (error) {
        console.error('getCommentDetails error:', error);
        throw new Error('Failed to get comment details');
      }
    },
  },

  Mutation: {
    requestOtp: async (_, { name, username, email, password, phone }) => {
      if (await User.findOne({ email })) throw new Error('User with this email already exists');
      if (await User.findOne({ username })) throw new Error('Username already taken');

      const otp = Math.floor(100000 + Math.random() * 900000);
      await sendOtpMail(email, otp);

      otpStore[email] = {
        otp,
        name,
        username,
        email,
        password,
        phone,
        expiry: new Date(Date.now() + 2 * 60 * 1000),
      };

      return { email, otp, otpExpiryTime: otpStore[email].expiry };
    },

    registerUser: async (_, { email, otp }, { res }) => {
      const entry = otpStore[email];
      if (!entry) throw new Error('No OTP requested');
      if (new Date() > entry.expiry) throw new Error('OTP expired');
      if (parseInt(otp) !== entry.otp) throw new Error('OTP not matched');
      if (await User.findOne({ email: entry.email })) throw new Error('User already exists');

      const user = new User({
        name: entry.name,
        username: entry.username,
        email: entry.email,
        password: await bcrypt.hash(entry.password, 10),
        phone: entry.phone,
        otp: entry.otp,
        createTime: new Date(),
        otpExpiryTime: entry.expiry,
      });

      await user.save();
      delete otpStore[email];

      const token = user_token(user);
      res.cookie("token", token);

      return user;
    },

    login: async (_, { email, password }, { res }) => {
      const user = await User.findOne({ email });
      if (!user) throw new Error('User not found');
      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) throw new Error('Invalid credentials');

      const token = user_token(user);
      res.cookie("token", token);
      return user;
    },

    logout: async (_, __, { res }) => {
      res.clearCookie("token");
      return "User logged out successfully";
    },

    changePassword: async (_, { email, oldPassword, newPassword }) => {
      const user = await User.findOne({ email });
      if (!user) throw new Error('User not found');
      const isMatch = await bcrypt.compare(oldPassword, user.password);
      if (!isMatch) throw new Error('Old password incorrect');

      user.password = await bcrypt.hash(newPassword, 6);
      await user.save();
      return 'Password updated successfully';
    },

    createPost: async (_, { id, caption, image, video, thumbnail }) => {
      let imageUrl = null;
      let videoUrl = null;
      let thumbnailUrl = null;
      
      if (image) {
        imageUrl = await uploadToCloudinary(image, 'image');
      }

      if (video) {
        if (video.size > 300 * 1024 * 1024) {
          throw new Error("Video should be under 300MB");
        }
        const videoResponse = await uploadToCloudinary(video, 'video');
        // Extract just the URL from the response object
        videoUrl = videoResponse.url;
      }

      // Handle thumbnail for video posts
      if (thumbnail) {
        thumbnailUrl = await uploadToCloudinary(thumbnail, 'image');
      }

      if (!imageUrl && !videoUrl) {
        throw new Error('Either image or video must be provided');
      }
      
      const post = await Post.create({ 
        caption, 
        imageUrl, 
        videoUrl, 
        thumbnailUrl, 
        createdBy: id 
      });
      await User.findByIdAndUpdate(id, { $push: { posts: post._id } });

      // Create post notification for followers
      const user = await User.findById(id).populate('followers');
      if (user && user.followers.length > 0) {
        const userName = user.name || user.username || 'Someone';
        const message = getNotificationMessage('post', userName);
        
        // Create notifications for all followers
        const notificationPromises = user.followers.map(follower => 
          createNotification(follower._id, id, 'post', message, post._id)
        );
        
        await Promise.all(notificationPromises);
      }

      return post;
    },
    
    DeletePost: async (_, { id}) => {      
      const deletePost = await Post.findByIdAndDelete(id);

if (deletePost) {
  const user = await User.findById(deletePost.createdBy);
  

  if (user) {
    user.posts = user.posts.filter(
      postId => postId.toString() !== deletePost._id.toString()
    );

    await user.save(); // 🔥 Ye important hai
  }
}
      return "DeletePost Successfully..."
    },

     CommentPost : async (_, { userId, postId, text }) => {
  if (!userId || !postId || !text.trim()) {
    throw new Error("Missing fields");
  }

  // 1. Create new comment
  const newComment = {
    user: userId,
    text,
    commentedAt: new Date(),
  };

  // 2. Find post and push comment
  const post = await Post.findById(postId);
  if (!post) throw new Error("Post not found");

  post.comments.push(newComment);
  await post.save();

  // Get the actual comment ID after saving (it's the last comment in the array)
  const savedComment = post.comments[post.comments.length - 1];
  const commentId = savedComment._id;

  // Create comment notification (only if not commenting on own post)
  if (post.createdBy.toString() !== userId) {
    const user = await User.findById(userId);
    const userName = user.name || user.username || 'Someone';
    const message = getNotificationMessage('comment', userName);
    await createNotification(post.createdBy, userId, 'comment', message, postId, text, commentId.toString());
  }

  // Populate comments and replies
  await post.populate("comments.user");
  await post.populate("comments.likes.user");
  await post.populate("comments.replies.user");
  await post.populate("comments.replies.likes.user");

  return post.comments;
},

ReplyToComment: async (_, { userId, postId, commentId, text }) => {
  if (!userId || !postId || !commentId || !text) {
    throw new Error("userId, postId, commentId, and text are required");
  }

  try {
    // 1. Create new reply
    const newReply = {
      user: userId,
      text,
      repliedAt: new Date(),
    };

    // 2. Find post and the specific comment
    const post = await Post.findById(postId);
    if (!post) throw new Error("Post not found");

    const comment = post.comments.id(commentId);
    if (!comment) throw new Error("Comment not found");

    // 3. Add reply to comment
    comment.replies.push(newReply);
    await post.save();

    // 4. Create notification for comment author (only if not replying to own comment)
    if (comment.user.toString() !== userId) {
      const user = await User.findById(userId);
      const userName = user.name || user.username || 'Someone';
      const message = getNotificationMessage('comment', userName);
      await createNotification(comment.user, userId, 'comment', `${message} (replied to your comment)`, postId, text, commentId);
    }

    // 5. Populate and return comments
    await post.populate("comments.user");
    await post.populate("comments.likes.user");
    await post.populate("comments.replies.user");
    await post.populate("comments.replies.likes.user");
    
    return post.comments;
  } catch (error) {
    console.error("Error in ReplyToComment:", error);
    throw new Error("Failed to add reply");
  }
},

DeleteReply: async (_, { userId, postId, commentId, replyId }) => {
  if (!userId || !postId || !commentId || !replyId) {
    throw new Error("userId, postId, commentId, and replyId are required");
  }

  try {
    // 1. Find the post
    const post = await Post.findById(postId);
    if (!post) throw new Error("Post not found");

    // 2. Find the specific comment
    const comment = post.comments.id(commentId);
    if (!comment) throw new Error("Comment not found");

    // 3. Find the specific reply
    const reply = comment.replies.id(replyId);
    if (!reply) throw new Error("Reply not found");

    // 4. Check if user is authorized to delete this reply
    if (reply.user.toString() !== userId) {
      throw new Error("You can only delete your own replies");
    }

    // 5. Remove the reply
    comment.replies.pull(replyId);
    await post.save();

    // 6. Populate and return updated comments
    await post.populate("comments.user");
    await post.populate("comments.likes.user");
    await post.populate("comments.replies.user");
    await post.populate("comments.replies.likes.user");
    
    return post.comments;
  } catch (error) {
    console.error("Error in DeleteReply:", error);
    throw new Error("Failed to delete reply");
  }
},

    LikePost: async (_, { userId, postId }) => {
   
  if (!userId || !postId) {
    throw new Error("userId and postId are required");
  }

  try {
    const post = await Post.findById(postId).populate({
      path: 'createdBy',
      select: '_id id name username profileImage'
    }).populate({
      path: 'likes.user',
      select: '_id id name username profileImage'
    }).populate({
      path: 'comments.user',
      select: '_id id name username profileImage'
    }).populate({
      path: 'comments.likes.user',
      select: '_id id name username profileImage'
    }).populate({
      path: 'comments.replies.user',
      select: '_id id name username profileImage'
    }).populate({
      path: 'comments.replies.likes.user',
      select: '_id id name username profileImage'
    });

    if (!post) {
      throw new Error("Post not found");
    }

    const alreadyLiked = post.likes.some(like => like.user.toString() === userId);

    if (alreadyLiked) {
    // user unlike kar rha hai
      post.likes = post.likes.filter(like => like.user.toString() !== userId);
    } else {
      // Get user details for the like
      const likeUser = await User.findById(userId).select('_id id name username profileImage');
      post.likes.push({ user: likeUser._id, likedAt: new Date() });
      
      // Create like notification (only if not liking own post)
      if (post.createdBy.toString() !== userId) {
        const userName = likeUser.name || likeUser.username || 'Someone';
        const message = getNotificationMessage('like', userName);
        await createNotification(post.createdBy, userId, 'like', message, postId);
      }
    }

    await post.save();
    
    // Re-populate the updated post to ensure all data is fresh
    await post.populate({
      path: 'likes.user',
      select: '_id id name username profileImage'
    });
    
    return post;
  } catch (error) {
    console.error("Like error:", error);
    throw new Error("Something went wrong while liking the post");
  }
},

    // Like Comment functionality
    LikeComment: async (_, { userId, postId, commentId }) => {
      if (!userId || !postId || !commentId) {
        throw new Error("userId, postId, and commentId are required");
      }

      try {
        const post = await Post.findById(postId).populate({
          path: 'comments.user',
          select: '_id id name username profileImage'
        }).populate({
          path: 'comments.likes.user',
          select: '_id id name username profileImage'
        }).populate({
          path: 'comments.replies.user',
          select: '_id id name username profileImage'
        }).populate({
          path: 'comments.replies.likes.user',
          select: '_id id name username profileImage'
        });
        
        if (!post) throw new Error("Post not found");

        const comment = post.comments.id(commentId);
        if (!comment) throw new Error("Comment not found");

        const alreadyLiked = comment.likes.some(like => like.user.toString() === userId);

        if (alreadyLiked) {
          comment.likes = comment.likes.filter(like => like.user.toString() !== userId);
        } else {
          // Get user details for the like
          const likeUser = await User.findById(userId).select('_id id name username profileImage');
          comment.likes.push({ user: likeUser._id, likedAt: new Date() });
          
          // Create notification for comment author (only if not liking own comment)
          if (comment.user.toString() !== userId) {
            const userName = likeUser.name || likeUser.username || 'Someone';
            const message = `${userName} liked your comment`;
            await createNotification(comment.user, userId, 'comment_like', message, postId, comment.text, commentId);
          }
        }

        await post.save();
        
        // Re-populate the updated comment to ensure all data is fresh
        await post.populate({
          path: 'comments.likes.user',
          select: '_id id name username profileImage'
        });
        
        return comment;
      } catch (error) {
        console.error("Comment like error:", error);
        throw new Error("Something went wrong while liking the comment");
      }
    },

    // Like Reply functionality
    LikeReply: async (_, { userId, postId, commentId, replyId }) => {
      if (!userId || !postId || !commentId || !replyId) {
        throw new Error("userId, postId, commentId, and replyId are required");
      }

      try {
        const post = await Post.findById(postId);
        if (!post) throw new Error("Post not found");

        const comment = post.comments.id(commentId);
        if (!comment) throw new Error("Comment not found");

        const reply = comment.replies.id(replyId);
        if (!reply) throw new Error("Reply not found");

        const alreadyLiked = reply.likes.some(like => like.user.toString() === userId);

        if (alreadyLiked) {
          reply.likes = reply.likes.filter(like => like.user.toString() !== userId);
        } else {
          reply.likes.push({ user: userId, likedAt: new Date() });
          
          // Create notification for reply author (only if not liking own reply)
          if (reply.user.toString() !== userId) {
            const user = await User.findById(userId);
            const userName = user.name || user.username || 'Someone';
            const message = `${userName} liked your reply`;
            await createNotification(reply.user, userId, 'like', message, postId, reply.text);
          }
        }

        await post.save();
        return alreadyLiked ? "Reply Unliked" : "Reply Liked";
      } catch (error) {
        console.error("Reply like error:", error);
        throw new Error("Something went wrong while liking the reply");
      }
    },

    editProfile: async (_, { id, username, name, caption, image }) => {
      const user = await User.findById(id);
      if (!user) throw new Error("User not found");
      if (name) user.name = name;
      if (username && username !== user.username) {
        // Only check username uniqueness if it's being changed
        const existingUser = await User.findOne({ username });
        if (existingUser && existingUser._id.toString() !== user._id.toString()) {
          throw new Error("Username already taken");
        }
        user.username = username;
      }
      if (caption) user.bio = caption;
      if (image) user.profileImage = await uploadToCloudinary(image);
      await user.save();
      return user;
    },

    followAndUnfollow: async (_, { id }, context) => {
      if (!context?.user?.id) throw new Error("Unauthorized");
      const reqUserId = context.user.id;
      if (reqUserId === id) throw new Error("You cannot follow yourself");

      const [currentUser, targetUser] = await Promise.all([
        User.findById(reqUserId),
        User.findById(id),
      ]);

      if (!currentUser || !targetUser) throw new Error("User not found");

      const isFollowing = currentUser.following.includes(id);

      if (isFollowing) {
        await Promise.all([
          User.updateOne({ _id: reqUserId }, { $pull: { following: id } }),
          User.updateOne({ _id: id }, { $pull: { followers: reqUserId } }),
        ]);
      } else {
        await Promise.all([
          User.updateOne({ _id: reqUserId }, { $push: { following: id } }),
          User.updateOne({ _id: id }, { $push: { followers: reqUserId } }),
        ]);

        // Create follow notification
        const userName = currentUser.name || currentUser.username || 'Someone';
        const message = getNotificationMessage('follow', userName);
        await createNotification(id, reqUserId, 'follow', message);
      }

      return targetUser;
    },

    getUserInformation: async (_, { id }) => {
      const user = await User.findById(id);
      if (!user) throw new Error("User not found");
      return user;
    },

    // Mark notifications as read
    markNotificationsAsRead: async (_, { userId }) => {
      try {
        await Notification.updateMany(
          { recipient: userId, isRead: false },
          { isRead: true }
        );

        await User.findByIdAndUpdate(userId, {
          unreadNotifications: 0
        });

        return "Notifications marked as read";
      } catch (error) {
        console.error('markNotificationsAsRead error:', error);
        throw new Error('Failed to mark notifications as read');
      }
    },

    // Delete notification
    deleteNotification: async (_, { notificationId }) => {
      try {
        const notification = await Notification.findByIdAndDelete(notificationId);
        if (!notification) {
          throw new Error('Notification not found');
        }

        // Update user's notifications array
        await User.findByIdAndUpdate(notification.recipient, {
          $pull: { notifications: notificationId }
        });

        return "Notification deleted successfully";
      } catch (error) {
        console.error('deleteNotification error:', error);
        throw new Error('Failed to delete notification');
      }
    },
  },

  // ✅ NEWLY ADDED: Follower/Following Resolvers
  User: {
    followers: async (parent) => {
      const user = await User.findById(parent.id).populate("followers");
      return user.followers;
    },
    following: async (parent) => {
      const user = await User.findById(parent.id).populate("following");
      return user.following;
    },
  },

  // ✅ NEWLY ADDED: Post Resolvers for likes and comments
  Post: {
    likes: async (parent) => {
      if (parent.likes) {
        return parent.likes;
      }
      return [];
    },
    comments: async (parent) => {
      if (parent.comments) {
        return parent.comments;
      }
      return [];
    },
  },

  Like: {
    user: async (parent) => {
      if (parent.user && typeof parent.user === 'object') {
        return parent.user;
      }
      return null;
    },
    likedAt: (parent) => parent.likedAt,
  },

  Comment: {
    id: (parent) => parent._id || parent.id,
    user: async (parent) => {
      if (parent.user && typeof parent.user === 'object') {
        return parent.user;
      }
      return null;
    },
    commentedAt: (parent) => parent.commentedAt,
    replies: (parent) => parent.replies || [],
  },

  Reply: {
    id: (parent) => parent._id || parent.id,
    user: async (parent) => {
      if (parent.user && typeof parent.user === 'object') {
        return parent.user;
      }
      return null;
    },
    repliedAt: (parent) => parent.repliedAt,
  }
}

module.exports = resolvers;
