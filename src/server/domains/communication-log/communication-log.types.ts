/**
 * Communication Log Domain - Types
 *
 * Type definitions for the unified communication log timeline.
 * System events (invitation sent, RSVP received, etc.) are derived from existing tables.
 * Only manual notes are stored in the HouseholdNote table.
 */

/**
 * Core HouseholdNote entity type (stored in DB)
 */
export type HouseholdNote = {
  id: string
  householdId: string
  weddingId: string
  message: string
  actorType: 'couple' | 'etta' | 'system'
  createdAt: Date
}

/**
 * Unified communication log entry - discriminated union of all timeline event types.
 * System events are derived at query time from existing tables.
 * Only NOTE entries come from the HouseholdNote table.
 */
/**
 * "Invitation sent" is recorded as a HouseholdNote with this actorType + message,
 * so marking a party as sent needs no schema change. These rows are shown as
 * INVITATION_SENT entries, never as manual notes.
 */
export const INVITATION_SENT_NOTE = { actorType: 'system', message: 'invitation_sent' } as const

export type CommunicationLogEntry =
  | {
      type: 'GUEST_LIST_ADDED'
      message: string
      date: Date
      eventId: string
      eventName: string
    }
  | {
      type: 'INVITATION_SENT'
      message: string
      date: Date
      id: string
    }
  | {
      type: 'RSVP_RECEIVED'
      message: string
      date: Date
      eventId: string
      eventName: string
      rsvp: string
      guestName: string
    }
  | {
      type: 'THANK_YOU_SENT'
      message: string
      date: Date
      eventId: string
      eventName: string
    }
  | {
      type: 'NOTE'
      message: string
      date: Date
      id: string
      actorType: 'couple' | 'etta'
    }
