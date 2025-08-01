const chatSchema = require("./chatSchema");
const crypto = require("crypto");
const { v4: uuidv4 } = require("uuid");
const dotenv = require("dotenv")
dotenv.config()
const {user_token} = require("../Utils/token")
const { ApolloError } = require("apollo-server-express");
const { uploadToCloudinary } = require("../Utils/cloudinary");
const { GraphQLUpload } = require("graphql-upload");


module.exports = {
  Query: {
    joinvideocall: async (_, { roomID },{user}) => {
      console.log(user);
      
      try {
        const appID = process.env.APPIDV;
        const serverSecret = process.env.SERVERIDV;
        console.log(appID,serverSecret);
        
    
        if (!appID || !serverSecret) throw new ApolloError("Missing server credentials");
        if (!roomID) throw new ApolloError("Room ID is required");
    
        const userID = user.id;
        const username = user.username;
    
        // const effectiveTime = 3600; // Token valid for 1 hour
        // let currentTime = Math.floor(Date.now() / 1000);
        // let expireTime = currentTime + effectiveTime;
    
        const payloadObject = {
          room_id: roomID,
          user_id: userID,
          privilege: {
            1: 1, // Login room
            2: 1, // Publish stream
          },
          stream_id_list: null,
        };
    
        const payload = Buffer.from(JSON.stringify(payloadObject)).toString("base64");
        const nonce = crypto.randomBytes(16).toString("hex");
        const inputText = appID + userID + nonce  + payload;
    
        const hash = crypto
          .createHmac("sha256", serverSecret)
          .update(inputText)
          .digest("hex");
    
        const token = `${appID}.${userID}.${nonce}.${hash}.${payload}`;
    
        return {
          token,
          userID,
          username,
          appID,
        serverSecret
        };
    
      } 
      catch (error) {
  console.error("Error generating Zego token:", error);
  throw new ApolloError(error.message || "Failed to generate Zego token", "ZEGO_TOKEN_ERROR", {
    originalError: error,
  });
}

    },
      
   
    getMessages: async (_, { senderId, receiverId }) => {
      try {
        // Step 1: Dono users ke beech jitne bhi messages hain (A -> B ya B -> A)
        const messages = await chatSchema.find({
          $or: [
            { sender: senderId, receiver: receiverId },
            { sender: receiverId, receiver: senderId },
          ],
        })
        .populate('sender', 'name username profileImage')
        .populate('receiver', 'name username profileImage')
        .populate({
          path: 'sharedPost',
          populate: {
            path: 'createdBy',
            select: 'name username profileImage'
          }
        })
        .sort({ createdAt: 1 }); // Step 2: Oldest to newest

        try {
          const formattedMessages = messages.map(msg => ({
            ...msg._doc,
            id: msg._id.toString(),
            sender: msg.sender ? {
              ...msg.sender._doc,
              id: msg.sender._id.toString()
            } : null,
            receiver: msg.receiver ? {
              ...msg.receiver._doc,
              id: msg.receiver._id.toString()
            } : null,
            sharedPost: msg.sharedPost ? {
              ...msg.sharedPost._doc,
              id: msg.sharedPost._id.toString(),
              createdBy: msg.sharedPost.createdBy ? {
                ...msg.sharedPost.createdBy._doc,
                id: msg.sharedPost.createdBy._id.toString()
              } : null
            } : null
          }));
          
          console.log('📨 Formatted messages with shared posts:', formattedMessages);
          return formattedMessages;
        } catch (error) {
          console.error("Error formatting messages:", error);
          // Return messages with basic formatting as fallback
          return messages.map(msg => ({
            ...msg._doc,
            id: msg._id.toString()
          }));
        }
      } catch (error) {
        console.error("Error fetching messages:", error);
        throw new Error("Failed to fetch messages");
      }
    },
  },

  Mutation: {
    sendMessage: async (_, { senderId, receiverId, message }, context) => {
      try {
        const { io } = context;
        // Step 1: Message ko MongoDB me save karo
        const newMsg = await chatSchema.create({
          sender: senderId,
          receiver: receiverId,
          message: message,
        });

        try {
          const populatedMsg = await newMsg.populate("sender receiver");
          
          // Step 2: Real-time socket emit to receiver (agar socket connected hai)
          try {
            if (io) {
              io.to(receiverId).emit("receiveMessage", newMsg);
            }
          } catch (socketError) {
            console.error("Error emitting socket message:", socketError);
            // Continue execution even if socket fails
          }
          
          // Step 3: Message ko GraphQL mutation response me return karo
          return populatedMsg;
        } catch (populateError) {
          console.error("Error populating message:", populateError);
          return newMsg; // Return unpopulated message as fallback
        }
      } catch (error) {
        console.error("Error sending message:", error);
        throw new Error("Failed to send message");
      }
    },

    sharePost: async (_, { senderId, receiverId, postId, message }, context) => {
      try {
        const { io } = context;
        
        console.log('📤 SharePost resolver called:', { senderId, receiverId, postId });
        
        // Create a new message with shared post
        const newMsg = await chatSchema.create({
          sender: senderId,
          receiver: receiverId,
          message: message || "Shared a post",
          messageType: "shared_post",
          sharedPost: postId
        });

        // Populate the message with sender, receiver, and post details
        const populatedMsg = await newMsg.populate([
          { path: "sender", select: "name username profileImage" },
          { path: "receiver", select: "name username profileImage" },
          { 
            path: "sharedPost", 
            populate: {
              path: "createdBy",
              select: "name username profileImage"
            }
          }
        ]);

        // Real-time socket emit to receiver
        if (io) {
          try {
            console.log('🔌 Emitting to receiver:', receiverId);
            console.log('🔌 Emitting to sender:', senderId);
            
            io.to(receiverId).emit("receiveMessage", populatedMsg);
            io.to(senderId).emit("messageSent", populatedMsg);
            
            console.log('✅ Socket messages emitted successfully');
          } catch (socketError) {
            console.error("Error emitting socket message:", socketError);
          }
        } else {
          console.warn('⚠️ Socket.io instance not available');
        }

        return populatedMsg;
      } catch (error) {
        console.error("Error sharing post:", error);
        throw new Error("Failed to share post");
      }
    },
    
    deleteMessage: async (_, { messageId }, context) => {
      try {
        const { io } = context;
        
        // Find the message first to get sender and receiver info
        const message = await chatSchema.findById(messageId).populate("sender receiver");
        
        if (!message) {
          throw new Error("Message not found");
        }
        
        // Delete the message from the database
        await chatSchema.findByIdAndDelete(messageId);
        
        // Emit socket event to notify clients about the deleted message
        if (io) {
          try {
            // Format the message ID for socket transmission
            const deleteInfo = {
              messageId: messageId,
              senderId: message.sender._id.toString(),
              receiverId: message.receiver._id.toString()
            };
            
            // Broadcast the delete event to all connected clients
            io.emit("messageDeleted", deleteInfo);
            console.log("Broadcasted message deletion to all clients:", deleteInfo);
          } catch (socketError) {
            console.error("Error emitting socket delete event:", socketError);
          }
        }
        
        return true; // Return success
      } catch (error) {
        console.error("Error deleting message:", error);
        throw new Error("Failed to delete message");
      }
    },
    sendMediaMessage: async (_, { senderId, receiverId, file }, context) => {
      try {
        // 1. File Cloudinary par upload karo
        const url = await uploadToCloudinary(file, "image");
        // 2. URL ko message ke roop me save karo
        const newMsg = await chatSchema.create({
          sender: senderId,
          receiver: receiverId,
          message: url,
        });
        const populatedMsg = await newMsg.populate("sender receiver");
        // 3. Socket emit (agar chahiye)
        if (context.io) {
          context.io.to(receiverId).emit("receiveMessage", newMsg);
        }
        return populatedMsg;
      } catch (error) {
        console.error("Error sending media message:", error);
        throw new Error("Failed to send media message");
      }
    },
  },
};




