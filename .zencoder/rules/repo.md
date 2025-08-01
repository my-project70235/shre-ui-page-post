---
description: Repository Information Overview
alwaysApply: true
---

# Social Media Application Information

## Summary
A full-stack social media application with features including user authentication, posts, stories, group chats, video calls, and real-time messaging using Socket.io. The application is built with a React frontend and Node.js/Express backend with GraphQL API and MongoDB database.

## Structure
- **Backend/**: Express.js server with GraphQL API, Socket.io for real-time features
- **social_media/**: React frontend application with Apollo Client for GraphQL
- **Backend/Models/**: MongoDB schema definitions
- **Backend/UserGraphQL/**: User-related GraphQL schemas and resolvers
- **Backend/ChatGraphQL/**: Chat-related GraphQL schemas and resolvers
- **Backend/GroupGraphQL/**: Group chat GraphQL schemas and resolvers
- **Backend/VideoGraphQL/**: Video call GraphQL schemas and resolvers

## Projects

### Backend (Node.js/Express)
**Configuration File**: package.json

#### Language & Runtime
**Language**: JavaScript (Node.js)
**Version**: Node.js (supports --max-old-space-size=4096)
**Package Manager**: npm

#### Dependencies
**Main Dependencies**:
- express: ^4.18.2
- mongoose: ^8.15.1
- apollo-server-express: ^3.13.0
- graphql: ^16.11.0
- socket.io: ^4.8.1
- jsonwebtoken: ^9.0.2
- bcryptjs: ^3.0.2
- cloudinary: ^2.7.0
- dotenv: ^16.5.0
- graphql-upload: ^13.0.0
- @zegocloud/zego-uikit-prebuilt: ^2.15.0

#### Build & Installation
```bash
cd story-complete/Backend
npm install
npm run dev  # Development with nodemon
npm start    # Production
```

#### Main Files
**Entry Point**: app.js
**Database Connection**: DB/db.js
**GraphQL Schemas**: UserGraphQL/, ChatGraphQL/, GroupGraphQL/, VideoGraphQL/
**Models**: Models/user.js, Models/Post.js, Models/Group.js, Models/GroupMessage.js, Models/Video.js, Models/Story.js

### Frontend (React)
**Configuration File**: social_media/package.json

#### Language & Runtime
**Language**: JavaScript (React)
**Version**: React ^19.1.0
**Package Manager**: npm
**Build System**: react-scripts 5.0.1

#### Dependencies
**Main Dependencies**:
- react: ^19.1.0
- react-dom: ^19.1.0
- @apollo/client: ^3.13.8
- graphql: ^16.11.0
- react-redux: ^9.2.0
- @reduxjs/toolkit: ^2.8.2
- react-router-dom: ^7.6.2
- socket.io-client: ^4.8.1
- @zegocloud/zego-uikit-prebuilt: ^2.15.0
- framer-motion: ^12.18.1
- axios: ^1.10.0

**Development Dependencies**:
- tailwindcss: ^3.4.17

#### Build & Installation
```bash
cd story-complete/social_media
npm install
npm start    # Development server
npm run build  # Production build
```

#### Testing
**Framework**: Jest with React Testing Library
**Test Location**: Tests are located alongside components
**Run Command**:
```bash
npm test
```

## Features
- User authentication with JWT
- Real-time messaging with Socket.io
- Group chat functionality
- Story sharing (similar to Instagram/WhatsApp stories)
- Video calls using ZegoCloud
- Post creation and interaction
- User profiles and connections
- Real-time notifications
- Responsive UI with Tailwind CSS

## Database
**Type**: MongoDB
**Connection**: Environment variable MONGO_URL
**Models**: User, Post, Group, GroupMessage, Video, Story, Notification