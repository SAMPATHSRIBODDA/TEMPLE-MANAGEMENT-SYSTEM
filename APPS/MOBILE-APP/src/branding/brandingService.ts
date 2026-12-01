import { API_BASE_URL } from '../config/api';

export interface TempleBranding {
  id: string;
  name: string;
  description: string;
  logo: string;
  splashScreen: string;
  homeBanner: string;
  images: string[];
  primaryColor: string;
  secondaryColor: string;
  contact: {
    phone: string;
    email: string;
    address: string;
  };
  social: {
    facebook?: string;
    instagram?: string;
    twitter?: string;
    website?: string;
  };
}

export const defaultBranding: TempleBranding = {
  id: 'tirtha-default',
  name: 'TIRTHA Temple',
  description: 'Sacred temple portal',
  logo: '',
  splashScreen: '',
  homeBanner: '',
  images: [],
  primaryColor: '#652D27',
  secondaryColor: '#C69A45',
  contact: {
    phone: '',
    email: '',
    address: '',
  },
  social: {},
};

const formatAddress = (addr: any): string => {
  if (!addr) return '';
  if (typeof addr === 'string') return addr;
  return [addr.street, addr.city, addr.state, addr.country].filter(Boolean).join(', ');
};

const mapTempleDocToBranding = (doc: any): TempleBranding => ({
  id: doc?._id || 'tirtha-default',
  name: doc?.name || 'TIRTHA Temple',
  description: doc?.description || (doc?.taxId ? `Temple Reg: ${doc.taxId}` : 'Sacred temple portal'),
  logo: doc?.profileImage || '',
  splashScreen: doc?.profileImage || '',
  homeBanner: doc?.profileImage || '',
  images: doc?.profileImage ? [doc.profileImage] : [],
  primaryColor: '#652D27',
  secondaryColor: '#C69A45',
  contact: {
    phone: doc?.phone || '',
    email: doc?.email || '',
    address: formatAddress(doc?.address),
  },
  social: {
    website: doc?.domain ? `https://${doc.domain}` : undefined,
  },
});

export const fetchTemplesList = async (): Promise<TempleBranding[]> => {
  try {
    const res = await fetch(`${API_BASE_URL}/temples/public`);
    const json = await res.json();
    if (json?.success && Array.isArray(json?.data) && json.data.length > 0) {
      return json.data.map(mapTempleDocToBranding);
    }
    // Fallback to core-data if public list is empty
    const fallbackRes = await fetch(`${API_BASE_URL}/temple/core-data`);
    const fallbackJson = await fallbackRes.json();
    if (fallbackJson?.success && fallbackJson?.data) {
      return [mapTempleDocToBranding(fallbackJson.data)];
    }
    return [];
  } catch {
    return [];
  }
};

export const fetchTempleBranding = async (id: string): Promise<TempleBranding> => {
  try {
    if (id && id !== 'tirtha-default') {
      const res = await fetch(`${API_BASE_URL}/temple/core-data?templeId=${encodeURIComponent(id)}`);
      const json = await res.json();
      if (json?.success && json?.data) {
        return mapTempleDocToBranding(json.data);
      }
    }
    const list = await fetchTemplesList();
    const found = list.find((t) => t.id === id);
    return found || list[0] || defaultBranding;
  } catch {
    return defaultBranding;
  }
};
