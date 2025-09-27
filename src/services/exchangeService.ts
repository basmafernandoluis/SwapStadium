import firebase from 'firebase/app';
import { firestore } from './firebase';
import { AuthService } from './authService';
import { TicketService } from './ticketService';
import { NotificationService } from './notificationService';

// Types d'échange
export type ExchangeRequestStatus = 'pending' | 'accepted' | 'rejected' | 'cancelled' | 'completed';

export interface ExchangeRequest {
	id?: string;
	fromTicketId: string;
	toTicketId: string;
	fromUserId: string;
	toUserId: string;
	// Optionnel: si le destinataire souhaite choisir un billet spécifique du demandeur
	selectedFromTicketId?: string;
	message?: string;
	status: ExchangeRequestStatus;
	createdAt: Date;
	updatedAt: Date;
	// Confirmation bilatérale de finalisation
	fromCompletedConfirmed?: boolean;
	toCompletedConfirmed?: boolean;
	fromContactRequested?: boolean;
	toContactRequested?: boolean;
	fromContactShared?: boolean;
	toContactShared?: boolean;
	fromContact?: { emailMasked?: string; phoneMasked?: string; whatsappMasked?: string } | null;
	toContact?: { emailMasked?: string; phoneMasked?: string; whatsappMasked?: string } | null;
}

export interface ExchangeRequestResult {
	success: boolean;
	request?: ExchangeRequest;
	requests?: ExchangeRequest[];
	error?: string;
	cancelledCount?: number;
}

export class ExchangeService {
	private static readonly COLLECTION = 'exchangeRequests';
    private static warnedIndex = { incoming: false, outgoing: false, between: false };

	// --- REAL-TIME SUBSCRIPTIONS (ajoutés) ---
	// Retourne une fonction d'unsubscribe
	static subscribeIncoming(callback: (requests: ExchangeRequest[]) => void): () => void {
		const currentUser = AuthService.getCurrentUser();
		if (!currentUser) { callback([]); return () => {}; }
		let baseQuery: firebase.firestore.Query = firestore.collection(this.COLLECTION)
			.where('toUserId', '==', currentUser.uid);
		let unsub: (() => void) | null = null;
		const attachOrdered = () => {
			try {
					unsub = baseQuery.orderBy('createdAt', 'desc').onSnapshot({
					next: (snapshot) => {
							// Debug: log snapshot size and first id
							try { console.log('[ExchangeService][incoming] snapshot size =', snapshot.size, 'first =', snapshot.docs[0]?.id); } catch {}
							const reqs = snapshot.docs.map(d => this.mapDoc(d));
						callback(reqs);
					},
					error: (err) => {
						if (err?.message?.includes('index')) {
							if (!this.warnedIndex.incoming) {
								this.warnedIndex.incoming = true;
								console.log('[ExchangeService] Fallback sans index (incoming)');
							}
							if (unsub) { try { unsub(); } catch {} }
							unsub = baseQuery.onSnapshot(snap => {
								const sorted = [...snap.docs].sort((a,b) => {
									const ca = (a.data().createdAt as firebase.firestore.Timestamp)?.toMillis?.() || 0;
									const cb = (b.data().createdAt as firebase.firestore.Timestamp)?.toMillis?.() || 0;
									return cb - ca;
								});
								try { console.log('[ExchangeService][incoming][fallback] size =', snap.size, 'first =', sorted[0]?.id); } catch {}
								callback(sorted.map(d => this.mapDoc(d)));
							});
						} else {
							console.error('❌ ExchangeService.subscribeIncoming - erreur snapshot:', err);
							callback([]);
						}
					}
				});
			} catch(e) {
				console.error('❌ ExchangeService.subscribeIncoming - exception attachement:', e);
				callback([]);
			}
		};
		attachOrdered();
		return () => { if (unsub) unsub(); };
	}

	static subscribeOutgoing(callback: (requests: ExchangeRequest[]) => void): () => void {
		const currentUser = AuthService.getCurrentUser();
		if (!currentUser) { callback([]); return () => {}; }
		let baseQuery: firebase.firestore.Query = firestore.collection(this.COLLECTION)
			.where('fromUserId', '==', currentUser.uid);
		let unsub: (() => void) | null = null;
		const attachOrdered = () => {
			try {
				unsub = baseQuery.orderBy('createdAt', 'desc').onSnapshot({
					next: (snapshot) => {
							try { console.log('[ExchangeService][outgoing] snapshot size =', snapshot.size, 'first =', snapshot.docs[0]?.id); } catch {}
							const reqs = snapshot.docs.map(d => this.mapDoc(d));
						callback(reqs);
					},
					error: (err) => {
						if (err?.message?.includes('index')) {
							if (!this.warnedIndex.outgoing) {
								this.warnedIndex.outgoing = true;
								console.log('[ExchangeService] Fallback sans index (outgoing)');
							}
							if (unsub) { try { unsub(); } catch {} }
								unsub = baseQuery.onSnapshot(snap => {
								const sorted = [...snap.docs].sort((a,b) => {
									const ca = (a.data().createdAt as firebase.firestore.Timestamp)?.toMillis?.() || 0;
									const cb = (b.data().createdAt as firebase.firestore.Timestamp)?.toMillis?.() || 0;
									return cb - ca;
								});
									try { console.log('[ExchangeService][outgoing][fallback] size =', snap.size, 'first =', sorted[0]?.id); } catch {}
									callback(sorted.map(d => this.mapDoc(d)));
							});
						} else {
							console.error('❌ ExchangeService.subscribeOutgoing - erreur snapshot:', err);
							callback([]);
						}
					}
				});
			} catch(e) {
				console.error('❌ ExchangeService.subscribeOutgoing - exception attachement:', e);
				callback([]);
			}
		};
		attachOrdered();
		return () => { if (unsub) unsub(); };
	}

		// S'abonner aux demandes entre deux billets (dans les deux sens) et émettre la plus récente
		static subscribeRequestBetween(
			aTicketId: string,
			bTicketId: string,
			callback: (request: ExchangeRequest | null) => void
		): () => void {
			let latestA: ExchangeRequest | null = null;
			let latestB: ExchangeRequest | null = null;

			const pickAndEmit = () => {
				const pick = (x?: ExchangeRequest | null, y?: ExchangeRequest | null) => {
					if (x && y) {
						const xu = x.updatedAt?.getTime?.() || 0;
						const yu = y.updatedAt?.getTime?.() || 0;
						return xu >= yu ? x : y;
					}
					return x || y || null;
				};
				const chosen = pick(latestA, latestB);
				callback(chosen);
			};

			const baseA = firestore.collection(this.COLLECTION)
				.where('fromTicketId', '==', aTicketId)
				.where('toTicketId', '==', bTicketId);
			const baseB = firestore.collection(this.COLLECTION)
				.where('fromTicketId', '==', bTicketId)
				.where('toTicketId', '==', aTicketId);

			let unsubA: (() => void) | null = null;
			let unsubB: (() => void) | null = null;

			const attach = (
				base: firebase.firestore.Query,
				assign: (req: ExchangeRequest | null) => void,
				label: string
			): (() => void) | null => {
				try {
					return base.orderBy('updatedAt', 'desc').limit(1).onSnapshot({
						next: (snap) => {
							const req = snap.docs.length ? this.mapDoc(snap.docs[0]) : null;
							assign(req);
							pickAndEmit();
						},
						error: (err) => {
							if (err?.message?.includes('index')) {
								if (!this.warnedIndex.between) {
									this.warnedIndex.between = true;
									console.log(`[ExchangeService] Fallback sans index (between: ${label})`);
								}
								const unsub = base.onSnapshot((snap2) => {
									const docs = [...snap2.docs].sort((a,b) => {
										const au = (a.data().updatedAt as firebase.firestore.Timestamp)?.toMillis?.() || 0;
										const bu = (b.data().updatedAt as firebase.firestore.Timestamp)?.toMillis?.() || 0;
										return bu - au;
									});
									const req = docs.length ? this.mapDoc(docs[0]) : null;
									assign(req);
									pickAndEmit();
								});
								return unsub;
							} else {
								console.error('❌ subscribeRequestBetween error', err);
								assign(null);
								pickAndEmit();
							}
						}
					});
				} catch (e) {
					console.error('❌ subscribeRequestBetween attach exception', e);
					assign(null);
					pickAndEmit();
					return null;
				}
			};

			unsubA = attach(baseA, (r) => { latestA = r; }, 'A->B');
			unsubB = attach(baseB, (r) => { latestB = r; }, 'B->A');

			return () => {
				try { if (unsubA) unsubA(); } catch {}
				try { if (unsubB) unsubB(); } catch {}
			};
		}

		// Trouve une demande active (pending/accepted) dans les deux sens
		static async findOpenRequestBetween(aTicketId: string, bTicketId: string): Promise<ExchangeRequestResult> {
			const first = await this.findOpenRequest(aTicketId, bTicketId);
			if (first.success) return first;
			return this.findOpenRequest(bTicketId, aTicketId);
		}

	// Trouver une demande existante entre 2 tickets (dans un état encore actif)
	static async findOpenRequest(fromTicketId: string, toTicketId: string): Promise<ExchangeRequestResult> {
		try {
			const currentUser = AuthService.getCurrentUser();
			if (!currentUser) return { success: false, error: 'Utilisateur non connecté' };
			// On cherche une demande dans un statut non terminal
			console.log('[DEBUG][findOpenRequest] start', { fromTicketId, toTicketId, uid: currentUser.uid });
			// Stratégie: effectuer deux requêtes ciblées avec filtres de rôle pour satisfaire les règles (participant()) même si résultat vide.
			// 1) Cas où l'utilisateur est le demandeur (fromUser)
			let active: ExchangeRequest | undefined;
			try {
				const snapFrom = await firestore.collection(this.COLLECTION)
					.where('fromTicketId', '==', fromTicketId)
					.where('toTicketId', '==', toTicketId)
					.where('fromUserId', '==', currentUser.uid)
					.get();
				active = snapFrom.docs
					.map(d => this.mapDoc(d))
					.find(r => ['pending','accepted'].includes(r.status));
				console.log('[DEBUG][findOpenRequest] snapFrom size', snapFrom.size);
			} catch(e) {
				console.error('[DEBUG][findOpenRequest] query-from error', e);
				if ((e as any)?.code === 'permission-denied') {
					console.error('[DEBUG][findOpenRequest] permission-denied (fromUser branch)');
				}
			}
			if (!active) {
				// 2) Cas où l'utilisateur est le destinataire (toUser)
				try {
					const snapTo = await firestore.collection(this.COLLECTION)
						.where('fromTicketId', '==', fromTicketId)
						.where('toTicketId', '==', toTicketId)
						.where('toUserId', '==', currentUser.uid)
						.get();
					active = snapTo.docs
						.map(d => this.mapDoc(d))
						.find(r => ['pending','accepted'].includes(r.status));
					console.log('[DEBUG][findOpenRequest] snapTo size', snapTo.size);
				} catch(e2) {
					console.error('[DEBUG][findOpenRequest] query-to error', e2);
					if ((e2 as any)?.code === 'permission-denied') {
						console.error('[DEBUG][findOpenRequest] permission-denied (toUser branch)');
					}
				}
			}
			if (active) return { success: true, request: active };
			return { success: false, error: 'Aucune demande active' };
		} catch (e) {
			console.error('❌ ExchangeService - Erreur findOpenRequest:', e);
			if ((e as any)?.code === 'permission-denied') {
				console.error('[DEBUG][findOpenRequest] permission-denied details', { fromTicketId, toTicketId });
			}
			return { success: false, error: 'Erreur recherche demande' };
		}
	}

	// Création d'une demande d'échange
	static async createRequest(fromTicketId: string, toTicketId: string, message?: string): Promise<ExchangeRequestResult> {
		try {
			const currentUser = AuthService.getCurrentUser();
			if (!currentUser) return { success: false, error: 'Utilisateur non connecté' };
			console.log('[DEBUG][createRequest] start', { fromTicketId, toTicketId, uid: currentUser.uid, hasMessage: !!message });

			if (fromTicketId === toTicketId) {
				return { success: false, error: 'Billets identiques' };
			}

			// Récupération des tickets pour validation (existence + propriété)
			const fromTicketRes = await TicketService.getTicket(fromTicketId);
			const toTicketRes = await TicketService.getTicket(toTicketId);
			if (!fromTicketRes.success || !fromTicketRes.ticket) return { success: false, error: 'Ticket source introuvable' };
			if (!toTicketRes.success || !toTicketRes.ticket) return { success: false, error: 'Ticket cible introuvable' };

			const fromTicket = fromTicketRes.ticket;
			const toTicket = toTicketRes.ticket;

			if (fromTicket.userId !== currentUser.uid) {
				return { success: false, error: 'Vous ne possédez pas le ticket source' };
			}

			if (toTicket.userId === currentUser.uid) {
				return { success: false, error: 'Vous possédez déjà ce ticket' };
			}

			if (fromTicket.status !== 'active' || toTicket.status !== 'active') {
				return { success: false, error: 'Les deux tickets doivent être actifs' };
			}

			// Vérifier l'existence d'une demande en attente identique
			let existing; 
			try {
				existing = await firestore.collection(this.COLLECTION)
					.where('fromTicketId', '==', fromTicketId)
					.where('toTicketId', '==', toTicketId)
					.where('fromUserId', '==', currentUser.uid)
					.where('status', '==', 'pending')
					.get();
				console.log('[DEBUG][createRequest] existing pending count', existing.size);
			} catch (qe) {
				console.error('[DEBUG][createRequest] query existing failed', qe);
				if ((qe as any)?.code === 'permission-denied') {
					return { success: false, error: 'Permissions insuffisantes (lecture demandes existantes)' };
				}
				throw qe;
			}
			if (!existing.empty) {
				return { success: false, error: 'Une demande déjà en attente entre ces tickets' };
			}

			const now = new Date();

			// Préparer les coordonnées masquées du demandeur dès la création (masquées et optionnelles)
			let fromContact: any = null;
			try {
				const fromUserSnap = await firestore.collection('users').doc(fromTicket.userId).get();
				const mask = (v?: string) => (v ? v.replace(/(.{3}).+(@?)/, '$1***$2') : undefined);
				if (fromUserSnap.exists) {
					const p: any = fromUserSnap.data() || {};
					const raw = { emailMasked: mask(p.email), phoneMasked: mask(p.phone), whatsappMasked: mask(p.whatsapp) } as any;
					Object.keys(raw).forEach((k) => { if (raw[k] === undefined) delete raw[k]; });
					fromContact = Object.keys(raw).length ? raw : null;
				}
			} catch {}

			const request: Omit<ExchangeRequest, 'id'> = {
				fromTicketId,
				toTicketId,
				fromUserId: fromTicket.userId,
				toUserId: toTicket.userId,
				message: message?.trim() || '',
				status: 'pending',
				createdAt: now,
				updatedAt: now,
						fromCompletedConfirmed: false,
						toCompletedConfirmed: false,
				fromContactRequested: false,
				toContactRequested: false,
				fromContactShared: !!fromContact,
				toContactShared: false,
				fromContact,
				toContact: null,
			};

			const dataForFirestore = {
				...request,
				createdAt: firebase.firestore.Timestamp.fromDate(request.createdAt),
				updatedAt: firebase.firestore.Timestamp.fromDate(request.updatedAt),
			};

			let docRef: firebase.firestore.DocumentReference | null = null;
			try {
				docRef = await firestore.collection(this.COLLECTION).add(dataForFirestore);
				console.log('[DEBUG][createRequest] created doc', { id: docRef.id });
			} catch (we) {
				console.error('[DEBUG][createRequest] write failed', we);
				if ((we as any)?.code === 'permission-denied') {
					return { success: false, error: 'Permissions insuffisantes (création demande)' };
				}
				throw we;
			}
			// Notification: informer le propriétaire du billet cible (toUser)
			try {
				await NotificationService.add({
					toUserId: request.toUserId,
					type: 'exchange_request',
					title: 'Nouvelle demande d\'échange',
					body: `${fromTicket.match?.homeTeam || ''} vs ${fromTicket.match?.awayTeam || ''} • Un utilisateur a demandé un échange`,
					data: { requestId: docRef!.id, fromTicketId, toTicketId },
				});
			} catch (ne) { console.warn('⚠️ Notification createRequest échec', ne); }
			return { success: true, request: { ...request, id: docRef.id } };
		} catch (error) {
			console.error('❌ ExchangeService - Erreur création demande:', error);
			return { success: false, error: 'Erreur création demande échange' };
		}
	}

	static async listIncoming(): Promise<ExchangeRequestResult> {
		try {
			const currentUser = AuthService.getCurrentUser();
			if (!currentUser) return { success: false, error: 'Utilisateur non connecté' };

			let snapshot: firebase.firestore.QuerySnapshot;
			try {
				snapshot = await firestore.collection(this.COLLECTION)
					.where('toUserId', '==', currentUser.uid)
					.orderBy('createdAt', 'desc')
					.get();
			} catch (err: any) {
				if (err?.message?.includes('index')) {
					console.warn('⚠️ ExchangeService - Index manquant (toUserId, createdAt desc). Fallback tri local.');
					snapshot = await firestore.collection(this.COLLECTION)
						.where('toUserId', '==', currentUser.uid)
						.get();
					// tri local desc
					const sorted = snapshot.docs.sort((a,b) => {
						const ca = (a.data().createdAt as firebase.firestore.Timestamp)?.toMillis?.() || 0;
						const cb = (b.data().createdAt as firebase.firestore.Timestamp)?.toMillis?.() || 0;
						return cb - ca;
					});
					(snapshot as any).docs = sorted;
				} else {
					throw err;
				}
			}
			const requests = snapshot.docs.map(d => this.mapDoc(d));
			return { success: true, requests };
		} catch (error) {
			console.error('❌ ExchangeService - Erreur liste entrantes:', error);
			return { success: false, error: 'Erreur récupération demandes' };
		}
	}

	static async listOutgoing(): Promise<ExchangeRequestResult> {
		try {
			const currentUser = AuthService.getCurrentUser();
			if (!currentUser) return { success: false, error: 'Utilisateur non connecté' };
			let snapshot: firebase.firestore.QuerySnapshot;
			try {
				snapshot = await firestore.collection(this.COLLECTION)
					.where('fromUserId', '==', currentUser.uid)
					.orderBy('createdAt', 'desc')
					.get();
			} catch (err: any) {
				if (err?.message?.includes('index')) {
					console.warn('⚠️ ExchangeService - Index manquant (fromUserId, createdAt desc). Fallback tri local.');
					snapshot = await firestore.collection(this.COLLECTION)
						.where('fromUserId', '==', currentUser.uid)
						.get();
					const sorted = snapshot.docs.sort((a,b) => {
						const ca = (a.data().createdAt as firebase.firestore.Timestamp)?.toMillis?.() || 0;
						const cb = (b.data().createdAt as firebase.firestore.Timestamp)?.toMillis?.() || 0;
						return cb - ca;
					});
					(snapshot as any).docs = sorted;
				} else {
					throw err;
				}
			}
			const requests = snapshot.docs.map(d => this.mapDoc(d));
			return { success: true, requests };
		} catch (error) {
			console.error('❌ ExchangeService - Erreur liste sortantes:', error);
			return { success: false, error: 'Erreur récupération demandes' };
		}
	}

	static async accept(requestId: string): Promise<ExchangeRequestResult> {
		try {
			const currentUser = AuthService.getCurrentUser();
			if (!currentUser) return { success: false, error: 'Utilisateur non connecté' };

			const reqRef = firestore.collection(this.COLLECTION).doc(requestId);
			const result = await firestore.runTransaction(async (tx) => {
				const reqSnap = await tx.get(reqRef);
				if (!reqSnap.exists) throw new Error('Demande introuvable');
				const data: any = reqSnap.data();
				if (data.toUserId !== currentUser.uid) throw new Error('Non autorisé');
				if (data.status !== 'pending') throw new Error('Statut invalide');

				// Exclusivité: s'appuyer sur un verrou au niveau du billet cible
				const toTicketRef = firestore.collection('tickets').doc(data.toTicketId);
				const toTicketSnap = await tx.get(toTicketRef);
				const toTicketData: any = toTicketSnap.exists ? toTicketSnap.data() : {};
				if (toTicketData.lockedByExchangeId && toTicketData.lockedByExchangeId !== reqSnap.id) {
					throw new Error('Une autre demande a déjà été acceptée pour ce billet');
				}

				// Charger les profils pour masquage contact
				const fromUserRef = firestore.collection('users').doc(data.fromUserId);
				const toUserRef = firestore.collection('users').doc(data.toUserId);
				const [fromUserSnap, toUserSnap] = await Promise.all([tx.get(fromUserRef), tx.get(toUserRef)]);
				const mask = (v?: string) => (v ? v.replace(/(.{3}).+(@?)/, '$1***$2') : undefined);
				const sanitizeMasked = (m: { emailMasked?: string; phoneMasked?: string; whatsappMasked?: string }) => {
					const obj: any = {};
					if (m.emailMasked !== undefined) obj.emailMasked = m.emailMasked;
					if (m.phoneMasked !== undefined) obj.phoneMasked = m.phoneMasked;
					if (m.whatsappMasked !== undefined) obj.whatsappMasked = m.whatsappMasked;
					// Retire les clés undefined et retourne null si vide
					Object.keys(obj).forEach((k) => { if (obj[k] === undefined) delete obj[k]; });
					return Object.keys(obj).length ? obj : null;
				};
				const fromProfile: any = fromUserSnap.exists ? fromUserSnap.data() : {};
				const toProfile: any = toUserSnap.exists ? toUserSnap.data() : {};
				// Fallback: si le profil du destinataire n'a pas d'email stocké, utiliser l'email de l'utilisateur courant pour garantir au moins emailMasked
				if (!toProfile.email) {
					const cu = AuthService.getCurrentUser();
					if (cu?.email) toProfile.email = cu.email;
				}
				const fromMaskedRaw = { emailMasked: mask(fromProfile.email), phoneMasked: mask(fromProfile.phone), whatsappMasked: mask(fromProfile.whatsapp) };
				const toMaskedRaw = { emailMasked: mask(toProfile.email), phoneMasked: mask(toProfile.phone), whatsappMasked: mask(toProfile.whatsapp) };
				const fromMasked = sanitizeMasked(fromMaskedRaw);
				const toMasked = sanitizeMasked(toMaskedRaw);

				// Étape acceptation: passe en 'accepted' et colle les contacts masqués des deux côtés
				tx.update(reqRef, {
					status: 'accepted',
					updatedAt: firebase.firestore.Timestamp.fromDate(new Date()),
					fromContact: fromMasked,
					toContact: toMasked,
					fromContactShared: !!fromMasked,
					toContactShared: !!toMasked,
				});

				// Verrouiller le billet cible pour empêcher d'autres acceptations concurrentes
				tx.update(toTicketRef, {
					lockedByExchangeId: reqSnap.id,
					lockedAt: firebase.firestore.Timestamp.fromDate(new Date()),
				});
				return { id: reqSnap.id, ...data, status: 'accepted' };
			});

			// Après validation de l'acceptation, annuler hors transaction les autres demandes en attente
			let cancelledCount = 0;
			try {
				const target = result.toTicketId;
				if (target) {
					const snap = await firestore.collection(this.COLLECTION)
						.where('toTicketId', '==', target)
						.get();
					console.log('[DEBUG][accept] cancellation scan count', snap.size);
					const batch = firestore.batch();
					const nowTs = firebase.firestore.Timestamp.fromDate(new Date());
					snap.docs.forEach(d => {
						if (d.id === (result as any).id) return;
						const st = ((d.data() as any).status || '').toLowerCase();
						if (st === 'pending') {
							batch.update(d.ref, { status: 'cancelled', updatedAt: nowTs });
							cancelledCount += 1;
						}
					});
					if (cancelledCount > 0) await batch.commit();
				}
			} catch (e) {
				console.warn('⚠️ ExchangeService.accept - échec annulation autres demandes:', e);
			}

			// Notifications post-acceptation: prévenir le demandeur d\'une acceptation
			try {
				await NotificationService.add({
					toUserId: (result as any).fromUserId,
					type: 'exchange_accepted',
					title: 'Votre demande d\'échange a été acceptée',
					body: 'Le propriétaire a accepté votre demande. Ouvrez l\'échange pour continuer.',
					data: { requestId },
				});
			} catch (ne) { console.warn('⚠️ Notification accept échec', ne); }
			return { success: true, request: this.mapRaw(result), cancelledCount };
		} catch (error) {
			console.error('❌ ExchangeService - Erreur acceptation:', error);
			return { success: false, error: (error as any)?.message || 'Erreur acceptation' };
		}
	}

	// Variante d'acceptation permettant au destinataire de choisir un billet précis du demandeur
	static async acceptWithSelection(requestId: string, selectedFromTicketId: string): Promise<ExchangeRequestResult> {
		try {
			const currentUser = AuthService.getCurrentUser();
			if (!currentUser) return { success: false, error: 'Utilisateur non connecté' };

			const reqRef = firestore.collection(this.COLLECTION).doc(requestId);
			const result = await firestore.runTransaction(async (tx) => {
				const reqSnap = await tx.get(reqRef);
				if (!reqSnap.exists) throw new Error('Demande introuvable');
				const data: any = reqSnap.data();
				if (data.toUserId !== currentUser.uid) throw new Error('Non autorisé');
				if (data.status !== 'pending') throw new Error('Statut invalide');
				// Exclusivité: s'appuyer sur un verrou au niveau du billet cible
				const toTicketRef = firestore.collection('tickets').doc(data.toTicketId);
				const toTicketSnap = await tx.get(toTicketRef);
				const toTicketData: any = toTicketSnap.exists ? toTicketSnap.data() : {};
				if (toTicketData.lockedByExchangeId && toTicketData.lockedByExchangeId !== reqSnap.id) {
					throw new Error('Une autre demande a déjà été acceptée pour ce billet');
				}

				// Valider que le ticket sélectionné appartient bien au demandeur et est actif
				const fromTicketRef = firestore.collection('tickets').doc(selectedFromTicketId);
				const fromTicketSnap = await tx.get(fromTicketRef);
				if (!fromTicketSnap.exists) throw new Error('Ticket sélectionné introuvable');
				const fromT: any = fromTicketSnap.data();
				if (fromT.userId !== data.fromUserId) throw new Error('Ticket non valide');
				if (fromT.status !== 'active') throw new Error('Ticket non actif');

				// Profils et masquage
				const fromUserRef = firestore.collection('users').doc(data.fromUserId);
				const toUserRef = firestore.collection('users').doc(data.toUserId);
				const [fromUserSnap, toUserSnap] = await Promise.all([tx.get(fromUserRef), tx.get(toUserRef)]);
				const mask = (v?: string) => (v ? v.replace(/(.{3}).+(@?)/, '$1***$2') : undefined);
				const sanitizeMasked = (m: { emailMasked?: string; phoneMasked?: string; whatsappMasked?: string }) => {
					const obj: any = {};
					if (m.emailMasked !== undefined) obj.emailMasked = m.emailMasked;
					if (m.phoneMasked !== undefined) obj.phoneMasked = m.phoneMasked;
					if (m.whatsappMasked !== undefined) obj.whatsappMasked = m.whatsappMasked;
					Object.keys(obj).forEach((k) => { if (obj[k] === undefined) delete obj[k]; });
					return Object.keys(obj).length ? obj : null;
				};
				const fromProfile: any = fromUserSnap.exists ? fromUserSnap.data() : {};
				const toProfile: any = toUserSnap.exists ? toUserSnap.data() : {};
				// Fallback email pour le destinataire (utilisateur courant)
				if (!toProfile.email) {
					const cu = AuthService.getCurrentUser();
					if (cu?.email) toProfile.email = cu.email;
				}
				const fromMaskedRaw = { emailMasked: mask(fromProfile.email), phoneMasked: mask(fromProfile.phone), whatsappMasked: mask(fromProfile.whatsapp) };
				const toMaskedRaw = { emailMasked: mask(toProfile.email), phoneMasked: mask(toProfile.phone), whatsappMasked: mask(toProfile.whatsapp) };
				const fromMasked = sanitizeMasked(fromMaskedRaw);
				const toMasked = sanitizeMasked(toMaskedRaw);

				tx.update(reqRef, {
					status: 'accepted',
					selectedFromTicketId,
					updatedAt: firebase.firestore.Timestamp.fromDate(new Date()),
					fromContact: fromMasked,
					toContact: toMasked,
					fromContactShared: !!fromMasked,
					toContactShared: !!toMasked,
				});

				// Verrouiller le billet cible
				tx.update(toTicketRef, {
					lockedByExchangeId: reqSnap.id,
					lockedAt: firebase.firestore.Timestamp.fromDate(new Date()),
				});

				return { id: reqSnap.id, ...data, status: 'accepted', selectedFromTicketId };
			});

			// Après validation, annuler hors transaction les autres demandes en attente
			let cancelledCount = 0;
			try {
				const target = result.toTicketId;
				if (target) {
					const snap = await firestore.collection(this.COLLECTION)
						.where('toTicketId', '==', target)
						.get();
					console.log('[DEBUG][acceptWithSelection] cancellation scan count', snap.size);
					const batch = firestore.batch();
					const nowTs = firebase.firestore.Timestamp.fromDate(new Date());
					snap.docs.forEach(d => {
						if (d.id === (result as any).id) return;
						const st = ((d.data() as any).status || '').toLowerCase();
						if (st === 'pending') {
							batch.update(d.ref, { status: 'cancelled', updatedAt: nowTs });
							cancelledCount += 1;
						}
					});
					if (cancelledCount > 0) await batch.commit();
				}
			} catch (e) {
				console.warn('⚠️ ExchangeService.acceptWithSelection - échec annulation autres demandes:', e);
			}

						// Notifier les deux parties qu'une demande a été acceptée
						try {
							await NotificationService.add({
								toUserId: (result as any).fromUserId,
								type: 'exchange_accepted',
								title: 'Votre demande d\'échange a été acceptée',
								body: 'Le propriétaire a accepté votre demande. Ouvrez l\'échange pour continuer.',
								data: { requestId },
							});
						} catch (ne) { console.warn('⚠️ Notification acceptWithSelection (to fromUser) échec', ne); }
						try {
							await NotificationService.add({
								toUserId: (result as any).toUserId,
								type: 'exchange_accepted',
								title: 'Vous avez accepté une demande d\'échange',
								body: 'L\'échange est maintenant en attente de confirmation des deux parties.',
								data: { requestId },
							});
						} catch (ne) { console.warn('⚠️ Notification acceptWithSelection (to toUser) échec', ne); }
						return { success: true, request: this.mapRaw(result), cancelledCount };
		} catch (error) {
			console.error('❌ ExchangeService - Erreur acceptation avec sélection:', error);
			return { success: false, error: (error as any)?.message || 'Erreur acceptation' };
		}
	}

	static async reject(requestId: string): Promise<ExchangeRequestResult> {
		const res = await this.updateStatus(requestId, 'rejected');
		// Notifier le demandeur si succès
		try {
			if (res.success && res.request) {
				await NotificationService.add({
					toUserId: res.request.fromUserId,
					type: 'exchange_rejected',
					title: 'Votre demande d\'échange a été rejetée',
					body: 'Le propriétaire a décliné votre demande.',
					data: { requestId },
				});
			}
		} catch (ne) { console.warn('⚠️ Notification reject échec', ne); }
		return res;
	}

	static async cancel(requestId: string): Promise<ExchangeRequestResult> {
		const res = await this.updateStatus(requestId, 'cancelled');
		// Notifier l'autre partie si succès
		try {
			if (res.success && res.request) {
				const currentUser = AuthService.getCurrentUser();
				if (currentUser) {
					const target = res.request.fromUserId === currentUser.uid ? res.request.toUserId : res.request.fromUserId;
					await NotificationService.add({
						toUserId: target,
						type: 'exchange_cancelled',
						title: 'Demande d\'échange annulée',
						body: 'La demande a été annulée par l\'autre utilisateur.',
						data: { requestId },
					});
				}
			}
		} catch (ne) { console.warn('⚠️ Notification cancel échec', ne); }
		return res;
	}

			// Marque l'échange comme terminé et met fin au cycle: met à jour la demande et les deux billets
			static async complete(requestId: string): Promise<ExchangeRequestResult> {
				try {
					const currentUser = AuthService.getCurrentUser();
					if (!currentUser) return { success: false, error: 'Utilisateur non connecté' };

					const reqRef = firestore.collection(this.COLLECTION).doc(requestId);
					const result = await firestore.runTransaction(async (tx) => {
						const snap = await tx.get(reqRef);
						if (!snap.exists) throw new Error('Demande introuvable');
						const data: any = snap.data();
						if (!data) throw new Error('Données manquantes');
						// Autorisé pour l'une des deux parties
						if (![data.fromUserId, data.toUserId].includes(currentUser.uid)) {
							throw new Error('Non autorisé');
						}
						const nowTs = firebase.firestore.Timestamp.fromDate(new Date());

						// Confirmation progressive: un seul côté peut confirmer en premier
						const isFrom = data.fromUserId === currentUser.uid;
						const alreadyFrom = !!data.fromCompletedConfirmed;
						const alreadyTo = !!data.toCompletedConfirmed;
						const newFlags = {
							fromCompletedConfirmed: alreadyFrom || isFrom,
							toCompletedConfirmed:   alreadyTo || !isFrom,
						};
						// Mettre à jour seulement si changement
						if (newFlags.fromCompletedConfirmed !== alreadyFrom || newFlags.toCompletedConfirmed !== alreadyTo) {
							tx.update(reqRef, { ...newFlags, updatedAt: nowTs });
						}
						// Si après cette confirmation les deux sont OK -> finaliser
						if (newFlags.fromCompletedConfirmed && newFlags.toCompletedConfirmed && data.status === 'accepted') {
							const effectiveFromId = data.selectedFromTicketId || data.fromTicketId;
							const fromTicketRef = firestore.collection('tickets').doc(effectiveFromId);
							const toTicketRef = firestore.collection('tickets').doc(data.toTicketId);
							tx.update(reqRef, { status: 'completed', updatedAt: nowTs });
							tx.update(fromTicketRef, { status: 'completed', updatedAt: nowTs });
							tx.update(toTicketRef, { status: 'completed', updatedAt: nowTs });
													return { id: snap.id, ...data, status: 'completed', updatedAt: nowTs, ...newFlags };
						}
						return { id: snap.id, ...data, updatedAt: nowTs, ...newFlags };
					});

																	// Notifications post-completion
																	try {
																		await NotificationService.add({
																			toUserId: (result as any).fromUserId,
																			type: 'exchange_completed',
																			title: 'Échange finalisé',
																			body: 'Félicitations, votre échange est terminé !',
																			data: { requestId },
																		});
																	} catch (ne) { console.warn('⚠️ Notification complete (fromUser) échec', ne); }
																	try {
																		await NotificationService.add({
																			toUserId: (result as any).toUserId,
																			type: 'exchange_completed',
																			title: 'Échange finalisé',
																			body: 'Félicitations, votre échange est terminé !',
																			data: { requestId },
																		});
																	} catch (ne) { console.warn('⚠️ Notification complete (toUser) échec', ne); }
																	return { success: true, request: this.mapRaw(result) };
				} catch (error) {
					console.error('❌ ExchangeService - Erreur completion:', error);
					return { success: false, error: (error as any)?.message || 'Erreur finalisation' };
				}
			}

				// Nouvelle méthode: confirme l'échange pour l'utilisateur courant; finalise uniquement si les deux ont confirmé
				static async confirmComplete(requestId: string): Promise<ExchangeRequestResult> {
					try {
						const currentUser = AuthService.getCurrentUser();
						if (!currentUser) return { success: false, error: 'Utilisateur non connecté' };
						const reqRef = firestore.collection(this.COLLECTION).doc(requestId);
						const result = await firestore.runTransaction(async (tx) => {
							const snap = await tx.get(reqRef);
							if (!snap.exists) throw new Error('Demande introuvable');
							const data: any = snap.data();
							const statusLower = (data.status || '').toLowerCase();
							if (!(statusLower === 'accepted' || statusLower === 'completed')) {
								throw new Error('Statut invalide');
							}
							const nowTs = firebase.firestore.Timestamp.fromDate(new Date());
							const isFrom = data.fromUserId === currentUser.uid;
							const alreadyFrom = !!data.fromCompletedConfirmed;
							const alreadyTo = !!data.toCompletedConfirmed;
							const flags = {
								fromCompletedConfirmed: alreadyFrom || isFrom,
								toCompletedConfirmed:   alreadyTo || !isFrom,
							};
							if (flags.fromCompletedConfirmed !== alreadyFrom || flags.toCompletedConfirmed !== alreadyTo) {
								tx.update(reqRef, { ...flags, updatedAt: nowTs });
							}
							if (flags.fromCompletedConfirmed && flags.toCompletedConfirmed && statusLower === 'accepted') {
								const effectiveFromId = data.selectedFromTicketId || data.fromTicketId;
								const fromTicketRef = firestore.collection('tickets').doc(effectiveFromId);
								const toTicketRef = firestore.collection('tickets').doc(data.toTicketId);
								tx.update(reqRef, { status: 'completed', updatedAt: nowTs });
								tx.update(fromTicketRef, { status: 'completed', updatedAt: nowTs });
								tx.update(toTicketRef, { status: 'completed', updatedAt: nowTs });
																return { id: snap.id, ...data, status: 'completed', ...flags, updatedAt: nowTs };
							}
							return { id: snap.id, ...data, ...flags, updatedAt: nowTs };
						});
												const mapped = this.mapRaw(result);
												// Notifications si finalisé
												if (mapped.status === 'completed') {
													try {
														await NotificationService.add({
															toUserId: mapped.fromUserId,
															type: 'exchange_completed',
															title: 'Échange finalisé',
															body: 'Félicitations, votre échange est terminé !',
															data: { requestId },
														});
													} catch (ne) { console.warn('⚠️ Notification confirmComplete (fromUser) échec', ne); }
													try {
														await NotificationService.add({
															toUserId: mapped.toUserId,
															type: 'exchange_completed',
															title: 'Échange finalisé',
															body: 'Félicitations, votre échange est terminé !',
															data: { requestId },
														});
													} catch (ne) { console.warn('⚠️ Notification confirmComplete (toUser) échec', ne); }
												}
												return { success: true, request: mapped };
					} catch (error) {
						console.error('❌ ExchangeService - Erreur confirmComplete:', error);
						return { success: false, error: (error as any)?.message || 'Erreur de confirmation' };
					}
				}

		private static async updateStatus(requestId: string, status: ExchangeRequestStatus): Promise<ExchangeRequestResult> {
		try {
			const currentUser = AuthService.getCurrentUser();
			if (!currentUser) return { success: false, error: 'Utilisateur non connecté' };
			const reqRef = firestore.collection(this.COLLECTION).doc(requestId);
			const snap = await reqRef.get();
			if (!snap.exists) return { success: false, error: 'Demande introuvable' };
			const data: any = snap.data();
			if (data.fromUserId !== currentUser.uid && data.toUserId !== currentUser.uid) {
				return { success: false, error: 'Non autorisé' };
			}
				// Règles: 'pending' -> cancel (fromUser ou toUser) / reject (toUser)
				//         'accepted' -> cancel autorisé par le demandeur (fromUser) uniquement pour refuser le choix
				const currentStatus = (data.status || '').toLowerCase();
				const isFrom = data.fromUserId === currentUser.uid;
				if (currentStatus === 'pending') {
					// ok
				} else if (currentStatus === 'accepted') {
					if (!(status === 'cancelled' && isFrom)) {
						return { success: false, error: 'Statut non modifiable' };
					}
				} else {
					return { success: false, error: 'Statut non modifiable' };
				}
				// Si on annule une demande acceptée par le demandeur, on libère le verrou du billet cible
				if (currentStatus === 'accepted' && status === 'cancelled' && isFrom && data.toTicketId) {
					await firestore.runTransaction(async (tx) => {
						const toTicketRef = firestore.collection('tickets').doc(data.toTicketId);
						const toTicketSnap = await tx.get(toTicketRef);
						if (toTicketSnap.exists) {
							const td: any = toTicketSnap.data();
							if (td.lockedByExchangeId === requestId) {
								tx.update(toTicketRef, { lockedByExchangeId: firebase.firestore.FieldValue.delete(), lockedAt: firebase.firestore.FieldValue.delete() });
							}
						}
						// Mettre à jour la demande après avoir géré le lock
						tx.update(reqRef, { status, updatedAt: firebase.firestore.Timestamp.fromDate(new Date()) });
					});
				} else {
					await reqRef.update({ status, updatedAt: firebase.firestore.Timestamp.fromDate(new Date()) });
				}
			return { success: true, request: this.mapDoc(await reqRef.get()) };
		} catch (error) {
			console.error('❌ ExchangeService - Erreur update statut:', error);
			return { success: false, error: 'Erreur mise à jour statut' };
		}
	}

	static async getById(requestId: string): Promise<ExchangeRequestResult> {
		try {
			const snap = await firestore.collection(this.COLLECTION).doc(requestId).get();
			if (!snap.exists) return { success: false, error: 'Demande introuvable' };
			return { success: true, request: this.mapDoc(snap) };
		} catch (error) {
			console.error('❌ ExchangeService - Erreur récupération:', error);
			return { success: false, error: 'Erreur récupération demande' };
		}
	}

	// Abonnement temps réel à une demande par ID
	static subscribeById(requestId: string, callback: (request: ExchangeRequest | null) => void): () => void {
		try {
			const ref = firestore.collection(this.COLLECTION).doc(requestId);
			return ref.onSnapshot({
				next: (snap) => {
					callback(snap.exists ? this.mapDoc(snap) : null);
				},
				error: (err) => {
					console.error('❌ ExchangeService.subscribeById - erreur snapshot:', err);
					callback(null);
				}
			});
		} catch (e) {
			console.error('❌ ExchangeService.subscribeById - exception:', e);
			return () => {};
		}
	}

	// --- Ajout fonctionnalités contact ---
	static async requestContact(requestId: string): Promise<ExchangeRequestResult> {
		try {
			const currentUser = AuthService.getCurrentUser();
			if (!currentUser) return { success: false, error: 'Utilisateur non connecté' };
			const reqRef = firestore.collection(this.COLLECTION).doc(requestId);
			const snap = await reqRef.get();
			if (!snap.exists) return { success: false, error: 'Demande introuvable' };
			const data: any = snap.data();
			if (data.status !== 'pending') return { success: false, error: 'Statut invalide' };
			if (data.fromUserId !== currentUser.uid && data.toUserId !== currentUser.uid) return { success: false, error: 'Non autorisé' };
			const isFrom = data.fromUserId === currentUser.uid;
			await reqRef.update({
				[isFrom ? 'fromContactRequested' : 'toContactRequested']: true,
				updatedAt: firebase.firestore.Timestamp.fromDate(new Date())
			});
			return { success: true, request: this.mapDoc(await reqRef.get()) };
		} catch (error) {
			console.error('❌ ExchangeService - Erreur requestContact:', error);
			return { success: false, error: 'Erreur demande contact' };
		}
	}

	static async shareContact(requestId: string, contact: { email?: string; phone?: string }): Promise<ExchangeRequestResult> {
		try {
			const currentUser = AuthService.getCurrentUser();
			if (!currentUser) return { success: false, error: 'Utilisateur non connecté' };
			const reqRef = firestore.collection(this.COLLECTION).doc(requestId);
			const snap = await reqRef.get();
			if (!snap.exists) return { success: false, error: 'Demande introuvable' };
			const data: any = snap.data();
			if (data.fromUserId !== currentUser.uid && data.toUserId !== currentUser.uid) return { success: false, error: 'Non autorisé' };
			const mask = (v?: string) => (v ? v.replace(/(.{3}).+(@?)/, '$1***$2') : undefined);
			const rawMasked = { emailMasked: mask(contact.email), phoneMasked: mask(contact.phone) } as any;
			Object.keys(rawMasked).forEach((k) => { if (rawMasked[k] === undefined) delete rawMasked[k]; });
			const masked = Object.keys(rawMasked).length ? rawMasked : null;
			const isFrom = data.fromUserId === currentUser.uid;
			await reqRef.update({
				[isFrom ? 'fromContactShared' : 'toContactShared']: !!masked,
				[isFrom ? 'fromContact' : 'toContact']: masked,
				updatedAt: firebase.firestore.Timestamp.fromDate(new Date())
			});
			return { success: true, request: this.mapDoc(await reqRef.get()) };
		} catch (error) {
			console.error('❌ ExchangeService - Erreur shareContact:', error);
			return { success: false, error: 'Erreur partage contact' };
		}
	}

	private static mapDoc(doc: firebase.firestore.DocumentSnapshot): ExchangeRequest {
		const data: any = doc.data() || {};
		const toDateSafe = (v: any): Date => {
			try {
				if (!v) return new Date(0);
				if (typeof v?.toDate === 'function') return v.toDate();
				if (typeof v === 'number') return new Date(v);
				if (typeof v === 'string') {
					// try ISO, else millis string
					const asNum = Number(v);
					if (!Number.isNaN(asNum) && asNum > 0) return new Date(asNum);
					const dt = new Date(v);
					if (!isNaN(dt.getTime())) return dt;
				}
			} catch {}
			return new Date(0);
		};
		return {
			id: doc.id,
			fromTicketId: data.fromTicketId,
			toTicketId: data.toTicketId,
			fromUserId: data.fromUserId,
			toUserId: data.toUserId,
			selectedFromTicketId: data.selectedFromTicketId,
			message: data.message,
				status: (data.status || 'pending').toLowerCase(),
			createdAt: toDateSafe(data.createdAt),
			updatedAt: toDateSafe(data.updatedAt),
				fromCompletedConfirmed: data.fromCompletedConfirmed || false,
				toCompletedConfirmed: data.toCompletedConfirmed || false,
			fromContactRequested: data.fromContactRequested || false,
			toContactRequested: data.toContactRequested || false,
			fromContactShared: data.fromContactShared || false,
			toContactShared: data.toContactShared || false,
			fromContact: data.fromContact || null,
			toContact: data.toContact || null,
		};
	}

	private static mapRaw(raw: any): ExchangeRequest {
		return {
			id: raw.id,
			fromTicketId: raw.fromTicketId,
			toTicketId: raw.toTicketId,
			fromUserId: raw.fromUserId,
			toUserId: raw.toUserId,
			message: raw.message,
				status: (raw.status || 'pending').toLowerCase(),
			createdAt: raw.createdAt?.toDate ? raw.createdAt.toDate() : new Date(raw.createdAt),
			updatedAt: raw.updatedAt?.toDate ? raw.updatedAt.toDate() : new Date(raw.updatedAt),
				selectedFromTicketId: raw.selectedFromTicketId,
				fromCompletedConfirmed: !!raw.fromCompletedConfirmed,
				toCompletedConfirmed: !!raw.toCompletedConfirmed,
		};
	}
}

