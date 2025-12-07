import { Coordinates } from '../utils/distanceCalculator';
import { EarningsBreakdown, mockEarningsBreakdown } from '../utils/calculateEarnings';

export interface MechanicProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  skills: string[];
  certifications: string;
  avatarUrl?: string;
  availability: boolean;
  rating: number;
  totalJobs: number;
}

export type JobStatus =
  | 'pending'
  | 'accepted'
  | 'on_the_way'
  | 'arrived'
  | 'repairing'
  | 'completed';

export interface MechanicRequest {
  id: string;
  customerName: string;
  serviceType: string;
  notes?: string;
  createdAt: string;
  customerLocation: Coordinates;
  distanceKm: number;
  status: 'pending' | 'accepted' | 'completed';
}

export interface CurrentJob {
  id: string;
  customerName: string;
  serviceType: string;
  customerLocation: Coordinates;
  status: JobStatus;
  startedAt: string;
  notes?: string;
}

export interface Review {
  id: string;
  customerName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

// Initial mechanic profile; kept empty so it can be filled by real data.
const mechanicProfile: MechanicProfile = {
  id: 'mech-1',
  name: '',
  email: '',
  phone: '',
  skills: [],
  certifications: '',
  availability: false,
  rating: 0,
  totalJobs: 0,
};

const baseLocation: Coordinates = {
  latitude: 0,
  longitude: 0,
};

const mockRequests: MechanicRequest[] = [];

const mockReviews: Review[] = [];

export const mechanicService = {
  getMechanicProfile: async (): Promise<MechanicProfile> => {
    return new Promise((resolve) => {
      setTimeout(() => resolve(mechanicProfile), 400);
    });
  },

  updateMechanicProfile: async (
    updates: Partial<MechanicProfile>,
  ): Promise<MechanicProfile> => {
    Object.assign(mechanicProfile, updates);
    return new Promise((resolve) => {
      setTimeout(() => resolve(mechanicProfile), 400);
    });
  },

  getMechanicRequests: async (): Promise<MechanicRequest[]> => {
    return new Promise((resolve) => {
      setTimeout(() => resolve([...mockRequests]), 400);
    });
  },

  acceptRequest: async (id: string): Promise<MechanicRequest | undefined> => {
    const req = mockRequests.find((r) => r.id === id);
    if (req) {
      req.status = 'accepted';
    }
    return new Promise((resolve) => {
      setTimeout(() => resolve(req), 400);
    });
  },

  declineRequest: async (id: string): Promise<void> => {
    const index = mockRequests.findIndex((r) => r.id === id);
    if (index !== -1) {
      mockRequests.splice(index, 1);
    }
    return new Promise((resolve) => {
      setTimeout(() => resolve(), 300);
    });
  },

  getJobDetails: async (id: string): Promise<CurrentJob | undefined> => {
    const req = mockRequests.find((r) => r.id === id);
    if (!req) return undefined;
    const job: CurrentJob = {
      id: req.id,
      customerName: req.customerName,
      serviceType: req.serviceType,
      customerLocation: req.customerLocation,
      status: 'accepted',
      startedAt: new Date().toISOString(),
      notes: req.notes,
    };
    return new Promise((resolve) => {
      setTimeout(() => resolve(job), 400);
    });
  },

  completeJob: async (id: string): Promise<void> => {
    const req = mockRequests.find((r) => r.id === id);
    if (req) {
      req.status = 'completed';
    }
    return new Promise((resolve) => {
      setTimeout(() => resolve(), 300);
    });
  },

  getEarnings: async (): Promise<EarningsBreakdown> => {
    return new Promise((resolve) => {
      setTimeout(() => resolve(mockEarningsBreakdown), 400);
    });
  },

  getReviews: async (): Promise<Review[]> => {
    return new Promise((resolve) => {
      setTimeout(() => resolve([...mockReviews]), 400);
    });
  },

  getBaseLocation: async (): Promise<Coordinates> => {
    return new Promise((resolve) => {
      setTimeout(() => resolve(baseLocation), 200);
    });
  },
};



