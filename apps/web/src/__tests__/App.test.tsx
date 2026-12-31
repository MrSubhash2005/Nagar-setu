import '@testing-library/jest-dom';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import '../i18n';
import { ThemeProvider } from '../contexts/ThemeContext';
import { ToastProvider } from '../contexts/ToastContext';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { AboutHowPage } from '../pages/AboutHowPage';
import { ContactPage } from '../pages/StaticLegalPages';

vi.mock('../contexts/AuthContext', () => ({
  useAuth: () => ({ user: null, loading: false, logout: vi.fn(), refreshUser: vi.fn() }),
}));

describe('NAGAR SETU v2 Frontend UI, Theme, Bilingual & Public Portals', () => {
  it('renders v2 lavender/purple theme switch, bilingual toggle, Subhash Mourya Meet the Developer, and no Final Year Project wording', () => {
    render(
      <ThemeProvider>
        <ToastProvider>
          <MemoryRouter>
            <Navbar />
            <AboutHowPage mode="about" />
            <Footer />
          </MemoryRouter>
        </ToastProvider>
      </ThemeProvider>
    );

    // Ensure no B.Tech / Final Year Project wording exists
    expect(document.body.textContent).not.toMatch(/Final[- ]Year(?: B\.Tech)? Project/i);
    expect(screen.getAllByText(/Smart\s*•\s*Transparent\s*•\s*People-Centric/i).length).toBeGreaterThanOrEqual(1);

    // Simplified Meet the Developer: Subhash Mourya in About (and Footer accessible)
    expect(screen.queryByRole('banner')?.textContent || '').not.toContain('Subhash Mourya');
    expect(screen.getByText(/Subhash Mourya/i)).toBeInTheDocument();
    expect(screen.getByText(/Building NAGAR SETU to make civic complaint management more accessible, transparent and organised\./i)).toBeInTheDocument();
    expect(screen.getByText(/subhashmourya0973@gmail\.com/i)).toBeInTheDocument();
    expect(screen.getByText(/Authority Portal Login/i)).toBeInTheDocument();

    // Theme toggle switches html[data-theme="dark"] and .dark class together
    const themeBtn = screen.getByTestId('theme-switcher');
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    fireEvent.click(themeBtn);
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    fireEvent.click(themeBtn);
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    expect(document.documentElement.classList.contains('dark')).toBe(false);

    // Switch language EN -> HI
    const switcher = screen.getByTestId('language-switcher');
    fireEvent.click(switcher);
    expect(screen.getByText(/मुख्य|मुखपृष्ठ/)).toBeInTheDocument();
  });

  it('renders official UP emergency helpline (112) and government grievance portals on Contact page', () => {
    render(
      <ThemeProvider>
        <ToastProvider>
          <MemoryRouter>
            <ContactPage />
          </MemoryRouter>
        </ToastProvider>
      </ThemeProvider>
    );

    expect(screen.getAllByText(/112/).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/up\.gov\.in/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/jansunwai\.up\.nic\.in/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/pgportal\.gov\.in/i).length).toBeGreaterThanOrEqual(1);
  });
});
