import React, { useEffect, useRef, useState } from "react";
import Navbar from "../navbar/Navbar";
import StoryBar from "../storyBar/Storybar";
import FooterNav from "../footer/FooterNav";
import SocialPost from "../socialPost/SocialPost";
import CombinedLogin from "../login/CombinedLogin";
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useLazyQuery } from '@apollo/client';
import { GET_ALL_POSTS, SHARE_POST, GET_ALL_USERS } from '../../graphql/mutations';
import axios from "axios";
import { GetTokenFromCookie } from '../getToken/GetToken';
import TeamButton from '../TeamButton';
import { toast } from 'react-toastify';

const Main = () => {
  const storyBarRef = useRef(null);
  const token = sessionStorage.getItem('user');
  const navigate = useNavigate();
  const [allPosts, setAllPosts] = useState([]);
  const [tokens,setTokens] = useState();
  const [showDeletePopup, setShowDeletePopup] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deletePostId, setDeletePostId] = useState(null);
  const [showCamera, setShowCamera] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [selectedPostId, setSelectedPostId] = useState(null);
  const [shareUsers, setShareUsers] = useState([]);
  const [shareLoading, setShareLoading] = useState(false);
  const [sharingUserId, setSharingUserId] = useState(null); // Track which user is being shared to

  const scrollStories = (direction) => {
    try {
      const scrollAmount = 150;
      if (storyBarRef.current) {
        storyBarRef.current.scrollLeft += direction === "left" ? -scrollAmount : scrollAmount;
      }
    } catch (error) {
      console.error("Error scrolling stories:", error);
    }
  };

  useEffect(() => {
    if (!token) {
      navigate('/login');
    }
  }, [navigate, token]);

  useEffect(()=>{
      try {
        const decodedUser = GetTokenFromCookie();
        setTokens(decodedUser);
      } catch (error) {
        console.error("Error getting token from cookie:", error);
      }
    },[])

    const handleCommentPost = async(id,text) => {
         console.log(id,text);
        try {
        const query = ` mutation CommentPost($userId: ID!,$postId: ID!, $text:String!) { CommentPost(userId: $userId,postId: $postId, text:$text){
        text
      commentedAt
      user {
        name
        username
        profileImage
      }

        }}`;
        const variables = {  userId: tokens.id, postId : id,text : text};

        const response = await axios.post("http://localhost:5000/graphql", { query: query, variables: variables }, {
          headers: {
            'Content-Type': 'application/json'
          }
        })
        console.log('Comment response:', response);        
        // Refetch posts to get updated comments
        refetch();
    }
    catch (err) {
      console.error(err);
    }

       
  }

  const handleLikePost = async(id) => {
    
        try {
        const query = ` mutation LikePost($userId: ID!,$postId: ID!) { LikePost(userId: $userId,postId: $postId)}`;
        const variables = {  userId: tokens.id, postId : id};

        const response = await axios.post("http://localhost:5000/graphql", { query: query, variables: variables }, {
          headers: {
            'Content-Type': 'application/json'
          }
        })
        console.log('Like response:', response);
        
        // Refetch posts to get updated like status
        refetch();
    }
    catch (err) {
      console.error(err);
    }

       
  }

  const handleDeletePost = (id) => {
    setDeletePostId(id);
    setShowDeleteConfirm(true);
  };

  const confirmDeletePost = async () => {
    try {
      const query = ` mutation DeletePost($id: ID!) { DeletePost(id: $id) }`;
      const variables = { id: deletePostId };
      const response = await axios.post("http://localhost:5000/graphql", { query: query, variables: variables }, {
        headers: {
          'Content-Type': 'application/json'
        }
      })
      if (response?.data?.data?.DeletePost) {
        setShowDeletePopup(true);
        setTimeout(() => setShowDeletePopup(false), 2000);
        setAllPosts((prev) => prev.filter((p) => p.id !== deletePostId));
        window.dispatchEvent(new Event("postDeleted"));
      }
      setShowDeleteConfirm(false);
      setDeletePostId(null);
    } catch (err) {
      console.error(err);
      setShowDeleteConfirm(false);
      setDeletePostId(null);
    }
  };

  const cancelDeletePost = () => {
    setShowDeleteConfirm(false);
    setDeletePostId(null);
  };

  const handleSharePost = (postId) => {
    console.log("🔄 Share button clicked for post:", postId);
    setSelectedPostId(postId);
    setShowShareModal(true);
    fetchShareUsers();
  };

  const fetchShareUsers = async () => {
    try {
      console.log('🔍 Fetching users for sharing with Apollo Client...');
      console.log('🔑 Current tokens:', tokens);
      
      const result = await getAllUsers();
      
      console.log('📡 Apollo GraphQL Response:', result);
      
      if (result.error) {
        console.error('❌ Apollo GraphQL Error:', result.error);
        toast.error('Failed to fetch users: ' + result.error.message, {
          position: "top-right",
          autoClose: 3000
        });
        return;
      }
      
      if (result.data?.getAllUsers) {
        const allUsers = result.data.getAllUsers;
        console.log(`✅ Fetched ${allUsers.length} users via Apollo:`, allUsers);
        
        // Filter out current user
        const users = allUsers.filter(user => user.id !== tokens?.id);
        console.log(`🎯 Filtered to ${users.length} users (excluding current user):`, users);
        setShareUsers(users);
      } else {
        console.warn('⚠️ No users data received from Apollo:', result.data);
        setShareUsers([]);
      }
    } catch (error) {
      console.error('❌ Error fetching users for sharing:', error);
      toast.error('Failed to fetch users. Please try again.', {
        position: "top-right",
        autoClose: 3000
      });
      setShareUsers([]);
    }
  };

  const handleSendShare = async (receiverId) => {
    if (!tokens?.id || !selectedPostId || !receiverId) {
      console.error('❌ Missing required data for sharing:', { 
        senderId: tokens?.id, 
        postId: selectedPostId, 
        receiverId 
      });
      return;
    }
    
    // Prevent duplicate sharing
    if (sharingUserId === receiverId) {
      console.warn('⚠️ Already sharing to this user');
      return;
    }
    
    console.log('📤 Sharing post:', { 
      senderId: tokens.id, 
      receiverId, 
      postId: selectedPostId 
    });
    
    setShareLoading(true);
    setSharingUserId(receiverId); // Set which user we're sharing to
    try {
      const result = await sharePost({
        variables: {
          senderId: tokens.id,
          receiverId: receiverId,
          postId: selectedPostId,
          message: "Shared a post with you"
        }
      });

      if (result.data?.sharePost) {
        console.log('✅ Post shared successfully!', result.data.sharePost);
        // Show success message with recipient name
        const sharedWithUser = shareUsers.find(user => user.id === receiverId);
        const userName = sharedWithUser ? sharedWithUser.name : 'user';
        toast.success(`Post shared successfully with ${userName}!`, {
          position: "top-right",
          autoClose: 3000,
          hideProgressBar: false,
          closeOnClick: true,
          pauseOnHover: true,
          draggable: true,
        });
        setShowShareModal(false);
        setSelectedPostId(null);
        setShareUsers([]);
        
        // Reset any sharing states in posts
        window.dispatchEvent(new CustomEvent("postShared", { detail: { postId: selectedPostId } }));
        
        // Notify chat to refresh if the shared user's chat is open
        window.dispatchEvent(new CustomEvent("postSharedToUser", { 
          detail: { receiverId, postId: selectedPostId } 
        }));
        
        // Optional: Navigate to chat with the user we shared the post with
        // You can uncomment this if you want to auto-open chat
        // navigate(`/chat?user=${receiverId}`);
      }
    } catch (error) {
      console.error('Error sharing post:', error);
      toast.error('Failed to share post. Please try again.', {
        position: "top-right",
        autoClose: 3000,
        hideProgressBar: false,
        closeOnClick: true,
        pauseOnHover: true,
        draggable: true,
      });
    } finally {
      setShareLoading(false);
      setSharingUserId(null); // Reset the sharing user ID
    }
  };

  // Fetch posts from backend
const { data, loading, error, refetch } = useQuery(GET_ALL_POSTS, {
  variables: { userId: tokens?.id },
  skip: !tokens?.id, // Skip query until tokens are loaded
});

const [sharePost] = useMutation(SHARE_POST);
const [getAllUsers, { loading: usersLoading, error: usersError }] = useLazyQuery(GET_ALL_USERS);

  useEffect(() => {
    if (data?.getAllPosts) {    
      setAllPosts(data.getAllPosts); // initial set
    }
  }, [data]);

  // Refetch data when tokens are available
  useEffect(() => {
    if (tokens?.id) {
      refetch();
    }
  }, [tokens, refetch]);

  // Listen for postUploaded event to refetch posts immediately after upload
  useEffect(() => {
    const handlePostUploaded = () => {
      if (typeof refetch === 'function') refetch();
    };
    window.addEventListener('postUploaded', handlePostUploaded);
    return () => window.removeEventListener('postUploaded', handlePostUploaded);
  }, [refetch]);

  return (
    <div className="min-h-screen bg-gray-50 relative">
      {/* Navbar */}
      <Navbar />

      {/* Main Content */}
      <div className="pt-16 pb-20 md:ml-64"> {/* Added margin-left for sidebar on desktop */}
        <div className="max-w-4xl mx-auto px-4">
          {/* Story Bar */}
          <div className="bg-white shadow-sm mb-4 rounded-lg">
            <StoryBar
              storyBarRef={storyBarRef}
              scrollStories={scrollStories}
              showCamera={showCamera}
              setShowCamera={setShowCamera}
            />
          </div>

          {/* Footer */}
          <div className="mb-4">
            {!showCamera && <FooterNav />}
          </div>

          {/* Posts */}
          <div className="space-y-4">
            {loading && <div>Loading...</div>}
            {error && tokens?.id && <div>Error loading posts</div>}
            {allPosts && allPosts.map((post) => {
              console.log("🔍 Rendering post:", post);
              return (
              <SocialPost
                key={post.id}
                postId={post.id}
                avatarSrc={post.createdBy?.profileImage || "https://ui-avatars.com/api/?name=User&background=random"}
                username={post.createdBy?.name || "User"}
                handle={post.createdBy?.username ? `@${post.createdBy.username}` : "@user"}
                postImageSrc={post.imageUrl}
                postVideoSrc={post.videoUrl}
                caption={post.caption}
                initialLikes={post.likes?.length || 0}
                initialComments={post.comments?.length || 0}
                onDelete={() => handleDeletePost(post.id)}
                onLike={() => handleLikePost(post.id)}
                isInitiallyLiked={post?.likes?.some(like => like.user?.id === tokens?.id)}
                onComment={(text) => handleCommentPost(post.id, text)}
                onShare={handleSharePost}
              />
              );
            })}
          </div>
        </div>
      </div>

      {/* Share Modal */}
      {showShareModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-96 max-h-96">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold">Share Post</h3>
              <button 
                onClick={() => {
                  setShowShareModal(false);
                  setSelectedPostId(null);
                }}
                className="text-gray-500 hover:text-gray-700"
              >
                ✕
              </button>
            </div>
            
            <div className="overflow-y-auto max-h-64">
              {usersLoading && (
                <div className="text-center py-8">
                  <div className="animate-spin w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full mx-auto mb-2"></div>
                  <p className="text-gray-500">Loading users...</p>
                </div>
              )}
              
              {usersError && (
                <div className="text-center py-8 text-red-500">
                  <p>Error: {usersError.message}</p>
                  <button 
                    onClick={fetchShareUsers}
                    className="mt-2 text-blue-500 hover:text-blue-700"
                  >
                    🔄 Try Again
                  </button>
                </div>
              )}
              
              {!usersLoading && !usersError && (
                <div className="space-y-2">
                  {shareUsers.map((user) => (
                  <div key={user.id} className="flex items-center justify-between p-2 hover:bg-gray-50 rounded">
                    <div className="flex items-center space-x-3">
                      <img 
                        src={user.profileImage || "https://ui-avatars.com/api/?name=" + user.name} 
                        alt={user.name}
                        className="w-10 h-10 rounded-full"
                      />
                      <div>
                        <p className="font-medium">{user.name}</p>
                        <p className="text-sm text-gray-500">@{user.username}</p>
                      </div>
                    </div>
                    <button
                      onClick={() => handleSendShare(user.id)}
                      disabled={sharingUserId === user.id}
                      className="bg-blue-500 text-white px-4 py-1 rounded hover:bg-blue-600 disabled:opacity-50 transition-all duration-200"
                    >
                      {sharingUserId === user.id ? 'Sending...' : 'Share'}
                    </button>
                  </div>
                  ))}
                </div>
              )}
              
              {!usersLoading && !usersError && shareUsers.length === 0 && (
                <div className="text-center py-8 text-gray-500">
                  <div className="mb-2">
                    {tokens?.id ? "No other users found to share with" : "Please log in to share posts"}
                  </div>
                  <div className="text-xs mb-4 text-gray-400">
                    {tokens?.id ? "Try adding some friends to share posts with them!" : "Authentication required"}
                  </div>
                  <button 
                    onClick={fetchShareUsers}
                    className="text-blue-500 hover:text-blue-700 text-sm"
                  >
                    🔄 Retry Loading Users
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-80">
            <h3 className="text-lg font-semibold mb-4">Delete Post</h3>
            <p className="text-gray-600 mb-6">Are you sure you want to delete this post? This action cannot be undone.</p>
            <div className="flex justify-end space-x-4">
              <button
                onClick={cancelDeletePost}
                className="px-4 py-2 text-gray-600 hover:text-gray-800"
              >
                Cancel
              </button>
              <button
                onClick={confirmDeletePost}
                className="px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Success Popup */}
      {showDeletePopup && (
        <div className="fixed top-4 right-4 bg-green-500 text-white px-6 py-3 rounded-lg shadow-lg z-50">
          Post deleted successfully!
        </div>
      )}
    </div>
  );
};

export default Main;
