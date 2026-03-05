import { INVENTORY_API_BASE_URL } from './config';

export interface SubmitDesignReviewRequest {
  projectId: string;
  stationId: string;
  link: string;
  comment?: string;
}

export interface SubmitDesignReviewResponse {
  success: boolean;
  message?: string;
}

export async function submitDesignReview(
  body: SubmitDesignReviewRequest,
  token: string
): Promise<SubmitDesignReviewResponse> {
  const response = await fetch(`${INVENTORY_API_BASE_URL}/api/design-reviews`, {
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
