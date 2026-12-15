/* A one-time message carried to the next page, such as "Published" after the write page.
   Pages read it into state when they mount and clear it after, so a re-render keeps it. */
let flash = '';
export const setFlash = (msg) => { flash = msg; };
export const peekFlash = () => flash;
export const clearFlash = () => { flash = ''; };
