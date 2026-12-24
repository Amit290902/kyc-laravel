'use client';

import { useState } from 'react';
import {
  FileCode2,
  Globe,
  KeyRound,
  Eye,
  EyeOff,
  Copy,
  Check,
  Terminal,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import type { Admin } from '@/lib/types';

export type ApiCredentials = {
  company_id: string;
  company_name: string;
  admin_name: string;
  admin_email: string;
  secure_key: string;
  total_active_clients: number;
  total_broadcasts: number;
  total_delivered: number;
  total_read: number;
  api_endpoint: string;
};

interface ApiDocumentationViewProps {
  apiDocs: ApiCredentials | null;
  loading: boolean;
  admin: Admin | null;
}

export default function ApiDocumentationView({
  apiDocs,
  loading,
  admin,
}: ApiDocumentationViewProps) {
  const [showKey, setShowKey] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [activeTabs, setActiveTabs] = useState<Record<string, 'curl' | 'response' | 'error'>>({
    send: 'curl',
    company: 'curl',
    messages: 'curl',
    recipients: 'curl',
    get_messages: 'curl',
    client_assign: 'curl',
  });

  const baseUrl = typeof window !== 'undefined' ? window.location.origin : 'https://worthmarketresearch.in';
  const secureKey = apiDocs?.secure_key || 'YOUR_SECURE_API_KEY_HERE';
  const companyId = apiDocs?.company_id || 'MR_0001';
  const companyName = apiDocs?.company_name || 'Worth Market Research';

  const copyToClipboard = (text: string, keyName: string) => {
    void navigator.clipboard.writeText(text);
    setCopiedKey(keyName);
    setTimeout(() => {
      setCopiedKey((curr) => (curr === keyName ? null : curr));
    }, 2000);
  };

  const setCardTab = (endpoint: string, tab: 'curl' | 'response' | 'error') => {
    setActiveTabs((prev) => ({ ...prev, [endpoint]: tab }));
  };

  // Pre-formatted curl commands and JSON responses
  const sendCurl = `curl -X POST "${baseUrl}/api/v1/send-message" \\
  -H "Authorization: Bearer ${secureKey}" \\
  -H "Content-Type: application/json" \\
  -H "Accept: application/json" \\
  -d '{
    "mobile": "9876543210,9123456789,9988776655",
    "subject": "Intraday Alert: Nifty Breakout",
    "message": "Buy NIFTY 25000 CE above 145, SL 120, Target 180/210. Trailing stop-loss recommended."
  }'`;

  const sendResponse = `{
  "success": true,
  "message": "Broadcast sent successfully to 2 active client(s).",
  "data": {
    "group_id": "8f3b2a19-c7d4-4e2b-a019-246e7f8d9a01",
    "subject": "Intraday Alert: Nifty Breakout",
    "recipient_count": 2,
    "total_numbers_received": 3,
    "matched_clients_count": 3,
    "skipped_count": 1,
    "firebase": {
      "queued": true,
      "recipient_count": 2
    }
  }
}`;

  const sendError = `{
  "success": false,
  "message": "The mobile (comma-separated mobile numbers) field is required.",
  "errors": {
    "mobile": [
      "The mobile field (comma-separated numbers or array) is required."
    ]
  }
}`;

  const companyCurl = `curl -X GET "${baseUrl}/api/v1/company-details" \\
  -H "Authorization: Bearer ${secureKey}" \\
  -H "Accept: application/json"`;

  const companyResponse = `{
  "success": true,
  "message": "Company details fetched successfully",
  "data": {
    "company_details": {
      "company_id": "${companyId}",
      "company_name": "${companyName}",
      "admin_name": "${apiDocs?.admin_name ?? admin?.name ?? 'Admin Desk'}",
      "admin_email": "${apiDocs?.admin_email ?? admin?.email ?? 'desk@worthmarketresearch.in'}",
      "secure_key": "${showKey ? secureKey : '••••••••••••••••••••••••••••••••'}",
      "total_active_clients": ${apiDocs?.total_active_clients ?? 0},
      "total_broadcasts": ${apiDocs?.total_broadcasts ?? 0},
      "total_delivered": ${apiDocs?.total_delivered ?? 0},
      "total_read": ${apiDocs?.total_read ?? 0},
      "api_endpoint": "${baseUrl}/api/v1/send-message"
    }
  }
}`;

  const messagesCurl = `curl -X GET "${baseUrl}/api/v1/messages?page=1&per_page=15" \\
  -H "Authorization: Bearer ${secureKey}" \\
  -H "Accept: application/json"`;

  const messagesResponse = `{
  "current_page": 1,
  "data": [
    {
      "id": 142,
      "group_id": "8f3b2a19-c7d4-4e2b-a019-246e7f8d9a01",
      "subject": "Intraday Alert: Nifty Breakout",
      "message": "Buy NIFTY 25000 CE above 145, SL 120, Target 180/210...",
      "recipient_count": ${apiDocs?.total_active_clients ?? 42},
      "read_count": 35,
      "unread_count": 7,
      "sent_at": "2026-10-14 14:45:00"
    }
  ],
  "first_page_url": "${baseUrl}/api/v1/messages?page=1",
  "from": 1,
  "last_page": 1,
  "per_page": 15,
  "total": ${apiDocs?.total_broadcasts ?? 1}
}`;

  const recipientsCurl = `curl -X GET "${baseUrl}/api/v1/recipients" \\
  -H "Authorization: Bearer ${secureKey}" \\
  -H "Accept: application/json"`;

  const recipientsResponse = `{
  "success": true,
  "data": [
    {
      "id": 101,
      "uuid": "4c2198be-81f3-4d7a-a63e-0f117bc01b44",
      "name": "Rahul Sharma",
      "email": "rahul.sharma@example.com",
      "status": "active"
    },
    {
      "id": 102,
      "uuid": "7a940f1c-5d23-4c90-b182-38e24c58a10d",
      "name": "Pooja Verma",
      "email": "pooja.verma@example.com",
      "status": "active"
    }
  ]
}`;

  const getMessagesCurl = `curl -X GET "${baseUrl}/api/v1/get-messages?client_id=12&page=1&per_page=25" \\
  -H "Authorization: Bearer ${secureKey}" \\
  -H "Accept: application/json"`;

  const getMessagesResponse = `{
  "success": true,
  "message": "Broadcast messages fetched successfully.",
  "data": {
    "client": {
      "id": 101,
      "name": "Rahul Sharma",
      "email": "rahul.sharma@example.com",
      "phone": "+91 9876543210",
      "sos": "SOS_U88W4I7G1PU2DEZLAZPT",
      "status": "active"
    },
    "metrics": {
      "total": 12,
      "unread": 3,
      "read": 9
    },
    "messages": [
      {
        "id": 142,
        "group_id": "8f3b2a19-c7d4-4e2b-a019-246e7f8d9a01",
        "subject": "Intraday Alert: Nifty Breakout",
        "message": "Buy NIFTY 25000 CE above 145, SL 120, Target 180/210...",
        "sender": "Worth Market Research Desk",
        "status": "delivered",
        "is_read": false,
        "sent_at": "2026-10-14T14:45:00.000000Z",
        "sent_at_formatted": "14 Oct 2026, 02:45 PM",
        "read_at": null
      }
    ],
    "pagination": {
      "current_page": 1,
      "last_page": 1,
      "per_page": 25,
      "total": 12,
      "has_more": false
    }
  }
}`;

  const clientAssignCurl = `curl -X POST "${baseUrl}/api/v1/client-assign-service" \\
  -H "Authorization: Bearer ${secureKey}" \\
  -H "Content-Type: application/json" \\
  -H "Accept: application/json" \\
  -d '{
    "name": "Rahul Sharma",
    "email": "rahul.sharma@example.com",
    "phone": "9876543210",
    "service_name": "Nifty Options Pro",
    "start_date": "2026-12-04",
    "end_date": "2027-01-04",
    "notes": "Onboarded from external CRM"
  }'`;

  const clientAssignResponse = `{
  "success": true,
  "message": "Client 'Rahul Sharma' created and service 'Nifty Options Pro' assigned successfully.",
  "data": {
    "client": {
      "id": 105,
      "uuid": "7b2e19c4-41d0-4b2f-9218-a1b2c3d4e5f6",
      "name": "Rahul Sharma",
      "email": "rahul.sharma@example.com",
      "phone": "9876543210",
      "password": "48291034",
      "sos": "SOS_A9X4K2L8P1M7Q3Z6W5R0",
      "status": "active",
      "created_at": "2026-12-04T17:15:00.000000Z"
    },
    "assigned_service": {
      "id": 88,
      "service_id": 3,
      "service_name": "Nifty Options Pro",
      "category_name": "Index Options",
      "plan_name": "Monthly",
      "start_date": "2026-12-04",
      "end_date": "2027-01-04",
      "status": "active"
    },
    "invoice": {
      "id": 54,
      "invoice_number": "INV-2026-0054",
      "total_amount": 17700,
      "status": "pending"
    }
  }
}`;

  const clientAssignError = `{
  "message": "A client with this email address already exists.",
  "errors": {
    "email": [
      "A client with this email address already exists."
    ]
  }
}`;

  return (
    <div className="api-docs-container">
      {/* Top Header */}
      <div className="api-docs-header">
        <div className="api-docs-header-left">
          <div className="api-docs-badge-row">
            <span className="api-global-pill">
              <span className="api-global-dot" />
              Global REST API Active
            </span>
            <span className="api-version-pill">v1.0 REST</span>
            <span className="api-auth-pill">Bearer Token & Query Auth</span>
          </div>
          <h1 className="api-docs-main-title">
            <FileCode2 size={26} style={{ color: 'var(--primary-teal)' }} />
            API Documentation
          </h1>
          <p className="api-docs-subtitle">
            Global REST API endpoints for automated CRM integrations, trading algorithms, alert bots & third-party software.
          </p>
        </div>

        <div className="api-docs-header-right">
          <div className="api-telemetry-badge">
            <Globe size={16} style={{ color: 'var(--primary-teal)' }} />
            <span>Base Domain: <strong>{typeof window !== 'undefined' ? window.location.hostname : 'worthmarketresearch.in'}</strong></span>
          </div>
        </div>
      </div>

      {/* PARAM / Credentials Card */}
      <div className="api-section-card api-credentials-card">
        <div className="api-card-header">
          <div className="api-card-header-icon teal">
            <KeyRound size={18} />
          </div>
          <div>
            <h3 className="api-card-title">Authentication & Company Credentials</h3>
            <p className="api-card-caption">
              Authenticate requests with this persistent secure key. CSRF protection is bypassed on all <code>/api/*</code> routes.
            </p>
          </div>
        </div>

        <div className="api-credentials-grid">
          {/* Company ID */}
          <div className="api-cred-item">
            <span className="api-cred-label">COMPANY ID</span>
            <div className="api-cred-field">
              <code>{loading ? 'Loading...' : companyId}</code>
              <button
                type="button"
                className="api-copy-mini-btn"
                onClick={() => copyToClipboard(companyId, 'company_id')}
                title="Copy Company ID"
              >
                {copiedKey === 'company_id' ? <Check size={14} style={{ color: '#10b981' }} /> : <Copy size={14} />}
              </button>
            </div>
          </div>

          {/* Secure Key */}
          <div className="api-cred-item">
            <span className="api-cred-label">SECURE KEY (API TOKEN)</span>
            <div className="api-cred-field">
              <code className="api-key-code">
                {loading
                  ? 'Loading token...'
                  : showKey
                  ? secureKey
                  : apiDocs?.secure_key
                  ? '••••••••••••••••••••••••••••••••'
                  : '••••••••••••••••'}
              </code>
              <div className="api-cred-actions">
                <button
                  type="button"
                  className="api-copy-mini-btn"
                  onClick={() => setShowKey(!showKey)}
                  title={showKey ? 'Hide Secure Key' : 'Reveal Secure Key'}
                >
                  {showKey ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
                <button
                  type="button"
                  className="api-copy-mini-btn"
                  onClick={() => copyToClipboard(secureKey, 'secure_key')}
                  title="Copy Secure Key"
                >
                  {copiedKey === 'secure_key' ? <Check size={14} style={{ color: '#10b981' }} /> : <Copy size={14} />}
                </button>
              </div>
            </div>
          </div>

          {/* Base URL */}
          <div className="api-cred-item">
            <span className="api-cred-label">BASE URL</span>
            <div className="api-cred-field">
              <code>{baseUrl}</code>
              <button
                type="button"
                className="api-copy-mini-btn"
                onClick={() => copyToClipboard(baseUrl, 'base_url')}
                title="Copy Base URL"
              >
                {copiedKey === 'base_url' ? <Check size={14} style={{ color: '#10b981' }} /> : <Copy size={14} />}
              </button>
            </div>
          </div>

          {/* Authorization Header */}
          <div className="api-cred-item">
            <span className="api-cred-label">AUTHORIZATION HEADER</span>
            <div className="api-cred-field">
              <code>Bearer {showKey ? secureKey : '••••••••••••••••'}</code>
              <button
                type="button"
                className="api-copy-mini-btn"
                onClick={() => copyToClipboard(`Bearer ${secureKey}`, 'auth_header')}
                title="Copy Authorization Header"
              >
                {copiedKey === 'auth_header' ? <Check size={14} style={{ color: '#10b981' }} /> : <Copy size={14} />}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ENDPOINT 1: SEND MESSAGE */}
      <div className="api-section-card">
        <div className="api-card-header">
          <span className="api-method-badge post">POST</span>
          <div className="api-endpoint-path">/api/v1/send-message</div>
          <span className="api-endpoint-tag">Broadcast to Clients</span>
        </div>
        <p className="api-card-caption">
          Broadcast a real-time advisory alert by comma-separated client mobile numbers (or <code>service_id</code>). The server verifies each client&apos;s active, non-expired service status automatically — expired clients are skipped.
        </p>

        {/* Code Tabs */}
        <div className="api-code-card">
          <div className="api-code-header">
            <div className="api-code-tabs">
              <button
                type="button"
                className={`api-code-tab ${activeTabs.send === 'curl' ? 'active' : ''}`}
                onClick={() => setCardTab('send', 'curl')}
              >
                <Terminal size={14} /> cURL
              </button>
              <button
                type="button"
                className={`api-code-tab ${activeTabs.send === 'response' ? 'active' : ''}`}
                onClick={() => setCardTab('send', 'response')}
              >
                <CheckCircle2 size={14} style={{ color: '#10b981' }} /> 200 OK Response
              </button>
              <button
                type="button"
                className={`api-code-tab ${activeTabs.send === 'error' ? 'active' : ''}`}
                onClick={() => setCardTab('send', 'error')}
              >
                <AlertTriangle size={14} style={{ color: '#ef4444' }} /> 422 Error Response
              </button>
            </div>
            <button
              type="button"
              className="api-copy-code-btn"
              onClick={() => {
                const text = activeTabs.send === 'curl' ? sendCurl : activeTabs.send === 'response' ? sendResponse : sendError;
                copyToClipboard(text, 'code_send');
              }}
            >
              {copiedKey === 'code_send' ? <Check size={14} style={{ color: '#10b981' }} /> : <Copy size={14} />}
              {copiedKey === 'code_send' ? 'Copied' : 'Copy'}
            </button>
          </div>

          <pre className="api-code-block">
            <code>
              {activeTabs.send === 'curl' ? sendCurl : activeTabs.send === 'response' ? sendResponse : sendError}
            </code>
          </pre>
        </div>

        {/* Parameters Table */}
        <div className="api-params-wrap">
          <h4 className="api-params-title">Payload Body Parameters (JSON)</h4>
          <table className="api-params-table">
            <thead>
              <tr>
                <th>Field</th>
                <th>Type</th>
                <th>Requirement</th>
                <th>Description</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><code>mobile</code></td>
                <td><span className="api-type-tag">string | array</span></td>
                <td><span className="api-req-tag required">Required</span></td>
                <td>Comma-separated mobile numbers string e.g. <code>&quot;9876543210,9123456789&quot;</code> or array. Saves message directly for matching existing clients.</td>
              </tr>
              <tr>
                <td><code>subject</code></td>
                <td><span className="api-type-tag">string</span></td>
                <td><span className="api-req-tag optional">Optional</span></td>
                <td>Headline / notification title (auto-generated from message if omitted).</td>
              </tr>
              <tr>
                <td><code>message</code></td>
                <td><span className="api-type-tag">string</span></td>
                <td><span className="api-req-tag required">Required</span></td>
                <td>Full market advice, stock recommendation, entry/exit levels or announcement text.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* ENDPOINT 2: GET MESSAGES (WITH OPTIONAL CLIENT_ID & PAGINATION) */}
      <div className="api-section-card">
        <div className="api-card-header">
          <span className="api-method-badge get">GET</span>
          <div className="api-endpoint-path">/api/v1/get-messages</div>
          <span className="api-endpoint-tag">Get Messages (Paginated)</span>
        </div>
        <p className="api-card-caption">
          Retrieve paginated messages. Pass <code>client_id</code> to fetch messages for a specific client, or omit it to fetch all messages.
        </p>

        <div className="api-code-card">
          <div className="api-code-header">
            <div className="api-code-tabs">
              <button
                type="button"
                className={`api-code-tab ${activeTabs.get_messages === 'curl' ? 'active' : ''}`}
                onClick={() => setCardTab('get_messages', 'curl')}
              >
                <Terminal size={14} /> cURL
              </button>
              <button
                type="button"
                className={`api-code-tab ${activeTabs.get_messages === 'response' ? 'active' : ''}`}
                onClick={() => setCardTab('get_messages', 'response')}
              >
                <CheckCircle2 size={14} style={{ color: '#10b981' }} /> 200 OK Response
              </button>
            </div>
            <button
              type="button"
              className="api-copy-code-btn"
              onClick={() => {
                const text = activeTabs.get_messages === 'curl' ? getMessagesCurl : getMessagesResponse;
                copyToClipboard(text, 'code_get_messages');
              }}
            >
              {copiedKey === 'code_get_messages' ? <Check size={14} style={{ color: '#10b981' }} /> : <Copy size={14} />}
              {copiedKey === 'code_get_messages' ? 'Copied' : 'Copy'}
            </button>
          </div>

          <pre className="api-code-block">
            <code>{activeTabs.get_messages === 'curl' ? getMessagesCurl : getMessagesResponse}</code>
          </pre>
        </div>

        <div className="api-params-wrap">
          <h4 className="api-params-title">Query Parameters</h4>
          <table className="api-params-table">
            <thead>
              <tr>
                <th>Parameter</th>
                <th>Type</th>
                <th>Requirement</th>
                <th>Description</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><code>client_id</code></td>
                <td><span className="api-type-tag">integer</span></td>
                <td><span className="api-req-tag optional">Optional</span></td>
                <td>Filter messages for a specific client ID. Omit to return all messages.</td>
              </tr>
              <tr>
                <td><code>page</code></td>
                <td><span className="api-type-tag">integer</span></td>
                <td><span className="api-req-tag optional">Optional</span></td>
                <td>Page number (default: <code>1</code>).</td>
              </tr>
              <tr>
                <td><code>per_page</code></td>
                <td><span className="api-type-tag">integer</span></td>
                <td><span className="api-req-tag optional">Optional</span></td>
                <td>Items per page (1–100, default: <code>25</code>).</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
