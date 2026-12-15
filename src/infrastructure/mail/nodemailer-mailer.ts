import nodemailer, { type Transporter } from "nodemailer";
import type { Mailer, OutgoingEmail } from "@/domain/ports/mailer";
import { getEnv } from "@/infrastructure/config/env";

export class NodemailerMailer implements Mailer {
  private transporter?: Transporter;

  // El transporte se crea al primer envío (no al importar el módulo).
  private getTransporter(): Transporter {
    if (!this.transporter) {
      const env = getEnv();
      this.transporter = nodemailer.createTransport({
        host: env.SMTP_HOST,
        port: env.SMTP_PORT,
        secure: env.SMTP_PORT === 465,
        // Mailpit local no pide usuario; un SMTP real sí.
        auth:
          env.SMTP_USER && env.SMTP_PASSWORD
            ? { user: env.SMTP_USER, pass: env.SMTP_PASSWORD }
            : undefined,
        connectionTimeout: 5_000,
        socketTimeout: 10_000,
      });
    }
    return this.transporter;
  }

  async send(email: OutgoingEmail): Promise<void> {
    await this.getTransporter().sendMail({ from: getEnv().EMAIL_FROM, ...email });
  }
}
