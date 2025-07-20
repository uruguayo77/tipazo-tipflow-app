export type WantedPerson = {
  id: string;
  created_at: string;
  user_id: string;
  name: string;
  age?: number;
  description: string;
  last_seen_location?: string;
  last_seen_date?: string;
  contact_info?: string;
  status: 'active' | 'caught' | 'inactive';
  image_url?: string;
  images?: string[];
  latitude?: number;
  longitude?: number;
};
