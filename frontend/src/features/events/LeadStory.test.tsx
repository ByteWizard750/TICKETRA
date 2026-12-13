import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { describe, expect, it } from 'vitest';
import { fixtureEvent } from '../../test/fixtures';
import { LeadStory } from './LeadStory';

describe('LeadStory', () => {
  it('navigates to the event detail page when Reserve tickets is clicked', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route path="/" element={<LeadStory event={fixtureEvent} now={new Date('2026-12-12T10:00:00.000Z')} />} />
          <Route path="/events/:id" element={<h1>Event Detail Target</h1>} />
        </Routes>
      </MemoryRouter>,
    );

    await user.click(screen.getByRole('button', { name: /Reserve tickets/i }));
    expect(await screen.findByRole('heading', { name: 'Event Detail Target' })).toBeInTheDocument();
  });
});
