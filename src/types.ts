export interface User {
  id: string;
  username: string;
  credits: number;
  subscription_tier: 'free' | 'basic' | 'pro';
  created_at: string;
}

export interface Wallpaper {
  id: string;
  user_id: string;
  username?: string;
  prompt: string;
  image_data: string;
  device_type: string;
  is_public: number;
  likes_count: number;
  created_at: string;
}

export const DEVICE_TYPES = [
  { id: 'iphone', name: 'iPhone', ratio: '9:16' },
  { id: 'android', name: 'Android', ratio: '9:16' },
  { id: 'watch', name: 'Smart Watch', ratio: '1:1' },
  { id: 'pc', name: 'PC / Desktop', ratio: '16:9' },
  { id: 'laptop', name: 'Laptop', ratio: '16:9' },
  { id: 'tv', name: 'TV', ratio: '16:9' },
  { id: 'tablet', name: 'Tablet', ratio: '4:3' },
];
