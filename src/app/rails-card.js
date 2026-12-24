/** @file The drawing on the card of the little train: the whistling kettle on its wheels, on the grid of the play screen. */
const DRAWING = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" fill="none" stroke="#173f45" stroke-width="2.6"
 stroke-linecap="round" stroke-linejoin="round"><path d="M3 43h42"/><path d="M15 17c0-9 18-9 18 0" /><path d="M11 33c0-9 5-16 13-16s13 7 13 16z"
 fill="#e84a3f"/><path d="M13 26L4 18l3-3 11 8" fill="#e84a3f"/><path d="M19 17h10M24 14v3M8 33h32v3H8z" fill="#ffd552"/>
<circle cx="21" cy="26" r="2" fill="#173f45"/><circle cx="29" cy="26" r="2" fill="#173f45"/><circle cx="15" cy="38" r="4" fill="#fff6d8"/>
<circle cx="33" cy="38" r="4" fill="#fff6d8"/><path d="M5 10q-2-3 1-5 2-1 3 1"/></svg>`;

export const TRAIN_CARD = `data:image/svg+xml,${encodeURIComponent(DRAWING)}`;
