// Keep in sync with app/src/data/indianStates.ts
export const INDIAN_STATES = [
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
  'Andaman and Nicobar Islands',
  'Chandigarh',
  'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi',
  'Jammu and Kashmir',
  'Ladakh',
  'Lakshadweep',
  'Puducherry',
] as const;

/** Events with no physical location. Shown under every state filter. */
export const ONLINE_STATE = 'Online';

export const EVENT_STATES = [...INDIAN_STATES, ONLINE_STATE] as const;

/** State used for events created before the state field existed, and by the Telangana website. */
export const DEFAULT_EVENT_STATE = 'Telangana';

export function isEventState(value: unknown): value is (typeof EVENT_STATES)[number] {
  return EVENT_STATES.includes(value as (typeof EVENT_STATES)[number]);
}
