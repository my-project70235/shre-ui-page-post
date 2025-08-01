const Story = require("../Models/Story");
const { uploadToCloudinary } = require('../Utils/cloudinary');
const User = require('../Models/user');

module.exports = {
  Query: {
    getStories: async () => await Story.find().sort({ createdAt: -1 }),
  },
  Mutation: {
    addStory: async (_, { username, avatar, storyImage }) => {
      const story = new Story({ username, avatar, storyImage });
      return await story.save();
    },
    
    uploadStory: async (_, { image }, { user }) => {
      if (!user) {
        throw new Error('Authentication required');
      }

      if (!image) {
        throw new Error('Image is required');
      }

      try {
        // Upload image to Cloudinary
        const imageUrl = await uploadToCloudinary(image, 'image');
        
        // Get user details
        const userData = await User.findById(user.id);
        if (!userData) {
          throw new Error('User not found');
        }

        // Create story with uploaded image
        const story = new Story({ 
          username: userData.username,
          avatar: userData.profileImage || '',
          storyImage: imageUrl 
        });
        
        return await story.save();
      } catch (error) {
        console.error('Story upload error:', error);
        throw new Error('Failed to upload story');
      }
    },
  },
};
