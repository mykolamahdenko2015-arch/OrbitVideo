
import React, { useState, useEffect, useRef } from 'react';
import { Home, Search, PlusCircle, User, X, Upload, CheckCircle2, ArrowLeft, UserPlus, UserCheck, Heart, Play, RefreshCw, Camera, LogIn } from 'lucide-react';
import VideoPlayer from './components/VideoPlayer';
import CommentSection from './components/CommentSection';
import { Video, User as UserType, Comment } from './types';
import { searchVideosAI } from './services/geminiService';

const INITIAL_VIDEOS: Video[] = [
  {
    id: '1',
    userId: 'u1',
    username: 'cosmic_traveler',
    videoUrl: 'https://cdn.pixabay.com/video/2023/10/22/186055-877239474_large.mp4',
    thumbnailUrl: 'https://cdn.pixabay.com/video/2023/10/22/186055-877239474_large.mp4',
    title: 'Neon Tokyo Nights',
    description: 'Exploring the vibrant streets of Shinjuku at midnight. #cyberpunk #tokyo',
    likes: 1240,
    views: 45200,
    createdAt: new Date().toISOString()
  },
  {
    id: '2',
    userId: 'u2',
    username: 'nature_vibe',
    videoUrl: 'https://cdn.pixabay.com/video/2024/02/09/199839-911488960_large.mp4',
    thumbnailUrl: 'https://cdn.pixabay.com/video/2024/02/09/199839-911488960_large.mp4',
    title: 'Forest Meditation',
    description: 'Breathe in the morning fog. Finding peace in nature. #meditation #forest',
    likes: 856,
    views: 12300,
    createdAt: new Date().toISOString()
  }
];

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'home' | 'search' | 'profile'>('home');
  const [videos, setVideos] = useState<Video[]>(INITIAL_VIDEOS);
  const [filteredVideos, setFilteredVideos] = useState<Video[]>(INITIAL_VIDEOS);
  const [activeIndex, setActiveIndex] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  
  // Interaction State
  const [comments, setComments] = useState<Record<string, Comment[]>>({
    '1': [
      { id: 'c1', videoId: '1', userId: 'u2', username: 'nature_vibe', avatarUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=nature_vibe', text: 'This looks amazing!', likes: 5, createdAt: new Date().toISOString() }
    ]
  });
  const [activeVideoComments, setActiveVideoComments] = useState<string | null>(null);
  const [viewedVideoIds, setViewedVideoIds] = useState<Set<string>>(new Set());
  
  // Auth state
  const [currentUser, setCurrentUser] = useState<UserType | null>(null);
  const [authMode, setAuthMode] = useState<'login' | 'register' | 'none'>('none');
  const [regData, setRegData] = useState({ nickname: '', username: '', email: '', password: '' });
  const [loginData, setLoginData] = useState({ username: '', password: '' });
  const [authError, setAuthError] = useState('');

  // Profile View State
  const [viewingProfile, setViewingProfile] = useState<UserType | null>(null);
  const [profileTab, setProfileTab] = useState<'videos' | 'liked'>('videos');
  const [showConnectionsModal, setShowConnectionsModal] = useState<'followers' | 'following' | null>(null);
  const [isRefreshingStats, setIsRefreshingStats] = useState(false);

  // Registry of users for login/follow logic
  const [userRegistry, setUserRegistry] = useState<Record<string, UserType>>({
    'nature_vibe': { id: 'u2', username: 'nature_vibe', nickname: 'Nature Lover', email: 'nature@example.com', password: '123', avatarUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=nature_vibe', followersCount: 124, followingCount: 56, followingIds: [] },
    'cosmic_traveler': { id: 'u1', username: 'cosmic_traveler', nickname: 'Space Explorer', email: 'cosmic@example.com', password: '123', avatarUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=cosmic_traveler', followersCount: 342, followingCount: 12, followingIds: [] }
  });

  // Upload state
  const [newVideo, setNewVideo] = useState({ title: '', desc: '' });
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  
  const scrollRef = useRef<HTMLDivElement>(null);

  // View count incrementing logic
  useEffect(() => {
    const currentVideo = filteredVideos[activeIndex];
    if (currentVideo && !viewedVideoIds.has(currentVideo.id)) {
      setViewedVideoIds(prev => new Set(prev).add(currentVideo.id));
      const incrementViews = (v: Video) => v.id === currentVideo.id ? { ...v, views: v.views + 1 } : v;
      setVideos(prev => prev.map(incrementViews));
      setFilteredVideos(prev => prev.map(incrementViews));
    }
  }, [activeIndex, filteredVideos]);

  useEffect(() => {
    const handleScroll = () => {
      if (!scrollRef.current) return;
      const index = Math.round(scrollRef.current.scrollTop / scrollRef.current.clientHeight);
      setActiveIndex(index);
    };

    const container = scrollRef.current;
    if (container) {
      container.addEventListener('scroll', handleScroll);
    }
    return () => container?.removeEventListener('scroll', handleScroll);
  }, [activeTab, filteredVideos]);

  const handleLike = (id: string) => {
    const updater = (prev: Video[]) => prev.map(v => 
      v.id === id ? { ...v, likes: v.isLiked ? v.likes - 1 : v.likes + 1, isLiked: !v.isLiked } : v
    );
    setVideos(updater);
    setFilteredVideos(updater);
  };

  const handleAddComment = (text: string) => {
    if (!currentUser || !activeVideoComments) return;
    const newComment: Comment = {
      id: Math.random().toString(36).substr(2, 9),
      videoId: activeVideoComments,
      userId: currentUser.id,
      username: currentUser.username,
      avatarUrl: currentUser.avatarUrl,
      text,
      likes: 0,
      createdAt: new Date().toISOString()
    };
    setComments(prev => ({
      ...prev,
      [activeVideoComments]: [newComment, ...(prev[activeVideoComments] || [])]
    }));
  };

  const handleLikeComment = (commentId: string) => {
    if (!activeVideoComments) return;
    setComments(prev => {
      const videoComments = prev[activeVideoComments] || [];
      return {
        ...prev,
        [activeVideoComments]: videoComments.map(c => 
          c.id === commentId ? { ...c, likes: c.isLiked ? c.likes - 1 : c.likes + 1, isLiked: !c.isLiked } : c
        )
      };
    });
  };

  const handleFollow = (username: string) => {
    if (!currentUser) return;
    const userToFollow = userRegistry[username];
    if (!userToFollow) return;

    const isFollowing = currentUser.followingIds.includes(userToFollow.id);
    const newFollowingIds = isFollowing 
      ? currentUser.followingIds.filter(id => id !== userToFollow.id)
      : [...currentUser.followingIds, userToFollow.id];
    
    setCurrentUser({
      ...currentUser,
      followingIds: newFollowingIds,
      followingCount: newFollowingIds.length
    });

    setUserRegistry(prev => ({
      ...prev,
      [username]: {
        ...prev[username],
        followersCount: isFollowing ? prev[username].followersCount - 1 : prev[username].followersCount + 1
      }
    }));
  };

  const openUserProfile = (username: string) => {
    setProfileTab('videos');
    if (currentUser && username === currentUser.username) {
      setActiveTab('profile');
      setViewingProfile(null);
      return;
    }
    
    let userToView = userRegistry[username];
    if (!userToView) {
      userToView = {
        id: Math.random().toString(36).substr(2, 9),
        username,
        nickname: username,
        email: `${username}@example.com`,
        avatarUrl: `https://api.dicebear.com/7.x/avataaars/svg?seed=${username}`,
        followersCount: Math.floor(Math.random() * 500),
        followingCount: Math.floor(Math.random() * 200),
        followingIds: []
      };
      setUserRegistry(prev => ({ ...prev, [username]: userToView }));
    }
    
    setViewingProfile(userToView);
    setActiveTab('profile');
  };

  const watchVideo = (videoId: string) => {
    const videoIndex = videos.findIndex(v => v.id === videoId);
    if (videoIndex !== -1) {
      setFilteredVideos(videos);
      setActiveTab('home');
      setActiveIndex(videoIndex);
      setTimeout(() => {
        if (scrollRef.current) {
          scrollRef.current.scrollTop = videoIndex * scrollRef.current.clientHeight;
        }
      }, 50);
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) {
      setFilteredVideos(videos);
      return;
    }
    setIsSearching(true);
    const matchedIds = await searchVideosAI(searchQuery, videos);
    const results = videos.filter(v => matchedIds.includes(v.id));
    setFilteredVideos(results);
    setIsSearching(false);
    setActiveTab('home');
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
  };

  const onFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
    }
  };

  const onAvatarSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0] && currentUser) {
      const avatarUrl = URL.createObjectURL(e.target.files[0]);
      const updatedUser = { ...currentUser, avatarUrl };
      setCurrentUser(updatedUser);
      setUserRegistry(prev => ({ ...prev, [currentUser.username]: updatedUser }));
    }
  };

  const handleUpload = () => {
    if (!newVideo.title || !selectedFile) return;
    const videoUrl = URL.createObjectURL(selectedFile);
    const uploaded: Video = {
      id: Math.random().toString(36).substr(2, 9),
      userId: currentUser?.id || 'guest',
      username: currentUser?.username || 'anonymous',
      videoUrl: videoUrl,
      thumbnailUrl: videoUrl,
      title: newVideo.title,
      description: newVideo.desc,
      likes: 0,
      views: 0,
      createdAt: new Date().toISOString()
    };
    const updatedVideos = [uploaded, ...videos];
    setVideos(updatedVideos);
    setFilteredVideos(updatedVideos);
    setShowUploadModal(false);
    setNewVideo({ title: '', desc: '' });
    setSelectedFile(null);
    setActiveTab('home');
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
  };

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    if (userRegistry[regData.username]) {
      setAuthError('Username already taken');
      return;
    }
    const newUser: UserType = {
      id: Math.random().toString(36).substr(2, 9),
      username: regData.username,
      nickname: regData.nickname,
      email: regData.email,
      password: regData.password,
      avatarUrl: `https://api.dicebear.com/7.x/avataaars/svg?seed=${regData.username}`,
      followersCount: 0,
      followingCount: 0,
      followingIds: []
    };
    setUserRegistry(prev => ({ ...prev, [newUser.username]: newUser }));
    setCurrentUser(newUser);
    setAuthMode('none');
    setAuthError('');
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const user = userRegistry[loginData.username];
    if (user && user.password === loginData.password) {
      setCurrentUser(user);
      setAuthMode('none');
      setAuthError('');
    } else {
      setAuthError('Incorrect username or password');
    }
  };

  const refreshStats = () => {
    setIsRefreshingStats(true);
    setTimeout(() => {
      setIsRefreshingStats(false);
    }, 1200);
  };

  const activeProfileUser = viewingProfile ? userRegistry[viewingProfile.username] : currentUser;

  return (
    <div className="flex flex-col h-screen bg-black text-white">
      {/* Header */}
      <header className="hidden md:flex items-center justify-between px-6 py-4 border-b border-gray-800 z-50 bg-black">
        <div className="flex items-center gap-2 cursor-pointer" onClick={() => { setActiveTab('home'); setViewingProfile(null); }}>
          <div className="w-10 h-10 bg-gradient-to-br from-purple-600 to-pink-600 rounded-lg flex items-center justify-center font-bold text-white text-xl">O</div>
          <span className="text-xl font-bold tracking-tight">OrbitVideo</span>
        </div>
        <div className="flex-1 max-w-md mx-8">
          <form onSubmit={handleSearch} className="relative">
            <input 
              type="text" 
              placeholder="Search content..." 
              className="w-full bg-gray-900 rounded-full py-2 px-4 pl-10 border border-transparent focus:border-purple-500 text-white focus:outline-none transition-all"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <Search className="absolute left-3 top-2.5 w-5 h-5 text-gray-400" />
          </form>
        </div>
        <div className="flex items-center gap-4">
          <button 
            onClick={() => setShowUploadModal(true)}
            className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-full font-medium transition-colors flex items-center gap-2"
          >
            <PlusCircle className="w-5 h-5" /> Upload
          </button>
          {currentUser ? (
            <div className="flex items-center gap-2 bg-gray-800 rounded-full pr-4 pl-1 py-1 cursor-pointer" onClick={() => { setViewingProfile(null); setActiveTab('profile'); }}>
              <img src={currentUser.avatarUrl} alt={currentUser.username} className="w-8 h-8 rounded-full" />
              <span className="text-sm font-semibold">@{currentUser.username}</span>
            </div>
          ) : (
            <div className="flex gap-4">
               <button onClick={() => {setViewingProfile(null); setActiveTab('profile'); setAuthMode('login');}} className="text-white hover:text-purple-400 font-medium">Log In</button>
               <button onClick={() => {setViewingProfile(null); setActiveTab('profile'); setAuthMode('register');}} className="bg-white text-black px-4 py-1.5 rounded-full text-sm font-bold">Sign Up</button>
            </div>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 overflow-hidden relative">
        {activeTab === 'home' && (
          <div ref={scrollRef} className="h-full overflow-y-auto snap-y">
            {filteredVideos.map((v, i) => (
              <div key={v.id} className="h-full relative">
                <VideoPlayer 
                  video={v} 
                  onLike={handleLike} 
                  onCommentClick={(id) => setActiveVideoComments(id)}
                  onProfileClick={openUserProfile}
                  isActive={activeIndex === i}
                  commentCount={comments[v.id]?.length || 0}
                />
              </div>
            ))}
            {activeVideoComments && (
              <CommentSection 
                videoId={activeVideoComments}
                comments={comments[activeVideoComments] || []}
                onAddComment={handleAddComment}
                onLikeComment={handleLikeComment}
                onClose={() => setActiveVideoComments(null)}
                currentUser={currentUser}
              />
            )}
          </div>
        )}

        {activeTab === 'search' && (
          <div className="p-4 pt-12 md:hidden">
             <form onSubmit={handleSearch} className="relative mb-6">
                <input 
                  autoFocus
                  type="text" 
                  placeholder="Search creators..." 
                  className="w-full bg-gray-900 rounded-xl py-3 px-4 pl-12 border border-gray-800 text-white focus:border-purple-500 focus:outline-none"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                <Search className="absolute left-4 top-3.5 w-5 h-5 text-gray-400" />
              </form>
          </div>
        )}

        {activeTab === 'profile' && (
           <div className="h-full flex flex-col items-center bg-gray-950 overflow-y-auto">
              <div className="w-full max-w-lg p-6 flex flex-col items-center">
                {activeProfileUser ? (
                  <div className="w-full flex flex-col items-center animate-in fade-in slide-in-from-top-4 duration-500">
                     {viewingProfile && (
                       <button 
                        onClick={() => { setViewingProfile(null); setActiveTab('home'); }} 
                        className="self-start mb-4 p-2 bg-gray-800 rounded-full hover:bg-gray-700 transition-colors"
                      >
                         <ArrowLeft className="w-6 h-6" />
                       </button>
                     )}
                     
                     <div className="relative group mb-4">
                        <img src={activeProfileUser.avatarUrl} className="w-28 h-28 rounded-full border-4 border-purple-600 shadow-2xl object-cover" />
                        {!viewingProfile && (
                          <>
                            <input type="file" ref={avatarInputRef} className="hidden" accept="image/*" onChange={onAvatarSelect} />
                            <button 
                              onClick={() => avatarInputRef.current?.click()}
                              className="absolute inset-0 bg-black/40 rounded-full opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity"
                            >
                               <Camera className="w-8 h-8 text-white" />
                            </button>
                          </>
                        )}
                     </div>

                     <div className="flex items-center gap-2 mb-1">
                        <h2 className="text-3xl font-bold">{activeProfileUser.nickname}</h2>
                        {!viewingProfile && (
                          <button onClick={refreshStats} className={`p-1 hover:bg-gray-800 rounded-full transition-all ${isRefreshingStats ? 'animate-spin' : ''}`}>
                             <RefreshCw className="w-5 h-5 text-purple-400" />
                          </button>
                        )}
                     </div>
                     <p className="text-gray-400 mb-6">@{activeProfileUser.username}</p>
                     
                     <div className="grid grid-cols-3 gap-8 w-full max-w-sm mb-8 border-y border-gray-800 py-6">
                        <button 
                          onClick={() => setShowConnectionsModal('following')}
                          className="text-center hover:bg-gray-800/30 p-2 rounded-xl transition-colors"
                        >
                          <div className="font-bold text-xl">{activeProfileUser.followingCount}</div>
                          <div className="text-[10px] text-gray-500 uppercase tracking-widest">Following</div>
                        </button>
                        <button 
                          onClick={() => setShowConnectionsModal('followers')}
                          className="text-center hover:bg-gray-800/30 p-2 rounded-xl transition-colors"
                        >
                          <div className="font-bold text-xl">{activeProfileUser.followersCount}</div>
                          <div className="text-[10px] text-gray-500 uppercase tracking-widest">Followers</div>
                        </button>
                        <div className="text-center p-2">
                          <div className="font-bold text-xl">1.2K</div>
                          <div className="text-[10px] text-gray-500 uppercase tracking-widest">Likes</div>
                        </div>
                     </div>

                     <div className="flex gap-4 w-full">
                       {viewingProfile && currentUser && (
                         <button 
                           onClick={() => handleFollow(activeProfileUser.username)}
                           className={`flex-1 flex items-center justify-center gap-2 font-bold py-3 rounded-xl transition-all ${
                             currentUser.followingIds.includes(activeProfileUser.id) 
                             ? 'bg-gray-800 text-white' 
                             : 'bg-purple-600 text-white hover:bg-purple-700'
                           }`}
                         >
                           {currentUser.followingIds.includes(activeProfileUser.id) ? (
                             <><UserCheck className="w-5 h-5" /> Following</>
                           ) : (
                             <><UserPlus className="w-5 h-5" /> Follow</>
                           )}
                         </button>
                       )}
                       {!viewingProfile && (
                         <button onClick={() => setCurrentUser(null)} className="flex-1 bg-gray-800 py-3 rounded-xl font-bold">Log Out</button>
                       )}
                     </div>

                     <div className="w-full mt-10">
                        <div className="flex border-b border-gray-800 mb-4">
                          <button 
                            onClick={() => setProfileTab('videos')}
                            className={`flex-1 pb-2 border-b-2 font-bold transition-colors ${profileTab === 'videos' ? 'border-white text-white' : 'border-transparent text-gray-500'}`}
                          >
                            Videos
                          </button>
                          <button 
                            onClick={() => setProfileTab('liked')}
                            className={`flex-1 pb-2 border-b-2 font-bold transition-colors ${profileTab === 'liked' ? 'border-white text-white' : 'border-transparent text-gray-500'}`}
                          >
                            Liked
                          </button>
                        </div>
                        <div className="grid grid-cols-3 gap-1 pb-20">
                           {(profileTab === 'videos' 
                             ? videos.filter(v => v.username === activeProfileUser.username)
                             : videos.filter(v => v.isLiked)
                           ).map(v => (
                             <div 
                               key={v.id} 
                               className="aspect-[9/16] bg-gray-900 rounded overflow-hidden relative cursor-pointer group shadow-lg"
                               onClick={() => watchVideo(v.id)}
                             >
                                <video 
                                  src={v.thumbnailUrl} 
                                  className="w-full h-full object-cover" 
                                  preload="metadata"
                                  playsInline
                                />
                                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center">
                                  <div className="flex items-center gap-1 text-white font-bold">
                                    <Heart className="w-4 h-4 fill-white" /> {v.likes}
                                  </div>
                                  <div className="flex items-center gap-1 text-white font-bold text-xs mt-2">
                                     <Play className="w-3 h-3 fill-white" /> Watch
                                  </div>
                                </div>
                                <div className="absolute bottom-1 left-1 flex items-center gap-0.5 text-white drop-shadow-md">
                                   <Play className="w-3 h-3 fill-white" />
                                   <span className="text-[10px] font-bold">
                                     {v.views > 1000 ? (v.views / 1000).toFixed(1) + 'K' : v.views}
                                   </span>
                                </div>
                             </div>
                           ))}
                           {(profileTab === 'liked' && videos.filter(v => v.isLiked).length === 0) && (
                             <div className="col-span-3 py-10 text-center text-gray-500 font-medium">No liked videos yet</div>
                           )}
                        </div>
                     </div>
                  </div>
                ) : (
                  <div className="w-full mt-20">
                    {authMode === 'register' ? (
                      <div className="bg-gray-900 p-8 rounded-3xl border border-gray-800 shadow-2xl">
                         <h2 className="text-2xl font-bold mb-2">Create Account</h2>
                         <p className="text-gray-400 text-sm mb-6">Join OrbitVideo to start sharing.</p>
                         <form onSubmit={handleRegister} className="space-y-4">
                            <div>
                              <label className="block text-xs font-bold text-gray-500 mb-1 uppercase tracking-wider">Nickname</label>
                              <input 
                                type="text" required placeholder="Display Name"
                                className="w-full bg-black border border-gray-800 rounded-xl p-3 text-white focus:border-purple-500 outline-none"
                                value={regData.nickname}
                                onChange={(e) => setRegData({...regData, nickname: e.target.value})}
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-bold text-gray-500 mb-1 uppercase tracking-wider">Username</label>
                              <input 
                                type="text" required placeholder="unique_handle"
                                className="w-full bg-black border border-gray-800 rounded-xl p-3 text-white focus:border-purple-500 outline-none"
                                value={regData.username}
                                onChange={(e) => setRegData({...regData, username: e.target.value})}
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-bold text-gray-500 mb-1 uppercase tracking-wider">Email Address</label>
                              <input 
                                type="email" required placeholder="you@example.com"
                                className="w-full bg-black border border-gray-800 rounded-xl p-3 text-white focus:border-purple-500 outline-none"
                                value={regData.email}
                                onChange={(e) => setRegData({...regData, email: e.target.value})}
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-bold text-gray-500 mb-1 uppercase tracking-wider">Password</label>
                              <input 
                                type="password" required placeholder="••••••••"
                                className="w-full bg-black border border-gray-800 rounded-xl p-3 text-white focus:border-purple-500 outline-none"
                                value={regData.password}
                                onChange={(e) => setRegData({...regData, password: e.target.value})}
                              />
                            </div>
                            {authError && <p className="text-red-500 text-sm font-medium">{authError}</p>}
                            <button type="submit" className="w-full bg-purple-600 hover:bg-purple-700 text-white font-bold py-4 rounded-xl mt-4 transition-all">
                              Complete Registration
                            </button>
                            <button type="button" onClick={() => setAuthMode('login')} className="w-full text-gray-500 text-sm hover:text-white mt-2">Already have an account? Log In</button>
                         </form>
                      </div>
                    ) : authMode === 'login' ? (
                      <div className="bg-gray-900 p-8 rounded-3xl border border-gray-800 shadow-2xl">
                         <h2 className="text-2xl font-bold mb-2 text-center">Welcome Back</h2>
                         <p className="text-gray-400 text-sm mb-6 text-center">Log in to your account</p>
                         <form onSubmit={handleLogin} className="space-y-4">
                            <div>
                              <label className="block text-xs font-bold text-gray-500 mb-1 uppercase tracking-wider">Username</label>
                              <input 
                                type="text" required placeholder="your_username"
                                className="w-full bg-black border border-gray-800 rounded-xl p-3 text-white focus:border-purple-500 outline-none"
                                value={loginData.username}
                                onChange={(e) => setLoginData({...loginData, username: e.target.value})}
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-bold text-gray-500 mb-1 uppercase tracking-wider">Password</label>
                              <input 
                                type="password" required placeholder="••••••••"
                                className="w-full bg-black border border-gray-800 rounded-xl p-3 text-white focus:border-purple-500 outline-none"
                                value={loginData.password}
                                onChange={(e) => setLoginData({...loginData, password: e.target.value})}
                              />
                            </div>
                            {authError && <p className="text-red-500 text-sm font-medium">{authError}</p>}
                            <button type="submit" className="w-full bg-purple-600 hover:bg-purple-700 text-white font-bold py-4 rounded-xl mt-4 transition-all">
                              Log In
                            </button>
                            <button type="button" onClick={() => setAuthMode('register')} className="w-full text-gray-500 text-sm hover:text-white mt-2">Don't have an account? Sign Up</button>
                         </form>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center text-center">
                        <div className="w-24 h-24 bg-gray-900 rounded-full mb-6 flex items-center justify-center border border-gray-800">
                          <User className="w-10 h-10 text-gray-700" />
                        </div>
                        <h2 className="text-3xl font-bold mb-2">Join OrbitVideo</h2>
                        <p className="text-gray-400 mb-8 px-8">Post videos, follow friends, and interact with the community.</p>
                        <div className="flex flex-col gap-3 w-full max-w-xs">
                          <button onClick={() => setAuthMode('register')} className="bg-white text-black font-bold py-4 rounded-xl hover:bg-gray-200 transition-colors shadow-lg">
                            Sign Up with Email
                          </button>
                          <button onClick={() => setAuthMode('login')} className="bg-gray-800 text-white font-bold py-4 rounded-xl hover:bg-gray-700 transition-colors">
                            Log In
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
           </div>
        )}
      </main>

      {/* Connections Modal */}
      {showConnectionsModal && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
           <div className="bg-gray-900 w-full max-w-md rounded-3xl p-6 border border-gray-800 shadow-2xl flex flex-col h-[70vh]">
              <div className="flex items-center justify-between mb-6">
                 <h2 className="text-xl font-bold capitalize">{showConnectionsModal}</h2>
                 <button onClick={() => setShowConnectionsModal(null)} className="p-1 hover:bg-gray-800 rounded-full transition-colors"><X className="w-6 h-6" /></button>
              </div>
              <div className="flex-1 overflow-y-auto space-y-4 pr-2">
                 {(Object.values(userRegistry) as UserType[]).map(u => (
                    <div key={u.id} className="flex items-center justify-between">
                       <div className="flex items-center gap-3 cursor-pointer" onClick={() => { setShowConnectionsModal(null); openUserProfile(u.username); }}>
                          <img src={u.avatarUrl} className="w-12 h-12 rounded-full border border-gray-800 object-cover" />
                          <div>
                             <div className="font-bold text-sm">{u.nickname}</div>
                             <div className="text-xs text-gray-500">@{u.username}</div>
                          </div>
                       </div>
                       {currentUser && u.id !== currentUser.id && (
                         <button 
                           onClick={() => handleFollow(u.username)}
                           className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
                             currentUser.followingIds.includes(u.id) 
                             ? 'bg-gray-800 text-white' 
                             : 'bg-purple-600 text-white'
                           }`}
                         >
                            {currentUser.followingIds.includes(u.id) ? 'Unfollow' : 'Follow'}
                         </button>
                       )}
                    </div>
                 ))}
              </div>
           </div>
        </div>
      )}

      {/* Mobile Nav */}
      <nav className="md:hidden flex justify-around items-center h-16 border-t border-gray-800 bg-black safe-area-bottom z-50">
        <button onClick={() => { setActiveTab('home'); setViewingProfile(null); }} className={`flex flex-col items-center ${activeTab === 'home' ? 'text-white' : 'text-gray-500'}`}>
          <Home className="w-6 h-6" />
          <span className="text-[10px] mt-1">Home</span>
        </button>
        <button onClick={() => setActiveTab('search')} className={`flex flex-col items-center ${activeTab === 'search' ? 'text-white' : 'text-gray-500'}`}>
          <Search className="w-6 h-6" />
          <span className="text-[10px] mt-1">Search</span>
        </button>
        <button onClick={() => setShowUploadModal(true)} className="flex flex-col items-center">
          <div className="bg-white rounded-md px-3 py-1 mt-[-4px] active:scale-90 transition-transform">
            <PlusCircle className="w-6 h-6 text-black" />
          </div>
        </button>
        <button onClick={() => { setActiveTab('profile'); setViewingProfile(null); setAuthMode('none'); }} className={`flex flex-col items-center ${activeTab === 'profile' && !viewingProfile ? 'text-white' : 'text-gray-500'}`}>
          {currentUser ? <img src={currentUser.avatarUrl} className="w-6 h-6 rounded-full object-cover" /> : <User className="w-6 h-6" />}
          <span className="text-[10px] mt-1">Profile</span>
        </button>
      </nav>

      {/* Upload Modal */}
      {showUploadModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 backdrop-blur-md p-4">
          <div className="bg-gray-900 w-full max-w-md rounded-3xl p-6 border border-gray-800 shadow-2xl relative">
            <button onClick={() => {setShowUploadModal(false); setSelectedFile(null);}} className="absolute top-4 right-4 text-gray-400 hover:text-white bg-gray-800 p-1 rounded-full"><X className="w-5 h-5" /></button>
            <h2 className="text-xl font-bold mb-6">Create Post</h2>
            <input type="file" accept="video/*" className="hidden" ref={fileInputRef} onChange={onFileSelect} />
            <div onClick={() => fileInputRef.current?.click()} className={`mb-6 border-2 border-dashed ${selectedFile ? 'border-green-500/50 bg-green-500/5' : 'border-gray-700 hover:border-purple-500'} rounded-2xl p-8 flex flex-col items-center justify-center text-gray-400 cursor-pointer transition-all min-h-[160px]`}>
              {selectedFile ? (
                <div className="flex flex-col items-center text-center">
                  <CheckCircle2 className="w-12 h-12 text-green-500 mb-2" />
                  <p className="text-sm font-semibold text-white">{selectedFile.name}</p>
                </div>
              ) : (
                <><Upload className="w-12 h-12 mb-3 text-purple-500" /><p className="text-sm font-bold text-white uppercase tracking-wider">Select Video</p></>
              )}
            </div>
            <div className="space-y-4">
              <input type="text" className="w-full bg-black border border-gray-800 rounded-xl p-3 text-white focus:border-purple-500 outline-none" placeholder="Title" value={newVideo.title} onChange={(e) => setNewVideo({...newVideo, title: e.target.value})} />
              <textarea rows={3} className="w-full bg-black border border-gray-800 rounded-xl p-3 text-white focus:border-purple-500 outline-none resize-none" placeholder="Description" value={newVideo.desc} onChange={(e) => setNewVideo({...newVideo, desc: e.target.value})} />
              <button onClick={handleUpload} disabled={!newVideo.title || !selectedFile} className="w-full bg-purple-600 hover:bg-purple-700 disabled:opacity-30 text-white font-bold py-4 rounded-xl mt-4 active:scale-[0.98]">Post Now</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
