// ===== EDIT ME =====
export const CFG = {
  PIN: '121626',
  // login name (lowercase) -> bf's name that must be typed on the main page to unlock navigation
  USERS: { jorge: 'arickzon', arickzon: 'jorge' },
  ADMIN: 'jorge',               // only this user can enter admin mode (add/edit/delete)
  ADMIN_PIN: '1994',            // 4-digit PIN for admin mode - CHANGE THIS
  FIRST_MONTH: [2027, 0, 16],   // [year, monthIndex(0=Jan), day] first monthsary
  // Backgrounds: put an image URL or a file in /public (e.g. '/bg-main.jpg'). Empty = light gradient.
  BG: { landing: '', main: '' },
  MAIN_PIC: '',                 // picture on main page, e.g. '/us.jpg'
  YT_URL: 'https://youtu.be/W9FTYu_gJYU',          // paste the YouTube link of Puso
  SPOTIFY_URL: 'https://open.spotify.com/track/23GZMUl9aJvSmb2QpBS55j?si=4790955585ca4e7f',     // paste the Spotify track link of Puso
  YT_LINK: 'https://www.youtube.com/results?search_query=Puso+Rob+Daniel',
  SPOTIFY_LINK: 'https://open.spotify.com/search/Puso%20Rob%20Daniel',
  PDF: { jorge: '/jorge.pdf', arickzon: '/arickzon.pdf' }, // put both files in /public
}