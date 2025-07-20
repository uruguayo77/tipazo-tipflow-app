export type WantedPersonStatus = 'active' | 'found' | 'inactive';

export interface WantedPerson {
  id: string;
  name: string;
  age?: number;
  description?: string;
  images?: string[];
  image_url?: string; // для обратной совместимости
  last_seen_location?: string;
  last_seen_date?: string;
  contact_info?: string;
  status: WantedPersonStatus;
  user_id: string;
  created_at: string;
  updated_at: string;
}

export interface CreateWantedPersonData {
  name: string;
  age?: number;
  description?: string;
  images?: string[];
  last_seen_location?: string;
  last_seen_date?: string;
  contact_info?: string;
  status?: WantedPersonStatus;
}

export interface UpdateWantedPersonData extends Partial<CreateWantedPersonData> {
  id: string;
} 