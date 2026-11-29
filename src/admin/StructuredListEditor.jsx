// eslint-disable-next-line no-unused-vars -- required by Vitest's classic JSX transform.
import React from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { moveItem } from '../lib/contentModel';

function readSubFieldValue(item, subField, language) {
  const raw = item?.[subField.key];
  if (raw === undefined || raw === null) return '';
  if (!subField.bilingual) {
    if (typeof raw === 'string') return raw;
    if (typeof raw === 'object') return raw[language] ?? raw.en ?? '';
    return String(raw);
  }
  if (typeof raw === 'string') return raw;
  if (typeof raw === 'object') {
    if (typeof raw[language] === 'string') return raw[language];
    if (typeof raw.en === 'string') return raw.en;
  }
  return '';
}

function writeSubFieldValue(existing, subField, language, nextValue) {
  if (!subField.bilingual) return nextValue;
  if (typeof existing === 'string') {
    return { en: existing, hu: existing, [language]: nextValue };
  }
  if (existing && typeof existing === 'object' && !Array.isArray(existing)) {
    return { ...existing, [language]: nextValue };
  }
  return { en: '', hu: '', [language]: nextValue };
}

function createEmptyItem(subFields) {
  return Object.fromEntries(
    subFields.map((subField) => [
      subField.key,
      subField.bilingual
        ? { en: '', hu: '' }
        : (subField.defaultValue ?? ''),
    ]),
  );
}

export function StructuredListEditor({
  idPrefix,
  legend,
  description,
  items,
  subFields,
  itemLabel,
  addLabel,
  editingLanguage,
  onChange,
}) {
  const list = Array.isArray(items) ? items : [];

  const handleFieldChange = (index, subField, nextValue) => {
    const nextList = list.map((item, itemIndex) => {
      if (itemIndex !== index) return item;
      return {
        ...item,
        [subField.key]: writeSubFieldValue(item?.[subField.key], subField, editingLanguage, nextValue),
      };
    });
    onChange(nextList);
  };

  const handleAdd = () => {
    onChange([...list, createEmptyItem(subFields)]);
  };

  const handleRemove = (index) => {
    onChange(list.filter((_, itemIndex) => itemIndex !== index));
  };

  const handleMove = (index, direction) => {
    onChange(moveItem(list, index, direction));
  };

  return (
    <fieldset className="admin-list-editor" id={idPrefix}>
      <legend>{legend}</legend>
      {description && <p className="admin-list-editor-description">{description}</p>}

      {list.length === 0 ? (
        <p className="admin-empty-state">No {itemLabel.toLowerCase()}s yet. Add one below.</p>
      ) : (
        <div className="admin-list-items">
          {list.map((item, index) => (
            <div key={`${idPrefix}-${index}`} className="admin-list-item">
              <div className="admin-list-item-header">
                <span className="admin-list-item-title">
                  {itemLabel} {index + 1}
                </span>
                <div className="admin-list-item-actions">
                  <button
                    type="button"
                    className="admin-icon-button"
                    onClick={() => handleMove(index, 'up')}
                    disabled={index === 0}
                    title={`Move ${itemLabel.toLowerCase()} ${index + 1} up`}
                    aria-label={`Move ${itemLabel.toLowerCase()} ${index + 1} up`}
                  >
                    <ArrowUp size={15} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="admin-icon-button"
                    onClick={() => handleMove(index, 'down')}
                    disabled={index === list.length - 1}
                    title={`Move ${itemLabel.toLowerCase()} ${index + 1} down`}
                    aria-label={`Move ${itemLabel.toLowerCase()} ${index + 1} down`}
                  >
                    <ArrowDown size={15} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="admin-button-danger admin-list-remove-button"
                    onClick={() => handleRemove(index)}
                    aria-label={`Remove ${itemLabel.toLowerCase()} ${index + 1}`}
                  >
                    <Trash2 size={15} aria-hidden="true" />
                    <span>Remove</span>
                  </button>
                </div>
              </div>

              <div className="admin-list-item-fields" data-columns={subFields.some((f) => f.multiline) ? 'stacked' : 'grid'}>
                {subFields.map((subField) => {
                  const inputId = `${idPrefix}-${index}-${subField.key}`;
                  const value = readSubFieldValue(item, subField, editingLanguage);
                  const identifierProps = subField.identifier
                    ? { autoCorrect: 'off', autoCapitalize: 'none', spellCheck: false }
                    : {};

                  return (
                    <div
                      key={subField.key}
                      className={`admin-list-subfield ${subField.wide ? 'admin-list-subfield-wide' : ''}`}
                    >
                      <label htmlFor={inputId}>
                        {subField.label}
                        {subField.bilingual && (
                          <span className="admin-lang-badge">{editingLanguage.toUpperCase()}</span>
                        )}
                      </label>
                      {subField.multiline ? (
                        <textarea
                          id={inputId}
                          name={inputId}
                          value={value}
                          placeholder={subField.placeholder}
                          rows={subField.rows ?? 3}
                          onChange={(event) => handleFieldChange(index, subField, event.target.value)}
                        />
                      ) : subField.type === 'select' ? (
                        <select
                          id={inputId}
                          name={inputId}
                          value={value}
                          onChange={(event) => handleFieldChange(index, subField, event.target.value)}
                        >
                          {value && !(subField.options ?? []).some((opt) => opt.value === value) && (
                            <option value={value}>{value} (Current)</option>
                          )}
                          {(subField.options ?? []).map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          id={inputId}
                          name={inputId}
                          type={subField.type ?? 'text'}
                          value={value}
                          placeholder={subField.placeholder}
                          onChange={(event) => handleFieldChange(index, subField, event.target.value)}
                          {...identifierProps}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="admin-list-editor-footer">
        <button type="button" className="admin-button-secondary admin-list-add-button" onClick={handleAdd}>
          <Plus size={16} aria-hidden="true" />
          <span>{addLabel}</span>
        </button>
      </div>
    </fieldset>
  );
}
