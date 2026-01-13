
import React, { useState, useRef, useEffect } from 'react';
import { Heart, MessageCircle, Share2, Plus, Check } from 'lucide-react';
import { Video } from '../types';

interface VideoPlayerProps {
  video: Video;
  onLike: (id: string) => void;
  onCommentClick: (id: string) => void;
  onProfileClick: (username: string) => void;
  isActive: boolean;
  commentCount: number;
}

const VideoPlayer: React.FC<VideoPlayerProps> = ({ video, onLike, onCommentClick, onProfileClick, isActive, commentCount }) => {
  const [playing, setPlaying] = useState(false);
  const [copied, setCopied] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (videoRef.current) {
      if (isActive) {
        // Attempting to play with sound. 
        // Note: Some browsers may require a user gesture before allowing autoplay with sound.
        videoRef.current.play().catch((err) => {
          console.warn("Autoplay with sound was blocked by the browser. Interaction required.", err);
        });
        setPlaying(true);
      } else {
        videoRef.current.pause();
        setPlaying(false);
      }
    }
  }, [isActive]);

  const togglePlay = () => {
    if (videoRef.current) {
      if (playing) {
        videoRef.current.pause();
      } else {
        videoRef.current.play();
      }
      setPlaying(!playing);
    }
  };

  const handleShare = (e: React.MouseEvent) => {
    e.stopPropagation();
    const url = window.location.href + '?video=' + video.id;
    navigator.clipboard.writeText(url).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <div className="relative h-full w-full bg-black snap-start flex items-center justify-center overflow-hidden">
      <video
        ref={videoRef}
        src={video.videoUrl}
        className="h-full w-full object-cover max-w-md cursor-pointer"
        loop
        muted={false} // Always play with sound
        playsInline
        onClick={togglePlay}
      />
      
      {/* Side Actions */}
      <div className="absolute right-4 bottom-24 flex flex-col items-center gap-6 z-10">
        <div className="flex flex-col items-center">
          <button onClick={() => onProfileClick(video.username)} className="relative mb-2">
            <img 
              src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${video.username}`} 
              alt={video.username} 
              className="w-12 h-12 rounded-full border-2 border-white bg-gray-800"
            />
            <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 bg-red-500 rounded-full p-0.5">
              <Plus className="w-3 h-3 text-white" />
            </div>
          </button>
        </div>

        <button 
          onClick={(e) => { e.stopPropagation(); onLike(video.id); }}
          className="flex flex-col items-center group"
        >
          <div className="bg-black/40 p-2 rounded-full mb-1 group-active:scale-125 transition-transform">
            <Heart className={`w-8 h-8 ${video.isLiked ? 'fill-red-500 text-red-500' : 'text-white'}`} />
          </div>
          <span className="text-white text-xs font-semibold">{video.likes}</span>
        </button>

        <button 
          onClick={(e) => { e.stopPropagation(); onCommentClick(video.id); }}
          className="flex flex-col items-center group"
        >
          <div className="bg-black/40 p-2 rounded-full mb-1">
            <MessageCircle className="w-8 h-8 text-white" />
          </div>
          <span className="text-white text-xs font-semibold">{commentCount}</span>
        </button>

        <button onClick={handleShare} className="flex flex-col items-center group relative">
          <div className="bg-black/40 p-2 rounded-full mb-1">
            {copied ? <Check className="w-8 h-8 text-green-500" /> : <Share2 className="w-8 h-8 text-white" />}
          </div>
          <span className="text-white text-xs font-semibold text-[10px]">{copied ? 'Copied' : 'Share'}</span>
        </button>
      </div>

      {/* Info Overlay */}
      <div className="absolute bottom-6 left-4 right-16 z-10 pointer-events-none">
        <h3 
          className="font-bold text-lg mb-1 pointer-events-auto cursor-pointer inline-block" 
          onClick={() => onProfileClick(video.username)}
        >
          @{video.username}
        </h3>
        <p className="text-sm line-clamp-2 mb-2">{video.title}</p>
        <p className="text-xs text-gray-300 opacity-80">{video.description}</p>
      </div>

      {/* Gradient Bottom */}
      <div className="absolute bottom-0 left-0 w-full h-1/4 bg-gradient-to-t from-black/80 to-transparent pointer-events-none" />
    </div>
  );
};

export default VideoPlayer;
