import { BACKEND_ENABLED } from '@/data/backend';
import { useCommunity } from './community';
import { useNotifications } from './notifications';
import { useParticipation } from './participation';

let lastUser: string | null | undefined;

/**
 * Pull the signed-in user's data from the backend into the stores.
 * Called from the root layout whenever the auth user changes.
 */
export async function hydrateUserData(userId: string | null) {
  if (!BACKEND_ENABLED) return;
  if (userId === lastUser) return;
  lastUser = userId;

  if (!userId) {
    useParticipation.getState().reset();
    useCommunity.getState().reset();
    useNotifications.getState().clear();
    return;
  }

  await Promise.all([
    useParticipation.getState().hydrate(),
    useCommunity.getState().hydrate(),
    useNotifications.getState().hydrate(),
  ]);
}
