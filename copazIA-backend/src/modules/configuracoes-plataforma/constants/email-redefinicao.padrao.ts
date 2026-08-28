export const ASSUNTO_EMAIL_PADRAO = 'Redefinição de senha — CopazIA';

export const CORPO_HTML_EMAIL_PADRAO = `<div class="email-bg" style="background:#f4f5f7;padding:32px 16px;font-family:Arial,Helvetica,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" class="email-card" bgcolor="#ffffff" style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e2e8f0;">
    <tr>
      <td class="email-header" bgcolor="#0f172a" style="background:#0f172a;padding:28px 32px;text-align:center;">
        <p style="margin:0;font-size:22px;font-weight:700;color:#ffffff;letter-spacing:0.04em;">CopazIA</p>
      </td>
    </tr>
    <tr>
      <td style="padding:36px 32px 8px;">
        <h1 class="email-title" style="margin:0 0 16px;font-size:20px;line-height:1.3;color:#0f172a;font-weight:700;">Redefinição de senha</h1>
        <p class="email-text" style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#334155;">Olá, <strong>{{nomeUsuario}}</strong>,</p>
        <p class="email-text" style="margin:0 0 24px;font-size:14px;line-height:1.6;color:#334155;">Recebemos um pedido para redefinir a senha da sua conta no CopazIA. Clique no botão abaixo para criar uma nova senha.</p>
        <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 auto 28px;">
          <tr>
            <td class="email-btn-cell" bgcolor="#0f172a" style="border-radius:8px;background:#0f172a;">
              <a href="{{link}}" class="email-btn" style="display:inline-block;padding:13px 28px;font-size:14px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:8px;">Criar nova senha</a>
            </td>
          </tr>
        </table>
        <p class="email-hint" style="margin:0 0 4px;font-size:12px;line-height:1.6;color:#94a3b8;">Este link expira em {{validadeMinutos}} minutos.</p>
        <p class="email-hint" style="margin:0 0 24px;font-size:12px;line-height:1.6;color:#94a3b8;">Se você não solicitou essa alteração, ignore este e-mail — sua senha permanecerá a mesma.</p>
      </td>
    </tr>
    <tr>
      <td class="email-footer" bgcolor="#f8fafc" style="padding:18px 32px;background:#f8fafc;border-top:1px solid #e2e8f0;text-align:center;">
        <p class="email-footer-text" style="margin:0;font-size:11px;color:#94a3b8;">Este é um e-mail automático, não responda.</p>
      </td>
    </tr>
  </table>
</div>`;
