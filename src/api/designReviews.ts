import { API_BASE_URL } from './config';

export interface DesignReviewApiResponse {
  _id: string;
  project: string | { _id: string; projectName?: string; projectCode?: string; stations?: Array<{ station: string | { _id: string } }> };
  station: string | { _id: string; name?: string };
  requestedToStation?: string | { _id: string; name?: string };
  link: string;
  comment?: string;
  status: 'IN_REVIEW' | 'ACCEPTED' | 'REJECTED';
  submittedBy: string | { _id: string; firstName?: string; lastName?: string; email?: string };
  submittedAt: string;
  reviewedBy?: string | { _id: string; firstName?: string; lastName?: string; email?: string };
  reviewedAt?: string;
  reviewComment?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface FetchDesignReviewsResponse {
  success: boolean;
  count: number;
  reviews: DesignReviewApiResponse[];
}

export async function fetchDesignReviews(
  params: { status?: 'IN_REVIEW' | 'ACCEPTED' | 'REJECTED' },
  token: string
): Promise<FetchDesignReviewsResponse> {
  const search = new URLSearchParams();
  if (params.status) search.set('status', params.status);
  const url = `${API_BASE_URL}/api/design-reviews${search.toString() ? `?${search}` : ''}`;
  const response = await fetch(url, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const msg =
      (data as { message?: string }).message ||
      `Fetch design reviews failed: ${response.statusText}`;
    throw new Error(msg);
  }
  return data as FetchDesignReviewsResponse;
}

export interface UpdateDesignReviewStatusRequest {
  status: 'ACCEPTED' | 'REJECTED';
  reviewComment?: string;
  toStationId?: string;
  quantity?: number;
  reason?: string;
}

export interface UpdateDesignReviewStatusResponse {
  success: boolean;
  review: DesignReviewApiResponse;
  transfer?: unknown;
}

export async function updateDesignReviewStatus(
  reviewId: string,
  body: UpdateDesignReviewStatusRequest,
  token: string
): Promise<UpdateDesignReviewStatusResponse> {
  const response = await fetch(
    `${API_BASE_URL}/api/design-reviews/${reviewId}/status`,
    {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body),
    }
  );
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const msg =
      (data as { message?: string }).message ||
      (Array.isArray((data as { errors?: unknown }).errors)
        ? (data as { errors: { msg?: string }[] }).errors.map((e) => e.msg).join(', ')
        : undefined) ||
      `Update design review status failed: ${response.statusText}`;
    throw new Error(msg);
  }
  return data as UpdateDesignReviewStatusResponse;
}

/**
 * Reassign a design review to another staff member (separate endpoint).
 * Call this before or when accepting so the assigned staff sees the review.
 */
export async function assignDesignReviewToUser(
  reviewId: string,
  userId: string,
  token: string,
  toStationId?: string
): Promise<{ success: boolean; review?: unknown }> {
  const response = await fetch(
    `${API_BASE_URL}/api/design-reviews/${reviewId}/assign`,
    {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ userId, ...(toStationId && { toStationId }) }),
    }
  );
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const msg =
      (data as { message?: string }).message ||
      `Assign design review failed: ${response.statusText}`;
    throw new Error(msg);
  }
  return data as { success: boolean; review?: unknown };
}

export interface SubmitDesignReviewRequest {
  projectId: string;
  stationId: string;
  link: string;
  comment?: string;
  /** Station to send the design to after approval (optional; admin assigns when accepting). */
  toStationId?: string;
}

export interface SubmitDesignReviewResponse {
  success: boolean;
  message?: string;
}

export async function submitDesignReview(
  body: SubmitDesignReviewRequest,
  token: string
): Promise<SubmitDesignReviewResponse> {
  const response = await fetch(`${API_BASE_URL}/api/design-reviews`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      projectId: body.projectId,
      stationId: body.stationId,
      link: body.link.trim(),
      comment: body.comment?.trim() || '',
      ...(body.toStationId != null && { toStationId: body.toStationId }),
    }),
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const msg =
      (data as { message?: string }).message ||
      (Array.isArray((data as { errors?: unknown }).errors)
        ? (data as { errors: { msg?: string }[] }).errors.map((e) => e.msg).join(', ')
        : undefined) ||
      `Submit design review failed: ${response.statusText}`;
    throw new Error(msg);
  }

  return data as SubmitDesignReviewResponse;
}
