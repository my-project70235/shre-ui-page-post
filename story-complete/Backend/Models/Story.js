const mongoose = require("mongoose");

const storySchema = new mongoose.Schema({
  username: String,
  avatar: String,
  storyImage: String,
  createdAt: {
    type: Date, 
    default: Date.now,
  },
});

module.exports = mongoose.model("Story", storySchema);
