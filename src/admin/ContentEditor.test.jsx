// @vitest-environment jsdom
// eslint-disable-next-line no-unused-vars -- required by Vitest's classic JSX transform.
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const currentContext = vi.hoisted(() => ({ value: null }));

vi.mock('../context/ContentContext', () => ({
  useContent: () => currentContext.value,
}));

vi.mock('./Toast', () => ({
  ToastProvider: ({ children }) => children,
  useToast: () => vi.fn(),
}));

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

import { ContentEditor } from './ContentEditor';
import { LanguageProvider } from '../i18n/LanguageContext';
import { validateStructuredField } from '../lib/contentModel';

const siteContent = {
  navigation: { brand: 'PEPEGRAPHY', links: [{ label: { en: 'About', hu: 'Rólam' }, href: '#about' }] },
  hero: { eyebrow: { en: 'Natural', hu: 'Természetes' }, title: 'PEPEGRAPHY', subtitle: 'Photography', ctaLabel: 'View work', ctaHref: '#portfolio' },
  about: {
    eyebrow: 'About',
    title: 'Real moments',
    titleLineBreakAfterWords: 2,
    body: ['First paragraph'],
    imageUrl: '/petra.jpg',
    imageAlt: 'Petra',
    stats: [{ value: '8', label: { en: 'Specialities', hu: 'Specialitások' } }],
  },
  portfolio: { eyebrow: 'Work', title: 'Portfolio', description: 'Selected photographs.' },
  specialities: { eyebrow: 'What I offer', title: 'Specialities', items: [{ icon: '✦', title: { en: 'Portraiture', hu: 'Portré' }, description: { en: 'Natural portraits', hu: 'Természetes portrék' } }] },
  booking: {
    eyebrow: 'Booking',
    title: 'Ready?',
    features: [{ title: { en: 'No time limits', hu: 'Nincs időkorlát' }, description: { en: 'Your session lasts as needed.', hu: 'A fotózás addig tart, ameddig kell.' } }],
    ctaLabel: 'Contact',
    ctaHref: '#contact',
    backgroundImageUrl: '/hero.jpg',
  },
  contact: { eyebrow: 'Contact', title: "Let's create", titleLineBreakAfterWords: 2, description: { en: 'Start a conversation.', hu: 'Kezdjünk beszélgetést.' }, email: 'hello@example.com', phone: '+44 1234' },
  footer: { brand: 'PEPEGRAPHY', tagline: 'Natural photography', links: [{ label: 'About', href: '#about' }], copyright: '© 2026 Pepegraphy' },
};

describe('ContentEditor', () => {
  let container;
  let root;
  let saveSection;
  let uploadImage;

  beforeEach(() => {
    saveSection = vi.fn().mockResolvedValue(undefined);
    uploadImage = vi.fn().mockResolvedValue({ path: 'about/petra-new.jpg', url: 'https://cdn.example/about/petra-new.jpg' });
    currentContext.value = { content: { siteContent }, error: null, saveSection, uploadImage };
    container = document.createElement('div');
    document.body.append(container);
  });

  afterEach(async () => {
    if (root) await act(async () => { root.unmount(); });
    container?.remove();
    root = undefined;
    container = undefined;
    vi.clearAllMocks();
  });

  async function renderEditor(editingLanguage = 'en') {
    await act(async () => {
      root = createRoot(container);
      root.render(<LanguageProvider><ContentEditor editingLanguage={editingLanguage} onLanguageChange={() => {}} /></LanguageProvider>);
    });
  }

  function setInputValue(input, value) {
    if (!(input instanceof HTMLInputElement || input instanceof HTMLTextAreaElement)) {
      throw new Error(`Expected input or textarea, got ${input?.tagName ?? 'null'}`);
    }
    const prototype = input instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(prototype, 'value').set.call(input, value);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }

  const buttonByText = (text) => [...container.querySelectorAll('button')].find((button) => button.textContent.trim() === text);

  it('renders a labeled editable field or fieldset for every site content section', async () => {
    await renderEditor();

    [
      'Navigation brand',
      'Hero title',
      'About title',
      'Portfolio title',
      'Specialities title',
      'Booking title',
      'Contact title',
      'Footer brand',
      'About body',
    ].forEach((label) => {
      const selector = label.toLowerCase().replaceAll(' ', '-');
      expect(container.querySelector(`label[for="${selector}"]`)).not.toBeNull();
      expect(container.querySelector(`#${selector}`)).not.toBeNull();
    });

    [
      'navigation-links',
      'about-stats',
      'specialities-items',
      'booking-features',
      'footer-links',
    ].forEach((id) => {
      const fieldset = container.querySelector(`fieldset#${id}`);
      expect(fieldset).not.toBeNull();
      expect(fieldset.querySelector('legend')).not.toBeNull();
    });
  });

  it('updates an edited field in controlled state before saving its complete section', async () => {
    await renderEditor();
    const title = container.querySelector('#hero-title');

    await act(async () => {
      setInputValue(title, 'Petra Photography');
    });

    expect(title.value).toBe('Petra Photography');

    await act(async () => {
      buttonByText('Save hero').click();
      await Promise.resolve();
    });

    expect(saveSection).toHaveBeenCalledWith('hero', {
      eyebrow: { en: 'Natural', hu: 'Természetes' },
      title: { en: 'Petra Photography' },
      subtitle: 'Photography',
      ctaLabel: 'View work',
      ctaHref: '#portfolio',
    });
  });

  it('adds, edits, reorders, and saves navigation links while preserving other language labels', async () => {
    await renderEditor('en');

    const navFieldset = container.querySelector('fieldset#navigation-links');
    const addButton = [...navFieldset.querySelectorAll('button')].find((button) => button.textContent.includes('Add link'));
    expect(addButton).not.toBeNull();

    await act(async () => {
      addButton.click();
    });

    const newLabel = container.querySelector('#navigation-links-1-label');
    const newHref = container.querySelector('#navigation-links-1-href');
    expect(newLabel).not.toBeNull();
    expect(newHref).not.toBeNull();

    await act(async () => {
      setInputValue(newLabel, 'Portfolio');
      setInputValue(newHref, '#portfolio');
    });

    await act(async () => {
      buttonByText('Save navigation').click();
      await Promise.resolve();
    });

    const savedPayload = saveSection.mock.calls[0][1];
    expect(savedPayload).toEqual({
      brand: 'PEPEGRAPHY',
      links: [
        { label: { en: 'About', hu: 'Rólam' }, href: '#about' },
        { label: { en: 'Portfolio', hu: '' }, href: '#portfolio' },
      ],
    });
    expect(() => validateStructuredField('navigation', 'links', savedPayload.links)).not.toThrow();
  });

  it('saves structured stats with string value and bilingual label matching contentModel validation', async () => {
    await renderEditor('en');
    const statValue = container.querySelector('#about-stats-0-value');
    const statLabel = container.querySelector('#about-stats-0-label');

    expect(statValue).not.toBeNull();
    expect(statLabel).not.toBeNull();

    await act(async () => {
      setInputValue(statValue, '10+');
      setInputValue(statLabel, 'Years');
    });

    await act(async () => {
      buttonByText('Save about').click();
      await Promise.resolve();
    });

    const savedPayload = saveSection.mock.calls[0][1];
    expect(savedPayload.stats).toEqual([
      { value: '10+', label: { en: 'Years', hu: 'Specialitások' } },
    ]);
    expect(() => validateStructuredField('about', 'stats', savedPayload.stats)).not.toThrow();
  });

  it('preserves commas and newlines in speciality descriptions without truncation', async () => {
    await renderEditor('en');
    const iconSelect = container.querySelector('#specialities-items-0-icon');
    const desc = container.querySelector('#specialities-items-0-description');
    expect(iconSelect?.tagName).toBe('SELECT');
    expect(iconSelect?.value).toBe('✦');
    expect(desc).not.toBeNull();

    const multilineText = 'Natural beauty, confidence, and personality.\nCaptured authentically.';
    await act(async () => {
      iconSelect.value = '◈';
      iconSelect.dispatchEvent(new Event('change', { bubbles: true }));
      setInputValue(desc, multilineText);
    });

    expect(desc.value).toBe(multilineText);

    await act(async () => {
      buttonByText('Save specialities').click();
      await Promise.resolve();
    });

    const savedPayload = saveSection.mock.calls[0][1];
    expect(savedPayload.items[0]).toEqual({
      icon: '◈',
      title: { en: 'Portraiture', hu: 'Portré' },
      description: { en: multilineText, hu: 'Természetes portrék' },
    });
    expect(() => validateStructuredField('specialities', 'items', savedPayload.items)).not.toThrow();
  });

  it('normalizes legacy array markdown body and allows clearing Hungarian markdown without snapping back to English', async () => {
    await renderEditor('en');
    const aboutBody = container.querySelector('#about-body');
    expect(aboutBody).not.toBeNull();

    await act(async () => {
      setInputValue(aboutBody, 'Line one\n\nLine two');
    });

    await act(async () => {
      buttonByText('Save about').click();
      await Promise.resolve();
    });

    const savedAbout = saveSection.mock.calls[0][1];
    expect(savedAbout.body).toEqual({
      en: 'Line one\n\nLine two',
      hu: 'First paragraph',
    });
    expect(() => validateStructuredField('about', 'body', savedAbout.body)).not.toThrow();

    await act(async () => {
      root.unmount();
    });
    await renderEditor('hu');
    const contactDesc = container.querySelector('#contact-description');
    expect(contactDesc.value).toBe('Kezdjünk beszélgetést.');

    await act(async () => {
      setInputValue(contactDesc, '');
    });

    expect(contactDesc.value).toBe('');
  });

  it('uploads an image for the About section and saves the new imageUrl', async () => {
    await renderEditor('en');
    const fileInput = container.querySelector('#about-image-url-upload');
    expect(fileInput).not.toBeNull();
    expect(container.querySelector('.admin-content-image-preview')?.getAttribute('src')).toBe('/petra.jpg');

    const file = new File(['portrait-bytes'], 'petra-new.jpg', { type: 'image/jpeg' });
    await act(async () => {
      Object.defineProperty(fileInput, 'files', { configurable: true, value: [file] });
      fileInput.dispatchEvent(new Event('change', { bubbles: true }));
    });

    await act(async () => {
      buttonByText('Upload image').click();
      await Promise.resolve();
    });

    expect(uploadImage).toHaveBeenCalledWith(file, 'about');
    expect(saveSection).toHaveBeenCalledWith('about', expect.objectContaining({
      imageUrl: 'https://cdn.example/about/petra-new.jpg',
    }));
    expect(container.querySelector('#about-image-url').value).toBe('https://cdn.example/about/petra-new.jpg');
    expect(container.textContent).toContain('About image uploaded and saved.');
  });

  it('shows the active language badge on translatable fields and omits it on shared fields', async () => {
    await renderEditor('hu');
    expect(container.querySelector('label[for="hero-title"] .admin-lang-badge')?.textContent).toBe('HU');
    expect(container.querySelector('label[for="about-body"] .admin-lang-badge')?.textContent).toBe('HU');
    expect(container.querySelector('label[for="contact-email"] .admin-lang-badge')).toBeNull();
    expect(container.querySelector('label[for="about-image-url"] .admin-lang-badge')).toBeNull();
  });

  it('warns when fallback content is active and disables a section while it saves', async () => {
    let resolveSave;
    saveSection.mockImplementation(() => new Promise((resolve) => { resolveSave = resolve; }));
    currentContext.value = { content: { siteContent }, error: new Error('CMS unavailable'), saveSection };
    await renderEditor();

    expect(container.querySelector('[role="alert"]')?.textContent).toContain('fallback');

    await act(async () => {
      buttonByText('Save hero').click();
    });

    expect(buttonByText('Saving hero…')?.matches(':disabled')).toBe(true);

    await act(async () => {
      resolveSave();
      await Promise.resolve();
    });

    expect(container.textContent).toContain('Hero saved.');
  });

  it('surfaces a rejected save as an alert without showing a fallback warning', async () => {
    saveSection.mockRejectedValue(new Error('Content service rejected update.'));
    await renderEditor();

    await act(async () => {
      buttonByText('Save hero').click();
      await Promise.resolve();
    });

    expect(container.querySelector('[role="alert"]')?.textContent).toBe('Content service rejected update.');
    expect(container.textContent).not.toContain('fallback content');
  });

  it('keeps every saving section disabled until that section request completes', async () => {
    const resolveSave = {};
    saveSection.mockImplementation((sectionKey) => new Promise((resolve) => { resolveSave[sectionKey] = resolve; }));
    await renderEditor();

    await act(async () => {
      buttonByText('Save hero').click();
    });
    await act(async () => {
      buttonByText('Save contact').click();
    });

    expect(buttonByText('Saving hero…')?.matches(':disabled')).toBe(true);
    expect(buttonByText('Saving contact…')?.matches(':disabled')).toBe(true);

    await act(async () => {
      resolveSave.hero();
      await Promise.resolve();
    });

    expect(buttonByText('Save hero')?.matches(':disabled')).toBe(false);
    expect(buttonByText('Saving contact…')?.matches(':disabled')).toBe(true);
  });
});
