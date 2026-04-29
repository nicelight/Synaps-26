export interface TelegramWebhookConfig {
  readonly webhookSecret: string | null;
}

export function parseTelegramWebhookConfig(env: Record<string, string | undefined>): TelegramWebhookConfig {
  const rawSecret = env.TELEGRAM_WEBHOOK_SECRET?.trim();
  return { webhookSecret: rawSecret || null };
}
