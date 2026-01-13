
export interface User {
  id: string;
  username: string;
  nickname: string;
  email: string;
  password?: string; // Added for mock login validation
  avatarUrl: string;
  followersCount: number;
  followingCount: number;
  followingIds: string[]; // List of user IDs this user follows
}

export interface Video {
  id: string;
  userId: string;
  username: string;
  videoUrl: string;
  thumbnailUrl: string;
  title: string;
  description: string;
  likes: number;
  views: number;
  isLiked?: boolean;
  createdAt: string;
}

export interface Comment {
  id: string;
  videoId: string;
  userId: string;
  username: string;
  avatarUrl: string;
  text: string;
  likes: number;
  isLiked?: boolean;
  createdAt: string;
}

export interface AppState {
  currentUser: User | null;
  videos: Video[];
  comments: Record<string, Comment[]>;
}
