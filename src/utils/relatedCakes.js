import { collection, getDocs, limit, query, where } from 'firebase/firestore';
import { db } from '../firebase/firebase';

/** A few products in the same category, without downloading the whole catalogue. */
export async function fetchRelatedCakes(category, excludeId, max = 6) {
  if (!category) return [];
  try {
    const cakesQuery = query(
      collection(db, 'cakes'),
      where('categories', 'array-contains', category),
      limit(max + 1)
    );
    const snap = await getDocs(cakesQuery);
    return snap.docs
      .map((docSnap) => ({ id: docSnap.id, ...docSnap.data() }))
      .filter((cake) => cake.id !== excludeId)
      .slice(0, max);
  } catch (error) {
    console.error('Error fetching related cakes:', error);
    return [];
  }
}
