import firebase from 'firebase/app';
import { firestore, timestamp } from './firebase';
import { AuthService } from './authService';

export type NotificationType =
  | 'exchange_request'
  | 'exchange_rejected'
  | 'exchange_cancelled'
  | 'exchange_accepted'
  | 'exchange_completed'
  | 'system';

export interface AppNotification {
  id?: string;
  userId: string;
  title: string;
  body: string;
  type: NotificationType;
  data?: any;
  read: boolean;
  createdAt: Date;
}

export class NotificationService {
  private static readonly COLLECTION = 'notifications';

  // Create a notification for a specific user
  static async add(params: {
    toUserId: string;
    type: NotificationType;
    title: string;
    body: string;
    data?: any;
  }): Promise<{ success: boolean; id?: string; error?: string }> {
    try {
      const now = new Date();
      const doc = {
        userId: params.toUserId,
        type: params.type,
        title: params.title,
        body: params.body,
        data: params.data || null,
        read: false,
        createdAt: timestamp.fromDate(now),
      } as any;
      const ref = await firestore.collection(this.COLLECTION).add(doc);
      return { success: true, id: ref.id };
    } catch (e) {
      console.error('❌ NotificationService.add error', e);
      return { success: false, error: 'Erreur création notification' };
    }
  }

  // Subscribe to current user's notifications (most recent first)
  static subscribeForCurrentUser(
    callback: (notifications: AppNotification[]) => void
  ): () => void {
    const user = AuthService.getCurrentUser();
    if (!user) {
      callback([]);
      return () => {};
    }
    let unsub: (() => void) | null = null;
    try {
      // Use a simple where without orderBy to avoid composite index requirement; sort locally
      const ref = firestore
        .collection(this.COLLECTION)
        .where('userId', '==', user.uid);
      unsub = ref.onSnapshot({
        next: (snap) => {
          const list = snap.docs
            .map((d) => this.mapDoc(d))
            .sort((a, b) => (b.createdAt?.getTime?.() || 0) - (a.createdAt?.getTime?.() || 0));
          callback(list);
        },
        error: (err: any) => {
          if (err?.code === 'permission-denied') {
            console.warn('⚠️ NotificationService.subscribeForCurrentUser permission denied');
          } else {
            console.warn('⚠️ NotificationService.subscribeForCurrentUser error', err);
          }
          callback([]);
          try { if (unsub) unsub(); } catch {}
          unsub = null;
        },
      });
    } catch (e) {
      console.warn('⚠️ NotificationService.subscribeForCurrentUser exception', e);
      callback([]);
    }
    return () => { try { if (unsub) unsub(); } catch {} };
  }

  static subscribeUnreadCount(callback: (count: number) => void): () => void {
    // Derive unread count from the main list subscription to avoid composite index
    return this.subscribeForCurrentUser((list) => {
      try {
        const count = list.reduce((acc, n) => acc + (n.read ? 0 : 1), 0);
        callback(count);
      } catch (e) {
        callback(0);
      }
    });
  }

  static async markAsRead(id: string): Promise<{ success: boolean; error?: string }> {
    try {
      await firestore.collection(this.COLLECTION).doc(id).update({ read: true });
      return { success: true };
    } catch (e) {
      console.warn('⚠️ NotificationService.markAsRead error', e);
      return { success: false, error: 'Erreur MAJ lecture' };
    }
  }

  static async markAllAsRead(): Promise<{ success: boolean; error?: string }> {
    try {
      const user = AuthService.getCurrentUser();
      if (!user) return { success: false, error: 'Utilisateur non connecté' };
      try {
        // Prefer a filtered get (faster if index exists)
        const snap = await firestore
          .collection(this.COLLECTION)
          .where('userId', '==', user.uid)
          .where('read', '==', false)
          .get();
        const batch = firestore.batch();
        snap.docs.forEach((d) => batch.update(d.ref, { read: true }));
        if (!snap.empty) await batch.commit();
        return { success: true };
      } catch (inner) {
        // Fallback without composite index: fetch all user's notifications then filter client-side
        console.warn('⚠️ NotificationService.markAllAsRead fallback path', inner);
        const snapAll = await firestore
          .collection(this.COLLECTION)
          .where('userId', '==', user.uid)
          .get();
        const batch2 = firestore.batch();
        let any = false;
        snapAll.docs.forEach((d) => {
          const data: any = d.data();
          if (!data.read) { any = true; batch2.update(d.ref, { read: true }); }
        });
        if (any) await batch2.commit();
        return { success: true };
      }
    } catch (e) {
      console.warn('⚠️ NotificationService.markAllAsRead error', e);
      return { success: false, error: 'Erreur MAJ lecture' };
    }
  }

  private static mapDoc(doc: firebase.firestore.DocumentSnapshot): AppNotification {
    const data: any = doc.data() || {};
    return {
      id: doc.id,
      userId: data.userId,
      title: data.title || '',
      body: data.body || '',
      type: data.type || 'system',
      data: data.data || null,
      read: !!data.read,
      createdAt: data.createdAt?.toDate ? data.createdAt.toDate() : new Date(),
    };
  }
}

// Removed default export to avoid duplicate export issues with tooling
