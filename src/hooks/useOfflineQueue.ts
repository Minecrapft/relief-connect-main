import { useState, useEffect, useCallback } from 'react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';

const DB_NAME = 'QReliefOfflineDB';
const DB_VERSION = 1;
const STORE_NAME = 'distributions';

interface OfflineDistribution {
  id: string;
  event_id: string;
  beneficiary_id: string;
  staff_id: string;
  notes?: string;
  created_at: string;
  synced: boolean;
  retry_count: number;
}

export function useOfflineQueue() {
  const [pendingCount, setPendingCount] = useState(0);
  const [isSyncing, setIsSyncing] = useState(false);
  const [db, setDb] = useState<IDBDatabase | null>(null);

  // Initialize IndexedDB
  useEffect(() => {
    const initDB = async () => {
      return new Promise<IDBDatabase>((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION);

        request.onerror = () => reject(request.error);
        request.onsuccess = () => resolve(request.result);

        request.onupgradeneeded = (event) => {
          const database = (event.target as IDBOpenDBRequest).result;
          if (!database.objectStoreNames.contains(STORE_NAME)) {
            const store = database.createObjectStore(STORE_NAME, { keyPath: 'id' });
            store.createIndex('synced', 'synced', { unique: false });
            store.createIndex('created_at', 'created_at', { unique: false });
          }
        };
      });
    };

    initDB().then((database) => {
      setDb(database);
      updatePendingCount(database);
    }).catch((err) => {
      console.error('Failed to open IndexedDB:', err);
    });
  }, []);

  // Update pending count
  const updatePendingCount = useCallback(async (database: IDBDatabase) => {
    const transaction = database.transaction(STORE_NAME, 'readonly');
    const store = transaction.objectStore(STORE_NAME);
    const index = store.index('synced');
    const request = index.count(IDBKeyRange.only(0));

    request.onsuccess = () => {
      setPendingCount(request.result);
    };
  }, []);

  // Add distribution to offline queue
  const queueDistribution = useCallback(async (distribution: Omit<OfflineDistribution, 'id' | 'created_at' | 'synced' | 'retry_count'>) => {
    if (!db) {
      toast.error('Offline storage not available');
      return null;
    }

    const offlineDist: OfflineDistribution = {
      ...distribution,
      id: crypto.randomUUID(),
      created_at: new Date().toISOString(),
      synced: false,
      retry_count: 0,
    };

    return new Promise<OfflineDistribution>((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.add(offlineDist);

      request.onsuccess = () => {
        updatePendingCount(db);
        toast.success('Saved offline. Will sync when online.');
        resolve(offlineDist);
      };
      request.onerror = () => reject(request.error);
    });
  }, [db, updatePendingCount]);

  // Check for duplicate (conflict detection)
  const checkDuplicate = useCallback(async (eventId: string, beneficiaryId: string): Promise<boolean> => {
    // Check online database for existing distribution
    const { data, error } = await supabase
      .from('distributions')
      .select('id')
      .eq('event_id', eventId)
      .eq('beneficiary_id', beneficiaryId)
      .maybeSingle();

    if (error) {
      console.error('Error checking for duplicate:', error);
      return false;
    }

    return !!data;
  }, []);

  // Sync pending distributions
  const syncPending = useCallback(async () => {
    if (!db || isSyncing) return;

    setIsSyncing(true);
    const synced: string[] = [];
    const failed: string[] = [];

    try {
      const transaction = db.transaction(STORE_NAME, 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      const index = store.index('synced');
      const request = index.getAll(IDBKeyRange.only(0));

      const pending: OfflineDistribution[] = await new Promise((resolve, reject) => {
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });

      for (const dist of pending) {
        try {
          // Check for duplicates before syncing
          const isDuplicate = await checkDuplicate(dist.event_id, dist.beneficiary_id);
          if (isDuplicate) {
            // Mark as synced since it already exists
            await markAsSynced(dist.id);
            synced.push(dist.id);
            continue;
          }

          // Attempt to sync to Supabase
          const { error } = await supabase
            .from('distributions')
            .insert({
              event_id: dist.event_id,
              beneficiary_id: dist.beneficiary_id,
              staff_id: dist.staff_id,
              notes: dist.notes,
            });

          if (error) {
            if (dist.retry_count >= 3) {
              failed.push(dist.id);
              toast.error(`Failed to sync distribution after 3 attempts`);
            } else {
              await incrementRetry(dist.id);
            }
          } else {
            await markAsSynced(dist.id);
            synced.push(dist.id);
          }
        } catch (err) {
          console.error('Sync error for distribution:', dist.id, err);
          if (dist.retry_count >= 3) {
            failed.push(dist.id);
          } else {
            await incrementRetry(dist.id);
          }
        }
      }

      updatePendingCount(db);

      if (synced.length > 0) {
        toast.success(`Synced ${synced.length} distribution(s)`);
      }
      if (failed.length > 0) {
        toast.error(`${failed.length} distribution(s) failed to sync`);
      }
    } catch (err) {
      console.error('Sync error:', err);
      toast.error('Sync failed. Will retry later.');
    } finally {
      setIsSyncing(false);
    }
  }, [db, isSyncing, checkDuplicate, updatePendingCount]);

  // Mark distribution as synced
  const markAsSynced = async (id: string) => {
    if (!db) return;

    const transaction = db.transaction(STORE_NAME, 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.get(id);

    return new Promise<void>((resolve, reject) => {
      request.onsuccess = () => {
        const data = request.result;
        if (data) {
          data.synced = true;
          store.put(data);
        }
        resolve();
      };
      request.onerror = () => reject(request.error);
    });
  };

  // Increment retry count
  const incrementRetry = async (id: string) => {
    if (!db) return;

    const transaction = db.transaction(STORE_NAME, 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.get(id);

    return new Promise<void>((resolve, reject) => {
      request.onsuccess = () => {
        const data = request.result;
        if (data) {
          data.retry_count = (data.retry_count || 0) + 1;
          store.put(data);
        }
        resolve();
      };
      request.onerror = () => reject(request.error);
    });
  };

  // Get all pending distributions
  const getPendingDistributions = useCallback(async (): Promise<OfflineDistribution[]> => {
    if (!db) return [];

    const transaction = db.transaction(STORE_NAME, 'readonly');
    const store = transaction.objectStore(STORE_NAME);
    const index = store.index('synced');
    const request = index.getAll(IDBKeyRange.only(0));

    return new Promise((resolve, reject) => {
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }, [db]);

  // Listen for online/offline events
  useEffect(() => {
    const handleOnline = () => {
      toast.info('Back online. Syncing...');
      syncPending();
    };

    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, [syncPending]);

  return {
    pendingCount,
    isSyncing,
    queueDistribution,
    syncPending,
    checkDuplicate,
    getPendingDistributions,
  };
}
