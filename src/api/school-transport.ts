import {AxiosRequestConfig} from 'axios';
import {client} from './client';

export type SchoolTransportStatus =
  | 'none'
  | 'available'
  | 'in_progress'
  | 'done'
  | 'conflict'
  | 'failed';

export type SchoolTransportRight = {
  schoolName: string;
  validFrom: string;
  validTo: string;
};

export type SchoolTransportResponse = {
  status: SchoolTransportStatus;
  rights: SchoolTransportRight[];
};

/**
 * School transport status for the logged-in customer, based on the
 * identity verified through Feide.
 */
export const getSchoolTransport = (
  opts?: AxiosRequestConfig,
): Promise<SchoolTransportResponse> => {
  return client
    .get<SchoolTransportResponse>('/users/v1/school-transport', {
      ...opts,
      authWithIdToken: true,
    })
    .then((res) => res.data);
};

/**
 * Move the school transport rights (fare contracts and travel card) to the
 * logged-in customer's account. Idempotent: calling again after `failed`
 * resumes.
 */
export const claimSchoolTransport = (
  opts?: AxiosRequestConfig,
): Promise<SchoolTransportResponse> => {
  return client
    .post<SchoolTransportResponse>(
      '/users/v1/school-transport/claim',
      undefined,
      {
        ...opts,
        authWithIdToken: true,
      },
    )
    .then((res) => res.data);
};
