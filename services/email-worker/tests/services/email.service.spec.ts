import nodemailer from 'nodemailer';
import { sendVerificationEmail, getTransporter } from '../../src/services/email.service';

jest.mock('nodemailer');
jest.mock('../../src/config/env', () => ({
  config: {
    smtp: {
      host: 'smtp.example.com',
      port: 587,
      secure: false,
      user: 'test@example.com',
      password: 'password123',
    },
    email: {
      from: 'noreply@example.com',
    },
    app: {
      verificationBaseUrl: 'http://localhost:3001',
    },
  },
}));

describe('Email Service', () => {
  let mockSendMail: jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();

    // Mock nodemailer transporter
    mockSendMail = jest.fn().mockResolvedValue({ messageId: 'test-message-id' });
    
    (nodemailer.createTransport as jest.Mock).mockReturnValue({
      sendMail: mockSendMail,
    });
  });

  describe('getTransporter', () => {
    it('should create a transporter with correct config', () => {
      getTransporter();

      expect(nodemailer.createTransport).toHaveBeenCalledWith(
        expect.objectContaining({
          host: 'smtp.example.com',
          port: 587,
          auth: {
            user: 'test@example.com',
            pass: 'password123',
          },
        })
      );
    });
  });

  describe('sendVerificationEmail', () => {
    it('should send verification email with correct parameters', async () => {
      const email = 'user@example.com';
      const token = 'test-verification-token-123';

      await sendVerificationEmail(email, token);

      expect(mockSendMail).toHaveBeenCalledTimes(1);
      expect(mockSendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          to: email,
          subject: 'Verify Email',
        })
      );
    });

    it('should include verification URL in email text', async () => {
      const email = 'user@example.com';
      const token = 'test-token-456';

      await sendVerificationEmail(email, token);

      const callArgs = mockSendMail.mock.calls[0][0];
      expect(callArgs.text).toContain('/api/v1/auth/verify-email');
      expect(callArgs.text).toContain(encodeURIComponent(token));
    });

    it('should include verification URL in email HTML', async () => {
      const email = 'user@example.com';
      const token = 'test-token-789';

      await sendVerificationEmail(email, token);

      const callArgs = mockSendMail.mock.calls[0][0];
      expect(callArgs.html).toContain('/api/v1/auth/verify-email');
      expect(callArgs.html).toContain(encodeURIComponent(token));
      expect(callArgs.html).toContain('Verify Email');
    });

    it('should properly encode special characters in token', async () => {
      const email = 'user@example.com';
      const token = 'token-with-special-chars-!@#$%';

      await sendVerificationEmail(email, token);

      const callArgs = mockSendMail.mock.calls[0][0];
      expect(callArgs.text).toContain(encodeURIComponent(token));
      expect(callArgs.html).toContain(encodeURIComponent(token));
    });

    it('should handle email sending errors gracefully', async () => {
      const email = 'user@example.com';
      const token = 'test-token';
      const error = new Error('SMTP connection failed');

      mockSendMail.mockRejectedValueOnce(error);

      await expect(sendVerificationEmail(email, token)).rejects.toThrow('SMTP connection failed');
    });

    it('should send to correct recipient email', async () => {
      const email = 'newuser@example.com';
      const token = 'test-token';

      await sendVerificationEmail(email, token);

      const callArgs = mockSendMail.mock.calls[0][0];
      expect(callArgs.to).toBe('newuser@example.com');
    });

    it('should construct correct verification URL', async () => {
      const email = 'test@example.com';
      const token = 'abc123def456';

      await sendVerificationEmail(email, token);

      const callArgs = mockSendMail.mock.calls[0][0];
      const expectedToken = encodeURIComponent(token);
      expect(callArgs.text).toContain(`token=${expectedToken}`);
      expect(callArgs.html).toContain(`token=${expectedToken}`);
    });
  });
});
