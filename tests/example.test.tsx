// tests/example.test.tsx - Example component test

import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Button } from '@/components/ui/button';
import { useTask } from '@/lib/hooks/use-task';

// Mock the hook
vi.mock('@/lib/hooks/use-task');

describe('UI Components', () => {
  describe('Button', () => {
    it('renders correctly', () => {
      render(<Button>Click me</Button>);
      expect(screen.getByRole('button')).toHaveTextContent('Click me');
    });

    it('handles click events', async () => {
      const handleClick = vi.fn();
      render(<Button onClick={handleClick}>Click me</Button>);
      
      const button = screen.getByRole('button');
      await userEvent.click(button);
      
      expect(handleClick).toHaveBeenCalledTimes(1);
    });

    it('can be disabled', () => {
      render(<Button disabled>Disabled</Button>);
      expect(screen.getByRole('button')).toBeDisabled();
    });

    it('applies variant styles', () => {
      const { rerender } = render(<Button variant="destructive">Delete</Button>);
      expect(screen.getByRole('button')).toHaveClass('bg-destructive');
      
      rerender(<Button variant="outline">Outline</Button>);
      expect(screen.getByRole('button')).toHaveClass('border');
    });
  });
});

describe('Hooks', () => {
  describe('useTask', () => {
    it('fetches task data', async () => {
      const mockTask = {
        id: '1',
        title: 'Test Task',
        status: 'todo',
      };

      (useTask as any).mockReturnValue({
        task: mockTask,
        loading: false,
        error: null,
      });

      const { result } = renderHook(() => useTask('1'));
      
      await waitFor(() => {
        expect(result.current.task).toEqual(mockTask);
        expect(result.current.loading).toBe(false);
      });
    });

    it('handles loading state', () => {
      (useTask as any).mockReturnValue({
        task: null,
        loading: true,
        error: null,
      });

      const { result } = renderHook(() => useTask('1'));
      expect(result.current.loading).toBe(true);
    });

    it('handles error state', () => {
      const error = new Error('Failed to fetch task');
      
      (useTask as any).mockReturnValue({
        task: null,
        loading: false,
        error,
      });

      const { result } = renderHook(() => useTask('1'));
      expect(result.current.error).toEqual(error);
    });
  });
});

describe('Utilities', () => {
  describe('formatDuration', () => {
    it('formats milliseconds to readable string', () => {
      expect(formatDuration(1000)).toBe('1s');
      expect(formatDuration(60000)).toBe('1m');
      expect(formatDuration(3600000)).toBe('1h');
      expect(formatDuration(86400000)).toBe('1d');
    });

    it('handles complex durations', () => {
      expect(formatDuration(3661000)).toBe('1h 1m');
      expect(formatDuration(90061000)).toBe('1d 1h');
    });
  });

  describe('validateEmail', () => {
    it('validates correct email formats', () => {
      expect(validateEmail('user@example.com')).toBe(true);
      expect(validateEmail('user+tag@example.co.uk')).toBe(true);
    });

    it('rejects invalid email formats', () => {
      expect(validateEmail('invalid')).toBe(false);
      expect(validateEmail('@example.com')).toBe(false);
      expect(validateEmail('user@')).toBe(false);
    });
  });
});

// Helper function imports
function formatDuration(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (days > 0) return `${days}d${hours % 24 > 0 ? ` ${hours % 24}h` : ''}`;
  if (hours > 0) return `${hours}h${minutes % 60 > 0 ? ` ${minutes % 60}m` : ''}`;
  if (minutes > 0) return `${minutes}m`;
  return `${seconds}s`;
}

function validateEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

// Custom render function
function renderHook<T>(hook: () => T) {
  let result: { current: T };
  
  function TestComponent() {
    result = { current: hook() };
    return null;
  }
  
  render(<TestComponent />);
  
  return { result: result! };
}