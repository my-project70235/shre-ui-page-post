import React from 'react';

// Simple test component to verify null message handling
const MessageTest = () => {
  const testMessages = [
    {
      id: "1",
      message: "Hello",
      messageType: "text",
      sender: { id: "user1", name: "User1" },
      receiver: { id: "user2", name: "User2" },
      createdAt: Date.now()
    },
    null, // This should be filtered out
    {
      id: "2",
      message: "Shared a post with you",
      messageType: "shared_post",
      sender: { id: "user1", name: "User1" },
      receiver: { id: "user2", name: "User2" },
      sharedPost: {
        id: "post1",
        caption: "Test post",
        imageUrl: "https://via.placeholder.com/300",
        createdBy: {
          id: "author1",
          name: "Post Author",
          username: "author",
          profileImage: "https://via.placeholder.com/50"
        },
        createdAt: Date.now()
      },
      createdAt: Date.now()
    },
    undefined // This should also be filtered out
  ];

  const validMessages = testMessages.filter(msg => msg !== null && msg !== undefined);

  return (
    <div className="p-4">
      <h2 className="text-lg font-bold mb-4">Message Test</h2>
      <p>Original messages: {testMessages.length}</p>
      <p>Valid messages: {validMessages.length}</p>
      <p>Null/undefined filtered out: {testMessages.length - validMessages.length}</p>
    </div>
  );
};

export default MessageTest;