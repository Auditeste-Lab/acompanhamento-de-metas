import { createHash, randomBytes } from 'node:crypto';

export type MensagemEmail = { para: string; assunto: string; texto: string };

export type EnviarEmail = (msg: MensagemEmail) => Promise<void>;

export const hashToken = (t: string) => createHash('sha256').update(t).digest('hex');

export const novoToken = () => randomBytes(32).toString('base64url');

export function criarEnviarEmail(opts: {
  log?: { info: (o: object, msg?: string) => void; warn: (o: object, msg?: string) => void };
  smtpHost?: string;
  smtpPort?: number;
  smtpUser?: string;
  smtpPass?: string;
  smtpFrom?: string;
}): EnviarEmail {
  return async (msg) => {
    if (!opts.smtpHost) {
      opts.log?.warn({ para: msg.para, assunto: msg.assunto }, 'SMTP ausente: e-mail de redefinição não enviado');
      opts.log?.info({ texto: msg.texto }, 'conteúdo do e-mail de redefinição (somente log)');
      return;
    }
    const nodemailer = await import('nodemailer');
    const tx = nodemailer.createTransport({
      host: opts.smtpHost,
      port: opts.smtpPort ?? 587,
      secure: (opts.smtpPort ?? 587) === 465,
      auth: opts.smtpUser ? { user: opts.smtpUser, pass: opts.smtpPass ?? '' } : undefined,
    });
    await tx.sendMail({
      from: opts.smtpFrom ?? opts.smtpUser ?? 'metas@auditeste.com.br',
      to: msg.para,
      subject: msg.assunto,
      text: msg.texto,
    });
  };
}
