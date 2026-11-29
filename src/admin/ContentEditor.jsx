// eslint-disable-next-line no-unused-vars -- required by Vitest's classic JSX transform.
import React, { useRef, useState, useEffect } from 'react';
import { useContent } from '../context/ContentContext';
import { validateStructuredField } from '../lib/contentModel';
import { useToast } from './Toast';
import { MarkdownEditor } from './MarkdownEditor';
import { MediaUploader } from './MediaUploader';
import { StructuredListEditor } from './StructuredListEditor';

const TRANSLATABLE_FIELDS = {
  navigation: new Set(['brand']),
  hero: new Set(['eyebrow', 'title', 'subtitle', 'ctaLabel']),
  about: new Set(['eyebrow', 'title', 'body', 'imageAlt']),
  portfolio: new Set(['eyebrow', 'title', 'description']),
  specialities: new Set(['eyebrow', 'title', 'items']),
  booking: new Set(['eyebrow', 'title', 'features', 'ctaLabel']),
  contact: new Set(['eyebrow', 'title', 'description']),
  footer: new Set(['brand', 'tagline', 'copyright']),
};

const isTranslatable = (sectionKey, fieldKey) => TRANSLATABLE_FIELDS[sectionKey]?.has(fieldKey) ?? false;

const SPECIALITY_ICON_OPTIONS = [
  { value: '✦', label: '✦  Four-pointed star' },
  { value: '✧', label: '✧  Outline star' },
  { value: '◆', label: '◆  Solid diamond' },
  { value: '◇', label: '◇  Hollow diamond' },
  { value: '◈', label: '◈  Diamond with dot' },
  { value: '❖', label: '❖  Four diamonds' },
  { value: '❋', label: '❋  Eight-petal flower' },
  { value: '✿', label: '✿  Solid flower' },
  { value: '❀', label: '❀  Outline flower' },
  { value: '⬡', label: '⬡  Hexagon' },
  { value: '⬢', label: '⬢  Solid hexagon' },
  { value: '○', label: '○  Circle' },
  { value: '◉', label: '◉  Circle with dot' },
  { value: '◎', label: '◎  Concentric circles' },
  { value: '△', label: '△  Triangle' },
  { value: '★', label: '★  Solid five-point star' },
  { value: '☆', label: '☆  Outline five-point star' },
  { value: '♡', label: '♡  Heart' },
  { value: '∞', label: '∞  Infinity' },
  { value: '♂', label: '♂  Male symbol' },
  { value: '♀', label: '♀  Female symbol' },
];

const LIST_FIELD_CONFIGS = {
  'navigation-links': {
    itemLabel: 'Link',
    addLabel: 'Add link',
    subFields: [
      { key: 'label', label: 'Label', bilingual: true, placeholder: 'e.g. Portfolio' },
      { key: 'href', label: 'Link URL or anchor', bilingual: false, identifier: true, defaultValue: '#', placeholder: 'e.g. #portfolio or https://...' },
    ],
  },
  stats: {
    itemLabel: 'Stat',
    addLabel: 'Add stat',
    subFields: [
      { key: 'value', label: 'Value', bilingual: false, placeholder: 'e.g. 8 or 100%' },
      { key: 'label', label: 'Label', bilingual: true, placeholder: 'e.g. Specialities' },
    ],
  },
  specialities: {
    itemLabel: 'Speciality',
    addLabel: 'Add speciality',
    subFields: [
      { key: 'icon', label: 'Icon', type: 'select', options: SPECIALITY_ICON_OPTIONS, defaultValue: '✦', bilingual: false },
      { key: 'title', label: 'Title', bilingual: true, placeholder: 'e.g. Portraiture' },
      { key: 'description', label: 'Description', bilingual: true, multiline: true, wide: true, rows: 3, placeholder: 'Describe this speciality...' },
    ],
  },
  features: {
    itemLabel: 'Feature',
    addLabel: 'Add feature',
    subFields: [
      { key: 'title', label: 'Title', bilingual: true, wide: true, placeholder: 'e.g. No time limits' },
      { key: 'description', label: 'Description', bilingual: true, multiline: true, wide: true, rows: 3, placeholder: 'Describe this booking feature...' },
    ],
  },
};

const SECTION_SCHEMA = [
  {
    key: 'navigation',
    title: 'Navigation',
    fields: [
      { key: 'brand', label: 'Brand' },
      { key: 'links', label: 'Links', type: 'navigation-links', description: 'Add, reorder, or remove navigation links. Labels are saved per language; URLs are shared.' },
    ],
  },
  {
    key: 'hero',
    title: 'Hero',
    fields: [
      { key: 'eyebrow', label: 'Eyebrow' },
      { key: 'title', label: 'Title' },
      { key: 'subtitle', label: 'Subtitle' },
      { key: 'ctaLabel', label: 'Call to action label' },
      { key: 'ctaHref', label: 'Call to action link', identifier: true },
    ],
  },
  {
    key: 'about',
    title: 'About',
    fields: [
      { key: 'eyebrow', label: 'Eyebrow' },
      { key: 'title', label: 'Title' },
      { key: 'titleLineBreakAfterWords', label: 'Title line break after words', type: 'number' },
      { key: 'body', label: 'Body', type: 'markdown', description: 'Supports Markdown formatting.' },
      { key: 'imageUrl', label: 'Image URL', type: 'image', folder: 'about', identifier: true },
      { key: 'imageAlt', label: 'Image alternative text' },
      { key: 'stats', label: 'Stats', type: 'stats', description: 'Highlight key studio metrics. Values are shared; labels are saved per language.' },
    ],
  },
  {
    key: 'portfolio',
    title: 'Portfolio',
    fields: [
      { key: 'eyebrow', label: 'Eyebrow' },
      { key: 'title', label: 'Title' },
      { key: 'description', label: 'Description', type: 'markdown' },
    ],
  },
  {
    key: 'specialities',
    title: 'Specialities',
    fields: [
      { key: 'eyebrow', label: 'Eyebrow' },
      { key: 'title', label: 'Title' },
      { key: 'items', label: 'Items', type: 'specialities', description: 'Manage photography speciality cards. Icons are shared; titles and descriptions are saved per language.' },
    ],
  },
  {
    key: 'booking',
    title: 'Booking',
    fields: [
      { key: 'eyebrow', label: 'Eyebrow' },
      { key: 'title', label: 'Title' },
      { key: 'features', label: 'Features', type: 'features', description: 'Manage booking highlights shown above the call to action.' },
      { key: 'ctaLabel', label: 'Call to action label' },
      { key: 'ctaHref', label: 'Call to action link', identifier: true },
      { key: 'backgroundImageUrl', label: 'Background image URL', identifier: true },
    ],
  },
  {
    key: 'contact',
    title: 'Contact',
    fields: [
      { key: 'eyebrow', label: 'Eyebrow' },
      { key: 'title', label: 'Title' },
      { key: 'titleLineBreakAfterWords', label: 'Title line break after words', type: 'number' },
      { key: 'description', label: 'Description', type: 'markdown' },
      { key: 'email', label: 'Email', type: 'email', identifier: true },
      { key: 'phone', label: 'Phone', type: 'tel' },
    ],
  },
  {
    key: 'footer',
    title: 'Footer',
    fields: [
      { key: 'brand', label: 'Brand' },
      { key: 'tagline', label: 'Tagline' },
      { key: 'links', label: 'Links', type: 'navigation-links', description: 'Add, reorder, or remove footer links. Labels are saved per language; URLs are shared.' },
      { key: 'copyright', label: 'Copyright' },
    ],
  },
];

const fieldId = (sectionKey, fieldKey, suffix = '') => {
  const base = `${sectionKey}-${fieldKey.replaceAll(/([A-Z])/g, '-$1').toLowerCase()}`;
  return suffix ? `${base}-${suffix}` : base;
};

function fieldValue(value) {
  return value ?? '';
}

function readLocalized(value, language) {
  if (value === undefined || value === null) return '';
  if (typeof value === 'string' || typeof value === 'number') return value;
  if (typeof value === 'object' && !Array.isArray(value)) {
    const localized = value[language];
    if (typeof localized === 'string') return localized;
    const fallback = value.en;
    if (typeof fallback === 'string') return fallback;
  }
  return '';
}

function readMarkdownValue(rawValue, language) {
  if (typeof rawValue === 'string') return rawValue;
  if (Array.isArray(rawValue)) {
    return rawValue
      .map((item) => {
        if (typeof item === 'string') return item;
        if (item && typeof item === 'object') {
          if (typeof item[language] === 'string') return item[language];
          if (typeof item.en === 'string') return item.en;
        }
        return '';
      })
      .filter(Boolean)
      .join('\n\n');
  }
  if (rawValue && typeof rawValue === 'object') {
    if (typeof rawValue[language] === 'string') return rawValue[language];
    if (typeof rawValue.en === 'string') return rawValue.en;
  }
  return '';
}

function ensureLocalized(existing, language, nextValue) {
  if (typeof existing === 'string') {
    return { en: existing, [language]: nextValue };
  }
  if (Array.isArray(existing)) {
    return {
      en: readMarkdownValue(existing, 'en'),
      hu: readMarkdownValue(existing, 'hu'),
      [language]: nextValue,
    };
  }
  if (existing && typeof existing === 'object') {
    return { ...existing, [language]: nextValue };
  }
  return { [language]: nextValue };
}

export function ContentEditor({ editingLanguage = 'en' }) {
  const { content, error, saveSection } = useContent();
  const siteContent = content?.siteContent ?? {};
  const [edits, setEdits] = useState({});
  const [jsonEdits, setJsonEdits] = useState({});
  const [savingKeys, setSavingKeys] = useState({});
  const [feedback, setFeedback] = useState(null);
  const toast = useToast();

  const sectionContent = (section) => {
    const jsonValues = jsonEdits[section.key] ?? {};
    const parsedJson = Object.fromEntries(section.fields
      .filter((field) => field.type === 'json' && jsonValues[field.key] !== undefined)
      .map((field) => {
        try {
          const value = JSON.parse(jsonValues[field.key]);
          validateStructuredField(section.key, field.key, value);
          return [field.key, value];
        } catch {
          throw new Error(`Enter valid JSON matching ${field.description} for ${section.title} ${field.label}.`);
        }
      }));

    return { ...siteContent[section.key], ...edits[section.key], ...parsedJson };
  };

  const updateField = (sectionKey, field, value) => {
    setEdits((current) => ({
      ...current,
      [sectionKey]: { ...current[sectionKey], [field.key]: value },
    }));
  };

  const updateJsonField = (sectionKey, fieldKey) => (event) => {
    const value = event.target.value;
    setJsonEdits((current) => ({
      ...current,
      [sectionKey]: { ...current[sectionKey], [fieldKey]: value },
    }));
  };

  const save = async (section) => {
    setSavingKeys((current) => ({ ...current, [section.key]: true }));
    setFeedback(null);
    try {
      await saveSection(section.key, sectionContent(section));
      setFeedback({ type: 'success', message: `${section.title} saved.` });
      toast('Changes published');
    } catch (saveError) {
      setFeedback({
        type: 'error',
        message: saveError instanceof Error ? saveError.message : `Unable to save ${section.title.toLowerCase()}.`,
      });
      toast(saveError instanceof Error ? saveError.message : `Unable to save ${section.title.toLowerCase()}.`, 'error');
    } finally {
      setSavingKeys((current) => {
        const remaining = { ...current };
        delete remaining[section.key];
        return remaining;
      });
    }
  };

  const renderFieldEditor = (section, field) => {
    const id = fieldId(section.key, field.key);
    const storedValue = siteContent[section.key]?.[field.key];
    const editedValue = edits[section.key]?.[field.key];
    const translatable = isTranslatable(section.key, field.key);

    if (LIST_FIELD_CONFIGS[field.type]) {
      const config = LIST_FIELD_CONFIGS[field.type];
      return (
        <StructuredListEditor
          idPrefix={id}
          legend={`${section.title} ${field.label}`}
          description={field.description}
          items={editedValue ?? storedValue}
          subFields={config.subFields}
          itemLabel={config.itemLabel}
          addLabel={config.addLabel}
          editingLanguage={editingLanguage}
          onChange={(nextItems) => updateField(section.key, field, nextItems)}
        />
      );
    }

    if (field.type === 'markdown') {
      const currentValue = readMarkdownValue(editedValue ?? storedValue, editingLanguage);
      const updateCurrent = (text) => updateField(section.key, field, ensureLocalized(editedValue ?? storedValue, editingLanguage, text));
      return (
        <MarkdownEditor
          id={id}
          value={currentValue}
          onChange={updateCurrent}
        />
      );
    }

    if (field.type === 'json') {
      const jsonValue = jsonEdits[section.key]?.[field.key] ?? JSON.stringify(editedValue ?? storedValue ?? '', null, 2);
      return (
        <>
          <textarea id={id} name={id} value={jsonValue} onChange={updateJsonField(section.key, field.key)} aria-describedby={`${id}-help`} rows="8" />
          <small id={`${id}-help`}>{field.description}</small>
        </>
      );
    }

    const localizedValue = fieldValue(readLocalized(editedValue ?? storedValue, editingLanguage));

    if (field.type === 'image') {
      const imageUrl = String(localizedValue ?? '');
      const isSaving = Boolean(savingKeys[section.key]);
      return (
        <div className="admin-content-image-field">
          {imageUrl && (
            <div className="admin-content-image-preview-wrap">
              <img
                src={imageUrl}
                alt={`${section.title} current preview`}
                className="admin-content-image-preview"
              />
            </div>
          )}
          <input
            id={id}
            name={id}
            type="text"
            value={imageUrl}
            onChange={(event) => updateField(section.key, field, event.target.value)}
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
          />
          <MediaUploader
            id={`${id}-upload`}
            label="Upload new image"
            folder={field.folder ?? section.key}
            submitLabel="Upload image"
            disabled={isSaving}
            onUploaded={async ({ url }) => {
              updateField(section.key, field, url);
              await saveSection(section.key, { ...sectionContent(section), [field.key]: url });
              setFeedback({ type: 'success', message: `${section.title} image uploaded and saved.` });
              toast('Changes published');
            }}
          />
        </div>
      );
    }

    if (field.type === 'textarea') {
      return (
        <textarea
          id={id}
          name={id}
          value={localizedValue}
          onChange={(event) => updateField(
            section.key,
            field,
            translatable ? ensureLocalized(editedValue ?? storedValue, editingLanguage, event.target.value) : event.target.value,
          )}
          rows="4"
        />
      );
    }

    const numberCoerce = (event) => {
      const value = event.target.value;
      return field.type === 'number' && value !== '' ? Number(value) : value;
    };
    const identifierProps = field.identifier
      ? { autoCorrect: 'off', autoCapitalize: 'none', spellCheck: false }
      : {};

    return (
      <input
        id={id}
        name={id}
        type={field.type ?? 'text'}
        value={localizedValue}
        onChange={(event) => {
          const nextValue = numberCoerce(event);
          updateField(
            section.key,
            field,
            translatable ? ensureLocalized(editedValue ?? storedValue, editingLanguage, nextValue) : nextValue,
          );
        }}
        {...identifierProps}
      />
    );
  };

  const [activeSectionKey, setActiveSectionKey] = useState(SECTION_SCHEMA[0]?.key);
  const sectionRefs = useRef(new Map(SECTION_SCHEMA.map((section) => [section.key, null])));

  useEffect(() => {
    const handleHash = () => {
      const hash = window.location.hash.replace('#', '');
      const match = SECTION_SCHEMA.find((section) => `section-${section.key}` === hash);
      if (match) {
        setActiveSectionKey(match.key);
        sectionRefs.current.get(match.key)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    };

    handleHash();
    window.addEventListener('hashchange', handleHash);
    return () => window.removeEventListener('hashchange', handleHash);
  }, []);

  const selectSection = (sectionKey) => (event) => {
    event.preventDefault();
    setActiveSectionKey(sectionKey);
    const node = sectionRefs.current.get(sectionKey);
    if (node) {
      node.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    window.location.hash = `section-${sectionKey}`;
  };

  return (
    <div className="admin-content-editor">
      <nav className="admin-content-subnav" aria-label="Content sections">
        {SECTION_SCHEMA.map((section) => (
          <a
            key={section.key}
            href={`#section-${section.key}`}
            onClick={selectSection(section.key)}
            className={activeSectionKey === section.key ? 'admin-content-subnav-active' : undefined}
          >
            {section.title}
          </a>
        ))}
      </nav>
      {error && (
        <p className="admin-message" role="alert">
          The CMS is unavailable, so you are editing fallback content. Changes will save when the CMS is available.
        </p>
      )}
      {feedback && (
        <p className={feedback.type === 'error' ? 'admin-message' : undefined} role={feedback.type === 'error' ? 'alert' : 'status'}>
          {feedback.message}
        </p>
      )}
      {SECTION_SCHEMA.map((section) => {
        const isSaving = Boolean(savingKeys[section.key]);
        return (
          <section
            ref={(node) => { sectionRefs.current.set(section.key, node); }}
            id={`section-${section.key}`}
            className="admin-panel"
            key={section.key}
            aria-labelledby={`${section.key}-editor-title`}
          >
            <h3 id={`${section.key}-editor-title`}>{section.title}</h3>
            <fieldset disabled={isSaving}>
              {section.fields.map((field) => {
                const id = fieldId(section.key, field.key);
                const isStructuredList = Boolean(LIST_FIELD_CONFIGS[field.type]);
                const translatable = isTranslatable(section.key, field.key);
                return (
                  <div key={field.key} className="admin-field">
                    {!isStructuredList && (
                      <label htmlFor={id}>
                        {section.title} {field.label}
                        {translatable && (
                          <span className="admin-lang-badge">{editingLanguage.toUpperCase()}</span>
                        )}
                      </label>
                    )}
                    {renderFieldEditor(section, field)}
                  </div>
                );
              })}
              <button type="button" className="admin-button-secondary" onClick={() => save(section)}>
                {isSaving ? `Saving ${section.key}…` : `Save ${section.key}`}
              </button>
            </fieldset>
          </section>
        );
      })}
    </div>
  );
}
