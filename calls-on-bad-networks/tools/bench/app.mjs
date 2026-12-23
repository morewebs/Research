// The part to write for the app under test. The original drove a private app; its page and API are left out.
// Button names as a screen reader would say them.
export const LABELS = {
  signIn: 'Sign in',
  join: /^Join/,
  mic: /microphone/i,                       // matches in both states: shows that the lobby is ready
  micOn: /turn on microphone/i,
  cameraOn: /turn on camera/i,
  share: /^Share screen$/,
};

/** Make a fresh call with one host and `guests` other people. Room pages open at `<site>/?room=<code>`. */
export async function createCall(site, guests) {
  throw new Error('write createCall(): return { creds: [[user, password], ...host first], code }');
}
