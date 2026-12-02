import { lazy } from 'react';

// Each exhibit is loaded only when visited, so the big physics library
// (matter-js) doesn't slow down the lobby.
export const EXHIBIT_COMPONENTS = {
  phone: lazy(() => import('./PhoneCatapult/PhoneCatapult.jsx')),
  terms: lazy(() => import('./RunawayAgree/RunawayAgree.jsx')),
  volume: lazy(() => import('./BlowVolume/BlowVolume.jsx')),
  password: lazy(() => import('./PasswordHell/PasswordHell.jsx')),
  birthday: lazy(() => import('./BirthdaySlots/BirthdaySlots.jsx')),
  name: lazy(() => import('./AlphabetWheel/AlphabetWheel.jsx')),
};
