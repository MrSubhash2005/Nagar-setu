import { Express } from 'express';
import swaggerUi from 'swagger-ui-express';

const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'NAGAR SETU API',
    version: '1.0.0',
    description:
      'REST + Socket.IO API for NAGAR SETU — Multi-District Smart Civic Governance and Public Complaint Management Platform (Uttar Pradesh).',
  },
  servers: [{ url: '/api', description: 'API Base Path' }],
  components: {
    securitySchemes: {
      cookieAuth: { type: 'apiKey', in: 'cookie', name: 'ns_session' },
    },
  },
  paths: {
    '/health': { get: { summary: 'Health & integration configuration status', responses: { '200': { description: 'OK' } } } },
    '/auth/captcha-challenge': { get: { summary: 'Obtain Turnstile site key or local dev challenge', responses: { '200': { description: 'Challenge' } } } },
    '/auth/register': { post: { summary: 'Citizen password-based registration', responses: { '201': { description: 'Registered' } } } },
    '/auth/login': { post: { summary: 'Citizen / Authority login', responses: { '200': { description: 'Logged in' } } } },
    '/auth/admin/login': { post: { summary: 'Super Admin / District Admin login', responses: { '200': { description: 'Admin logged in' } } } },
    '/auth/logout': { post: { summary: 'Logout and revoke current session', responses: { '200': { description: 'Logged out' } } } },
    '/auth/me': { get: { summary: 'Current authenticated user profile', responses: { '200': { description: 'Current user' } } } },
    '/auth/sessions': { get: { summary: 'List active sessions', responses: { '200': { description: 'Sessions' } } } },
    '/districts': { get: { summary: 'List supported UP districts', responses: { '200': { description: 'Districts' } } } },
    '/districts/{slugOrId}': { get: { summary: 'Detailed district profile, departments, officials, tourism, locations', responses: { '200': { description: 'District detail' } } } },
    '/complaints': {
      get: { summary: 'List complaints scoped by user role/district/department', responses: { '200': { description: 'Paginated complaints' } } },
      post: { summary: 'Submit new complaint with atomic district ID & routing', responses: { '201': { description: 'Complaint created' } } },
    },
    '/complaints/track/{complaintNumber}': { get: { summary: 'Public anonymized status tracking by Complaint ID', responses: { '200': { description: 'Tracking detail' } } } },
    '/complaints/{id}/status': { patch: { summary: 'Update complaint lifecycle status', responses: { '200': { description: 'Updated' } } } },
    '/invitations': {
      get: { summary: 'Admin list authority invitations', responses: { '200': { description: 'Invitations' } } },
      post: { summary: 'Admin create single-use authority invitation', responses: { '201': { description: 'Created' } } },
    },
    '/invitations/redeem': { post: { summary: 'Authority registration via single-use invitation token', responses: { '201': { description: 'Pending approval' } } } },
    '/attachments/upload': { post: { summary: 'Upload photo/PDF attachment to private storage', responses: { '201': { description: 'Uploaded' } } } },
    '/ai/classify': { post: { summary: 'Bilingual AI complaint category & priority suggestion', responses: { '200': { description: 'Classification' } } } },
    '/ai/chat': { post: { summary: 'NAGAR SAHAYAK AI role-aware bilingual assistant', responses: { '200': { description: 'Reply' } } } },
    '/reports/public': { get: { summary: 'Aggregated anonymized public transparency statistics', responses: { '200': { description: 'Stats' } } } },
    '/audit': { get: { summary: 'Admin immutable audit log viewer', responses: { '200': { description: 'Audit logs' } } } },
  },
};

export function mountSwagger(app: Express) {
  app.get('/api/docs.json', (_req, res) => res.json(openApiSpec));
  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openApiSpec));
}
