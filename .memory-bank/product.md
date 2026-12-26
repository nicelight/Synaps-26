---
description: "Product brief (C4 L1): что это, для кого, core value, ограничения."
status: draft
source_of_truth:
  - .memory-bank/prd.md
  - doc/BRIEF.md
  - .memory-bank/glossary.md
---
# Product

## What this is
Synaps MVP is a Telegram Mini App for live local geo-social presence. The primary screen is a district map where users see status beams, short intent/status text, local conversations, social spots, trash spots and nearby characters.

The product is not a normal chat with a map attached. The map is a social radar: who is nearby, what they want now, where a conversation is happening, where the user can approach and how a first contact can become a trusted relationship.

## Core value
Product promise: `мой район живой, рядом есть люди, с которыми можно безопасно и понятно начать контакт`.

Core loop:
1. Open the map.
2. See people, statuses, beams, social spots and trash spots.
3. Join local communication through glade chat, whisper or district chat.
4. Build trust through conversation and physical proximity.
5. Become friends.
6. Join or create a family with friends.

## Audience
- Primary audience: local urban and district communities, roughly `16-35`.
- Main segments: people looking for nearby company, participants in local district life, and users who want to grow social links into friendship and family membership.

## Primary User Flow
1. User authenticates through Telegram Mini App.
2. System creates separate `Account` and `Character` records.
3. User chooses nickname/profile, gender, geo consent and a starting status.
4. User lands on the map and sees up to `30` nearby character beams in the current viewport.
5. User understands nearby intent through beam colors, status text and chat/whisper previews.
6. User joins public local communication via glade chat, district chat or one-to-one whisper.
7. User unlocks friendship through mutual public conversation and handshake-distance confirmation.
8. User joins or creates a family. Active family elders participate in governance and congress chat.

## Constraints / Non-Goals
- Privacy is product-level, not only technical: exact location is sensitive, `display_location` and `verified_location` are separate, and exact actions use server-verified location.
- Backend is authoritative for geo rules, visibility, access to chats and precise actions.
- MVP architecture is a modular layered monolith with vertical slices, not microservices.
- Realtime uses `SSE` behind `RealtimePublisher`; MVP does not use Redis, queues or external event brokers.
- Important mutations use `operation_id`; domain events are recorded through `OutboxEvent` in PostgreSQL.
- MVP does not implement resource economy, inventory, crafting, buildings, production, full mini-game gameplay, NPU/datasets or paid monetization.

## Source Artifacts
- [.memory-bank/prd.md](prd.md): detailed PRD and vertical slice list.
- [doc/BRIEF.md](../doc/BRIEF.md): compact product brief and privacy tone.
- [Глоссарий Synaps](glossary.md) — термины игры и продукта.
- [doc/EndpointMap.md](../doc/EndpointMap.md): initial endpoint/DTO/event map.
