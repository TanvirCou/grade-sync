import { notFound } from 'next/navigation';
import { getCurrentUser, type CurrentUser } from './auth';
import { routeAccessMap } from './settings';

// The middleware sends people to the right place, but it can be bypassed, so
// every page checks for itself before it reads any record. Both use the same
// list of roles. A route that is not on the list is open to nobody.
export const requirePage = async (route: string): Promise<CurrentUser> => {
  const user = await getCurrentUser();
  if (!user || !routeAccessMap[route]?.includes(user.role)) notFound();
  return user;
};
