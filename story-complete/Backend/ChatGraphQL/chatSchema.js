const mongoose = require("mongoose");

const chatSchema = new mongoose.Schema({
  sender: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  receiver: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  message: { type: String, required: true },
  messageType: { type: String, default: "text", enum: ["text", "media", "shared_post"] },
  sharedPost: { type: mongoose.Schema.Types.ObjectId, ref: "Post", required: false },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model("Message", chatSchema);
