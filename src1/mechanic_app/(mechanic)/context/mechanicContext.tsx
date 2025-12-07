import React, {
  createContext,
  ReactNode,
  useContext,
  useEffect,
  useState,
} from 'react';
import {
  mechanicService,
  MechanicProfile,
  MechanicRequest,
  CurrentJob,
  Review,
  JobStatus,
} from '../services/mechanicService';
import { EarningsBreakdown } from '../utils/calculateEarnings';
import {
  findMechanicByEmail,
  updateMechanicProfile as updateMechanicProfileRemote,
  getMechanicReviews as getMechanicReviewsRemote,
  getMechanicEarnings as getMechanicEarningsRemote,
} from '../../../utils/supabaseRest';

interface MechanicState {
  mechanic?: MechanicProfile;
  isAuthenticated: boolean;
  loading: boolean;
  requests: {
    pending: MechanicRequest[];
    accepted: MechanicRequest[];
    completed: MechanicRequest[];
  };
  currentJob?: CurrentJob;
  earnings?: EarningsBreakdown;
  reviews: Review[];
}

interface MechanicContextValue extends MechanicState {
  authenticateMechanic: (email: string, password: string) => Promise<void>;
  logout: () => void;
  updateProfile: (updates: Partial<MechanicProfile>) => Promise<void>;
  fetchRequests: () => Promise<void>;
  acceptRequest: (id: string) => Promise<void>;
  declineRequest: (id: string) => Promise<void>;
  startJob: (id: string) => Promise<void>;
  updateJobStatus: (status: JobStatus) => void;
  endJob: () => Promise<void>;
  fetchEarnings: () => Promise<void>;
  fetchReviews: () => Promise<void>;
}

const MechanicContext = createContext<MechanicContextValue | undefined>(
  undefined,
);

export const MechanicProvider = ({ children }: { children: ReactNode }) => {
  const [state, setState] = useState<MechanicState>({
    mechanic: undefined,
    isAuthenticated: false,
    loading: false,
    requests: {
      pending: [],
      accepted: [],
      completed: [],
    },
    currentJob: undefined,
    earnings: undefined,
    reviews: [],
  });

  useEffect(() => {
    mechanicService.getMechanicProfile().then((profile) => {
      setState((prev) => ({ ...prev, mechanic: profile }));
    });
  }, []);

  const authenticateMechanic = async (email: string, password: string) => {
    setState((prev) => ({ ...prev, loading: true }));

    try {
      const rows = await findMechanicByEmail(email);
      if (!rows || rows.length === 0) {
        setState((prev) => ({ ...prev, loading: false }));
        throw new Error('MECH_NO_ACCOUNT');
      }

      const row = rows[0];

      if (!row.password || row.password !== password) {
        setState((prev) => ({ ...prev, loading: false }));
        throw new Error('MECH_INVALID_CREDENTIALS');
      }
      const profile: MechanicProfile = {
        id: row.id ?? 'mech-1',
        name: row.full_name || row.name || '',
        email: row.email || email,
        phone: row.phone || '',
        skills: row.specialty
          ? String(row.specialty)
              .split(',')
              .map((s: string) => s.trim())
              .filter(Boolean)
          : [],
        certifications: row.experience || '',
        avatarUrl: row.avatar_url || undefined,
        // Use is_online from database (falls back to availability for backwards compatibility)
        availability: row.is_online ?? row.availability ?? false,
        rating: row.rating ?? 0,
        totalJobs: row.total_jobs ?? 0,
      };

      setState((prev) => ({
        ...prev,
        mechanic: profile,
        isAuthenticated: true,
        loading: false,
      }));
    } catch (error: any) {
      if (error?.message === 'MECH_NO_ACCOUNT') {
        throw error;
      }
      setState((prev) => ({ ...prev, loading: false }));
      throw new Error('MECH_LOGIN_FAILED');
    }
  };

  const logout = () => {
    setState((prev) => ({
      ...prev,
      isAuthenticated: false,
      currentJob: undefined,
    }));
  };

  const updateProfile = async (updates: Partial<MechanicProfile>) => {
    setState((prev) => {
      if (!prev.mechanic) return prev;
      const merged: MechanicProfile = { ...prev.mechanic, ...updates };
      return { ...prev, mechanic: merged };
    });

    // Persist to mock service (keeps local dev behavior consistent)
    void mechanicService.updateMechanicProfile(updates);

    // Also try to sync to Supabase if we know the mechanic's email
    const email = state.mechanic?.email;
    if (email) {
      // Build the update object, mapping local fields to database columns
      const dbUpdates: Record<string, any> = {};
      
      if (updates.name !== undefined) dbUpdates.full_name = updates.name;
      if (updates.phone !== undefined) dbUpdates.phone = updates.phone;
      if (updates.availability !== undefined) dbUpdates.is_online = updates.availability;
      if (updates.skills !== undefined) dbUpdates.specialty = updates.skills.join(', ');
      if (updates.certifications !== undefined) dbUpdates.experience = updates.certifications;
      if (updates.avatarUrl !== undefined) dbUpdates.avatar_url = updates.avatarUrl;
      if (updates.rating !== undefined) dbUpdates.rating = updates.rating;
      if (updates.totalJobs !== undefined) dbUpdates.total_jobs = updates.totalJobs;

      if (Object.keys(dbUpdates).length > 0) {
        void updateMechanicProfileRemote(email, dbUpdates);
      }
    }
  };

  const fetchRequests = async () => {
    setState((prev) => ({ ...prev, loading: true }));
    const data = await mechanicService.getMechanicRequests();
    setState((prev) => ({
      ...prev,
      requests: {
        pending: data.filter((r) => r.status === 'pending'),
        accepted: data.filter((r) => r.status === 'accepted'),
        completed: data.filter((r) => r.status === 'completed'),
      },
      loading: false,
    }));
  };

  const acceptRequest = async (id: string) => {
    await mechanicService.acceptRequest(id);
    await fetchRequests();
  };

  const declineRequest = async (id: string) => {
    await mechanicService.declineRequest(id);
    await fetchRequests();
  };

  const startJob = async (id: string) => {
    const job = await mechanicService.getJobDetails(id);
    if (!job) return;
    setState((prev) => ({ ...prev, currentJob: job }));
  };

  const updateJobStatus = (status: JobStatus) => {
    setState((prev) => {
      if (!prev.currentJob) return prev;
      return {
        ...prev,
        currentJob: {
          ...prev.currentJob,
          status,
        },
      };
    });
  };

  const endJob = async () => {
    if (!state.currentJob) return;
    await mechanicService.completeJob(state.currentJob.id);
    setState((prev) => ({ ...prev, currentJob: undefined }));
    await fetchRequests();
    await fetchEarnings();
  };

  const fetchEarnings = async () => {
    setState((prev) => ({ ...prev, loading: true }));
    
    // Try to fetch from Supabase if mechanic is logged in
    const email = state.mechanic?.email;
    if (email) {
      try {
        const remoteEarnings = await getMechanicEarningsRemote(email);
        // Transform Supabase earnings data into EarningsBreakdown format
        // Even if empty, we still want to show the breakdown with zeros
        const breakdown = calculateEarningsBreakdown(remoteEarnings || []);
        setState((prev) => ({ ...prev, earnings: breakdown, loading: false }));
        return;
      } catch (error) {
        console.warn('Failed to fetch earnings from Supabase', error);
        // Continue to fallback
      }
    }
    
    // Fallback to mock service
    try {
      const data = await mechanicService.getEarnings();
      setState((prev) => ({ ...prev, earnings: data, loading: false }));
    } catch (error) {
      console.warn('Failed to fetch earnings from mock service', error);
      // Set empty earnings if both fail
      setState((prev) => ({
        ...prev,
        earnings: {
          daily: [],
          weekly: [],
          monthly: [],
          total: 0,
          jobsCompleted: 0,
          averageRating: 0,
        },
        loading: false,
      }));
    }
  };

  // Calculate earnings breakdown from Supabase earnings records
  const calculateEarningsBreakdown = (earnings: any[]): EarningsBreakdown => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    
    // Initialize arrays
    const daily: number[] = Array(7).fill(0); // Last 7 days
    const weekly: number[] = Array(4).fill(0); // Last 4 weeks
    const monthly: number[] = Array(12).fill(0); // Last 12 months
    
    let total = 0;
    const jobsCompleted = earnings.length;
    
    // Process each earning record
    earnings.forEach((earning) => {
      const amount = parseFloat(earning.amount || 0);
      if (isNaN(amount) || amount <= 0) return; // Skip invalid amounts
      
      total += amount;
      
      // Parse date - handle different formats
      let earningDate: Date;
      try {
        const dateStr = earning.created_at || earning.createdAt;
        if (dateStr) {
          earningDate = new Date(dateStr);
          // Check if date is valid
          if (isNaN(earningDate.getTime())) {
            earningDate = now;
          }
        } else {
          earningDate = now;
        }
      } catch {
        earningDate = now;
      }
      
      const earningDay = new Date(earningDate.getFullYear(), earningDate.getMonth(), earningDate.getDate());
      
      // Calculate days ago
      const daysAgo = Math.floor((today.getTime() - earningDay.getTime()) / (1000 * 60 * 60 * 24));
      
      // Daily breakdown (last 7 days)
      if (daysAgo >= 0 && daysAgo < 7) {
        daily[6 - daysAgo] += amount;
      }
      
      // Weekly breakdown (last 4 weeks)
      const weeksAgo = Math.floor(daysAgo / 7);
      if (weeksAgo >= 0 && weeksAgo < 4) {
        weekly[3 - weeksAgo] += amount;
      }
      
      // Monthly breakdown (last 12 months)
      const monthsAgo = (now.getFullYear() - earningDate.getFullYear()) * 12 + 
                        (now.getMonth() - earningDate.getMonth());
      if (monthsAgo >= 0 && monthsAgo < 12) {
        monthly[11 - monthsAgo] += amount;
      }
    });
    
    // Get average rating from mechanic profile
    const averageRating = state.mechanic?.rating || 0;
    
    return {
      daily,
      weekly,
      monthly,
      total,
      jobsCompleted,
      averageRating,
    };
  };

  const fetchReviews = async () => {
    // Try to fetch from Supabase if mechanic is logged in
    const email = state.mechanic?.email;
    if (email) {
      try {
        const remoteReviews = await getMechanicReviewsRemote(email);
        if (remoteReviews && remoteReviews.length > 0) {
          const mappedReviews: Review[] = remoteReviews.map((r: any) => ({
            id: r.id || `rev-${Date.now()}-${Math.random()}`,
            customerName: r.customer_name || 'Customer',
            rating: r.rating || 0,
            comment: r.comment || '',
            createdAt: r.created_at || new Date().toISOString(),
          }));
          setState((prev) => ({ ...prev, reviews: mappedReviews }));
          return;
        }
      } catch (error) {
        console.warn('Failed to fetch reviews from Supabase', error);
      }
    }
    
    // Fallback to mock service
    const data = await mechanicService.getReviews();
    setState((prev) => ({ ...prev, reviews: data }));
  };

  const value: MechanicContextValue = {
    ...state,
    authenticateMechanic,
    logout,
    updateProfile,
    fetchRequests,
    acceptRequest,
    declineRequest,
    startJob,
    updateJobStatus,
    endJob,
    fetchEarnings,
    fetchReviews,
  };

  return (
    <MechanicContext.Provider value={value}>
      {children}
    </MechanicContext.Provider>
  );
};

export const useMechanic = (): MechanicContextValue => {
  const ctx = useContext(MechanicContext);
  if (!ctx) {
    throw new Error('useMechanic must be used within MechanicProvider');
  }
  return ctx;
};



