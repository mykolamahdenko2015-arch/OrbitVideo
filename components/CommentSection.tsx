
import React, { useState } from 'react';
import { X, Send, Heart } from 'lucide-react';
import { Comment, User } from '../types';

interface CommentSectionProps {
  videoId: string;
  comments: Comment[];
  onAddComment: (text: string) => void;
  onLikeComment: (commentId: string) => void;
  onClose: () => void;
  currentUser: User | null;
}

const CommentSection: React.FC<CommentSectionProps> = ({ videoId, comments, onAddComment, onLikeComment, onClose, currentUser }) => {
  const [newComment, setNewComment] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    onAddComment(newComment);
    setNewComment('');
  };

  return (
    <div className="absolute inset-x-0 bottom-0 h-[70%] bg-gray-900 rounded-t-3xl z-[60] flex flex-col animate-in slide-in-from-bottom duration-300">
      <div className="flex items-center justify-between p-4 border-b border-gray-800">
        <span className="text-sm font-bold text-gray-400 uppercase tracking-widest">
          {comments.length} Comments
        </span>
        <button onClick={onClose} className="p-1 hover:bg-gray-800 rounded-full transition-colors">
          <X className="w-6 h-6" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {comments.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-gray-500 opacity-50">
            <p className="text-sm">Be the first to comment!</p>
          </div>
        ) : (
          comments.map((comment) => (
            <div key={comment.id} className="flex gap-3 group">
              <img src={comment.avatarUrl} alt={comment.username} className="w-8 h-8 rounded-full flex-shrink-0" />
              <div className="flex-1 flex flex-col">
                <span className="text-xs font-bold text-gray-400">@{comment.username}</span>
                <p className="text-sm text-white">{comment.text}</p>
                <span className="text-[10px] text-gray-600 mt-1">{new Date(comment.createdAt).toLocaleDateString()}</span>
              </div>
              <button 
                onClick={() => onLikeComment(comment.id)}
                className="flex flex-col items-center mt-1"
              >
                <Heart className={`w-4 h-4 transition-colors ${comment.isLiked ? 'fill-red-500 text-red-500' : 'text-gray-600 hover:text-gray-400'}`} />
                <span className="text-[10px] text-gray-600 mt-0.5">{comment.likes || 0}</span>
              </button>
            </div>
          ))
        )}
      </div>

      <form onSubmit={handleSubmit} className="p-4 border-t border-gray-800 flex gap-2 safe-area-bottom">
        <input
          type="text"
          placeholder={currentUser ? "Add comment..." : "Sign in to comment"}
          disabled={!currentUser}
          className="flex-1 bg-gray-800 rounded-full px-4 py-2 text-sm text-white focus:outline-none focus:ring-1 focus:ring-purple-500 disabled:opacity-50"
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
        />
        <button
          type="submit"
          disabled={!currentUser || !newComment.trim()}
          className="bg-purple-600 p-2 rounded-full disabled:opacity-50 text-white"
        >
          <Send className="w-5 h-5" />
        </button>
      </form>
    </div>
  );
};

export default CommentSection;
