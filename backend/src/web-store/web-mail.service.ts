import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';

export interface ContactoEmailParams {
  destinatario: string;
  copia?: string | null;
  empresaNombre: string;
  logoUrl?: string | null;
  colorPrimario: string;
  colorSecundario: string;
  mensaje: {
    nombre: string;
    telefono?: string | null;
    email?: string | null;
    asunto?: string | null;
    mensaje: string;
    fecha: Date;
  };
}

@Injectable()
export class WebMailService {
  private readonly logger = new Logger(WebMailService.name);
  private readonly transporter: Transporter | null = null;
  private readonly smtpFrom: string;

  constructor(private readonly configService: ConfigService) {
    const host = this.configService.get<string>('SMTP_HOST')?.trim();
    const portRaw = this.configService.get<string | number>('SMTP_PORT');
    const port = portRaw ? Number(portRaw) : 587;
    const user = this.configService.get<string>('SMTP_USER')?.trim();
    const pass = this.configService.get<string>('SMTP_PASS')?.trim();
    this.smtpFrom =
      this.configService.get<string>('SMTP_FROM')?.trim() ||
      (user ? `"Mercurio Web" <${user}>` : 'Mercurio Web <notificaciones@mercurioventas.com>');

    if (host && user && pass && !Number.isNaN(port)) {
      this.transporter = nodemailer.createTransport({
        host,
        port,
        secure: port === 465,
        auth: {
          user,
          pass,
        },
      });
      this.logger.log(
        `WebMailService initialized with SMTP host ${host}:${port}`,
      );
    } else {
      this.logger.warn(
        'SMTP_* variables not configured. WebMailService running in safe log-only mode.',
      );
    }
  }

  async enviarNotificacionContacto(params: ContactoEmailParams): Promise<void> {
    const destinatario = (params.destinatario || '').trim();
    if (!destinatario) {
      this.logger.warn(
        `No hay correo destinatario configurado para "${params.empresaNombre}". Notificación omitida.`,
      );
      return;
    }

    const asuntoBase = params.mensaje.asunto?.trim()
      ? `Nueva consulta web: ${params.mensaje.asunto.trim()}`
      : `Nuevo mensaje web de ${params.mensaje.nombre}`;
    const subject = `[${params.empresaNombre}] ${asuntoBase}`;

    if (!this.transporter) {
      this.logger.warn(
        `[SMTP no configurado] Notificación omitida (modo seguro) -> Para: ${destinatario}${params.copia ? ` | CC: ${params.copia}` : ''} | Asunto: "${subject}"`,
      );
      return;
    }

    const html = this.buildContactHtml(params);
    const text = this.buildContactPlainText(params);

    const mailOptions: nodemailer.SendMailOptions = {
      from: this.smtpFrom,
      to: destinatario,
      subject,
      text,
      html,
    };

    if (
      params.copia &&
      params.copia.trim() &&
      params.copia.trim().toLowerCase() !== destinatario.toLowerCase()
    ) {
      mailOptions.cc = params.copia.trim();
    }

    if (params.mensaje.email && params.mensaje.email.trim()) {
      mailOptions.replyTo = params.mensaje.email.trim();
    }

    await this.transporter.sendMail(mailOptions);
    this.logger.log(
      `Correo de contacto enviado a ${destinatario} (Empresa: ${params.empresaNombre})`,
    );
  }

  private buildContactHtml(params: ContactoEmailParams): string {
    const primary = this.sanitizeHexColor(params.colorPrimario, '#2563eb');
    const secondary = this.sanitizeHexColor(params.colorSecundario, '#0f172a');
    const empresaNombreSafe = this.escapeHtml(
      params.empresaNombre || 'Tu Empresa',
    );
    const nombreSafe = this.escapeHtml(params.mensaje.nombre);
    const telefonoRaw = (params.mensaje.telefono || '').trim();
    const telefonoSafe = telefonoRaw
      ? this.escapeHtml(telefonoRaw)
      : 'No proporcionado';
    const emailRaw = (params.mensaje.email || '').trim();
    const emailSafe = emailRaw
      ? this.escapeHtml(emailRaw)
      : 'No proporcionado';
    const asuntoRaw = (params.mensaje.asunto || '').trim();
    const asuntoSafe = asuntoRaw
      ? this.escapeHtml(asuntoRaw)
      : 'Consulta general desde sitio web';
    const mensajeSafe = this.escapeHtml(params.mensaje.mensaje).replace(
      /\r?\n/g,
      '<br/>',
    );

    const fechaFormateada = this.escapeHtml(
      new Intl.DateTimeFormat('es-CO', {
        dateStyle: 'long',
        timeStyle: 'short',
      }).format(params.mensaje.fecha || new Date()),
    );

    const publicLogo =
      params.logoUrl && params.logoUrl.trim().startsWith('https://')
        ? this.escapeHtml(params.logoUrl.trim())
        : null;
    const monogram = this.escapeHtml(
      (params.empresaNombre || 'M').trim().charAt(0).toUpperCase() || 'M',
    );

    const logoBlock = publicLogo
      ? `<img src="${publicLogo}" alt="${empresaNombreSafe}" style="max-height:48px;max-width:160px;object-fit:contain;border-radius:8px;background:#ffffff;padding:6px 10px;display:inline-block;" />`
      : `<div style="width:48px;height:48px;line-height:48px;border-radius:14px;background:rgba(255,255,255,0.18);border:1px solid rgba(255,255,255,0.28);color:#ffffff;font-size:22px;font-weight:800;text-align:center;display:inline-block;">${monogram}</div>`;

    const waDigits = telefonoRaw.replace(/\D+/g, '');
    const waText = encodeURIComponent(
      `Hola ${params.mensaje.nombre}, gracias por escribirnos desde la página web de ${params.empresaNombre}${asuntoRaw ? ` sobre "${asuntoRaw}"` : ''}. `,
    );
    const waButton = waDigits
      ? `<a href="https://wa.me/${waDigits}?text=${waText}" target="_blank" style="display:inline-block;padding:12px 22px;margin:4px 6px;border-radius:10px;background-color:#10b981;color:#ffffff;font-size:14px;font-weight:700;text-decoration:none;">Responder por WhatsApp</a>`
      : '';

    const mailSubject = encodeURIComponent(
      `Re: ${asuntoRaw || 'Tu consulta en ' + params.empresaNombre}`,
    );
    const emailButton = emailRaw
      ? `<a href="mailto:${this.escapeHtml(emailRaw)}?subject=${mailSubject}" style="display:inline-block;padding:12px 22px;margin:4px 6px;border-radius:10px;background-color:${primary};color:#ffffff;font-size:14px;font-weight:700;text-decoration:none;">Responder por Correo</a>`
      : '';

    return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Nuevo Mensaje Web - ${empresaNombreSafe}</title>
</head>
<body style="margin:0;padding:0;background-color:#f4f6f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1e293b;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f4f6f9;padding:32px 14px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:600px;background-color:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 8px 30px rgba(15,23,42,0.08);border:1px solid #e2e8f0;">
          <!-- Header -->
          <tr>
            <td style="background-color:${secondary};background:linear-gradient(135deg, ${secondary} 0%, ${primary} 100%);padding:32px 28px;text-align:left;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td style="padding-bottom:18px;">
                    ${logoBlock}
                  </td>
                  <td align="right" valign="top" style="padding-bottom:18px;">
                    <span style="display:inline-block;padding:6px 12px;border-radius:999px;background-color:rgba(255,255,255,0.18);border:1px solid rgba(255,255,255,0.28);color:#ffffff;font-size:11px;font-weight:700;letter-spacing:0.6px;text-transform:uppercase;">Nuevo Mensaje Web</span>
                  </td>
                </tr>
              </table>
              <h1 style="margin:0;color:#ffffff;font-size:22px;line-height:1.3;font-weight:800;">Tienes una nueva consulta desde tu página</h1>
              <p style="margin:8px 0 0 0;color:rgba(255,255,255,0.86);font-size:14px;line-height:1.5;">${empresaNombreSafe} recibió un mensaje a través del formulario Contáctenos.</p>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding:28px;">
              <!-- Visitor Info Card -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;margin-bottom:22px;">
                <tr>
                  <td style="padding:18px 20px;">
                    <p style="margin:0 0 12px 0;font-size:11px;font-weight:800;letter-spacing:0.8px;text-transform:uppercase;color:#64748b;">Datos del Visitante</p>
                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="font-size:14px;line-height:1.6;">
                      <tr>
                        <td width="130" style="padding:4px 0;color:#64748b;font-weight:600;vertical-align:top;">👤 Nombre:</td>
                        <td style="padding:4px 0;color:#0f172a;font-weight:700;">${nombreSafe}</td>
                      </tr>
                      <tr>
                        <td width="130" style="padding:4px 0;color:#64748b;font-weight:600;vertical-align:top;">📱 Teléfono:</td>
                        <td style="padding:4px 0;color:#0f172a;font-weight:600;">${telefonoSafe}</td>
                      </tr>
                      <tr>
                        <td width="130" style="padding:4px 0;color:#64748b;font-weight:600;vertical-align:top;">✉️ Correo:</td>
                        <td style="padding:4px 0;color:#0f172a;">${emailSafe}</td>
                      </tr>
                      <tr>
                        <td width="130" style="padding:4px 0;color:#64748b;font-weight:600;vertical-align:top;">📌 Asunto:</td>
                        <td style="padding:4px 0;color:${primary};font-weight:700;">${asuntoSafe}</td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <!-- Message Quote Box -->
              <p style="margin:0 0 8px 0;font-size:11px;font-weight:800;letter-spacing:0.8px;text-transform:uppercase;color:#64748b;">Mensaje del Cliente</p>
              <div style="background-color:#ffffff;border:1px solid #e2e8f0;border-left:4px solid ${primary};border-radius:10px;padding:18px 20px;font-size:15px;line-height:1.65;color:#1e293b;margin-bottom:26px;">
                ${mensajeSafe}
              </div>

              <!-- Quick Action CTAs -->
              ${
                waButton || emailButton
                  ? `<div style="text-align:center;padding-top:4px;padding-bottom:8px;">
                      ${waButton}
                      ${emailButton}
                    </div>`
                  : ''
              }
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color:#f8fafc;border-top:1px solid #e2e8f0;padding:18px 28px;text-align:center;">
              <p style="margin:0 0 4px 0;font-size:12px;color:#64748b;font-weight:600;">Recibido el ${fechaFormateada}</p>
              <p style="margin:0;font-size:11px;color:#94a3b8;">Mensaje recibido automáticamente desde tu sitio web en Mercurio</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
  }

  private buildContactPlainText(params: ContactoEmailParams): string {
    return [
      `Nuevo mensaje desde tu página web (${params.empresaNombre})`,
      '--------------------------------------------------',
      `Nombre: ${params.mensaje.nombre}`,
      `Teléfono: ${params.mensaje.telefono || 'No proporcionado'}`,
      `Correo: ${params.mensaje.email || 'No proporcionado'}`,
      `Asunto: ${params.mensaje.asunto || 'Consulta general'}`,
      '',
      'Mensaje:',
      params.mensaje.mensaje,
      '',
      'Mensaje recibido automáticamente desde tu sitio web en Mercurio.',
    ].join('\n');
  }

  private escapeHtml(value: string): string {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  private sanitizeHexColor(raw: string | null | undefined, fallback: string): string {
    const value = (raw || '').trim();
    return /^#[0-9a-fA-F]{3,8}$/.test(value) ? value : fallback;
  }
}
