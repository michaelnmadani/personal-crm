export type LabeledValue = { label: string; value: string }

export type ContactKind = 'business' | 'personal' | 'both'

export type Contact = {
  id: string
  user_id: string
  first_name: string
  last_name: string | null
  nickname: string | null
  kind: ContactKind
  company: string | null
  title: string | null
  emails: LabeledValue[]
  phones: LabeledValue[]
  location: string | null
  website: string | null
  linkedin_url: string | null
  photo_url: string | null
  birthday: string | null
  /** false when only the day and month are known (year stored as the 2000 sentinel) */
  birthday_has_year: boolean
  how_we_met: string | null
  met_on: string | null
  keep_in_touch_days: number | null
  summary: string | null
  favorite: boolean
  archived: boolean
  created_at: string
  updated_at: string
}

export type ContactOverview = Contact & {
  last_contacted: string | null
  /** Latest change to the contact or anything hanging off it (notes, facts, groups…). */
  last_modified: string
}

export type Relation = 'spouse' | 'partner' | 'child' | 'parent' | 'sibling' | 'pet' | 'other'

export type FamilyMember = {
  id: string
  contact_id: string
  relation: Relation
  name: string
  birthdate: string | null
  approx_birth_year: number | null
  notes: string | null
}

export type Fact = {
  id: string
  contact_id: string
  label: string
  value: string
}

export type WorkHistory = {
  id: string
  contact_id: string
  company: string
  title: string | null
  start_year: number | null
  end_year: number | null
  is_current: boolean
  notes: string | null
  /** The period exactly as pasted, when the entry came from LinkedIn. */
  raw_period?: string | null
}

export type InteractionKind = 'meeting' | 'call' | 'email' | 'message' | 'event' | 'note'

export type ParticipantRef = {
  contact_id: string
  contacts: { id: string; first_name: string; last_name: string | null } | null
}

export type Interaction = {
  id: string
  kind: InteractionKind
  happened_at: string
  location: string | null
  title: string | null
  notes: string | null
  remember: string | null
  participants?: ParticipantRef[]
}

export type ReminderSource = 'manual' | 'keep_in_touch' | 'birthday'

export type Reminder = {
  id: string
  contact_id: string | null
  due_at: string
  title: string
  notes: string | null
  recurrence_days: number | null
  status: 'open' | 'done'
  snoozed_until: string | null
  source: ReminderSource
  completed_at: string | null
  /** The timeline entry this follow-up was promised at, when it came from one. */
  interaction_id?: string | null
  contacts?: { id: string; first_name: string; last_name: string | null } | null
}

export type Tag = { id: string; name: string; color: string }

export type ContactTag = { contact_id: string; tag_id: string; tags: Tag | null }

export type GroupType = 'company' | 'church' | 'sports' | 'school' | 'club' | 'nonprofit' | 'family' | 'other'

export type Group = {
  id: string
  name: string
  type: GroupType
  notes: string | null
}

/** A company name that belongs to a group — several can point at one group. */
export type GroupCompany = {
  id: string
  group_id: string
  company: string
}

export type GroupMember = {
  group_id: string
  contact_id: string
  role: string | null
  groups?: Group | null
  contacts?: { id: string; first_name: string; last_name: string | null; photo_url: string | null } | null
}

export type Relationship = {
  id: string
  from_contact: string
  to_contact: string
  /** Optional free-text comment about how the two are connected. */
  notes: string | null
}

/** Where a capture came in from. */
export type CaptureSource = 'typed' | 'speech' | 'shared' | 'assistant'

/** Something said into the phone, waiting to be confirmed as a timeline entry or a reminder. */
export type CaptureDraft = {
  id: string
  raw_text: string
  source: CaptureSource
  client_id: string
  /** When it was said — relative dates ("yesterday") are read against this, not against now. */
  captured_at: string
  created_at: string
  status: 'pending' | 'confirmed' | 'discarded'
  resolved_at: string | null
  interaction_id: string | null
  reminder_id: string | null
}

/** A mishearing that has been corrected once, remembered so it resolves itself next time. */
export type CaptureAlias = {
  id: string
  heard: string
  contact_id: string
  last_used_at: string
}

/** An access key an assistant (such as Meta's Muse) uses to reach the CRM. Only its fingerprint is stored. */
export type ApiToken = {
  id: string
  label: string
  timezone: string
  created_at: string
  last_used_at: string | null
  revoked_at: string | null
}

/** One thing an assistant did with an access key, as shown in Settings. */
export type AssistantLogEntry = {
  id: string
  tool: string
  ok: boolean
  summary: string
  contact_ids: string[]
  created_at: string
}
