import {isAxiosError} from 'axios';

/** The retry of all queries, unless a query sets its own */
export const defaultRetry = (failureCount: number, error: Error) => {
  if (isAxiosError(error) && error.response?.status === 429) {
    return false;
  }
  return failureCount < 3; // Default is 3
};
