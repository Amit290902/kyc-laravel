'use client';

import React from 'react';
import { XCircle, ShieldCheck, MessageSquare, Inbox, Clock, AlertTriangle, AlertCircle, PhoneCall } from 'lucide-react';
import ClientPendingReviewCard from './ClientPendingReviewCard';
import ClientWeeklyAnalyticsChart from './ClientWeeklyAnalyticsChart';
import type {
  ClientDashboardData,
  ClientMessageCard,
  ClientMessageItem,
  ClientTab,
  KycProfile,
  ClientExpiredAlert,
} from '@/lib/types';

interface ClientDashboardTabProps {
  isKycApproved: boolean;
  isKycPending: boolean;
  isKycRejected: boolean;
  kycProfile: KycProfile | null;
  dashboardData: ClientDashboardData | null;
  messageCards: ClientMessageCard[];
  messagesList: ClientMessageItem[];
  navigateTab: (tab: ClientTab) => void;
  isExpired?: boolean;
  expiredAlert?: ClientExpiredAlert | null;
}

export default function ClientDashboardTab({
  isKycApproved,
  isKycPending,
  isKycRejected,
  kycProfile,
  dashboardData,
  messageCards,
  messagesList,
  navigateTab,
  isExpired = false,
  expiredAlert = null,
}: ClientDashboardTabProps) {
  if (!isKycApproved) {
    if (isKycRejected) {
      return (
        <div className="upzet-users-view">
          <div
            className="upzet-card"
            style={{
              maxWidth: '820px',
              margin: '30px auto',
              padding: '48px 36px',
              textAlign: 'center',
              border: '1px solid #fecaca',
            }}
          >
            <div
              style={{
                width: '72px',
                height: '72px',
                borderRadius: '50%',
                background: '#fef2f2',
                color: '#dc2626',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 22px',
              }}
            >
              <XCircle size={38} />
            </div>
            <h2 style={{ fontSize: '24px', fontWeight: 700, marginBottom: '12px', color: 'var(--text-primary)' }}>
              KYC Verification Action Required — Application Rejected
            </h2>
            <p style={{ fontSize: '14px', color: 'var(--text-muted)', lineHeight: 1.65, maxWidth: '580px', margin: '0 auto 24px' }}>
              {kycProfile?.rejection_reason || 'Your submitted documents require attention and could not be verified by compliance.'}
            </p>
            <button
              type="button"
              onClick={() => navigateTab('kyc')}
              className="upzet-btn upzet-btn-primary"
              style={{ padding: '10px 24px', fontSize: '14px', fontWeight: 600 }}
            >
              Update & Resubmit KYC
            </button>
          </div>
        </div>
      );
    }
    return <ClientPendingReviewCard />;
  }

  const kycPercent = isKycApproved ? 100 : isKycPending ? 50 : isKycRejected ? 15 : 0;
  const kycStatusTitle = isKycApproved
    ? 'Verified'
    : isKycPending
    ? 'Under Review'
    : isKycRejected
    ? 'Action Req'
    : 'Not Done';
  const kycStatusSubtitle = isKycApproved
    ? 'SEBI Verified'
    : isKycPending
    ? 'Verification In Review'
    : isKycRejected
    ? 'Documents Rejected'
    : 'Pending Submission';

  const totalMessagesCount =
    dashboardData?.total_messages !== undefined && dashboardData?.total_messages !== null
      ? Number(dashboardData.total_messages)
      : messageCards.find(c => c.id === 'total_messages')?.value !== undefined && messageCards.find(c => c.id === 'total_messages')?.value !== null
      ? Number(messageCards.find(c => c.id === 'total_messages')?.value)
      : Array.isArray(messagesList)
      ? messagesList.length
      : 0;

  const rawWeekly = dashboardData?.weekly_message_stats;
  const weeklyStats: { day: string; count: number }[] = Array.isArray(rawWeekly) && rawWeekly.length > 0
    ? rawWeekly.map(item => ({
        day: String(item?.day || ''),
        count: Number(item?.count || 0),
      }))
    : [
        { day: 'Mon', count: 0 },
        { day: 'Tue', count: 0 },
        { day: 'Wed', count: 0 },
        { day: 'Thu', count: 0 },
        { day: 'Fri', count: 0 },
        { day: 'Sat', count: 0 },
        { day: 'Sun', count: 0 },
      ];

  const rawRecent = dashboardData?.recent_messages;
  const recentMsgs: ClientMessageItem[] =
    Array.isArray(rawRecent) && rawRecent.length > 0
      ? rawRecent.slice(0, 3)
      : Array.isArray(messagesList) && messagesList.length > 0
      ? messagesList.slice(0, 3)
      : [];

  return (
    <div className="upzet-users-view" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Top Metrics Row: 2 Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: '24px',
        }}
        className="client-dash-metrics-grid"
      >
        {/* Card 1: KYC Status Card */}
        <div
          className="client-metric-card"
          onClick={() => navigateTab('kyc')}
          style={{
            cursor: 'pointer',
            padding: '24px 28px',
            borderRadius: '16px',
            background: 'var(--bg-card, #ffffff)',
            border: '1px solid var(--border-color, #e2e8f0)',
            boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            transition: 'all 0.2s ease',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
            {/* Radial Progress Gauge (Green) */}
            <div style={{ width: '68px', height: '68px', position: 'relative', flexShrink: 0 }}>
              <svg viewBox="0 0 36 36" style={{ width: '100%', height: '100%', transform: 'rotate(-90deg)' }}>
                <circle
                  cx="18"
                  cy="18"
                  r="15.5"
                  fill="none"
                  stroke="rgba(16, 185, 129, 0.12)"
                  strokeWidth="3.2"
                />
                <circle
                  cx="18"
                  cy="18"
                  r="15.5"
                  fill="none"
                  stroke={isKycApproved ? '#10b981' : isKycPending ? '#f59e0b' : '#ef4444'}
                  strokeWidth="3.2"
                  strokeDasharray="97.4"
                  strokeDashoffset={97.4 - (97.4 * kycPercent) / 100}
                  strokeLinecap="round"
                  style={{ transition: 'stroke-dashoffset 0.8s ease' }}
                />
              </svg>
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '14.5px',
                  fontWeight: 800,
                  color: 'var(--text-main, #0f172a)',
                }}
              >
                {kycPercent}%
              </div>
            </div>

            <div>
              <span style={{ fontSize: '13px', color: 'var(--text-muted, #64748b)', fontWeight: 500, display: 'block', marginBottom: '4px' }}>
                KYC Status
              </span>
              <h3 style={{ fontSize: '22px', fontWeight: 800, color: 'var(--text-main, #0f172a)', margin: '0 0 4px 0', letterSpacing: '-0.02em' }}>
                {kycStatusTitle}
              </h3>
              <span
                style={{
                  fontSize: '13px',
                  fontWeight: 600,
                  color: isKycApproved ? '#10b981' : isKycPending ? '#f59e0b' : '#ef4444',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                }}
              >
                {kycStatusSubtitle}
              </span>
            </div>
          </div>

          {/* Right Icon Badge */}
          <div
            style={{
              width: '48px',
              height: '48px',
              borderRadius: '50%',
              background: isKycApproved ? 'rgba(16, 185, 129, 0.12)' : isKycPending ? 'rgba(245, 158, 11, 0.12)' : 'rgba(239, 68, 68, 0.12)',
              color: isKycApproved ? '#10b981' : isKycPending ? '#f59e0b' : '#ef4444',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              border: `1px solid ${isKycApproved ? 'rgba(16, 185, 129, 0.25)' : 'rgba(245, 158, 11, 0.25)'}`,
            }}
          >
            <ShieldCheck size={24} strokeWidth={2.2} />
          </div>
        </div>

        {/* Card 2: Total Messages Card */}
        <div
          className="client-metric-card"
          onClick={() => navigateTab('messages')}
          style={{
            cursor: 'pointer',
            padding: '24px 28px',
            borderRadius: '16px',
            background: 'var(--bg-card, #ffffff)',
            border: '1px solid var(--border-color, #e2e8f0)',
            boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            transition: 'all 0.2s ease',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
            {/* Radial Progress Gauge (Blue) */}
            <div style={{ width: '68px', height: '68px', position: 'relative', flexShrink: 0 }}>
              <svg viewBox="0 0 36 36" style={{ width: '100%', height: '100%', transform: 'rotate(-90deg)' }}>
                <circle
                  cx="18"
                  cy="18"
                  r="15.5"
                  fill="none"
                  stroke="rgba(59, 130, 246, 0.12)"
                  strokeWidth="3.2"
                />
                <circle
                  cx="18"
                  cy="18"
                  r="15.5"
                  fill="none"
                  stroke="#3b82f6"
                  strokeWidth="3.2"
                  strokeDasharray="97.4"
                  strokeDashoffset={97.4 - (97.4 * 0.75)}
                  strokeLinecap="round"
                />
              </svg>
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '16px',
                  fontWeight: 800,
                  color: 'var(--text-main, #0f172a)',
                }}
              >
                {totalMessagesCount}
              </div>
            </div>

            <div>
              <span style={{ fontSize: '13px', color: 'var(--text-muted, #64748b)', fontWeight: 500, display: 'block', marginBottom: '4px' }}>
                Total Messages
              </span>
              <h3 style={{ fontSize: '22px', fontWeight: 800, color: 'var(--text-main, #0f172a)', margin: '0 0 4px 0', letterSpacing: '-0.02em' }}>
                {totalMessagesCount} Messages
              </h3>
              <span style={{ fontSize: '13px', color: 'var(--text-muted, #64748b)', fontWeight: 500 }}>
                From Research Desk
              </span>
            </div>
          </div>

          {/* Right Icon Badge */}
          <div
            style={{
              width: '48px',
              height: '48px',
              borderRadius: '50%',
              background: 'rgba(59, 130, 246, 0.12)',
              color: '#3b82f6',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              border: '1px solid rgba(59, 130, 246, 0.25)',
            }}
          >
            <MessageSquare size={22} strokeWidth={2.2} />
          </div>
        </div>
      </div>

      {/* Clean, subtle warning banner when partial service expiry exists */}
      {expiredAlert && !isExpired && (
        <div
          style={{
            background: '#fef2f2',
            border: '1px solid #fecaca',
            borderRadius: '12px',
            padding: '14px 18px',
            marginBottom: '20px',
            display: 'flex',
            alignItems: 'flex-start',
            gap: '12px',
            boxShadow: '0 1px 3px rgba(239, 68, 68, 0.05)',
          }}
        >
          <div
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '8px',
              background: 'rgba(239, 68, 68, 0.15)',
              color: '#dc2626',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              marginTop: '1px',
            }}
          >
            <AlertCircle size={18} />
          </div>
          <div style={{ flex: 1 }}>
            <strong style={{ fontSize: '13.5px', color: '#991b1b', display: 'block', marginBottom: '2px' }}>
              Service Expiry Notice
            </strong>
            <p style={{ margin: 0, fontSize: '12.5px', color: '#7f1d1d', lineHeight: 1.5 }}>
              {expiredAlert.message}
            </p>
            {expiredAlert.services && expiredAlert.services.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '8px' }}>
                {expiredAlert.services.map((svc: any, idx: number) => (
                  <span
                    key={svc.id ?? idx}
                    style={{
                      fontSize: '11px',
                      fontWeight: 700,
                      padding: '2px 8px',
                      borderRadius: '5px',
                      background: '#ffffff',
                      color: '#b91c1c',
                      border: '1px solid #fca5a5',
                    }}
                  >
                    {svc.name} {svc.expiryDate ? `(Expired ${svc.expiryDate})` : ''}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Conditionally Show Centered Expiry Card OR Messages & Analytics Grid */}
      {isExpired ? (
        <div
          className="upzet-card"
          style={{
            maxWidth: '820px',
            margin: '30px auto',
            padding: '48px 36px',
            textAlign: 'center',
            border: '1px solid #fecaca',
            background: 'var(--bg-card, #ffffff)',
          }}
        >
          <div
            style={{
              width: '72px',
              height: '72px',
              borderRadius: '50%',
              background: 'rgba(239, 68, 68, 0.12)',
              color: '#dc2626',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 22px',
            }}
          >
            <AlertTriangle size={38} />
          </div>

          <h2 style={{ fontSize: '24px', fontWeight: 700, marginBottom: '12px', color: 'var(--text-primary, #0f172a)' }}>
            Services Expired
          </h2>

          <p
            style={{
              fontSize: '15px',
              color: 'var(--text-muted, #64748b)',
              lineHeight: 1.65,
              maxWidth: '580px',
              margin: '0 auto 24px',
            }}
          >
            Your services have expired. Please contact our team to renew your services.
          </p>

          {expiredAlert?.services && expiredAlert.services.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '8px', marginBottom: '28px' }}>
              {expiredAlert.services.map((svc: any, idx: number) => (
                <span
                  key={svc.id ?? idx}
                  style={{
                    fontSize: '12px',
                    fontWeight: 600,
                    padding: '5px 12px',
                    borderRadius: '8px',
                    background: '#fef2f2',
                    border: '1px solid #fecaca',
                    color: '#991b1b',
                  }}
                >
                  {svc.name} {svc.expiryDate ? `(Expired ${svc.expiryDate})` : ''}
                </span>
              ))}
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <a
              href="mailto:support@kyc-portal.local"
              className="upzet-btn-primary"
              style={{
                padding: '12px 28px',
                fontSize: '14px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                textDecoration: 'none',
              }}
            >
              <PhoneCall size={16} />
              <span>Contact Support to Renew</span>
            </a>
          </div>
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 1.45fr) minmax(0, 1fr)',
            gap: '24px',
          }}
          className="client-dash-main-grid"
        >
        {/* Left Column: Messages This Week */}
        <ClientWeeklyAnalyticsChart data={weeklyStats} />

        {/* Right Column: Recent Messages */}
        <div
          className="client-recent-msgs-card"
          style={{
            padding: '24px 28px',
            borderRadius: '16px',
            background: 'var(--bg-card, #ffffff)',
            border: '1px solid var(--border-color, #e2e8f0)',
            boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '18px' }}>
            <h3 style={{ fontSize: '18px', fontWeight: 800, color: 'var(--text-main, #0f172a)', margin: 0 }}>
              Recent Messages
            </h3>
            {!isExpired && (
              <button
                type="button"
                onClick={() => navigateTab('messages')}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: '#2563eb',
                  fontSize: '13px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  padding: 0,
                }}
              >
                View All
              </button>
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {isExpired ? (
              <div
                style={{
                  padding: '36px 16px',
                  textAlign: 'center',
                  background: 'rgba(239, 68, 68, 0.05)',
                  borderRadius: '12px',
                  border: '1px solid rgba(239, 68, 68, 0.2)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '10px',
                }}
              >
                <div
                  style={{
                    width: '48px',
                    height: '48px',
                    borderRadius: '50%',
                    background: 'rgba(239, 68, 68, 0.12)',
                    color: '#dc2626',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Clock size={24} />
                </div>
                <strong style={{ fontSize: '15px', color: '#b91c1c' }}>Services Expired</strong>
                <p style={{ margin: 0, fontSize: '12.5px', color: 'var(--text-muted)', maxWidth: '300px', lineHeight: 1.5 }}>
                  {expiredAlert?.message || 'Your advisory services have expired. Please contact our research advisory desk to renew your subscription.'}
                </p>
                <button
                  type="button"
                  className="upzet-btn-primary"
                  onClick={() => navigateTab('messages')}
                  style={{ marginTop: '6px', fontSize: '12px', padding: '6px 16px' }}
                >
                  View Details &amp; Renew
                </button>
              </div>
            ) : recentMsgs.length === 0 ? (
              <div
                style={{
                  padding: '36px 16px',
                  textAlign: 'center',
                  color: 'var(--text-muted, #64748b)',
                  background: 'var(--bg-app, #f8fafc)',
                  borderRadius: '12px',
                  border: '1px dashed var(--border-color, #e2e8f0)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                }}
              >
                <Inbox size={32} style={{ opacity: 0.4, color: 'var(--text-muted, #64748b)' }} />
                <span style={{ fontSize: '14px', fontWeight: 600 }}>No Recent Messages</span>
                <span style={{ fontSize: '12px', opacity: 0.8 }}>When new research alerts are sent, they will appear here.</span>
              </div>
            ) : (
              recentMsgs.map(msg => (
                <div
                  key={msg.id}
                  className="client-recent-msg-item"
                  onClick={() => navigateTab('messages')}
                  style={{
                    background: 'var(--bg-app, #f8fafc)',
                    border: '1px solid var(--border-color, #e2e8f0)',
                    borderRadius: '12px',
                    padding: '16px 18px',
                    cursor: 'pointer',
                    transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
                  }}
                >
                  <p
                    style={{
                      fontSize: '13.5px',
                      fontWeight: 600,
                      color: 'var(--text-main, #0f172a)',
                      margin: '0 0 10px 0',
                      lineHeight: 1.5,
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                    }}
                  >
                    {msg.message || msg.preview}
                  </p>
                  <span
                    style={{
                      fontSize: '12px',
                      color: 'var(--text-subtle, #94a3b8)',
                      fontWeight: 500,
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                    }}
                  >
                    {msg.date}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
      )}
    </div>
  );
}
