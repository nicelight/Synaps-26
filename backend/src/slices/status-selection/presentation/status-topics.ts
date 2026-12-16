import { getStatusTopicsResponse, type StatusTopicsResponse } from "../application/status-topics.js";

export const statusTopicsRoute = {
  method: "GET",
  path: "/api/v1/status-topics",
  auth: "character",
  operationId: false
} as const;

export function buildStatusTopicsResponse(): StatusTopicsResponse {
  return getStatusTopicsResponse();
}
