'use client';

import { useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  HelpCircle,
} from 'lucide-react';
import { api, ApiError, errorMessage } from '@/lib/api';
import { toast } from '@/lib/alerts';
import type { ApiResult, FieldErrors, Faq, FaqStatus } from '@/lib/types';

interface FaqFormProps {
  faq: Faq | null;
  onBack: () => void;
  onSaved: () => void;
}

export default function FaqForm({
  faq,
  onBack,
  onSaved,
}: FaqFormProps) {
  const isEdit = !!faq;

  // Form states
  const [question, setQuestion] = useState(faq?.question ?? '');
  const [answer, setAnswer] = useState(faq?.answer ?? '');
  const [order, setOrder] = useState<number | string>(faq?.order ?? 1);
  const [status, setStatus] = useState<FaqStatus>(faq?.status ?? 'active');

  // UI & Error states
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrors({});

    try {
      const payload: Record<string, any> = {
        question: question.trim(),
        answer: answer.trim(),
        order: Number(order) || 1,
        status,
      };

      if (isEdit && faq) {
        await api<ApiResult<Faq>>(`/faqs/${faq.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        void toast('FAQ updated successfully.');
      } else {
        await api<ApiResult<Faq>>('/faqs', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        void toast('FAQ created successfully.');
      }

      onSaved();
    } catch (err) {
      if (err instanceof ApiError && err.status === 422) {
        setErrors(err.errors);
        void toast('Please correct the validation errors in the form.', 'error');
      } else {
        void toast(errorMessage(err), 'error');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="upzet-user-form-page">
      {/* Top Header & Breadcrumb */}
      <div className="user-form-header-row">
        <h1 className="user-form-title">{isEdit ? 'Edit FAQ' : 'Add New FAQ'}</h1>

        <div className="user-form-header-right">
          <button
            type="button"
            className="form-back-btn"
            onClick={onBack}
            disabled={busy}
            title="Back to FAQs"
            aria-label="Back to FAQs"
          >
            <ArrowLeft size={16} />
          </button>
          <div className="user-form-breadcrumb">
            <span>Dashboard</span>
            <span className="crumb-sep">/</span>
            <button type="button" className="crumb-link" onClick={onBack}>
              FAQs
            </button>
            <span className="crumb-sep">/</span>
            <span className="crumb-current">{isEdit ? 'Edit FAQ' : 'Add FAQ'}</span>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} noValidate className="user-form-grid">
        <div className="form-sections-stack">
          {/* Main Card */}
          <div className="upzet-card form-section-card">
            <div className="form-card-header">
              <div className="form-card-header-icon blue">
                <HelpCircle size={18} />
              </div>
              <div className="form-card-header-text">
                <h2>FAQ Information & Settings</h2>
                <p>Manage the question, answer, display sequence number, and visibility.</p>
              </div>
            </div>

            <div className="form-fields-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '18px 20px' }}>
              {/* 1. Question (col-6) */}
              <div className="form-field-group col-6" style={{ gridColumn: 'span 1' }}>
                <label className="field-label required" htmlFor="faq-question">
                  Question
                </label>
                <input
                  id="faq-question"
                  type="text"
                  className={`field-input ${errors.question ? 'is-invalid' : ''}`}
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="e.g. How will I receive research recommendations and alerts?"
                  style={{ height: '44px', minHeight: '44px', padding: '10px 14px', lineHeight: '22px' }}
                  required
                />
                {errors.question && <span className="field-error-msg">{errors.question[0]}</span>}
              </div>

              {/* 2. Answer (col-6, same height as Question) */}
              <div className="form-field-group col-6" style={{ gridColumn: 'span 1' }}>
                <label className="field-label required" htmlFor="faq-answer">
                  Answer
                </label>
                <textarea
                  id="faq-answer"
                  rows={1}
                  className={`field-textarea ${errors.answer ? 'is-invalid' : ''}`}
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  placeholder="Enter the full, clear answer..."
                  style={{ width: '100%', height: '44px', minHeight: '44px', padding: '10px 14px', lineHeight: '22px', borderRadius: '8px', border: '1px solid var(--border-color)', background: 'var(--bg-input, transparent)', color: 'inherit', resize: 'vertical' }}
                  required
                />
                {errors.answer && <span className="field-error-msg">{errors.answer[0]}</span>}
              </div>

              {/* 3. Display Order Number (col-6) */}
              <div className="form-field-group col-6" style={{ gridColumn: 'span 1' }}>
                <label className="field-label required" htmlFor="faq-order">
                  Display Order Number
                </label>
                <input
                  id="faq-order"
                  type="number"
                  min="1"
                  step="1"
                  className={`field-input ${errors.order ? 'is-invalid' : ''}`}
                  value={order}
                  onChange={(e) => setOrder(e.target.value)}
                  placeholder="1, 2, 3, 4..."
                  style={{ height: '44px', minHeight: '44px' }}
                  required
                />
                <small className="text-muted" style={{ display: 'block', marginTop: '4px', fontSize: '12px' }}>
                  Set <b>1</b> to show at the top, <b>2</b> for second, etc. (Ascending sort)
                </small>
                {errors.order && <span className="field-error-msg">{errors.order[0]}</span>}
              </div>

              {/* 4. Publication Status (col-6) */}
              <div className="form-field-group col-6" style={{ gridColumn: 'span 1' }}>
                <label className="field-label required" htmlFor="faq-status">
                  Publication Status
                </label>
                <select
                  id="faq-status"
                  className={`field-select ${errors.status ? 'is-invalid' : ''}`}
                  value={status}
                  onChange={(e) => setStatus(e.target.value as FaqStatus)}
                  style={{ width: '100%', height: '44px', minHeight: '44px', padding: '10px 14px', borderRadius: '8px', border: '1px solid var(--border-color)', background: 'var(--bg-card, transparent)', color: 'inherit' }}
                >
                  <option value="active">Active (Visible on Website)</option>
                  <option value="inactive">Inactive (Hidden from Website)</option>
                </select>
                <small className="text-muted" style={{ display: 'block', marginTop: '4px', fontSize: '12px' }}>
                  Inactive FAQs are completely hidden from all website pages.
                </small>
                {errors.status && <span className="field-error-msg">{errors.status[0]}</span>}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Actions Bar */}
        <div
          className="user-form-actions-bar"
          style={{
            marginTop: '32px',
            paddingTop: '20px',
            borderTop: '1px solid var(--border-color)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-end',
            gap: '12px',
          }}
        >
          <button
            type="button"
            className="upzet-btn-secondary"
            onClick={onBack}
            disabled={busy}
          >
            Cancel
          </button>
          <button
            type="submit"
            className="upzet-btn-primary"
            disabled={busy}
          >
            {busy && (
              <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true" style={{ marginRight: '6px' }} />
            )}
            <span>{isEdit ? 'Update FAQ' : 'Add FAQ'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
