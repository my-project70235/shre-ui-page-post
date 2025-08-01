
import { gql } from "@apollo/client";

export const CREATE_POST = gql`
  mutation($id: ID!,$caption: String!, $image: Upload, $video: Upload, $thumbnail: Upload) {
    createPost(id: $id,caption: $caption, image: $image, video: $video, thumbnail: $thumbnail) {
      id
      caption
      imageUrl
      videoUrl
      thumbnailUrl
      isVideo
      createdAt
    }
  }
`;


export const GET_ALL_POSTS = gql`
  query getAllPosts($userId: ID!) {
    getAllPosts(userId: $userId) {
      id
      caption
      imageUrl
      videoUrl
      thumbnailUrl
      isVideo
      createdBy {
        id
        name
        username
        profileImage
      }
      createdAt
      likes {
        user {
          id
        }
        likedAt
      }
      comments {
        id
        text
        user {
          id
          name
          username
          profileImage
        }
        commentedAt
        likes {
          user {
            id
            name
            username
            profileImage
          }
          likedAt
        }
        replies {
          id
          text
          user {
            id
            name
            username
            profileImage
          }
          repliedAt
          likes {
            user {
              id
            }
            likedAt
          }
        }
      }
    }
  }
`;



export const GET_ME = gql`
  query {
    getMe {
      id
      name
      username
      bio
      profileImage
      followers { id }
      following { id }
      posts { id }
    }
  }
`;


export const EDIT_PROFILE = gql`
 mutation editProfile(
  $id: ID!,
  $name: String,
  $username: String,
  $caption: String,
  $image: Upload
) {
  editProfile(
    id: $id,
    name: $name,
    username: $username,
    caption: $caption,
    image: $image
  ) {
    id
    name
    username
    email
    profileImage
    bio
  }
}

`;
export const REGISTER_MUTATION = gql`
  mutation Register($name: String!, $username: String!, $email: String!, $password: String!, $phone: String) {
    register(name: $name, username: $username, email: $email, password: $password, phone: $phone) {
      id
      name
      username
      email
    }
  }
`;

export const LOGIN_MUTATION = gql`
  mutation Login($email: String!, $password: String!) {
    login(email: $email, password: $password) {
      id
      name
      email
    }
  }
`;


export const LOGOUT_MUTATION = gql`
  mutation {
    logout
  }
`;

export const SEARCH_USER = gql`
  query SearchUser($name: String!) {
    searchUser(name: $name) {
      id
      name
      profileImage
      bio 
    }
  }
`;

export const SEARCH_USERS = gql`
  query SearchUsers($searchTerm: String!) {
    searchUsers(username: $searchTerm) {
      id
      name
      username
      email
      phone
      profileImage
      bio
      createTime
      followers {
        id
        name
      }
      following {
        id
        name
      }
      posts {
        id
        caption
        imageUrl
        createdAt
      }
    }
  }
`;


export const GET_USER_INFO = gql`
  query GetUserInformation($id: ID!) {
    getUserInformation(id: $id) {
      id
      name
      username
      bio
      profileImage
      followers {
        id
      }
      following {
        id
      }
      posts {
        id
      }
    }
  }
`;

export const FOLLOW_AND_UNFOLLOW = gql`
  mutation FollowAndUnfollow($id: ID!) {
    followAndUnfollow(id: $id) {
      id
      name
      username
      profileImage
      followers {
        id
        name
      }
      following {
        id
        name
      }
    }
  }
`;

export const SUGGESTED_USERS = gql`
  query GetSuggestions($userId: ID!) {
    suggestedUsers(userId: $userId) {
      id
      name
      username
      email
      phone
      profileImage
      bio
      createTime
      suggestionScore
    }
  }
`;

export const LIKE_POST = gql`
  mutation LikePost($userId: ID!, $postId: ID!) {
    LikePost(userId: $userId, postId: $postId) {
      id
      caption
      imageUrl
      videoUrl
      thumbnailUrl
      isVideo
      createdBy {
        id
        name
        username
        profileImage
      }
      createdAt
      likes {
        user {
          id
          name
          username
          profileImage
        }
        likedAt
      }
      comments {
        id
        text
        user {
          id
          name
          username
          profileImage
        }
        commentedAt
        likes {
          user {
            id
            name
            username
            profileImage
          }
          likedAt
        }
        replies {
          id
          text
          user {
            id
            name
            username
            profileImage
          }
          repliedAt
          likes {
            user {
              id
            }
            likedAt
          }
        }
      }
    }
  }
`;

export const COMMENT_POST = gql`
  mutation CommentPost($userId: ID!, $postId: ID!, $text: String!) {
    CommentPost(userId: $userId, postId: $postId, text: $text) {
      id
      text
      commentedAt
      user {
        id
        name
        username
        profileImage
      }
      likes {
        user {
          id
        }
        likedAt
      }
      replies {
        id
        text
        user {
          id
          name
          username
          profileImage
        }
        repliedAt
        likes {
          user {
            id
            name
            username
            profileImage
          }
          likedAt
        }
      }
    }
  }
`;

export const REPLY_TO_COMMENT = gql`
  mutation ReplyToComment($userId: ID!, $postId: ID!, $commentId: ID!, $text: String!) {
    ReplyToComment(userId: $userId, postId: $postId, commentId: $commentId, text: $text) {
      id
      text
      user {
        id
        name
        username
        profileImage
      }
      commentedAt
      likes {
        user {
          id
        }
        likedAt
      }
      replies {
        id
        text
        user {
          id
          name
          username
          profileImage
        }
        repliedAt
        likes {
          user {
            id
            name
            username
            profileImage
          }
          likedAt
        }
      }
    }
  }
`;

export const DELETE_REPLY = gql`
  mutation DeleteReply($userId: ID!, $postId: ID!, $commentId: ID!, $replyId: ID!) {
    DeleteReply(userId: $userId, postId: $postId, commentId: $commentId, replyId: $replyId) {
      id
      text
      user {
        id
        name
        username
        profileImage
      }
      commentedAt
      likes {
        user {
          id
        }
        likedAt
      }
      replies {
        id
        text
        user {
          id
          name
          username
          profileImage
        }
        repliedAt
        likes {
          user {
            id
            name
            username
            profileImage
          }
          likedAt
        }
      }
    }
  }
`;

export const LIKE_COMMENT = gql`
  mutation LikeComment($userId: ID!, $postId: ID!, $commentId: ID!) {
    LikeComment(userId: $userId, postId: $postId, commentId: $commentId) {
      id
      text
      user {
        id
        name
        username
        profileImage
      }
      commentedAt
      likes {
        user {
          id
          name
          username
          profileImage
        }
        likedAt
      }
      replies {
        id
        text
        user {
          id
          name
          username
          profileImage
        }
        repliedAt
        likes {
          user {
            id
            name
            username
            profileImage
          }
          likedAt
        }
      }
    }
  }
`;

export const LIKE_REPLY = gql`
  mutation LikeReply($userId: ID!, $postId: ID!, $commentId: ID!, $replyId: ID!) {
    LikeReply(userId: $userId, postId: $postId, commentId: $commentId, replyId: $replyId)
  }
`;

// Video Upload Mutations
export const UPLOAD_VIDEO = gql`
  mutation UploadVideo(
    $title: String!
    $description: String
    $video: Upload!
    $thumbnail: Upload
    $tags: [String]
    $category: String
    $isPublic: Boolean
    $resolution: VideoResolutionInput
  ) {
    uploadVideo(
      title: $title
      description: $description
      video: $video
      thumbnail: $thumbnail
      tags: $tags
      category: $category
      isPublic: $isPublic
      resolution: $resolution
    ) {
      id
      title
      description
      videoUrl
      thumbnailUrl
      duration
      views
      createdBy {
        id
        name
        username
        profileImage
      }
      createdAt
      updatedAt
      likes {
        user {
          id
        }
        likedAt
      }
      comments {
        id
        text
        user {
          id
          name
          username
        }
        commentedAt
      }
      tags
      category
      isPublic
      fileSize
      resolution {
        width
        height
      }
    }
  }
`;

export const GET_ALL_VIDEOS = gql`
  query GetAllVideos {
    getAllVideos {
      id
      title
      description
      videoUrl
      thumbnailUrl
      duration
      views
      createdBy {
        id
        name
        username
        profileImage
      }
      createdAt
      updatedAt
      likes {
        user {
          id
        }
        likedAt
      }
      comments {
        id
        text
        user {
          id
          name
          username
        }
        commentedAt
      }
      tags
      category
      isPublic
      fileSize
      resolution {
        width
        height
      }
    }
  }
`;

export const GET_USER_VIDEOS = gql`
  query GetUserVideos($userId: ID!) {
    getUserVideos(userId: $userId) {
      id
      title
      description
      videoUrl
      thumbnailUrl
      duration
      views
      createdBy {
        id
        name
        username
        profileImage
      }
      createdAt
      updatedAt
      likes {
        user {
          id
        }
        likedAt
      }
      comments {
        id
        text
        user {
          id
          name
          username
        }
        commentedAt
      }
      tags
      category
      isPublic
      fileSize
      resolution {
        width
        height
      }
    }
  }
`;

export const LIKE_VIDEO = gql`
  mutation LikeVideo($videoId: ID!) {
    likeVideo(videoId: $videoId)
  }
`;

export const COMMENT_ON_VIDEO = gql`
  mutation CommentOnVideo($videoId: ID!, $text: String!) {
    commentOnVideo(videoId: $videoId, text: $text) {
      id
      text
      user {
        id
        name
        username
        profileImage
      }
      commentedAt
    }
  }
`;

export const INCREMENT_VIDEO_VIEWS = gql`
  mutation IncrementVideoViews($videoId: ID!) {
    incrementVideoViews(videoId: $videoId) {
      id
      views
    }
  }
`;

export const TRACK_VIDEO_VIEW = gql`
  mutation TrackVideoView($videoId: ID!) {
    trackVideoView(videoId: $videoId) {
      id
      views
    }
  }
`;

// Group Chat Mutations and Queries
export const CREATE_GROUP = gql`
  mutation CreateGroup($input: CreateGroupInput!) {
    createGroup(input: $input) {
      _id
      name
      description
      groupImage
      members {
        id
        name
        username
        profileImage
      }
      admins {
        id
        name
        username
        profileImage
      }
      createdBy {
        id
        name
        username
        profileImage
      }
      isPrivate
      maxMembers
      memberCount
      createdAt
    }
  }
`;

export const GET_USER_GROUPS = gql`
  query GetUserGroups($userId: ID!) {
    getUserGroups(userId: $userId) {
      _id
      name
      description
      groupImage
      members {
        id
        name
        username
        profileImage
        isOnline
      }
      lastMessage {
        content
        sender {
          name
          username
        }
        timestamp
      }
      memberCount
      updatedAt
    }
  }
`;

export const SEND_GROUP_MESSAGE = gql`
  mutation SendGroupMessage(
    $groupId: ID!
    $content: String
    $messageType: String
    $media: MediaInput
    $replyTo: ID
  ) {
    sendGroupMessage(
      groupId: $groupId
      content: $content
      messageType: $messageType
      media: $media
      replyTo: $replyTo
    ) {
      _id
      content
      messageType
      sender {
        id
        name
        username
        profileImage
      }
      media {
        url
        type
        filename
      }
      createdAt
    }
  }
`;

export const GET_GROUP_MESSAGES = gql`
  query GetGroupMessages($groupId: ID!, $limit: Int, $offset: Int) {
    getGroupMessages(groupId: $groupId, limit: $limit, offset: $offset) {
      _id
      content
      messageType
      sender {
        id
        name
        username
        profileImage
      }
      media {
        url
        type
        filename
      }
      replyTo {
        _id
        content
        sender {
          name
        }
      }
      createdAt
    }
  }
`;

export const SEARCH_USERS_FOR_GROUP = gql`
  query SearchUsers($query: String!) {
    searchUsers(username: $query) {
      id
      name
      username
      profileImage
    }
  }
`;

export const SEND_MEDIA_MESSAGE = gql`
  mutation SendMediaMessage($senderId: ID!, $receiverId: ID!, $file: Upload!) {
    sendMediaMessage(senderId: $senderId, receiverId: $receiverId, file: $file) {
      id
      sender { id name username profileImage }
      receiver { id name username profileImage }
      message
      createdAt
    }
  }
`;

export const SHARE_POST = gql`
  mutation SharePost($senderId: ID!, $receiverId: ID!, $postId: ID!, $message: String) {
    sharePost(senderId: $senderId, receiverId: $receiverId, postId: $postId, message: $message) {
      id
      sender { 
        id 
        name 
        username 
        profileImage 
      }
      receiver { 
        id 
        name 
        username 
        profileImage 
      }
      message
      messageType
      sharedPost {
        id
        caption
        imageUrl
        videoUrl
        createdBy {
          id
          name
          username
          profileImage
        }
        createdAt
      }
      createdAt
    }
  }
`;

export const GET_MESSAGES = gql`
  query GetMessages($senderId: ID!, $receiverId: ID!) {
    getMessages(senderId: $senderId, receiverId: $receiverId) {
      id
      sender { 
        id 
        name 
        username 
        profileImage 
      }
      receiver { 
        id 
        name 
        username 
        profileImage 
      }
      message
      messageType
      sharedPost {
        id
        caption
        imageUrl
        videoUrl
        createdBy {
          id
          name
          username
          profileImage
        }
        createdAt
      }
      createdAt
    }
  }
`;

export const GET_ALL_USERS = gql`
  query GetAllUsers {
    getAllUsers {
      id
      name
      username
      profileImage
    }
  }
`;

// Story Mutations and Queries
export const UPLOAD_STORY = gql`
  mutation uploadStory($image: Upload!) {
    uploadStory(image: $image) {
      id
      username
      avatar
      storyImage
      createdAt
    }
  }
`;

export const CREATE_STORY = gql`
  mutation addStory($username: String!, $avatar: String!, $storyImage: String!) {
    addStory(username: $username, avatar: $avatar, storyImage: $storyImage) {
      id
      username
      avatar
      storyImage
      createdAt
    }
  }
`;

export const GET_STORIES = gql`
  query getStories {
    getStories {
      id
      username
      avatar
      storyImage
      createdAt
    }
  }
`;

// Notification Queries and Mutations
export const GET_USER_NOTIFICATIONS = gql`
  query GetUserNotifications($userId: ID!) {
    getUserNotifications(userId: $userId) {
      id
      recipient {
        id
        name
      }
      sender {
        id
        name
        username
        profileImage
      }
      type
      message
      post {
        id
        caption
        imageUrl
        videoUrl
      }
      commentText
      commentId
      isRead
      createdAt
    }
  }
`;

// Fallback query for when users have null names
export const GET_USER_NOTIFICATIONS_SAFE = gql`
  query GetUserNotificationsSafe($userId: ID!) {
    getUserNotifications(userId: $userId) {
      id
      recipient {
        id
      }
      sender {
        id
        username
        profileImage
      }
      type
      message
      post {
        id
        caption
        imageUrl
        videoUrl
      }
      commentText
      commentId
      isRead
      createdAt
    }
  }
`;

export const GET_UNREAD_NOTIFICATIONS_COUNT = gql`
  query GetUnreadNotificationsCount($userId: ID!) {
    getUnreadNotificationsCount(userId: $userId)
  }
`;

export const GET_UNREAD_NOTIFICATIONS_COUNT_FILTERED = gql`
  query GetUnreadNotificationsCountFiltered($userId: ID!, $types: [String!]) {
    getUnreadNotificationsCountFiltered(userId: $userId, types: $types)
  }
`;

export const MARK_NOTIFICATIONS_AS_READ = gql`
  mutation MarkNotificationsAsRead($userId: ID!) {
    markNotificationsAsRead(userId: $userId)
  }
`;

export const DELETE_NOTIFICATION = gql`
  mutation DeleteNotification($notificationId: ID!) {
    deleteNotification(notificationId: $notificationId)
  }
`;

export const GET_COMMENT_DETAILS = gql`
  query GetCommentDetails($postId: ID!, $commentId: ID!) {
    getCommentDetails(postId: $postId, commentId: $commentId) {
      id
      text
      user {
        id
        name
        username
        profileImage
      }
      commentedAt
      likes {
        user {
          id
        }
        likedAt
      }
      replies {
        id
        text
        user {
          id
          name
          username
          profileImage
        }
        repliedAt
        likes {
          user {
            id
            name
            username
            profileImage
          }
          likedAt
        }
      }
    }
  }
`;

export const GET_COMMENT_DETAILS_SAFE = gql`
  query GetCommentDetailsSafe($postId: ID!, $commentId: ID!) {
    getCommentDetails(postId: $postId, commentId: $commentId) {
      id
      text
      user {
        id
        username
        profileImage
      }
      commentedAt
      likes {
        user {
          id
        }
        likedAt
      }
      replies {
        id
        text
        user {
          id
          username
          profileImage
        }
        repliedAt
        likes {
          user {
            id
            name
            username
            profileImage
          }
          likedAt
        }
      }
    }
  }
`;
