import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import QuantitySelector from '../components/QuantitySelector';
import Pagination from '../components/Pagination';
import OrderTimeline from '../components/OrderTimeline';
import Price from '../components/Price';

describe('QuantitySelector', () => {
  it('respects min and max and reports changes', async () => {
    const onChange = vi.fn();
    const { rerender } = render(<QuantitySelector value={1} max={3} onChange={onChange} />);
    expect(screen.getByRole('button', { name: /decrease/i })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: /increase/i }));
    expect(onChange).toHaveBeenCalledWith(2);
    rerender(<QuantitySelector value={3} max={3} onChange={onChange} />);
    expect(screen.getByRole('button', { name: /increase/i })).toBeDisabled();
  });
});

describe('Pagination', () => {
  it('renders nothing for a single page', () => {
    const { container } = render(<Pagination pagination={{ page: 1, totalPages: 1 }} onChange={() => {}} />);
    expect(container).toBeEmptyDOMElement();
  });
  it('marks the current page and navigates', async () => {
    const onChange = vi.fn();
    render(<Pagination pagination={{ page: 2, totalPages: 5, hasPrev: true, hasNext: true }} onChange={onChange} />);
    expect(screen.getByRole('button', { name: 'Page 2' })).toHaveAttribute('aria-current', 'page');
    await userEvent.click(screen.getByRole('button', { name: /next page/i }));
    expect(onChange).toHaveBeenCalledWith(3);
  });
});

describe('Price', () => {
  it('shows original price and percentage when discounted', () => {
    render(<Price product={{ price: 2000, discountPrice: 1500, finalPrice: 1500 }} />);
    expect(screen.getByText('25% off')).toBeInTheDocument();
    expect(screen.getByText(/1,500/)).toBeInTheDocument();
  });
});

describe('OrderTimeline', () => {
  it('marks the current step and shows cancelled orders differently', () => {
    const { rerender } = render(<OrderTimeline order={{ status: 'shipped', statusHistory: [], createdAt: new Date().toISOString() }} />);
    expect(screen.getByText('Shipped').closest('li')).toHaveAttribute('aria-current', 'step');
    rerender(<OrderTimeline order={{ status: 'cancelled', cancelReason: 'Changed my mind', statusHistory: [], createdAt: new Date().toISOString() }} />);
    expect(screen.getByText('Cancelled')).toBeInTheDocument();
    expect(screen.queryByText('Delivered')).not.toBeInTheDocument();
  });
});
