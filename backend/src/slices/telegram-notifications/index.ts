export {
  createInMemoryTelegramUpdateDeduplicator,
  handleTelegramWebhookRequest,
  isValidWebhookSecret,
  parseTelegramWebhookUpdate,
  telegramWebhookRoute,
  type ErrorEnvelope,
  type TelegramWebhookHandlerResult,
  type TelegramWebhookRequest,
  type TelegramWebhookResponse,
  type TelegramWebhookUpdate,
  type TelegramUpdateDeduplicator,
  type TelegramUpdateDispatcher
} from "./presentation/webhook.js";
