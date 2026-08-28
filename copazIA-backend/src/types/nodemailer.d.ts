declare module 'nodemailer' {
  export interface Transporter {
    sendMail(mailOptions: {
      from: string;
      to: string;
      subject: string;
      text?: string;
      html?: string;
    }): Promise<unknown>;
    close?(): void;
  }

  export function createTransport(options: {
    host?: string;
    port?: number;
    secure?: boolean;
    requireTLS?: boolean;
    connectionTimeout?: number;
    greetingTimeout?: number;
    tls?: { minVersion?: string };
    auth?: { user: string; pass: string };
  }): Transporter;

  const nodemailer: {
    createTransport(options: {
      host?: string;
      port?: number;
      secure?: boolean;
      requireTLS?: boolean;
      connectionTimeout?: number;
      greetingTimeout?: number;
      tls?: { minVersion?: string };
      auth?: { user: string; pass: string };
    }): Transporter;
  };

  export default nodemailer;
}
