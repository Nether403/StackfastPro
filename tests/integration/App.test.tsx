import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { App } from '@/App';

describe('App Component', () => {
  it('should render the application title', () => {
    render(<App />);
    expect(screen.getByText('StackFast Full-Stack Builder')).toBeInTheDocument();
  });

  it('should render the application description', () => {
    render(<App />);
    expect(screen.getByText('Build your perfect tech stack with confidence')).toBeInTheDocument();
  });
});
