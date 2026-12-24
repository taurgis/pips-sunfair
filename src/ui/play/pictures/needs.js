/**
 * @file One drawing for each need. They differ by shape, so they are told apart without colour and at 40 px:
 * a cone, a drop, a bowl with a tank, an empty cup on its side, a thermometer, a cloud, an hourglass, a face.
 */
export default {
  hungry: '<path d="M13 22l11 23 11-23z" fill="#f0b566"/><path d="M18 30l9 7M30 29l-10 9"/>'
    + '<circle cx="16" cy="19" r="8" fill="#ff9dbb"/><circle cx="32" cy="19" r="8" fill="#fff3c9"/><circle cx="24" cy="11" r="8" fill="#fff"/>',
  thirsty: '<path d="M24 3c9 12 15 19 15 27a15 15 0 0 1-30 0c0-8 6-15 15-27z" fill="#5fc4ee"/>'
    + '<path d="M16 31c0 5 3 8 8 9" stroke="#fff" stroke-width="3.5"/>',
  toilet: '<path d="M6 4h13v21H6z" fill="#fff"/><path d="M10 10h5"/><path d="M6 24h36c0 10-7 15-14 15l2 6H15l1-8c-6-2-10-7-10-13z" fill="#fff"/>'
    + '<path d="M19 24v-3h22v3"/>',
  paper: '<g transform="rotate(8 24 30)"><path d="M13 18l26 4v14l-26 4z" fill="#fff"/><path d="M22 19.500v19M30 21v16" stroke="#f0584a" stroke-width="3.5"/>'
    + '<ellipse cx="13" cy="29" rx="5" ry="11" fill="#c9d8de"/></g><path d="M12 30L3 11M4 44h40"/>',
  hot: '<circle cx="12" cy="13" r="6.5" fill="#ffd23e"/><path d="M12 2v2M2 13h2M5 6l2 2M19 6l-2 2M5 20l2-2"/>'
    + '<path d="M28 9a5.5 5.5 0 0 1 11 0v21a9.5 9.5 0 1 1-11 0z" fill="#fff"/><path d="M33.500 17v17" stroke="#e8462f" stroke-width="4.5"/>'
    + '<circle cx="33.5" cy="37" r="4.6" fill="#e8462f" stroke="none"/><path d="M39 14h4M39 21h4"/>',
  wet: '<path d="M12 27a8.500 8.500 0 0 1 1-17 11.500 11.500 0 0 1 22 1 8 8 0 0 1 1 16z" fill="#c4d6e6"/>'
    + '<path d="M16 33l-4 9M26 33l-4 9M36 33l-4 9" stroke="#2b76d8" stroke-width="4.5"/>',
  waiting: '<path d="M14 6c0 11 8 13 8 18s-8 7-8 18h20c0-11-8-13-8-18s8-7 8-18z" fill="#fff"/><path d="M10 5h28M10 43h28" stroke-width="4"/>'
    + '<path d="M19 15h10c-1 3-3 5-5 7-2-2-4-4-5-7z" fill="#ffb845" stroke="none"/><path d="M17 40c1-5 4-7 7-7s6 2 7 7z" fill="#ffb845" stroke="none"/>',
  afraid: '<circle cx="24" cy="25" r="20" fill="#d9ccf4"/><circle cx="16" cy="21" r="6" fill="#fff"/><circle cx="32" cy="21" r="6" fill="#fff"/>'
    + '<circle cx="16" cy="22" r="2" fill="#173f45" stroke="none"/><circle cx="32" cy="22" r="2" fill="#173f45" stroke="none"/>'
    + '<ellipse cx="24" cy="36" rx="6" ry="5.500" fill="#173f45"/><path d="M9 14l10-4M39 14l-10-4"/>',
};
