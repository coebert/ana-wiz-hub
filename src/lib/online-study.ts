// The migrated online workspace owns accounts, AI coaching and reviewed recordings.
// Do not send credentials or session tokens from the older local teaching bundle.
const origin = 'https://migrated-from-lovable-72befee2.base44.app';
export const onlineStudy = {
 login: origin+'/login?returnTo=%2Fviva',
 register: origin+'/register?returnTo=%2Fviva',
 viva: origin+'/viva',
 podcasts: origin+'/podcasts',
};
