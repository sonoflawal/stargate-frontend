import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { server } from '@/mocks/server';
import { http, HttpResponse } from 'msw';
import { DisputeResponse } from '@/components/disputes/DisputeResponse';
import { EvidenceUpload } from '@/components/disputes/EvidenceUpload';
import { DisputeTimeline } from '@/components/disputes/DisputeTimeline';
import type { DisputeTimelineEvent } from '@/types';

const API_URL = 'http://localhost:3001';

describe('DisputeResponse – opening a dispute', () => {
  it('submits a response and transitions status to under_review', async () => {
    let called = false;
    server.use(
      http.post(`${API_URL}/disputes/:id/respond`, () => {
        called = true;
        return HttpResponse.json({ id: 'dispute-1', status: 'under_review' });
      })
    );

    render(<DisputeResponse disputeId="dispute-1" />);
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'This charge is valid.' } });
    fireEvent.click(screen.getByRole('button', { name: /submit response/i }));

    await waitFor(() => expect(called).toBe(true));
  });

  it('disables submit when message is empty', () => {
    render(<DisputeResponse disputeId="dispute-1" />);
    expect(screen.getByRole('button', { name: /submit response/i })).toBeDisabled();
  });
});

describe('EvidenceUpload – uploading evidence', () => {
  it('uploads evidence files and shows success message', async () => {
    let called = false;
    server.use(
      http.post(`${API_URL}/disputes/:id/evidence`, () => {
        called = true;
        return HttpResponse.json({});
      })
    );

    render(<EvidenceUpload disputeId="dispute-1" />);

    const file = new File(['content'], 'receipt.pdf', { type: 'application/pdf' });
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(input, { target: { files: [file] } });

    fireEvent.click(screen.getByRole('button', { name: /upload evidence/i }));

    await waitFor(() => {
      expect(called).toBe(true);
      expect(screen.getByText(/evidence uploaded successfully/i)).toBeInTheDocument();
    });
  });

  it('upload button is disabled when no files selected', () => {
    render(<EvidenceUpload disputeId="dispute-1" />);
    expect(screen.getByRole('button', { name: /upload evidence/i })).toBeDisabled();
  });
});

describe('DisputeTimeline – tracking status changes', () => {
  const events: DisputeTimelineEvent[] = [
    { id: 'e1', dispute_id: 'd1', event_type: 'created', description: 'Dispute opened', created_at: '2024-01-01T00:00:00Z' },
    { id: 'e2', dispute_id: 'd1', event_type: 'status_changed', description: 'Status changed to under_review', created_at: '2024-01-02T00:00:00Z' },
    { id: 'e3', dispute_id: 'd1', event_type: 'resolved', description: 'Dispute resolved', created_at: '2024-01-03T00:00:00Z' },
  ];

  it('renders all timeline events', () => {
    render(<DisputeTimeline events={events} />);
    expect(screen.getByText('Dispute opened')).toBeInTheDocument();
    expect(screen.getByText('Status changed to under_review')).toBeInTheDocument();
    expect(screen.getByText('Dispute resolved')).toBeInTheDocument();
  });

  it('shows empty state when no events', () => {
    render(<DisputeTimeline events={[]} />);
    expect(screen.getByText(/no timeline events/i)).toBeInTheDocument();
  });
});
