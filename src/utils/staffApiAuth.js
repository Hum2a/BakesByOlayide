import { auth } from '../firebase/firebase';

/** Firebase ID token header for staff-only API routes. */
export async function staffAuthorizationHeader() {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Sign in again, then retry.');
  }
  const token = await user.getIdToken();
  return { Authorization: `Bearer ${token}` };
}
